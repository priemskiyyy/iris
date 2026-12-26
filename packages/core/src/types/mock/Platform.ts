/**
 * The platforms that the mock behaves like. iOS asks once and Android twice,
 * and Android and Safari hide a block until they are asked.
 *
 * @example
 * ```ts
 * const platform: Platform = "safari";
 * ```
 */
export type Platform = "ios" | "android" | "chrome" | "safari";
