import type { IrisErrorCode } from "src/types/IrisErrorCode";

/**
 * How an `IrisError` is made. `message` says what is wrong and what to do, and
 * `cause` is what an SDK threw, if that is where it began.
 *
 * @example
 * ```ts
 * const options: IrisErrorOptions = {
 *   code: "INVALID_CONFIGURATION",
 *   message: '"camera" is not declared.',
 * };
 * ```
 */
export type IrisErrorOptions = {
  code: IrisErrorCode;
  message: string;
  cause?: unknown;
};
