import type { PermissionName } from "src/types/PermissionName";

/** What a phone wants to see granted for one kind. */
export type Requirement =
  | { rule: "nothing" }
  | { rule: "impossible" }
  | { rule: "all"; names: PermissionName[] }
  /** The part is enough to begin with. */
  | {
      rule: "whole or part";
      whole: PermissionName;
      part: PermissionName;
      /** Asked for in the same prompt. An app that does not name it is not worse off. */
      also?: PermissionName;
    };
