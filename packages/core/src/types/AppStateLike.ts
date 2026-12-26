/**
 * The part of React Native's `AppState` that adapters use, so Iris imports
 * nothing from it.
 *
 * @example
 * ```ts
 * import { AppState } from "react-native";
 *
 * const appState: AppStateLike = AppState;
 * ```
 */
export type AppStateLike = {
  currentState: string | null | undefined;
  addEventListener: (
    type: "change",
    listener: (state: string) => void,
  ) => { remove: () => void };
};
