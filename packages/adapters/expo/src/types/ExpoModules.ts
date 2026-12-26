import type { ExpoResponse } from "src/types/ExpoResponse";
import type { Media } from "src/types/internal/Media";

type Ask = () => Promise<ExpoResponse>;

/** Without a list Expo also asks for music, and a no to that is a no to everything. */
type AskForMedia = (
  writeOnly?: boolean,
  media?: Media[],
) => Promise<ExpoResponse>;

/**
 * The part of each Expo module that the adapter uses. Pass the modules as they
 * are: an Expo that renames a function breaks the build and not the app.
 *
 * @example
 * ```ts
 * import { Camera } from "expo-camera";
 * import * as MediaLibrary from "expo-media-library";
 *
 * const sdk = { camera: Camera, photos: MediaLibrary };
 * ```
 */
export type ExpoModules = {
  camera: {
    getCameraPermissionsAsync: Ask;
    requestCameraPermissionsAsync: Ask;
  };
  microphone: {
    getRecordingPermissionsAsync: Ask;
    requestRecordingPermissionsAsync: Ask;
  };
  location: {
    getForegroundPermissionsAsync: Ask;
    requestForegroundPermissionsAsync: Ask;
  };
  backgroundLocation: {
    getBackgroundPermissionsAsync: Ask;
    requestBackgroundPermissionsAsync: Ask;
  };
  photos: {
    getPermissionsAsync: AskForMedia;
    requestPermissionsAsync: AskForMedia;
    presentPermissionsPicker: (media?: Media[]) => Promise<unknown>;
  };
  contacts: {
    getPermissionsAsync: Ask;
    requestPermissionsAsync: Ask;
    Contact: { presentAccessPicker: () => Promise<unknown> };
  };
  calendar: {
    getCalendarPermissions: Ask;
    requestCalendarPermissions: Ask;
  };
  reminders: {
    getRemindersPermissions: Ask;
    requestRemindersPermissions: Ask;
  };
  motion: {
    getPermissionsAsync: Ask;
    requestPermissionsAsync: Ask;
  };
  tracking: {
    getTrackingPermissionsAsync: Ask;
    requestTrackingPermissionsAsync: Ask;
  };
};
