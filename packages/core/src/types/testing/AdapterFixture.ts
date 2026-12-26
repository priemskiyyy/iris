import type { Adapter } from "src/types/Adapter";

/**
 * A new adapter over a fake SDK, and a person who allows everything. Nobody
 * was asked for anything yet.
 *
 * @example
 * ```ts
 * const fixture: AdapterFixture = {
 *   adapter: mine(sdk),
 *   prompts: () => sdk.prompts.length,
 *   listeners: () => sdk.listeners.size,
 *   comeBack: () => sdk.emit("active"),
 * };
 * ```
 */
export type AdapterFixture = {
  adapter: Adapter;
  /** How many prompts the person has seen so far. */
  prompts: () => number;
  /** How many listeners the adapter has at the SDK now. */
  listeners: () => number;
  /** The person leaves the app and comes back. */
  comeBack: () => void;
};
