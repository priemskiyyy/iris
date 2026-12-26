import type { Permission } from "@priemskiyyy/iris";

/** What a state means for whoever builds the screen. */
export const meanings: Record<Permission["status"], string> = {
  unknown: "The platform has not answered yet.",
  askable: "Asking may open a prompt.",
  asking: "A prompt is open, or waits for its turn.",
  granted: "The app may use it.",
  limited: "The app may use a part of it.",
  blocked:
    "The platform says that no prompt opens any more. The settings of the phone or of the browser can change that.",
  unavailable:
    "This device does not have it, or this app may not ask for it. A page without https may ask for nothing.",
};
