import type { Permission } from "src/types/Permission";

/**
 * Why a permission says what it says, for logs, tools and coding agents.
 *
 * @example
 * ```ts
 * const event: DiagnosticEvent = {
 *   at: 1767225600000,
 *   kind: "camera",
 *   status: "blocked",
 *   because: "kept: the platform did not look",
 * };
 * ```
 */
export type DiagnosticEvent = {
  /** Milliseconds, from the `now` of the Iris. */
  at: number;
  kind: string;
  status: Permission["status"];
  because:
    | "read"
    | "read failed"
    | "returned"
    | "changed"
    | "asked"
    | "prompt opened"
    | "prompt failed"
    | "looked before asking"
    | "kept: the platform did not look";
};
