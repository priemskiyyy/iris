import type { ExpoModules } from "src/types/ExpoModules";
import type { ExpoResponse } from "src/types/ExpoResponse";
import type { PlatformLike } from "src/types/PlatformLike";

type Kind = keyof ExpoModules;

const IPHONE: PlatformLike = { OS: "ios" };

/** What Expo answers when nobody was asked yet. */
const UNDETERMINED: ExpoResponse = {
  status: "undetermined",
  granted: false,
  canAskAgain: true,
};

export const GRANTED: ExpoResponse = {
  status: "granted",
  granted: true,
  canAskAgain: true,
};

export const REFUSED: ExpoResponse = {
  status: "denied",
  granted: false,
  canAskAgain: true,
};

export const BLOCKED: ExpoResponse = {
  status: "denied",
  granted: false,
  canAskAgain: false,
};

/**
 * Somebody closes the first prompt of Android with "back". Expo says the same of
 * a block, word for word, but the next request does open a prompt.
 */
export const CLOSED: ExpoResponse = { ...BLOCKED };

/** The modules of Expo, and a person who says the same to every prompt. */
export const createFakeExpo = (reply = GRANTED) => {
  const answers = new Map<Kind, ExpoResponse>();
  const listeners = new Set<(state: string) => void>();
  const prompts: Kind[] = [];
  const opened: string[] = [];
  const person = { reply, kept: 0 };

  /** What the app names in its manifest. Android refuses to ask for anything else. */
  const manifest = { media: ["photo", "video", "audio"] };

  const wanted: string[][] = [];

  const phone = {
    /** Android keeps one place for the answer to a prompt, and a prompt of somebody else took it. */
    losesAnswers: false,
  };

  const checkMedia = (media = manifest.media) => {
    const missing = media.find((one) => !manifest.media.includes(one));

    if (missing !== undefined) {
      throw new Error(
        `You have requested the ${missing} permission, but it is not declared in AndroidManifest.`,
      );
    }

    wanted.push(media);
  };

  /** What a function throws instead of an answer. */
  const broken = new Map<Kind, Error>();

  const createPair = (kind: Kind) => {
    const answer = () => {
      const error = broken.get(kind);

      if (error !== undefined) {
        throw error;
      }

      return answers.get(kind) ?? UNDETERMINED;
    };

    return {
      get: async () => answer(),
      request: async () => {
        const canPrompt = answer().canAskAgain || answer() === CLOSED;

        if (!answer().granted && canPrompt) {
          prompts.push(kind);
          answers.set(kind, person.reply);
        }

        if (phone.losesAnswers) {
          return new Promise<ExpoResponse>(() => {});
        }

        return answer();
      },
    };
  };

  const camera = createPair("camera");
  const microphone = createPair("microphone");
  const location = createPair("location");
  const backgroundLocation = createPair("backgroundLocation");
  const photos = createPair("photos");
  const contacts = createPair("contacts");
  const calendar = createPair("calendar");
  const reminders = createPair("reminders");
  const motion = createPair("motion");
  const tracking = createPair("tracking");

  const appState = {
    currentState: "active",
    addEventListener: (_: "change", listener: (state: string) => void) => {
      listeners.add(listener);

      return {
        remove: () => {
          listeners.delete(listener);
        },
      };
    },
  };

  const isInFront = () => appState.currentState === "active";

  const sdk: ExpoModules = {
    camera: {
      getCameraPermissionsAsync: camera.get,
      requestCameraPermissionsAsync: camera.request,
    },
    microphone: {
      getRecordingPermissionsAsync: microphone.get,
      requestRecordingPermissionsAsync: microphone.request,
    },
    location: {
      getForegroundPermissionsAsync: location.get,
      requestForegroundPermissionsAsync: async () => {
        const { android } = await location.get();

        // Android asks again to turn an approximate place into the exact one, until somebody has kept it twice.
        if (android?.accuracy === "coarse" && person.kept < 2) {
          prompts.push("location");
          answers.set("location", person.reply);
          person.kept += 1;
        }

        return location.request();
      },
    },
    backgroundLocation: {
      getBackgroundPermissionsAsync: backgroundLocation.get,
      // Expo hears of its prompt because the app stops being in front, and gives up when that does not happen.
      requestBackgroundPermissionsAsync: async () => {
        if (!isInFront()) {
          prompts.push("backgroundLocation");

          return BLOCKED;
        }

        return backgroundLocation.request();
      },
    },
    photos: {
      getPermissionsAsync: async (...[, media]) => {
        checkMedia(media);

        return photos.get();
      },
      requestPermissionsAsync: async (...[, media]) => {
        checkMedia(media);

        return photos.request();
      },
      // Expo asks for photos and videos when nobody says what is wanted.
      presentPermissionsPicker: async (media = ["photo", "video"]) => {
        checkMedia(media);
        opened.push("photos");
      },
    },
    contacts: {
      getPermissionsAsync: contacts.get,
      requestPermissionsAsync: contacts.request,
      Contact: {
        presentAccessPicker: async () => {
          opened.push("contacts");
        },
      },
    },
    calendar: {
      getCalendarPermissions: calendar.get,
      requestCalendarPermissions: calendar.request,
    },
    reminders: {
      getRemindersPermissions: reminders.get,
      requestRemindersPermissions: reminders.request,
    },
    motion: {
      getPermissionsAsync: motion.get,
      requestPermissionsAsync: motion.request,
    },
    tracking: {
      getTrackingPermissionsAsync: tracking.get,
      // Apple opens no prompt for an app that is not in front, and does not say so.
      requestTrackingPermissionsAsync: async () => {
        if (!isInFront()) {
          return tracking.get();
        }

        return tracking.request();
      },
    },
  };

  return {
    sdk,
    answers,
    broken,
    manifest,
    wanted,
    phone,
    person,
    prompts,
    opened,
    listeners,
    platform: IPHONE,
    linking: {
      openSettings: async () => {
        opened.push("settings");
      },
    },
    appState,
    /** The app goes to the background, or comes back from it. */
    turn: (state: "active" | "background" | "inactive") => {
      appState.currentState = state;

      for (const listener of [...listeners]) {
        listener(state);
      }
    },
  };
};
