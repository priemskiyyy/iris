import type { Source } from "@priemskiyyy/iris";
import type { ExpoKind } from "src/types/ExpoKind";
import type { ExpoModules } from "src/types/ExpoModules";
import type { Phone } from "src/types/internal/Phone";
import { askForMedia } from "src/utils/askForMedia";
import { askInFront } from "src/utils/askInFront";
import { createAccuracyChange } from "src/utils/createAccuracyChange";
import { createPartialSource } from "src/utils/createPartialSource";
import { createSource } from "src/utils/createSource";

type Creators = {
  [K in ExpoKind]: (module: ExpoModules[K], phone: Phone) => Source<K>;
};

/** Every module has two functions that say the same, under names of its own. Only this file knows them. */
const creators: Creators = {
  camera: (module, { appState, isAndroid }) =>
    createSource({
      appState,
      isAndroid,
      get: () => module.getCameraPermissionsAsync(),
      request: () => module.requestCameraPermissionsAsync(),
    }),
  microphone: (module, { appState, isAndroid }) =>
    createSource({
      appState,
      isAndroid,
      get: () => module.getRecordingPermissionsAsync(),
      request: () => module.requestRecordingPermissionsAsync(),
    }),
  location: (module, phone) => {
    const request = () => module.requestForegroundPermissionsAsync();

    return createPartialSource({
      appState: phone.appState,
      isAndroid: phone.isAndroid,
      get: () => module.getForegroundPermissionsAsync(),
      request,
      change: createAccuracyChange(phone, request),
    });
  },
  backgroundLocation: (module, { appState, isAndroid }) =>
    createSource({
      appState,
      isAndroid,
      get: () => module.getBackgroundPermissionsAsync(),
      request: () =>
        askInFront(appState, () => module.requestBackgroundPermissionsAsync()),
    }),
  photos: (module, { appState, isAndroid }) =>
    createPartialSource({
      appState,
      isAndroid,
      get: () =>
        askForMedia((media) => module.getPermissionsAsync(false, media)),
      request: () =>
        askForMedia((media) => module.requestPermissionsAsync(false, media)),
      change: () =>
        askForMedia((media) => module.presentPermissionsPicker(media)),
    }),
  contacts: (module, { appState, isAndroid }) =>
    createPartialSource({
      appState,
      isAndroid,
      get: () => module.getPermissionsAsync(),
      request: () => module.requestPermissionsAsync(),
      change: () => module.Contact.presentAccessPicker(),
    }),
  calendar: (module, { appState, isAndroid }) =>
    createSource({
      appState,
      isAndroid,
      get: () => module.getCalendarPermissions(),
      request: () => module.requestCalendarPermissions(),
    }),
  reminders: (module, { appState, isAndroid }) =>
    createSource({
      appState,
      isAndroid,
      get: () => module.getRemindersPermissions(),
      request: () => module.requestRemindersPermissions(),
    }),
  motion: (module, { appState, isAndroid }) =>
    createSource({
      appState,
      isAndroid,
      get: () => module.getPermissionsAsync(),
      request: () => module.requestPermissionsAsync(),
    }),
  tracking: (module, { appState, isAndroid }) =>
    createSource({
      appState,
      isAndroid,
      get: () => module.getTrackingPermissionsAsync(),
      request: () =>
        askInFront(appState, () => module.requestTrackingPermissionsAsync()),
    }),
};

const isExpoKind = (kind: string): kind is ExpoKind =>
  Object.keys(creators).includes(kind);

/** A source for every module that is there, and none for the others. */
export const createSources = (sdk: Partial<ExpoModules>, phone: Phone) => {
  const create = <TKind extends ExpoKind>(
    kind: TKind,
    module: ExpoModules[TKind],
  ) => creators[kind](module, phone);

  const sources: { [kind: string]: Source } = {};

  for (const kind of Object.keys(sdk)) {
    if (!isExpoKind(kind)) {
      continue;
    }

    const module = sdk[kind];

    if (module !== undefined) {
      sources[kind] = create(kind, module);
    }
  }

  return sources;
};
