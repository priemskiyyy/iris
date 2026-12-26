import type { IrisErrorOptions } from "src/types/IrisErrorOptions";

/**
 * An error Iris created, with a `code` to branch on.
 *
 * @example
 * ```ts
 * try {
 *   await iris.permission("camera").ensure();
 * } catch (error) {
 *   if (error instanceof IrisError && error.code === "NO_ANSWER") {
 *     return showTryAgain();
 *   }
 *
 *   throw error;
 * }
 * ```
 */
export class IrisError extends Error {
  override name = "IrisError";
  code;

  constructor({ code, message, cause }: IrisErrorOptions) {
    // `{ cause: undefined }` would still give the error a cause.
    super(message, cause === undefined ? undefined : { cause });

    this.code = code;
  }
}
