import type { Observable } from "@priemskiyyy/iris";

/** What a component shows, and what it was selected from. */
export type Shown<TState, TSelected> = {
  source: Observable<TState>;
  selected: TSelected;
};
