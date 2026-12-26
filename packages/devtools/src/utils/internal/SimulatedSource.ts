import type { Answer } from "@priemskiyyy/iris";
import type { AnySource } from "src/types/internal/AnySource";
import type { Status } from "src/types/Status";
import { createAnswer } from "src/utils/internal/createAnswer";

/** One permission: the real one, until somebody holds it. */
export class SimulatedSource {
  #real;
  #tell;
  #held: Answer | null = null;
  #answer: (() => void) | null = null;
  // Android does not say whether an old block is gone, and Iris would keep the simulated one.
  #isLetGo = false;

  constructor(real: AnySource, tell: () => void) {
    this.#real = real;
    this.#tell = tell;
  }

  get held() {
    return this.#held?.status;
  }

  get isAsked() {
    return this.#answer !== null;
  }

  hold = (status: Status) => {
    this.#held = createAnswer(status);
    this.#close();
  };

  release = () => {
    this.#held = null;
    this.#isLetGo = true;
    this.#close();
  };

  /** The phone was really asked, so it knows again what it says. */
  hearReal = () => {
    this.#isLetGo = false;
  };

  read = async () => {
    if (this.#held !== null) {
      return this.#held;
    }

    const answer = await this.#real.read();

    // Somebody may have picked a state in the meantime. Then the phone is not heard, here and below.
    return this.#held ?? this.#confirm(answer);
  };

  ask = async () => {
    if (this.#held === null) {
      return this.#holdOr(async () => {
        const answer = await this.#real.ask();

        this.hearReal();

        return answer;
      });
    }

    if (this.#held.status === "askable") {
      await this.#waitForAnswer();
    }

    return this.read();
  };

  change = async () => {
    if (this.#held === null) {
      return this.#holdOr(() => this.#real.change?.() ?? this.#real.read());
    }

    if (this.#held.status === "limited") {
      await this.#waitForAnswer();
    }

    return this.read();
  };

  /** What the phone says, unless somebody has picked a state by then. */
  async #holdOr(askReal: () => Promise<Answer>) {
    try {
      const answer = await askReal();

      return this.#held ?? answer;
    } catch (error) {
      if (this.#held === null) {
        throw error;
      }

      return this.#held;
    }
  }

  #confirm(answer: Answer) {
    if (this.#isLetGo && answer.status === "askable") {
      return createAnswer("askable");
    }

    return answer;
  }

  #waitForAnswer() {
    return new Promise<void>((resolve) => {
      this.#answer = resolve;
      this.#tell();
    });
  }

  #close() {
    this.#answer?.();
    this.#answer = null;
  }
}
