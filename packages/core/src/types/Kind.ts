/**
 * Every permission that Iris knows by name. `custom` adds kinds of your own,
 * and notifications belong to Chime.
 *
 * @example
 * ```ts
 * const kinds: Kind[] = ["camera", "microphone"];
 * ```
 */
export type Kind =
  | "camera"
  | "microphone"
  | "location"
  | "backgroundLocation"
  | "photos"
  | "savePhotos"
  | "contacts"
  | "calendar"
  | "reminders"
  | "motion"
  | "speech"
  | "bluetooth"
  | "tracking"
  | "faceId";
