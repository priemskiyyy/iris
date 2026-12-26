import type { DiagnosticEvent } from "@priemskiyyy/iris";

/** Why Iris said something, in a sentence. */
export const reasons: Record<DiagnosticEvent["because"], string> = {
  read: "Iris looked at the platform, at the start or after a prompt that failed.",
  "read failed":
    "The SDK threw when it was read, or said a word that Iris does not know. ensure() fails with that error as its cause.",
  returned:
    "Iris looked again: somebody came back to the app, called refresh() or used the simulator.",
  changed: "The platform reported a change.",
  asked: "What the platform said when somebody asked.",
  "prompt opened": "Somebody asked. The prompt is open, or waits for its turn.",
  "prompt failed": "The prompt failed, so this is what it was before.",
  "looked before asking": "ensure() looked again before it asked.",
  "kept: the platform did not look":
    "The platform says askable, as it also does without a look. So the block was kept.",
};
