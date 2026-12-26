import type { Platform } from "src/types/mock/Platform";
import type { Truth } from "src/types/mock/Truth";

/**
 * What is true on the phone of a test before anybody asks.
 *
 * @example
 * ```ts
 * const options: MockOptions<"camera"> = {
 *   permissions: { camera: "askable" },
 *   platform: "android",
 * };
 * ```
 */
export type MockOptions<TKind extends string> = {
  permissions: { [K in TKind]: Truth<K> };
  /** `ios` by default. */
  platform?: Platform;
};
