import type { Browser } from "src/types/Browser";
import type { MediaKind } from "src/types/internal/MediaKind";
import type { PlainAnswer } from "src/types/internal/PlainAnswer";
import type { Admissions } from "src/utils/Admissions";
import { assertUnreachable } from "src/utils/common/assertUnreachable";
import { explainRefusal } from "src/utils/explainRefusal";
import { openMedia } from "src/utils/openMedia";
import { queryPermission } from "src/utils/queryPermission";

const DEVICES: Record<MediaKind, string> = {
  camera: "videoinput",
  microphone: "audioinput",
};

/** The camera and the microphone: whether they are there, and whether they may be used. */
export class Media {
  #host;
  #admissions;
  /** What was looked for and not found. Not every look may ask for the devices, and some browsers hide them. */
  #missing = new Set<MediaKind>();

  constructor(host: Browser, admissions: Admissions) {
    this.#host = host;
    this.#admissions = admissions;
  }

  /** Something was plugged in or out, so what was not found may be there now. */
  forgetMissing = () => {
    this.#missing.clear();
  };

  read = async (kind: MediaKind): Promise<PlainAnswer> => {
    if (!(await this.#isThere(kind))) {
      return { status: "unavailable" };
    }

    return this.#admissions.read(kind);
  };

  ask = async (kind: MediaKind): Promise<PlainAnswer> => {
    const { navigator } = this.#host;

    if (navigator.mediaDevices === undefined) {
      return { status: "unavailable" };
    }

    const outcome = await openMedia(navigator.mediaDevices, [kind]);

    if (outcome === "missing") {
      this.#missing.add(kind);

      return { status: "unavailable" };
    }

    this.#missing.delete(kind);

    if (outcome === "refused") {
      return explainRefusal(navigator, kind);
    }

    if (outcome === "allowed") {
      return this.#admissions.confirm(kind);
    }

    return assertUnreachable(outcome);
  };

  /** Asks for both with one prompt. */
  askBoth = async (): Promise<Record<MediaKind, PlainAnswer>> => {
    const { navigator } = this.#host;

    if (navigator.mediaDevices === undefined) {
      return {
        camera: { status: "unavailable" },
        microphone: { status: "unavailable" },
      };
    }

    const outcome = await openMedia(navigator.mediaDevices, [
      "camera",
      "microphone",
    ]);

    if (outcome === "missing") {
      return this.#askOneByOne();
    }

    if (outcome === "refused") {
      return this.#explainRefusal();
    }

    if (outcome === "allowed") {
      const [camera, microphone] = await Promise.all([
        this.#admissions.confirm("camera"),
        this.#admissions.confirm("microphone"),
      ]);

      return { camera, microphone };
    }

    return assertUnreachable(outcome);
  };

  /** One of them is not there, and nobody is asked for the other once that is known. */
  async #askOneByOne(): Promise<Record<MediaKind, PlainAnswer>> {
    const camera = await this.ask("camera");

    if (camera.status === "unavailable") {
      return { camera, microphone: await this.read("microphone") };
    }

    return { camera, microphone: await this.ask("microphone") };
  }

  /** One no can come from only one of them, when the other was allowed long ago. */
  async #explainRefusal(): Promise<Record<MediaKind, PlainAnswer>> {
    const { navigator } = this.#host;

    const [camera, microphone] = await Promise.all([
      queryPermission(navigator, "camera"),
      queryPermission(navigator, "microphone"),
    ]);

    if (camera.status !== "granted" || microphone.status !== "granted") {
      return { camera, microphone };
    }

    return {
      camera: { status: "blocked" },
      microphone: { status: "blocked" },
    };
  }

  async #isThere(kind: MediaKind) {
    const { document, navigator } = this.#host;

    if (navigator.mediaDevices === undefined) {
      return false;
    }

    // A browser answers this only to a page in front, and lets every other one wait.
    if (document?.visibilityState !== "visible" || !document.hasFocus?.()) {
      return !this.#missing.has(kind);
    }

    const devices =
      (await navigator.mediaDevices.enumerateDevices?.().catch(() => [])) ?? [];

    // None at all can also mean that the browser hides them.
    if (devices.length === 0) {
      return !this.#missing.has(kind);
    }

    if (!devices.some((device) => device.kind === DEVICES[kind])) {
      this.#missing.add(kind);

      return false;
    }

    this.#missing.delete(kind);

    return true;
  }
}
