import type { AppStateLike } from "@priemskiyyy/iris";
import type { Reader } from "src/types/internal/Reader";
import type { Sources } from "src/types/internal/Sources";
import type { Status } from "src/types/internal/Status";
import type { PermissionName } from "src/types/PermissionName";
import type { ReactNativePermissions } from "src/types/ReactNativePermissions";
import { createPartialSource } from "src/utils/createPartialSource";
import { createReader } from "src/utils/createReader";
import { createSource } from "src/utils/createSource";
import { isExact } from "src/utils/isExact";
import { waitUntilActive } from "src/utils/waitUntilActive";

export const createIosSources = (
  sdk: ReactNativePermissions,
  appState: AppStateLike,
): Sources => {
  const createIosReader = (name: PermissionName) =>
    createReader(sdk, { rule: "all", names: [name] });

  const create = (name: PermissionName) =>
    createSource(createIosReader(name), "platform");

  const location = createIosReader("ios.permission.LOCATION_WHEN_IN_USE");

  /** The SDK says "granted" for an approximate location too. */
  const addAccuracy = async (status: Status): Promise<Status> => {
    if (status === "granted" && !(await isExact(sdk))) {
      return "limited";
    }

    return status;
  };

  const accurate: Reader = {
    read: async () => addAccuracy(await location.read()),
    ask: async () => addAccuracy(await location.ask()),
  };

  const bluetooth = createIosReader("ios.permission.BLUETOOTH");
  const faceId = createIosReader("ios.permission.FACE_ID");
  const backgroundLocation = create("ios.permission.LOCATION_ALWAYS");

  return {
    camera: create("ios.permission.CAMERA"),
    microphone: create("ios.permission.MICROPHONE"),
    location: createPartialSource(
      // The prompt of an iPhone for the exact place is only for a while. In Settings it lasts.
      { ...accurate, change: () => sdk.openSettings() },
      "platform",
    ),
    backgroundLocation: {
      ask: backgroundLocation.ask,
      // The SDK calls it a block once it has asked, also when Apple opened no prompt, as after "Allow Once".
      read: async () => {
        const answer = await backgroundLocation.read();

        if (answer.status !== "blocked") {
          return answer;
        }

        return { status: "blocked", proof: "none" };
      },
    },
    photos: createPartialSource(
      {
        ...createIosReader("ios.permission.PHOTO_LIBRARY"),
        change: () => sdk.openPhotoPicker(),
      },
      "platform",
    ),
    savePhotos: create("ios.permission.PHOTO_LIBRARY_ADD_ONLY"),
    contacts: createPartialSource(
      {
        ...createIosReader("ios.permission.CONTACTS"),
        change: () => sdk.openContactPicker(),
      },
      "platform",
    ),
    calendar: create("ios.permission.CALENDARS"),
    reminders: create("ios.permission.REMINDERS"),
    motion: create("ios.permission.MOTION"),
    speech: create("ios.permission.SPEECH_RECOGNITION"),
    bluetooth: createSource(
      {
        read: bluetooth.read,
        // The request says "unavailable" while Bluetooth is switched off, also after a yes.
        ask: async () => {
          await bluetooth.ask();

          return bluetooth.read();
        },
      },
      "platform",
    ),
    tracking: create("ios.permission.APP_TRACKING_TRANSPARENCY"),
    faceId: createSource(
      {
        read: faceId.read,
        // The SDK takes the next return to the app for a yes, and a prompt that is closing ends with one.
        ask: async () => {
          await waitUntilActive(appState);

          return faceId.ask();
        },
      },
      "platform",
    ),
  };
};
