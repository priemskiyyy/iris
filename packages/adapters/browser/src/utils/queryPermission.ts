import type { Browser } from "src/types/Browser";
import type { BrowserName } from "src/types/internal/BrowserName";
import type { PlainAnswer } from "src/types/internal/PlainAnswer";
import { findStatus } from "src/utils/findStatus";

const ANSWERS: Record<"granted" | "denied" | "prompt", PlainAnswer> = {
  granted: { status: "granted" },
  denied: { status: "blocked" },
  // Safari says this of a block too.
  prompt: { status: "askable", proof: "none" },
};

/** Says what the browser admits. One that says nothing can still be asked. */
export const queryPermission = async (
  navigator: Browser["navigator"],
  name: BrowserName,
) => {
  const status = await findStatus(navigator, name);

  return ANSWERS[status?.state ?? "prompt"];
};
