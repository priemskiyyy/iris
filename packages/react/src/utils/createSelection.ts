import type { Observable } from "@priemskiyyy/iris";
import type { Shown } from "src/types/internal/Shown";

type SelectionOptions<TState, TSelected> = {
  source: Observable<TState>;
  selector: (state: TState) => TSelected;
  isEqual: (previous: TSelected, next: TSelected) => boolean;
  /** What the component shows now, which an earlier selection may have made. */
  shown: { current: Shown<TState, TSelected> | null };
};

/**
 * Selects once per state. A selection that is equal to the last one keeps its
 * reference, so React sees no change.
 */
export const createSelection = <TState, TSelected>({
  source,
  selector,
  isEqual,
  shown,
}: SelectionOptions<TState, TSelected>) => {
  let last: { state: TState; selected: TSelected } | null = null;

  const getPrevious = () => {
    if (last !== null) {
      return last;
    }

    // An equal state of another permission has buttons of its own.
    if (shown.current?.source !== source) {
      return null;
    }

    return shown.current;
  };

  return (state: TState) => {
    if (last !== null && Object.is(last.state, state)) {
      return last.selected;
    }

    const previous = getPrevious();
    const selected = selector(state);

    if (previous !== null && isEqual(previous.selected, selected)) {
      last = { state, selected: previous.selected };
    } else {
      last = { state, selected };
    }

    return last.selected;
  };
};
