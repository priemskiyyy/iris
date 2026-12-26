import type { Kind } from "src/types/Kind";

type NativeNames = { ios: string[]; android: string[] };

const names: Record<Kind, NativeNames> = {
  camera: { ios: ["NSCameraUsageDescription"], android: ["CAMERA"] },
  microphone: {
    ios: ["NSMicrophoneUsageDescription"],
    android: ["RECORD_AUDIO"],
  },
  location: {
    ios: ["NSLocationWhenInUseUsageDescription"],
    android: ["ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION"],
  },
  backgroundLocation: {
    ios: ["NSLocationAlwaysAndWhenInUseUsageDescription"],
    android: ["ACCESS_BACKGROUND_LOCATION"],
  },
  photos: {
    ios: ["NSPhotoLibraryUsageDescription"],
    android: ["READ_MEDIA_IMAGES", "READ_MEDIA_VISUAL_USER_SELECTED"],
  },
  savePhotos: { ios: ["NSPhotoLibraryAddUsageDescription"], android: [] },
  contacts: { ios: ["NSContactsUsageDescription"], android: ["READ_CONTACTS"] },
  calendar: {
    // Before iOS 17 an iPhone reads the second name.
    ios: [
      "NSCalendarsFullAccessUsageDescription",
      "NSCalendarsUsageDescription",
    ],
    android: ["READ_CALENDAR", "WRITE_CALENDAR"],
  },
  reminders: {
    ios: [
      "NSRemindersFullAccessUsageDescription",
      "NSRemindersUsageDescription",
    ],
    android: [],
  },
  motion: {
    ios: ["NSMotionUsageDescription"],
    android: ["ACTIVITY_RECOGNITION"],
  },
  // Android has no permission for speech. Whoever recognizes it listens to the microphone.
  speech: {
    ios: ["NSSpeechRecognitionUsageDescription"],
    android: ["RECORD_AUDIO"],
  },
  bluetooth: {
    ios: ["NSBluetoothAlwaysUsageDescription"],
    android: ["BLUETOOTH_SCAN", "BLUETOOTH_CONNECT"],
  },
  tracking: { ios: ["NSUserTrackingUsageDescription"], android: [] },
  faceId: { ios: ["NSFaceIDUsageDescription"], android: [] },
};

/** What the native projects have to name for each kind that Iris knows. */
export const NATIVE_NAMES = new Map<string, NativeNames>(Object.entries(names));
