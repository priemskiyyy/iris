/**
 * Where an Iris is: made, reading for the first time, ready, or disposed.
 *
 * @example
 * ```ts
 * const isReady = iris.status.get().state === "ready";
 * ```
 */
export type IrisStatus = {
  state: "idle" | "loading" | "ready" | "disposed";
};
