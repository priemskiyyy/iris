import type { Reply } from "src/types/mock/Reply";

type OpenPrompt = {
  kinds: string[];
  close: (reply: Reply<string>) => void;
};

const listNames = (kinds: string[]) =>
  kinds.map((kind) => `"${kind}"`).join(" and ");

/** The one prompt that a platform shows at a time, and everything it was shown for. */
export class MockPrompts {
  shown: string[] = [];
  #open: OpenPrompt | null = null;

  /** Shows one prompt for all of these, and waits for the person. */
  show = async (...kinds: string[]) => {
    if (this.#open !== null) {
      throw new Error(
        `${listNames(kinds)} was asked for while the prompt for ${listNames(this.#open.kinds)} was open. The platform would drop one of them.`,
      );
    }

    this.shown.push(...kinds);

    const reply = await new Promise<Reply<string>>((close) => {
      this.#open = { kinds, close };
    });

    this.#open = null;

    return reply;
  };

  close = (reply: Reply<string>) => {
    if (this.#open === null) {
      throw new Error(
        `No prompt is open. Shown so far: ${this.shown.join(", ") || "none"}.`,
      );
    }

    this.#open.close(reply);
  };
}
