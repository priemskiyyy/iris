import type { Kind } from "@priemskiyyy/iris";

/** What `setup_permissions` of react-native-permissions calls each kind. */
export const podNames: Record<Kind, string[]> = {
  camera: ["Camera"],
  microphone: ["Microphone"],
  location: ["LocationWhenInUse", "LocationAccuracy"],
  backgroundLocation: ["LocationAlways"],
  photos: ["PhotoLibrary"],
  savePhotos: ["PhotoLibraryAddOnly"],
  contacts: ["Contacts"],
  calendar: ["Calendars"],
  reminders: ["Reminders"],
  motion: ["Motion"],
  speech: ["SpeechRecognition"],
  bluetooth: ["Bluetooth"],
  tracking: ["AppTrackingTransparency"],
  faceId: ["FaceID"],
};
