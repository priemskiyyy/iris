import type { Observable } from "@priemskiyyy/iris";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import type { Shown } from "src/types/internal/Shown";
import { createSelection } from "src/utils/createSelection";

type UseSelectionOptions<TState, TSelected> = {
  /** What a server says, and the render that hydrates its page. Neither knows the device. */
  server: TState;
  selector: (state: TState) => TSelected;
  isEqual: (previous: TSelected, next: TSelected) => boolean;
};

/** Reads a part of an observable, and renders again only when that part changes. */
export const useSelection = <TState, TSelected>(
  source: Observable<TState>,
  { server, selector, isEqual }: UseSelectionOptions<TState, TSelected>,
) => {
  // A selector that is written in the component is a new one on every render, and must not forget what was shown.
  const shown = useRef<Shown<TState, TSelected> | null>(null);

  // One selection for the server and the device, so that a page that wakes up knows what the server showed.
  const select = useMemo(
    () => createSelection({ source, selector, isEqual, shown }),
    [source, selector, isEqual],
  );

  const selected = useSyncExternalStore(
    source.subscribe,
    () => select(source.get()),
    () => select(server),
  );

  useEffect(() => {
    shown.current = { source, selected };
  }, [source, selected]);

  return selected;
};
