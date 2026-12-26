import type { DeclaredKind } from "src/types/DeclaredKind";

/** Who may ask for these on Google Play. */
export const playRules: Record<DeclaredKind, string> = {
  photos:
    "Only an app that needs the whole library may read it. Everybody else takes the photo picker.",
  backgroundLocation:
    "Only an app whose main feature needs the location in the background may read it there, and Google can hold back a release until it agrees.",
};
