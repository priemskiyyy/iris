import type { Browser } from "src/types/Browser";
import type { MediaKind } from "src/types/internal/MediaKind";

type MediaDevices = NonNullable<Browser["navigator"]["mediaDevices"]>;

type Outcome = "allowed" | "refused" | "missing";

const OUTCOMES = new Map<string, Outcome>([
  ["NotAllowedError", "refused"],
  ["NotFoundError", "missing"],
  // Another app uses it. A browser finds that out only once the person has allowed it.
  ["NotReadableError", "allowed"],
  ["AbortError", "allowed"],
]);

/** Opens the devices and closes them at once, because the web has no other way to ask. */
export const openMedia = async (
  mediaDevices: MediaDevices,
  kinds: MediaKind[],
): Promise<Outcome> => {
  try {
    const stream = await mediaDevices.getUserMedia({
      video: kinds.includes("camera"),
      audio: kinds.includes("microphone"),
    });

    for (const track of stream.getTracks()) {
      track.stop();
    }

    return "allowed";
  } catch (error) {
    if (!(error instanceof Error)) {
      throw error;
    }

    const outcome = OUTCOMES.get(error.name);

    if (outcome === undefined) {
      throw error;
    }

    return outcome;
  }
};
