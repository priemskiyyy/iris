import type { Adapter, Cause } from "@priemskiyyy/iris";
import type { AnySource } from "src/types/internal/AnySource";
import type { Simulation } from "src/types/Simulation";
import type { Simulator } from "src/types/Simulator";
import type { Status } from "src/types/Status";
import { SimulatedSource } from "src/utils/internal/SimulatedSource";

/**
 * Puts a switch in front of the real adapter. Everything comes from the phone
 * until somebody picks a state for a permission, and then that one is
 * simulated until it is released.
 *
 * @example
 * ```ts
 * export const simulator = createSimulator(browser());
 * export const iris = new Iris({ permissions, adapter: simulator.adapter });
 *
 * simulator.set("camera", "blocked");
 * simulator.release("camera");
 * ```
 */
export function createSimulator<TKind extends string, TNative>(
  adapter: Adapter<TKind, TNative>,
): Simulator<TKind, TNative>;

export function createSimulator(adapter: Adapter): Simulator<string> {
  const { name, native, settings, queue = "iris" } = adapter;
  const listeners = new Set<() => void>();
  const looks = new Set<(cause: Cause) => void>();
  const simulated = new Map<string, SimulatedSource>();
  const sources: { [kind: string]: AnySource } = {};

  let simulation: Simulation = { held: {}, asked: [] };

  const publish = () => {
    const held: { [kind: string]: Status } = {};
    const asked: string[] = [];

    for (const [kind, source] of simulated) {
      if (source.held !== undefined) {
        held[kind] = source.held;
      }

      if (source.isAsked) {
        asked.push(kind);
      }
    }

    simulation = { held, asked };

    for (const listener of [...listeners]) {
      listener();
    }
  };

  const lookAgain = () => {
    publish();

    for (const look of [...looks]) {
      look("returned");
    }
  };

  for (const [kind, real] of Object.entries<AnySource>(adapter.sources)) {
    const source = new SimulatedSource(real, publish);
    const { ask, change, read } = source;

    simulated.set(kind, source);
    sources[kind] =
      real.change === undefined ? { ask, read } : { ask, change, read };
  }

  const askTogether = (wanted: string[]) => {
    const real = wanted.filter(
      (kind) => simulated.get(kind)?.held === undefined,
    );

    if (real.length === 0) {
      return undefined;
    }

    const prompt = adapter.together?.(real);

    if (prompt === undefined) {
      return undefined;
    }

    const covered = prompt.kinds.flatMap((kind) => simulated.get(kind) ?? []);

    const askReal = async () => {
      try {
        const answers = await prompt.ask();

        for (const source of covered) {
          source.hearReal();
        }

        return answers;
      } catch (error) {
        if (covered.every(({ held }) => held !== undefined)) {
          return {};
        }

        throw error;
      }
    };

    return {
      kinds: prompt.kinds,
      ask: async () => {
        const answers = { ...(await askReal()) };

        for (const kind of prompt.kinds) {
          const source = simulated.get(kind);

          // Somebody may have picked a state in the meantime.
          if (source?.held !== undefined) {
            answers[kind] = await source.read();
          }
        }

        return answers;
      },
    };
  };

  return {
    adapter: {
      name,
      native,
      settings,
      queue,
      sources,
      ...(adapter.together === undefined ? {} : { together: askTogether }),
      watch: (look) => {
        const stop = adapter.watch(look);

        looks.add(look);

        return () => {
          looks.delete(look);
          stop();
        };
      },
    },
    state: {
      get: () => simulation,
      subscribe: (listener) => {
        listeners.add(listener);

        return () => {
          listeners.delete(listener);
        };
      },
    },
    set: (kind, status) => {
      simulated.get(kind)?.hold(status);
      lookAgain();
    },
    release: (kind) => {
      const source = simulated.get(kind);

      if (source?.held === undefined) {
        return;
      }

      source.release();
      lookAgain();
    },
  };
}
