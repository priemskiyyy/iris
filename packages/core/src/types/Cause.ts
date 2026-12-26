/**
 * Why Iris should look again. `returned`: the person was away. `changed`: the
 * platform itself says that something is different, so a block may be over.
 *
 * @example
 * ```ts
 * const cause: Cause = "returned";
 * ```
 */
export type Cause = "returned" | "changed";
