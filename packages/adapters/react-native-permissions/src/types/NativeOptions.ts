import type { AppStateLike } from "@priemskiyyy/iris";
import type { PlatformLike } from "src/types/PlatformLike";
import type { ReactNativePermissions } from "src/types/ReactNativePermissions";

/**
 * The SDK, and the two parts of React Native that say which phone this is and
 * notice who comes back.
 *
 * @example
 * ```ts
 * const options: NativeOptions<typeof Permissions> = {
 *   sdk: Permissions,
 *   platform: Platform,
 *   appState: AppState,
 * };
 * ```
 */
export type NativeOptions<TSdk extends ReactNativePermissions> = {
  sdk: TSdk;
  platform: PlatformLike;
  appState: AppStateLike;
};
