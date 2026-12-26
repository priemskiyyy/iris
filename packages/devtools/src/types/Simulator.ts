import type { Adapter, Observable } from "@priemskiyyy/iris";
import type { Simulation } from "src/types/Simulation";
import type { Status } from "src/types/Status";

/**
 * An adapter that somebody can overrule, one permission at a time.
 *
 * @example
 * ```ts
 * const simulator: Simulator<"camera"> = createSimulator(adapter);
 * ```
 */
export type Simulator<TKind extends string, TNative = unknown> = {
  /** Give this one to your Iris. */
  adapter: Adapter<TKind, TNative>;
  state: Observable<Simulation<TKind>>;
  /** From now on the permission is this. When the app is asking for it, this is the answer. */
  set: <TOne extends TKind>(kind: TOne, status: Status<TOne>) => void;
  /** The phone answers again. */
  release: (kind: TKind) => void;
};
