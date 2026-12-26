import type { Platform } from "src/types/mock/Platform";

/**
 * Every platform of the mock, so that one test runs on all of them.
 *
 * @example
 * ```ts
 * test.each(platforms)("the camera on %s", (platform) => {});
 * ```
 */
export const platforms: Platform[] = ["ios", "android", "chrome", "safari"];
