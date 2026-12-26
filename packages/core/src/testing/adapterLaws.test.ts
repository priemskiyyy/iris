import { adapterLaws } from "src/testing/adapterLaws";
import type { Adapter } from "src/types/Adapter";
import type { Answer } from "src/types/Answer";
import type { AnySource } from "src/types/internal/AnySource";
import { describe, expect, test } from "vitest";

type Look = Parameters<Adapter["watch"]>[0];

/** A plain device whose person allows everything, for adapters that are wrong in one way. */
const createDevice = (...others: string[]) => {
  const granted = new Set<string>();
  const looks = new Set<Look>();
  let prompts = 0;

  const prompt = (...kinds: string[]) => {
    prompts += 1;

    for (const kind of kinds) {
      granted.add(kind);
    }
  };

  const createSource = (kind: string) => ({
    read: async (): Promise<Answer> => {
      if (granted.has(kind)) {
        return { status: "granted" };
      }

      return { status: "askable", proof: "platform" };
    },
    ask: async (): Promise<Answer> => {
      // As a phone does it: the background comes after the location.
      if (kind === "backgroundLocation" && !granted.has("location")) {
        return { status: "blocked" };
      }

      prompt(kind);

      return { status: "granted" };
    },
    change: async (): Promise<Answer> => ({ status: "granted" }),
  });

  const sources: { [kind: string]: AnySource } = {
    camera: createSource("camera"),
    microphone: createSource("microphone"),
    photos: createSource("photos"),
    ...Object.fromEntries(others.map((kind) => [kind, createSource(kind)])),
    bluetooth: {
      read: async () => ({ status: "unavailable" }),
      ask: async () => ({ status: "unavailable" }),
    },
  };

  const adapter: Adapter = {
    name: "device",
    native: undefined,
    settings: { kind: "explain" },
    sources,
    together: (wanted) => {
      if (!wanted.includes("camera") || !wanted.includes("microphone")) {
        return undefined;
      }

      return {
        kinds: ["camera", "microphone"],
        ask: async () => {
          prompt("camera", "microphone");

          return {
            camera: { status: "granted" },
            microphone: { status: "granted" },
          };
        },
      };
    },
    watch: (look) => {
      looks.add(look);

      return () => {
        looks.delete(look);
      };
    },
  };

  return {
    prompt,
    sources,
    looks,
    fixture: {
      adapter,
      prompts: () => prompts,
      listeners: () => looks.size,
      comeBack: () => {
        for (const look of [...looks]) {
          look("returned");
        }
      },
    },
  };
};

type Device = ReturnType<typeof createDevice>;

/** For every law, the adapters that break it. */
const broken: Record<
  keyof typeof adapterLaws,
  Record<string, (device: Device) => void>
> = {
  "making it asks nobody and listens to nothing": {
    "one that asks at once": ({ prompt }) => {
      prompt("camera");
    },
    "one that listens at once": ({ looks }) => {
      looks.add(() => {});
    },
  },
  "reading never prompts": {
    "one that asks when it reads": ({ prompt, sources }) => {
      sources.camera = {
        read: async () => {
          prompt("camera");

          return { status: "granted" };
        },
        ask: async () => ({ status: "granted" }),
      };
    },
  },
  "only photos, contacts and the location are granted in part": {
    "one with half a camera": ({ sources }) => {
      sources.camera = {
        read: async () => ({ status: "limited" }),
        ask: async () => ({ status: "limited" }),
      };
    },
    "one that cannot change the photos": ({ sources }) => {
      sources.photos = {
        read: async () => ({ status: "limited" }),
        ask: async () => ({ status: "limited" }),
      };
    },
  },
  "asking says what came of it, and reading agrees": {
    "one that forgets the answer": ({ sources }) => {
      sources.camera = {
        read: async () => ({ status: "askable", proof: "platform" }),
        ask: async () => ({ status: "granted" }),
      };
    },
    "one that is never sure of a yes": ({ sources }) => {
      sources.camera = {
        read: async () => ({ status: "askable", proof: "none" }),
        ask: async () => ({ status: "granted" }),
      };
    },
    "one that hears a no in a yes": ({ sources }) => {
      sources.camera = {
        read: async () => ({ status: "blocked" }),
        ask: async () => ({ status: "blocked" }),
      };
    },
  },
  "nobody is asked for what the device does not have": {
    "one that asks for bluetooth all the same": ({ prompt, sources }) => {
      sources.bluetooth = {
        read: async () => ({ status: "unavailable" }),
        ask: async () => {
          prompt("bluetooth");

          return { status: "unavailable" };
        },
      };
    },
    "one that grants bluetooth all the same": ({ sources }) => {
      sources.bluetooth = {
        read: async () => ({ status: "unavailable" }),
        ask: async () => ({ status: "granted" }),
      };
    },
  },
  "one prompt for several answers for each of them": {
    "one that leaves one out": ({ fixture }) => {
      fixture.adapter.together = () => ({
        kinds: ["camera", "microphone"],
        ask: async () => ({ camera: { status: "granted" } }),
      });
    },
    "one that asks twice": ({ fixture, prompt }) => {
      fixture.adapter.together = () => ({
        kinds: ["camera"],
        ask: async () => {
          prompt("camera");
          prompt("camera");

          return { camera: { status: "granted" } };
        },
      });
    },
    "one that also asks for what nobody wants": ({ fixture }) => {
      fixture.adapter.together = () => ({
        kinds: ["camera", "microphone"],
        ask: async () => ({
          camera: { status: "granted" },
          microphone: { status: "granted" },
        }),
      });
    },
    "one that asks for something else": ({ fixture }) => {
      fixture.adapter.together = () => ({
        kinds: ["motion"],
        ask: async () => ({ motion: { status: "granted" } }),
      });
    },
  },
  "it hears that the person came back, until it is told to stop": {
    "one that is deaf": ({ fixture }) => {
      fixture.adapter.watch = () => () => {};
    },
    "one that takes every return for a change": ({ fixture, looks }) => {
      fixture.adapter.watch = (look) => {
        const change = () => look("changed");

        looks.add(change);

        return () => {
          looks.delete(change);
        };
      };
    },
    "one that never stops": ({ fixture, looks }) => {
      fixture.adapter.watch = (look) => {
        looks.add(look);

        return () => {};
      };
    },
    "one that breaks when it is stopped twice": ({ fixture, looks }) => {
      fixture.adapter.watch = (look) => {
        looks.add(look);

        return () => {
          if (!looks.delete(look)) {
            throw new Error("It was stopped before.");
          }
        };
      };
    },
  },
  "stopping at once leaves nothing behind": {
    "one that starts late": ({ fixture, looks }) => {
      fixture.adapter.watch = (look) => {
        queueMicrotask(() => looks.add(look));

        return () => {
          looks.delete(look);
        };
      };
    },
  },
};

describe.each(Object.entries(adapterLaws))("%s", (law, keep) => {
  test.each([
    [[]],
    [["location", "backgroundLocation"]],
    [["backgroundLocation", "location"]],
  ])("a good adapter keeps it, also one with %j", async (others) => {
    await expect(
      (async () => keep(createDevice(...others).fixture))(),
    ).resolves.toBeUndefined();
  });

  for (const [name, breaks] of Object.entries(
    Object.entries(broken).find(([title]) => title === law)?.[1] ?? {},
  )) {
    test(`${name} does not`, async () => {
      const device = createDevice();

      breaks(device);

      await expect((async () => keep(device.fixture))()).rejects.toThrow();
    });
  }
});
