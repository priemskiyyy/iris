import type { Status } from "src/types/Status";

/**
 * What a simulator does right now: which permissions it holds, and which of
 * them the app is asking for. Everything else is the phone.
 *
 * @example
 * ```ts
 * const simulation: Simulation<"camera"> = {
 *   held: { camera: "askable" },
 *   asked: ["camera"],
 * };
 * ```
 */
export type Simulation<TKind extends string = string> = {
  held: { [K in TKind]?: Status<K> };
  /** They wait for somebody to say what the person answers. */
  asked: TKind[];
};
