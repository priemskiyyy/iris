import type { Browser } from "src/types/Browser";
import type { BrowserName } from "src/types/internal/BrowserName";

/** Whether the page may not have it, whatever the person says. The help next to the address leads nowhere then. */
export const isForbidden = (
  { document, isSecureContext }: Browser,
  name: BrowserName,
) =>
  isSecureContext === false ||
  document?.featurePolicy?.allowsFeature(name) === false;
