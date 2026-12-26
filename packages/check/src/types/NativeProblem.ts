/**
 * One line that a native project lacks, for one permission of the app.
 *
 * @example
 * ```ts
 * const problem: NativeProblem = {
 *   kind: "camera",
 *   file: "ios/Tickets/Info.plist",
 *   missing: "NSCameraUsageDescription",
 *   because: "iOS ends the app at the first prompt without it.",
 * };
 * ```
 */
export type NativeProblem = {
  kind: string;
  file: string;
  missing: string;
  because: string;
};
