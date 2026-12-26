import type { Adapter } from "src/types/Adapter";
import type { Source } from "src/types/Source";

/**
 * Adds kinds that Iris does not know, such as health data, or takes a known
 * one from somewhere else.
 *
 * @example
 * ```ts
 * const adapter = custom(browser(), {
 *   health: {
 *     read: async () => ({ status: "granted" }),
 *     ask: async () => ({ status: "granted" }),
 *   },
 * });
 * ```
 */
export function custom<
  TKind extends string,
  TNative,
  const TExtra extends string,
>(
  adapter: Adapter<TKind, TNative>,
  extra: { [K in TExtra]: Source<K> },
): Adapter<TKind | TExtra, TNative>;

export function custom(
  adapter: Adapter,
  extra: { [kind: string]: Source },
): Adapter {
  const { name, native, settings, queue = "iris" } = adapter;

  // An adapter may be a class, and spreading one loses its methods.
  const mixed: Adapter = {
    name,
    native,
    settings,
    queue,
    sources: { ...adapter.sources, ...extra },
    watch: (look) => adapter.watch(look),
  };

  if (adapter.together === undefined) {
    return mixed;
  }

  return {
    ...mixed,
    together: (wanted) =>
      adapter.together?.(
        wanted.filter((kind) => !Object.keys(extra).includes(kind)),
      ),
  };
}
