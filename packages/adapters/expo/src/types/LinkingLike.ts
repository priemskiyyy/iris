/**
 * The part of React Native's `Linking` that opens the Settings of the app.
 *
 * @example
 * ```ts
 * import { Linking } from "react-native";
 *
 * const linking: LinkingLike = Linking;
 * ```
 */
export type LinkingLike = { openSettings: () => Promise<void> };
