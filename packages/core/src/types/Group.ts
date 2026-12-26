import type { Settings } from "src/types/Settings";

/**
 * Several permissions that are only useful together, as one. `limited` counts
 * as granted here: whoever needs all of it looks at the permission itself.
 *
 * @example
 * ```ts
 * const call: Group<"camera" | "microphone"> = iris
 *   .group("camera", "microphone")
 *   .get();
 *
 * if (call.status === "blocked") {
 *   console.log(call.by[0]);
 * }
 * ```
 */
export type Group<TKind extends string = string> =
  | { status: "unknown" }
  | {
      status: "askable";
      missing: [TKind, ...TKind[]];
      ask: () => Promise<Group<TKind>>;
    }
  | { status: "asking" }
  | { status: "granted" }
  | { status: "blocked"; by: [TKind, ...TKind[]]; settings: Settings }
  | { status: "unavailable"; by: [TKind, ...TKind[]] };
