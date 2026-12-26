import { BEHAVIORS } from "src/mock/internal/behaviors";
import type { Answer } from "src/types/Answer";
import type { Platform } from "src/types/mock/Platform";
import type { Reply } from "src/types/mock/Reply";
import type { Truth } from "src/types/mock/Truth";
import { assertUnreachable } from "src/utils/common/assertUnreachable";

/** What is really so about one permission, and what the platform lets anybody know of it. */
export class MockPermission {
  #behavior;
  #truth: Truth;
  #isAdmitted = false;
  #refusals = 0;

  constructor(platform: Platform, truth: Truth) {
    this.#behavior = BEHAVIORS[platform];
    this.#truth = truth;
  }

  get canPrompt() {
    return this.#truth === "askable";
  }

  get isBlocked() {
    return this.#truth === "blocked";
  }

  get isPartial() {
    return this.#truth === "limited";
  }

  read = (): Answer => {
    const { admitsBlocks, proof } = this.#behavior;

    if (this.#truth === "askable") {
      return { status: "askable", proof };
    }

    if (this.#truth === "blocked" && !admitsBlocks && !this.#isAdmitted) {
      return { status: "askable", proof: "none" };
    }

    return { status: this.#truth };
  };

  /** Asking is what makes a platform admit a block that it hides. */
  admit = () => {
    this.#isAdmitted = true;
  };

  change = (truth: Truth) => {
    this.#truth = truth;
    this.#isAdmitted = false;
  };

  /** Whoever has a part still has it, unless there is a button for the rest. */
  replyToChange = (reply: Reply<string>) => {
    if (reply === "allow" && this.#behavior.offersTheRest) {
      this.#truth = "granted";
    }
  };

  reply = (reply: Reply<string>) => {
    if (reply === "allow") {
      this.#truth = "granted";

      return;
    }

    if (reply === "allow a part") {
      this.#truth = "limited";

      return;
    }

    if (reply === "refuse for good") {
      this.#truth = "blocked";

      return;
    }

    if (reply === "refuse") {
      this.#refusals += 1;

      if (this.#refusals >= this.#behavior.refusals) {
        this.#truth = "blocked";
      }

      return;
    }

    if (reply === "dismiss") {
      return;
    }

    assertUnreachable(reply);
  };
}
