import type { Adapter } from "src/types/Adapter";

/** Makes system prompts wait for each other, because two at once lose one of them. */
export class PromptQueue {
  #last: Promise<unknown> = Promise.resolve();
  #owner: Adapter["queue"];

  constructor(owner: Adapter["queue"]) {
    this.#owner = owner;
  }

  add = <TAnswer>(show: () => Promise<TAnswer>) => {
    const shown = this.#last.then(show);

    if (this.#owner !== "platform") {
      this.#last = Promise.allSettled([shown]);
    }

    return shown;
  };
}
