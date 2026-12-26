import type { Status } from "src/types/internal/Status";
import type { Statuses } from "src/types/internal/Statuses";
import type { PermissionName } from "src/types/PermissionName";
import type { PlatformLike } from "src/types/PlatformLike";
import type { ReactNativePermissions } from "src/types/ReactNativePermissions";
import { assertUnreachable } from "src/utils/common/assertUnreachable";

type Answered = "allow" | "allow a part" | "refuse";

/** Only Android has a prompt that can be closed without an answer, with "back". */
type Reply = Answered | "close";

type FakeOptions = {
  platform: PlatformLike;
  statuses?: Statuses;
  accuracy?: "full" | "reduced";
  /** What the person says to every prompt. */
  reply?: Reply;
};

const createError = (code: string) =>
  Object.assign(new Error(`The SDK says ${code}.`), { code });

/** Copied from RNPermissionsModuleImpl.kt of react-native-permissions 5.7.1. */
const MINIMUM_VERSIONS = new Map<PermissionName, number>([
  ["android.permission.ACCESS_BACKGROUND_LOCATION", 29],
  ["android.permission.ACTIVITY_RECOGNITION", 29],
  ["android.permission.BLUETOOTH_CONNECT", 31],
  ["android.permission.BLUETOOTH_SCAN", 31],
  ["android.permission.READ_MEDIA_IMAGES", 33],
  ["android.permission.READ_MEDIA_VIDEO", 33],
  ["android.permission.READ_MEDIA_VISUAL_USER_SELECTED", 34],
]);

/** What Android 12 and 14 grant to somebody who allows only a part. */
const PARTS: PermissionName[] = [
  "android.permission.ACCESS_COARSE_LOCATION",
  "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
];

const PICKED: PermissionName[] = [
  "ios.permission.PHOTO_LIBRARY",
  "ios.permission.CONTACTS",
];

/** The SDK on a phone, with the person who holds it. It does what the source of the SDK does. */
export const createFakePhone = ({
  platform,
  statuses = {},
  accuracy = "full",
  reply = "allow",
}: FakeOptions) => {
  const known = new Map<string, Status>(Object.entries(statuses));
  const refusals = new Map<string, number>();
  const listeners = new Set<(state: string) => void>();
  const prompts: PermissionName[][] = [];
  const opened: string[] = [];
  const person = { reply, accuracy };

  const unnamed: PermissionName[] = [];

  const phone = {
    /** What the manifest does not name. Android refuses it without a prompt. */
    unnamed,
    /** Whether the Podfile names the handler for the accuracy. */
    hasAccuracy: true,
    isBluetoothOn: true,
    /** Android keeps one place for the answer to a prompt, and a prompt of somebody else took it. */
    losesAnswers: false,
    /** The SDK takes the yes to the prompt of somebody else for its own. */
    hearsOthers: false,
  };

  const answerOnAndroid = async <TAnswer>(answer: TAnswer) => {
    if (phone.losesAnswers) {
      return new Promise<TAnswer>(() => {});
    }

    return answer;
  };

  const isMissing = (name: PermissionName) =>
    platform.OS === "android" &&
    platform.Version < (MINIMUM_VERSIONS.get(name) ?? 0);

  const look = (name: PermissionName): Status => {
    if (isMissing(name)) {
      return "unavailable";
    }

    const status = known.get(name) ?? "denied";

    // Android admits a block only as the answer to a prompt.
    if (platform.OS === "android" && status === "blocked") {
      return "denied";
    }

    return status;
  };

  const refuse = (name: PermissionName): Status => {
    const count = (refusals.get(name) ?? 0) + 1;

    refusals.set(name, count);

    if (platform.OS === "android" && count === 1) {
      return "denied";
    }

    return "blocked";
  };

  const allowPart = (name: PermissionName): Status => {
    if (PICKED.includes(name)) {
      return "limited";
    }

    // Whoever takes the approximate place first has not refused the exact one yet.
    if (
      name === "android.permission.ACCESS_FINE_LOCATION" &&
      known.get("android.permission.ACCESS_COARSE_LOCATION") !== "granted"
    ) {
      return "denied";
    }

    if (platform.OS === "android" && !PARTS.includes(name)) {
      return refuse(name);
    }

    return "granted";
  };

  const decide = (name: PermissionName, reply: Answered): Status => {
    if (reply === "refuse") {
      return refuse(name);
    }

    if (reply === "allow") {
      return "granted";
    }

    if (reply === "allow a part") {
      return allowPart(name);
    }

    return assertUnreachable(reply);
  };

  /** Android writes nothing down, and the SDK takes a refusal without a reason to explain for a block. */
  const close = (name: PermissionName): Status => {
    if (refusals.has(name)) {
      return "denied";
    }

    return "blocked";
  };

  const answer = (name: PermissionName): Status => {
    if (isMissing(name)) {
      return "unavailable";
    }

    return known.get(name) ?? "denied";
  };

  const prompt = (names: PermissionName[]) => {
    for (const name of names) {
      if (phone.unnamed.includes(name)) {
        known.set(name, "blocked");
      }
    }

    const open = names.filter(
      (name) => look(name) === "denied" && known.get(name) !== "blocked",
    );

    if (open.length > 0) {
      prompts.push(open);
    }

    const answers: Statuses = {};
    const { reply } = person;

    for (const name of names) {
      if (!open.includes(name)) {
        answers[name] = answer(name);

        continue;
      }

      if (reply === "close") {
        answers[name] = close(name);

        continue;
      }

      known.set(name, decide(name, reply));
      answers[name] = answer(name);
    }

    return answers;
  };

  const openPicker = async (name: PermissionName) => {
    if (platform.OS === "android") {
      throw new Error("The picker is not supported on Android.");
    }

    if (known.get(name) !== "limited") {
      throw new Error("The permission is not limited.");
    }

    opened.push(name);
  };

  const sdk: ReactNativePermissions = {
    check: async (name) => look(name),
    request: async (name) => {
      if (phone.hearsOthers) {
        return "granted";
      }

      const status = prompt([name])[name] ?? "unavailable";

      // Somebody can allow it and have it switched off. A check knows better.
      if (name === "ios.permission.BLUETOOTH" && !phone.isBluetoothOn) {
        return "unavailable";
      }

      return answerOnAndroid(status);
    },
    checkMultiple: async (names) =>
      Object.fromEntries(names.map((name) => [name, look(name)])),
    requestMultiple: async (names) => answerOnAndroid(prompt(names)),
    checkLocationAccuracy: async () => {
      if (platform.OS !== "ios") {
        throw new Error("checkLocationAccuracy is not supported on Android.");
      }

      if (!phone.hasAccuracy) {
        throw createError("location_accuracy_handler_not_set_up");
      }

      if (known.get("ios.permission.LOCATION_WHEN_IN_USE") !== "granted") {
        throw new Error("The location was not granted.");
      }

      return person.accuracy;
    },
    openSettings: async () => {
      opened.push("settings");
    },
    openPhotoPicker: () => openPicker("ios.permission.PHOTO_LIBRARY"),
    openContactPicker: () => openPicker("ios.permission.CONTACTS"),
  };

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

  return {
    sdk,
    phone,
    person,
    prompts,
    opened,
    listeners,
    platform,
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
