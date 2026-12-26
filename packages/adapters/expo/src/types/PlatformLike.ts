/**
 * The part of `Platform` from React Native that the adapter reads. Only iOS and
 * Android have an adapter, so any other `OS` throws when it is built.
 *
 * @example
 * ```ts
 * import { Platform } from "react-native";
 *
 * const platform: PlatformLike = Platform;
 * ```
 */
export type PlatformLike = {
  OS: "android" | "ios" | "macos" | "web" | "windows";
};
