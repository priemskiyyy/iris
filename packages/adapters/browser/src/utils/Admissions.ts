import type { Browser } from "src/types/Browser";
import type { BrowserName } from "src/types/internal/BrowserName";
import type { PlainAnswer } from "src/types/internal/PlainAnswer";
import { queryPermission } from "src/utils/queryPermission";

/** What the browser admits, and what it only showed by opening something. */
export class Admissions {
  #navigator;
  /** What was opened and is not called allowed. A page inside an Android app hears "prompt" of a camera, always. */
  #opened = new Set<BrowserName>();

  constructor(navigator: Browser["navigator"]) {
    this.#navigator = navigator;
  }

  read = async (name: BrowserName): Promise<PlainAnswer> => {
    const answer = await queryPermission(this.#navigator, name);

    if (answer.status !== "askable") {
      this.#opened.delete(name);

      return answer;
    }

    if (this.#opened.has(name)) {
      return { status: "granted" };
    }

    return answer;
  };

  /** It was opened, so it is allowed, whatever the browser calls it. */
  confirm = async (name: BrowserName): Promise<PlainAnswer> => {
    const { status } = await queryPermission(this.#navigator, name);

    if (status === "askable") {
      this.#opened.add(name);
    }

    return { status: "granted" };
  };
}
