import { waitForMicrotasks } from "src/mock/internal/waitForMicrotasks";
import type { Cause } from "src/types/Cause";
import type { PartialKind } from "src/types/PartialKind";
import type { Source } from "src/types/Source";
import type { AdapterFixture } from "src/types/testing/AdapterFixture";
import { NEEDS } from "src/utils/constants/needs";
import { expect } from "vitest";

type Law = (fixture: AdapterFixture) => void | Promise<void>;

const partialKinds: Record<PartialKind, true> = {
  photos: true,
  contacts: true,
  location: true,
};

const canBePartial = (kind: string) => Object.keys(partialKinds).includes(kind);

const needed = new Set(NEEDS.values());

/** What another one needs comes first, as Iris asks for it. */
const listInOrder = (sources: { [kind: string]: Source }) => {
  const entries = Object.entries(sources);

  return [
    ...entries.filter(([kind]) => needed.has(kind)),
    ...entries.filter(([kind]) => !needed.has(kind)),
  ];
};

/** What every adapter keeps. Each of them gets an adapter of its own. */
export const adapterLaws = {
  "making it asks nobody and listens to nothing": ({ listeners, prompts }) => {
    expect(prompts()).toBe(0);
    expect(listeners()).toBe(0);
  },

  "reading never prompts": async ({ adapter, prompts }) => {
    for (const source of Object.values(adapter.sources)) {
      await source.read();
    }

    expect(prompts()).toBe(0);
  },

  "only photos, contacts and the location are granted in part": async ({
    adapter,
  }) => {
    for (const [kind, source] of Object.entries(adapter.sources)) {
      if (canBePartial(kind)) {
        expect(source, kind).toHaveProperty("change", expect.any(Function));

        continue;
      }

      const answers = [await source.read(), await source.ask()];

      expect(
        answers.map(({ status }) => status),
        kind,
      ).not.toContain("limited");
    }
  },

  "asking says what came of it, and reading agrees": async ({ adapter }) => {
    for (const [kind, source] of listInOrder(adapter.sources)) {
      const { status } = await source.ask();

      expect(status, `${kind}, after everything was allowed`).toMatch(
        /^(granted|limited|unavailable)$/,
      );

      const read = await source.read();

      expect(read.status, `${kind}, read after asking`).toBe(status);
    }
  },

  "nobody is asked for what the device does not have": async ({
    adapter,
    prompts,
  }) => {
    const missing: [kind: string, source: Source][] = [];

    for (const [kind, source] of Object.entries(adapter.sources)) {
      const { status } = await source.read();

      if (status === "unavailable") {
        missing.push([kind, source]);
      }
    }

    const before = prompts();

    for (const [kind, source] of missing) {
      expect((await source.ask()).status, kind).toBe("unavailable");
    }

    expect(prompts(), "prompts for what is not there").toBe(before);
  },

  "one prompt for several answers for each of them": async ({
    adapter,
    prompts,
  }) => {
    const wanted = Object.keys(adapter.sources);
    const shared = adapter.together?.(wanted);
    const kinds = shared?.kinds ?? [];

    for (const kind of kinds) {
      const others = wanted.filter((other) => other !== kind);

      expect(
        adapter.together?.(others)?.kinds ?? [],
        `in one prompt, when nobody wants ${kind}`,
      ).not.toContain(kind);
    }

    const answers = (await shared?.ask()) ?? {};

    expect(wanted).toEqual(expect.arrayContaining(kinds));
    expect(new Set(Object.keys(answers))).toEqual(new Set(kinds));
    expect(prompts()).toBeLessThanOrEqual(1);
  },

  "it hears that the person came back, until it is told to stop": async ({
    adapter,
    comeBack,
    listeners,
  }) => {
    const causes: Cause[] = [];

    const stop = adapter.watch((cause) => {
      causes.push(cause);
    });

    await waitForMicrotasks();
    comeBack();

    // A "changed" would end a block that is still there.
    expect(new Set(causes)).toEqual(new Set(["returned"]));

    const heard = causes.length;

    stop();
    await waitForMicrotasks();
    comeBack();

    expect(causes).toHaveLength(heard);
    expect(listeners()).toBe(0);
    expect(stop).not.toThrow();
  },

  "stopping at once leaves nothing behind": async ({ adapter, listeners }) => {
    adapter.watch(() => {})();
    await waitForMicrotasks();

    expect(listeners()).toBe(0);
  },
} satisfies Record<string, Law>;
