import type { Observable } from "src/types/Observable";
import { reportError } from "src/utils/common/reportError";

export class Store<TValue> implements Observable<TValue> {
  #value: TValue;
  #listeners = new Set<() => void>();

  constructor(value: TValue) {
    this.#value = value;
  }

  get = () => this.#value;

  subscribe = (notify: () => void) => {
    const listener = () => notify();

    this.#listeners.add(listener);

    return () => {
      this.#listeners.delete(listener);
    };
  };

  set = (value: TValue) => {
    this.replace(value)();
  };

  /** Sets the value at once, and tells nobody until the returned function is called. */
  replace = (value: TValue) => {
    this.#value = value;

    return () => this.#tell(value);
  };

  #tell(value: TValue) {
    for (const listener of [...this.#listeners]) {
      // A listener that set a newer value has told everybody already.
      if (this.#value !== value) {
        return;
      }

      if (!this.#listeners.has(listener)) {
        continue;
      }

      try {
        listener();
      } catch (error) {
        reportError(error);
      }
    }
  }
}
