// Typechecked, never run: the real modules of Expo SDK 58 go in as they are, and those of 57 with `tsconfig.expo-57.json`.
import * as Audio from "expo-audio";
import * as Calendar from "expo-calendar";
import * as CameraModule from "expo-camera";
import * as Contacts from "expo-contacts";
import * as Location from "expo-location";
import * as MediaLibrary from "expo-media-library";
import { DeviceMotion, Pedometer } from "expo-sensors";
import * as Tracking from "expo-tracking-transparency";
import { AppState, Linking, Platform } from "react-native";
import { expectTypeOf } from "vitest";
import { Iris, permission } from "@priemskiyyy/iris";
import { expo } from "src/expo";
import type { ExpoKind } from "src/types/ExpoKind";

const { Camera } = CameraModule;
const phone = { linking: Linking, appState: AppState, platform: Platform };
const camera = permission({ reason: "Scan tickets at the door" });
const photos = permission({ reason: "Show your gallery" });

const sdk = {
  camera: Camera,
  microphone: Audio,
  location: Location,
  backgroundLocation: Location,
  photos: MediaLibrary,
  contacts: Contacts,
  calendar: Calendar,
  reminders: Calendar,
  motion: Pedometer,
  tracking: Tracking,
};

// All ten, so an Expo that renames a function breaks this file and not an app.
expectTypeOf<keyof typeof sdk>().toEqualTypeOf<ExpoKind>();

const everything = expo({ sdk, ...phone });

expectTypeOf(everything.native.camera).toEqualTypeOf<typeof Camera>();

expo({ sdk: { motion: DeviceMotion }, ...phone });

const iris = new Iris({
  permissions: { camera, photos },
  adapter: expo({ sdk: { camera: Camera, photos: MediaLibrary }, ...phone }),
});

// The module keeps its own type, also for what Iris does not use.
expectTypeOf(iris.native.photos.Album).toEqualTypeOf<
  typeof MediaLibrary.Album
>();

new Iris({
  permissions: { camera, photos },
  // @ts-expect-error photos are declared, and this adapter was given none
  adapter: expo({ sdk: { camera: Camera }, ...phone }),
});

declare const onlySome: { camera?: typeof Camera; photos: typeof MediaLibrary };

new Iris({
  permissions: { camera, photos },
  // @ts-expect-error nobody knows whether the module for the camera is there
  adapter: expo({ sdk: onlySome, ...phone }),
});

// @ts-expect-error a typo in the name of a kind would silently do nothing
expo({ sdk: { camera: Camera, foto: MediaLibrary }, ...phone });

// @ts-expect-error Expo has no module for bluetooth
expo({ sdk: { bluetooth: Location }, ...phone });

// @ts-expect-error the namespace of expo-camera has no such functions, its Camera has
expo({ sdk: { camera: CameraModule }, ...phone });

// @ts-expect-error the wrong module
expo({ sdk: { contacts: Calendar }, ...phone });

// @ts-expect-error somebody has to open Settings
expo({ sdk: { camera: Camera }, appState: AppState, platform: Platform });

// @ts-expect-error somebody has to say when the person comes back
expo({ sdk: { camera: Camera }, linking: Linking, platform: Platform });

// @ts-expect-error without it Iris would take a prompt that somebody closed on Android for a block
expo({ sdk: { camera: Camera }, linking: Linking, appState: AppState });
