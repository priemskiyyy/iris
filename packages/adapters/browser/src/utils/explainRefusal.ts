import type { Browser } from "src/types/Browser";
import type { BrowserName } from "src/types/internal/BrowserName";
import type { PlainAnswer } from "src/types/internal/PlainAnswer";
import { queryPermission } from "src/utils/queryPermission";

/** Finds out whether the browser refused for good, or the person only closed the prompt. */
export const explainRefusal = async (
  navigator: Browser["navigator"],
  name: BrowserName,
): Promise<PlainAnswer> => {
  const answer = await queryPermission(navigator, name);

  // The browser allows it and refuses it all the same, so the system behind it said no.
  if (answer.status === "granted") {
    return { status: "blocked" };
  }

  return answer;
};
