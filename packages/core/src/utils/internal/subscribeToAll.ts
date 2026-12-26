import type { Observable } from "src/types/Observable";

type SubscribeOptions = {
  /** What they say together. It has to give the same value while nothing changed. */
  get: () => unknown;
  notify: () => void;
};

/** Tells only when what several of them say together is something new. */
export const subscribeToAll = (
  sources: Observable<unknown>[],
  { get, notify }: SubscribeOptions,
) => {
  let last = get();

  const stops = sources.map((source) =>
    source.subscribe(() => {
      const next = get();

      if (next === last) {
        return;
      }

      last = next;
      notify();
    }),
  );

  return () => {
    for (const stop of stops) {
      stop();
    }
  };
};
