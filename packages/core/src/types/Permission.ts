import type { OnlyPartial } from "src/types/internal/OnlyPartial";
import type { Settings } from "src/types/Settings";

/**
 * What is true about one permission, and only what can be done about it: `ask`
 * exists in `askable`, `change` in `limited`, `settings` in `blocked`.
 *
 * @example
 * ```ts
 * const camera: Permission<"camera"> = iris.permission("camera").get();
 *
 * if (camera.status === "askable") {
 *   await camera.ask();
 * }
 * ```
 */
export type Permission<TKind extends string = string> =
  | { status: "unknown" }
  | { status: "askable"; ask: () => Promise<Permission<TKind>> }
  | { status: "asking" }
  | { status: "granted" }
  | OnlyPartial<
      TKind,
      { status: "limited"; change: () => Promise<Permission<TKind>> }
    >
  | { status: "blocked"; settings: Settings }
  | { status: "unavailable" };
