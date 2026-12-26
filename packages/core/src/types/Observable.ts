/**
 * A value with change notifications. `get` answers the same object until the
 * value changes, and `subscribe` never calls back at once.
 *
 * @example
 * ```ts
 * const stop = iris.status.subscribe(() => console.log(iris.status.get()));
 * ```
 */
export type Observable<TValue> = {
  get: () => TValue;
  subscribe: (listener: () => void) => () => void;
};
