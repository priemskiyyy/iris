import type { AppStateLike } from "@priemskiyyy/iris";
import type { ExpoKind } from "src/types/ExpoKind";
import type { ExpoModules } from "src/types/ExpoModules";
import type { LinkingLike } from "src/types/LinkingLike";
import type { PlatformLike } from "src/types/PlatformLike";

// The compiler prints this sentence at a name that would silently do nothing, next to one that is right.
type Unknown<TModules> = {
  [
    K in Exclude<keyof TModules & string, ExpoKind>
  ]: `Expo has no module for "${K}". Add it with custom() from @priemskiyyy/iris.`;
};

/**
 * The Expo modules of the app, by the kind each one answers for, and the
 * parts of React Native that open Settings, notice who comes back and say
 * where the app runs.
 *
 * @example
 * ```ts
 * import { AppState, Linking, Platform } from "react-native";
 *
 * const options = {
 *   sdk: { camera: Camera },
 *   linking: Linking,
 *   appState: AppState,
 *   platform: Platform,
 * };
 * ```
 */
export type ExpoOptions<TModules extends Partial<ExpoModules>> = {
  sdk: TModules & Unknown<TModules>;
  linking: LinkingLike;
  appState: AppStateLike;
  /**
   * Expo calls two things a block on Android that are none: a first prompt that
   * somebody closed, and what was allowed again in Settings.
   */
  platform: PlatformLike;
};
