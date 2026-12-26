import type { Adapter, AppStateLike } from "@priemskiyyy/iris";
import type { ExpoKind } from "src/types/ExpoKind";
import type { ExpoModules } from "src/types/ExpoModules";
import type { ExpoOptions } from "src/types/ExpoOptions";
import type { LinkingLike } from "src/types/LinkingLike";
import type { PlatformLike } from "src/types/PlatformLike";
import { createSources } from "src/utils/createSources";
import { isAndroidPhone } from "src/utils/isAndroidPhone";
import { watchAppState } from "src/utils/watchAppState";

// A module that may be missing promises nothing.
type Present<TModules> = {
  [K in keyof TModules]-?: undefined extends TModules[K] ? never : K;
}[keyof TModules];

type AnyOptions = {
  sdk: Partial<ExpoModules>;
  linking: LinkingLike;
  appState: AppStateLike;
  platform: PlatformLike;
};

/**
 * The adapter for an app that uses the Expo modules anyway. It has the kinds
 * that you pass a module for, and imports none of them itself.
 *
 * @example
 * ```ts
 * const adapter = expo({
 *   sdk: { camera: Camera, photos: MediaLibrary },
 *   linking: Linking,
 *   appState: AppState,
 *   platform: Platform,
 * });
 * ```
 */
export function expo<TModules extends Partial<ExpoModules>>(
  options: ExpoOptions<TModules>,
): Adapter<Present<TModules> & ExpoKind, TModules>;

export function expo({
  sdk,
  linking,
  appState,
  platform,
}: AnyOptions): Adapter {
  return {
    name: "expo",
    native: sdk,
    sources: createSources(sdk, {
      linking,
      appState,
      isAndroid: isAndroidPhone(platform),
    }),
    settings: { kind: "open", open: () => linking.openSettings() },
    watch: watchAppState(appState),
  };
}
