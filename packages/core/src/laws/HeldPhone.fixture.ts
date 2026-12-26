import type { Adapter } from "src/types/Adapter";
import type { Answer } from "src/types/Answer";
import type { Cause } from "src/types/Cause";
import type { Observable } from "src/types/Observable";
import type { Permission } from "src/types/Permission";

/**
 * Whether a read admits a block: always, only once somebody was asked, or
 * never. One phone remembers the last no, also when it was taken back since.
 */
export type Honesty =
  "honest" | "hides a block" | "never admits a block" | "remembers a block";

export type HeldTruth = "askable" | "granted" | "blocked";

type HeldAnswer = Answer<"camera">;

export type HeldRead = { kind: string; answer: () => void };

type HeldPrompt = {
  kinds: string[];
  answer: (truth: HeldTruth) => void;
  /** The person may have allowed it before it broke. */
  fail: (isAllowed: boolean) => void;
};

/** One permission on the phone, and what the person was asked about it. */
type Held = {
  truth: HeldTruth;
  isAdmitted: boolean;
  /** The last answer to a question was a block. */
  isRemembered: boolean;
  /** The phone said that a block may be gone: with a change, or with an answer that it is sure of. */
  isReported: boolean;
  /** It changed in Settings, and the app had no reason to look since. */
  isUntold: boolean;
  /** How often the app called for it, and how often a prompt was opened. */
  wanted: number;
  shown: number;
  /** The calls that were there when the person last said no. */
  refused: number;
};

const take = <TItem>(map: Map<string, TItem>, kind: string): TItem => {
  const item = map.get(kind);

  if (item === undefined) {
    throw new Error(`The phone has no ${kind}.`);
  }

  return item;
};

/**
 * A phone that stops at every call until it is told to go on. So a slow read,
 * a late answer and a double tap can happen in every order. It also notices
 * when the app treats the person badly.
 */
export class HeldPhone {
  reads: HeldRead[] = [];
  prompt: HeldPrompt | null = null;
  problems: string[] = [];
  #honesty;
  #queue;
  #closed: Promise<unknown> = Promise.resolve();
  #permissions: Map<string, Held>;
  #looks = new Set<(cause: Cause) => void>();

  constructor(
    kinds: string[],
    honesty: Honesty,
    queue: NonNullable<Adapter["queue"]> = "iris",
  ) {
    this.#honesty = honesty;
    this.#queue = queue;
    this.#permissions = new Map(
      kinds.map((kind) => [
        kind,
        {
          truth: "askable",
          isAdmitted: false,
          isRemembered: false,
          isReported: false,
          isUntold: false,
          wanted: 0,
          shown: 0,
          refused: -1,
        },
      ]),
    );
  }

  /** The app calls for these, so one more prompt for each of them is all right. */
  want = (kinds: string[]) => {
    for (const kind of kinds) {
      this.get(kind).wanted += 1;
    }
  };

  get = (kind: string) => take(this.#permissions, kind);

  /** What the phone says when somebody reads. */
  admit = (kind: string): HeldAnswer => {
    const { truth, isAdmitted, isRemembered } = this.get(kind);

    if (truth === "granted") {
      return { status: "granted" };
    }

    if (this.#honesty === "remembers a block" && isRemembered) {
      return { status: "blocked", proof: "none" };
    }

    if (this.#honesty === "remembers a block") {
      return { status: "askable", proof: "platform" };
    }

    if (truth === "askable" && this.#honesty === "honest") {
      return { status: "askable", proof: "platform" };
    }

    if (truth === "askable") {
      return { status: "askable", proof: "none" };
    }

    if (this.#honesty === "honest") {
      return { status: "blocked" };
    }

    if (this.#honesty === "hides a block" && isAdmitted) {
      return { status: "blocked" };
    }

    return { status: "askable", proof: "none" };
  };

  /** What it says to whoever asked. Then it does not hide anything. */
  answer = (kind: string): HeldAnswer => {
    const { truth } = this.get(kind);

    if (truth === "blocked") {
      return { status: "blocked" };
    }

    return this.admit(kind);
  };

  look = (cause: Cause) => {
    if (cause === "changed") {
      for (const permission of this.#permissions.values()) {
        permission.isReported = true;
      }
    }

    for (const permission of this.#permissions.values()) {
      permission.isUntold = false;
    }

    for (const look of this.#looks) {
      look(cause);
    }
  };

  changeInSettings = (kind: string, truth: HeldTruth) => {
    const permission = this.get(kind);

    // While a prompt is open, nobody gets to the Settings.
    if (permission.truth === truth || this.prompt !== null) {
      return false;
    }

    permission.truth = truth;
    permission.isAdmitted = false;
    permission.isUntold = true;

    // From here on a slow read may say so, also after the next change.
    if (this.#honesty === "honest") {
      permission.isReported = true;
    }

    return true;
  };

  createSource = (kind: string) => ({
    // A read answers with what was so when it began. That is the worst that a slow one can do.
    read: () => {
      const answer = this.admit(kind);

      return new Promise<HeldAnswer>((resolve) => {
        this.reads.push({ kind, answer: () => resolve(answer) });
      });
    },
    ask: async () => {
      await this.ask([kind]);

      return this.answer(kind);
    },
    change: async () => this.admit(kind),
  });

  /** One prompt for all of these that can still be asked for. */
  ask = async (kinds: string[]) => {
    const show = () => this.#open(kinds);

    if (this.#queue === "iris") {
      await show();
    } else {
      const closed = this.#closed.then(show);

      this.#closed = Promise.allSettled([closed]);
      await closed;
    }

    for (const kind of kinds) {
      const permission = this.get(kind);

      permission.isAdmitted = true;
      permission.isRemembered = permission.truth === "blocked";
    }
  };

  /** Notices when the app forgets a block that is still there. */
  checkBlocks = (kind: string, permission: Observable<Permission>) => {
    let last = permission.get().status;

    permission.subscribe(() => {
      const { status } = permission.get();
      const held = this.get(kind);

      if (status === "blocked") {
        held.isReported = false;
      }

      if (
        last === "blocked" &&
        status === "askable" &&
        held.truth === "blocked" &&
        !held.isReported
      ) {
        this.problems.push(`forgot that ${kind} is blocked`);
      }

      last = status;
    });
  };

  watch: Adapter["watch"] = (look) => {
    this.#looks.add(look);

    return () => {
      this.#looks.delete(look);
    };
  };

  async #open(wanted: string[]) {
    const kinds = wanted.filter((kind) => this.get(kind).truth === "askable");

    if (kinds.length === 0) {
      return;
    }

    if (this.prompt !== null) {
      this.problems.push("two prompts at once");
    }

    for (const kind of kinds) {
      const permission = this.get(kind);

      permission.shown += 1;

      if (permission.shown > permission.wanted) {
        this.problems.push(`a prompt for ${kind} that nobody called for`);
      }

      if (permission.wanted === permission.refused) {
        this.problems.push(`asked for ${kind} again right after a no`);
      }
    }

    try {
      await new Promise<void>((resolve, reject) => {
        this.prompt = {
          kinds,
          answer: (truth) => {
            for (const kind of kinds) {
              const permission = this.get(kind);

              permission.truth = truth;

              if (truth !== "granted") {
                permission.refused = permission.wanted;
              }
            }

            resolve();
          },
          fail: (isAllowed) => {
            for (const kind of kinds) {
              if (isAllowed) {
                this.get(kind).truth = "granted";
              }
            }

            reject(new Error("broken"));
          },
        };
      });
    } finally {
      this.prompt = null;
    }
  }
}
