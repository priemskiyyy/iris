import { IrisError } from "@priemskiyyy/iris";
import type { Adapter, Kind } from "@priemskiyyy/iris";
import type { Browser } from "src/types/Browser";
import type { BrowserName } from "src/types/internal/BrowserName";
import type { MediaKind } from "src/types/internal/MediaKind";
import type { PlainAnswer } from "src/types/internal/PlainAnswer";
import { Admissions } from "src/utils/Admissions";
import { askLocation } from "src/utils/askLocation";
import { isForbidden } from "src/utils/isForbidden";
import { Media } from "src/utils/Media";
import { watchBrowser } from "src/utils/watchBrowser";

const MEDIA: MediaKind[] = ["camera", "microphone"];

/**
 * The adapter for the web: camera, microphone and location. Every other kind
 * is `unavailable` there, so one screen serves the web and the phone.
 *
 * @example
 * ```ts
 * export const iris = new Iris({ permissions, adapter: browser() });
 * ```
 */
export const browser = (
  host: Browser = globalThis,
): Adapter<Kind, Browser["navigator"]> => {
  const { document, navigator } = host;

  if (navigator.product === "ReactNative") {
    throw new IrisError({
      code: "INVALID_CONFIGURATION",
      message:
        "browser() runs in a page, and not in React Native. For a phone there is expo() from @priemskiyyy/iris-expo and native() from @priemskiyyy/iris-react-native-permissions.",
    });
  }

  const admissions = new Admissions(navigator);
  const media = new Media(host, admissions);

  const readInPage = (read: () => Promise<PlainAnswer>) => async () => {
    if (document === undefined) {
      throw new Error(
        "browser() reads a page, and there is none. That is so on a server, and in a test without a DOM.",
      );
    }

    return read();
  };

  const readAllowed = (name: BrowserName, read: () => Promise<PlainAnswer>) =>
    readInPage(async () => {
      if (isForbidden(host, name)) {
        return { status: "unavailable" };
      }

      return read();
    });

  const createMediaSource = (kind: MediaKind) => ({
    read: readAllowed(kind, () => media.read(kind)),
    ask: () => media.ask(kind),
  });

  const readLocation = readAllowed("geolocation", async () => {
    if (navigator.geolocation === undefined) {
      return { status: "unavailable" };
    }

    return admissions.read("geolocation");
  });

  const answerNone = readInPage(async () => ({ status: "unavailable" }));
  const none = { read: answerNone, ask: answerNone, change: answerNone };

  return {
    name: "browser",
    native: navigator,
    settings: { kind: "explain" },
    // A browser shows one prompt after the other by itself, and an ignored one should not hold back the rest.
    queue: "platform",
    sources: {
      camera: createMediaSource("camera"),
      microphone: createMediaSource("microphone"),
      location: {
        read: readLocation,
        ask: () => askLocation(navigator, admissions),
        change: () => askLocation(navigator, admissions),
      },
      backgroundLocation: none,
      photos: none,
      savePhotos: none,
      contacts: none,
      calendar: none,
      reminders: none,
      motion: none,
      speech: none,
      bluetooth: none,
      tracking: none,
      faceId: none,
    },
    together: (wanted) => {
      if (!MEDIA.every((kind) => wanted.includes(kind))) {
        return undefined;
      }

      return { kinds: [...MEDIA], ask: media.askBoth };
    },
    watch: (look) => watchBrowser(host, { look, plug: media.forgetMissing }),
  };
};
