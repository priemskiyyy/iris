import type { Adapter, Kind } from "@priemskiyyy/iris";
import type { NativeOptions } from "src/types/NativeOptions";
import type { ReactNativePermissions } from "src/types/ReactNativePermissions";
import { createSources } from "src/utils/createSources";
import { watchAppState } from "src/utils/watchAppState";

/**
 * The adapter for react-native-permissions: one SDK for all fourteen kinds. On
 * Android the SDK cannot know a block before it asks, so an "askable" says
 * that it has no proof.
 *
 * @example
 * ```ts
 * const adapter = native({
 *   sdk: Permissions,
 *   platform: Platform,
 *   appState: AppState,
 * });
 * ```
 */
export const native = <TSdk extends ReactNativePermissions>({
  sdk,
  platform,
  appState,
}: NativeOptions<TSdk>): Adapter<Kind, TSdk> => ({
  name: "react-native-permissions",
  native: sdk,
  sources: createSources(sdk, { platform, appState }),
  settings: { kind: "open", open: () => sdk.openSettings() },
  watch: watchAppState(appState),
});
