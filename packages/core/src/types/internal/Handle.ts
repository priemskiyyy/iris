import type { Observable } from "src/types/Observable";
import type { Settled } from "src/types/Settled";

export type Handle<TState extends { status: string }> = Observable<TState> & {
  /**
   * Looks again, asks where asking can help, and says what came of it. It
   * throws only when the platform says nothing or the prompt breaks.
   */
  ensure: () => Promise<Settled<TState>>;
};
