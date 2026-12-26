import type { ExpoModules } from "src/types/ExpoModules";

/**
 * The kinds that Expo has a module for.
 *
 * @example
 * ```ts
 * const kind: ExpoKind = "camera";
 * ```
 */
export type ExpoKind = keyof ExpoModules;
