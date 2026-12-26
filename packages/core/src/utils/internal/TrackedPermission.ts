import type { Answer } from "src/types/Answer";
import type { Cause } from "src/types/Cause";
import type { DiagnosticEvent } from "src/types/DiagnosticEvent";
import type { AnySource } from "src/types/internal/AnySource";
import type { Observable } from "src/types/Observable";
import type { Permission } from "src/types/Permission";
import type { Settings } from "src/types/Settings";
import { Store } from "src/utils/common/Store";
import { createPermissionState } from "src/utils/internal/createPermissionState";
import { isGuess } from "src/utils/internal/isGuess";
import { isUsable } from "src/utils/internal/isUsable";
import type { PromptQueue } from "src/utils/internal/PromptQueue";

type TrackedPermissionOptions = {
  source: AnySource;
  settings: Settings;
  queue: PromptQueue;
  /** Asks for what this one needs, and then for this one, if that still helps. */
  askInOrder: () => Promise<Permission>;
  record: (event: Pick<DiagnosticEvent, "status" | "because">) => void;
};

type Reading = {
  state: Permission;
  /** The platform says "askable" and would say the same of a block, or it remembers a block that may be gone. */
  isGuess: boolean;
};

const UNKNOWN: Permission = Object.freeze({ status: "unknown" });

const ASKING: Permission = Object.freeze({ status: "asking" });

/**
 * One permission and everything that happens to it. Every read and every
 * prompt takes a turn, and an answer to an old turn is thrown away.
 */
export class TrackedPermission implements Observable<Permission> {
  #options;
  #state = new Store(UNKNOWN);
  #turn = 0;
  #refusals = 0;
  #prompt: Promise<Permission> | null = null;
  #look: Promise<boolean> | null = null;
  /** The read that began last, and whether the platform answers it. */
  #newest: Promise<boolean> = Promise.resolve(true);
  #isReportedAsChanged = false;
  #isBlockInDoubt = false;
  #readError: unknown;

  constructor(options: TrackedPermissionOptions) {
    this.#options = options;
  }

  get = this.#state.get;

  subscribe = this.#state.subscribe;

  /** The answer to the prompt that is open, or null when there is none. */
  get openPrompt() {
    return this.#prompt;
  }

  /** How often asking did not end in a yes. */
  get refusals() {
    return this.#refusals;
  }

  /** What the SDK threw the last time that a read failed. */
  get readError() {
    return this.#readError;
  }

  /** Whether this is a block that the last look could not confirm. */
  get isInDoubt() {
    return this.get().status === "blocked" && this.#isBlockInDoubt;
  }

  /** Whether asking may help. */
  get canTry() {
    return this.get().status === "askable" || this.isInDoubt;
  }

  read = async (because: Cause | "read") => {
    if (because === "changed") {
      this.#isReportedAsChanged = true;
    }

    // Closing a prompt wakes the app up, and what a read says then is already old.
    if (this.#prompt !== null) {
      return;
    }

    await this.#readNow(because);
  };

  /**
   * Reads again before somebody asks, once for everybody who waits, and says
   * whether the platform answered. An askable one is left alone: asking looks
   * closer than reading does, and a browser wants the prompt close to the tap.
   */
  look = () => {
    if (this.#prompt !== null || this.get().status === "askable") {
      return Promise.resolve(true);
    }

    if (this.#look === null) {
      this.#look = this.#readNow("looked before asking").finally(() => {
        this.#look = null;
      });
    }

    return this.#look;
  };

  /** Throws away what a read under way will say. */
  forgetReads = () => {
    this.#takeTurn();
  };

  /** Shows the prompt, or joins the one that is open. */
  ask = () => {
    const { queue, source } = this.#options;

    return this.askTogether(() => queue.add(() => source.ask()));
  };

  /** The same for a prompt that asks for several at once, and is in the queue already. */
  askTogether = (show: () => Promise<Answer>) => {
    if (this.#prompt !== null) {
      return this.#prompt;
    }

    const state = this.get();

    if (!this.canTry) {
      return Promise.resolve(state);
    }

    return this.#open(show);
  };

  /** The button of an askable state. */
  #press = () => this.#prompt ?? this.#options.askInOrder();

  /** The button of a limited state. */
  #change = () => {
    const { queue, source } = this.#options;

    if (this.#prompt !== null) {
      return this.#prompt;
    }

    const state = this.get();

    if (state.status !== "limited") {
      return Promise.resolve(state);
    }

    return this.#open(() =>
      queue.add(() => source.change?.() ?? source.read()),
    );
  };

  /** Reads, and is over when the platform has answered whoever read last. Says whether it answered. */
  #readNow(because: DiagnosticEvent["because"]) {
    this.#newest = this.#readOnce(because);

    return this.#waitForNewest();
  }

  async #waitForNewest(): Promise<boolean> {
    const newest = this.#newest;
    const isAnswered = await newest;

    // A read that began later knows more, and until it answers this one knows nothing.
    if (newest !== this.#newest) {
      return this.#waitForNewest();
    }

    return isAnswered;
  }

  async #readOnce(because: DiagnosticEvent["because"]) {
    const turn = this.#takeTurn();
    const reading = await this.#readSource();

    if (turn !== this.#turn) {
      return true;
    }

    if (reading === null) {
      this.#options.record({
        status: this.get().status,
        because: "read failed",
      });

      return false;
    }

    this.#hear(reading, because);

    return true;
  }

  #open(show: () => Promise<Answer>) {
    const before = this.get();
    const prompt = this.#waitFor(show, before);

    this.#takeTurn();
    this.#prompt = prompt;
    this.#set(ASKING, "prompt opened");

    return prompt;
  }

  async #waitFor(show: () => Promise<Answer>, before: Permission) {
    try {
      const answer = await show();
      const state = this.#createState(answer);
      const isOutdated = this.#isReportedAsChanged && isGuess(answer);

      // An answer to a prompt is newer than whatever was reported before it.
      this.#prompt = null;
      this.#isReportedAsChanged = false;
      this.#isBlockInDoubt = false;

      if (!isUsable(state)) {
        this.#refusals += 1;
      }

      this.#set(state, "asked");

      if (!isOutdated) {
        return state;
      }

      // Unless it is only a guess: Firefox refuses first, and writes the block down a moment later.
      await this.read("changed");

      return this.#prompt ?? this.get();
    } catch (error) {
      this.#prompt = null;
      this.#set(before, "prompt failed");

      // Somebody may have allowed it before it broke, and nobody looked while it was open.
      await this.read("read");

      throw error;
    }
  }

  #takeTurn() {
    this.#turn += 1;

    return this.#turn;
  }

  /** What the platform says, or null when it says nothing or a word that nobody knows. */
  async #readSource(): Promise<Reading | null> {
    try {
      const answer = await this.#options.source.read();

      return {
        state: this.#createState(answer),
        isGuess: isGuess(answer),
      };
    } catch (error) {
      this.#readError = error;

      return null;
    }
  }

  #hear({ isGuess, state }: Reading, because: DiagnosticEvent["because"]) {
    const isReported = this.#isReportedAsChanged;
    const isBlocked = this.get().status === "blocked";

    this.#isReportedAsChanged = false;
    this.#isBlockInDoubt = isGuess;

    if (state.status === this.get().status) {
      return;
    }

    if (isGuess && isBlocked && !isReported) {
      this.#options.record({
        status: "blocked",
        because: "kept: the platform did not look",
      });

      return;
    }

    this.#set(state, because);
  }

  #createState(answer: Answer) {
    return createPermissionState(answer, {
      ask: this.#press,
      change: this.#change,
      settings: this.#options.settings,
    });
  }

  /** The history hears of it first, so it stays in order when a listener acts at once. */
  #set(state: Permission, because: DiagnosticEvent["because"]) {
    const tell = this.#state.replace(state);

    this.#options.record({ status: state.status, because });
    tell();
  }
}
