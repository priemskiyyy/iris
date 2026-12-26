/**
 * What went wrong, for an error Iris created. A no is a state, never an
 * error, and what an SDK throws while it asks comes as it was thrown.
 *
 * - `INVALID_CONFIGURATION`: something that cannot work, such as a permission
 *   that was never declared or a hook outside its provider.
 * - `NO_ANSWER`: `ensure()` could not find out, because the platform said
 *   nothing. If the SDK threw when it was read, that is the `cause`.
 * - `INVALID_ANSWER`: an adapter asked for several and left one of them out.
 *
 * @example
 * ```ts
 * const code: IrisErrorCode = "NO_ANSWER";
 * ```
 */
export type IrisErrorCode =
  "INVALID_CONFIGURATION" | "NO_ANSWER" | "INVALID_ANSWER";
