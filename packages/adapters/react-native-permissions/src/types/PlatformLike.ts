/**
 * The part of React Native's `Platform` that the adapter uses. It needs the
 * version, because an older Android does not know every permission. Only iOS
 * and Android have an adapter, so any other `OS` throws when it is built.
 *
 * @example
 * ```ts
 * import { Platform } from "react-native";
 *
 * const platform: PlatformLike = Platform;
 * ```
 */
export type PlatformLike =
  | { OS: "ios" | "macos" | "web"; Version: string }
  | { OS: "android" | "windows"; Version: number };
