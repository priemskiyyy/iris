import { Iris, permission } from "@priemskiyyy/iris";
import type { Adapter, Answer, Source } from "@priemskiyyy/iris";
import { createMockAdapter, platforms } from "@priemskiyyy/iris/mock";
import type { Platform } from "@priemskiyyy/iris/mock";
import { testPermissionAdapter } from "@priemskiyyy/iris/testing";
import type { Status } from "src/types/Status";
import { createSimulator } from "src/utils/createSimulator";
import { describe, expect, test, vi } from "vitest";

const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  photos: permission({ reason: "Show your gallery" }),
};

const statuses: Status<"camera">[] = [
  "askable",
  "granted",
  "blocked",
  "unavailable",
];

const create = (platform: Platform) => {
  const phone = createMockAdapter({
    platform,
    permissions: { camera: "askable", photos: "askable" },
  });

  const simulator = createSimulator(phone.adapter);
  const iris = new Iris({ permissions, adapter: simulator.adapter });

  return { phone, simulator, iris, camera: iris.permission("camera") };
};

const settle = () =>
  new Promise((resolve) => {
    setImmediate(resolve);
  });

describe.each(platforms)("a simulator over %s", (platform) => {
  test("that simulates nothing is the phone", async () => {
    const { phone, simulator, iris, camera } = create(platform);

    await iris.start();
    expect(camera.get().status).toBe("askable");

    const answer = camera.ensure();

    await phone.prompts.answer("allow");
    expect(await answer).toEqual({ status: "granted" });
    expect(phone.prompts.shown).toEqual(["camera"]);
    expect(simulator.state.get()).toEqual({ held: {}, asked: [] });
  });

  test("shows every state that somebody picks, from every other one", async () => {
    const { phone, simulator, iris, camera } = create(platform);

    await iris.start();

    for (const before of statuses) {
      for (const after of statuses) {
        simulator.set("camera", before);
        await settle();
        simulator.set("camera", after);
        await settle();
        expect(`${before} ${camera.get().status}`).toBe(`${before} ${after}`);
      }
    }

    expect(phone.prompts.shown).toEqual([]);
    expect(iris.permission("photos").get().status).toBe("askable");
  });

  test("asks in the panel, and what somebody picks there is the answer", async () => {
    const { phone, simulator, iris, camera } = create(platform);

    await iris.start();
    simulator.set("camera", "askable");
    await settle();

    for (const answer of statuses) {
      const asking = camera.ensure();

      await settle();
      expect(camera.get().status).toBe("asking");
      expect(simulator.state.get().asked).toEqual(["camera"]);

      simulator.set("camera", answer);
      expect((await asking).status).toBe(answer);
      expect(simulator.state.get().asked).toEqual([]);
      simulator.set("camera", "askable");
      await settle();
    }

    expect(phone.prompts.shown).toEqual([]);
  });

  test.each(statuses)(
    "gives a permission back to the phone after %s",
    async (status) => {
      const { phone, simulator, iris, camera } = create(platform);

      await iris.start();
      simulator.set("camera", status);
      await settle();
      simulator.release("camera");
      await settle();

      expect(camera.get().status).toBe("askable");
      expect(simulator.state.get().held).toEqual({});

      const answer = camera.ensure();

      await phone.prompts.answer("allow");
      expect(await answer).toEqual({ status: "granted" });
    },
  );

  test("that is let go while it asks says what the phone says", async () => {
    const { simulator, iris, camera } = create(platform);

    await iris.start();
    simulator.set("camera", "askable");
    await settle();

    const asking = camera.ensure();

    await settle();
    simulator.release("camera");

    expect((await asking).status).toBe("askable");
    expect(simulator.state.get()).toEqual({ held: {}, asked: [] });
  });
});

test("a part can be changed, and the panel says to what", async () => {
  const { simulator, iris } = create("ios");
  const photos = iris.permission("photos");

  await iris.start();
  simulator.set("photos", "limited");
  await settle();

  const state = photos.get();

  if (state.status !== "limited") {
    throw new Error(`The photos are ${state.status}.`);
  }

  const changing = state.change();

  await settle();
  expect(simulator.state.get().asked).toEqual(["photos"]);
  simulator.set("photos", "granted");
  expect(await changing).toEqual({ status: "granted" });
});

test("somebody who picks a state while the phone looks or asks is right", async () => {
  const { phone, simulator, iris, camera } = create("ios");
  const starting = iris.start();

  simulator.set("camera", "unavailable");
  await starting;
  await settle();
  expect(camera.get().status).toBe("unavailable");

  simulator.release("camera");
  await settle();

  const asking = camera.ensure();

  await settle();
  simulator.set("camera", "blocked");
  await phone.prompts.answer("allow");
  expect((await asking).status).toBe("blocked");
});

test("a prompt for two at once does not ask for a simulated one", async () => {
  const wanted: string[][] = [];

  const { adapter } = createMockAdapter({
    permissions: { camera: "askable", microphone: "askable" },
  });

  const real: Adapter<"camera" | "microphone"> = {
    ...adapter,
    together: (kinds) => {
      wanted.push(kinds);

      return {
        kinds,
        ask: async () => ({
          camera: { status: "granted" },
          microphone: { status: "granted" },
        }),
      };
    },
  };

  const simulator = createSimulator(real);

  expect(
    await simulator.adapter.together?.(["camera", "microphone"])?.ask(),
  ).toEqual({
    camera: { status: "granted" },
    microphone: { status: "granted" },
  });

  const both = simulator.adapter.together?.(["camera", "microphone"]);

  simulator.set("camera", "blocked");
  expect(await both?.ask()).toEqual({
    camera: { status: "blocked" },
    microphone: { status: "granted" },
  });

  simulator.adapter.together?.(["camera", "microphone"]);
  expect(wanted.at(-1)).toEqual(["microphone"]);

  simulator.set("microphone", "blocked");
  expect(
    simulator.adapter.together?.(["camera", "microphone"]),
  ).toBeUndefined();
  expect(wanted).toHaveLength(3);
});

test("a real prompt for two ends what the panel did to them", async () => {
  const { adapter } = createMockAdapter({
    platform: "safari",
    permissions: { camera: "askable", microphone: "askable" },
  });

  const simulator = createSimulator<"camera" | "microphone", undefined>({
    ...adapter,
    together: (kinds) => ({
      kinds,
      ask: async () => ({
        camera: { status: "blocked" },
        microphone: { status: "blocked" },
      }),
    }),
  });

  const { camera } = simulator.adapter.sources;

  simulator.set("camera", "blocked");
  simulator.release("camera");
  expect(await camera.read()).toEqual({ status: "askable", proof: "platform" });

  await simulator.adapter.together?.(["camera", "microphone"])?.ask();

  // Safari does not know about the block, and Iris has to hear that.
  expect(await camera.read()).toEqual({ status: "askable", proof: "none" });
});

test("what the adapter is stays: its SDK, its Settings and its queue", () => {
  const { adapter } = createMockAdapter({ permissions: { camera: "askable" } });

  const real: Adapter<"camera", { version: number }> = {
    ...adapter,
    native: { version: 58 },
    queue: "platform",
  };

  const simulator = createSimulator(real);

  expect(simulator.adapter.native.version).toBe(58);
  expect(simulator.adapter).toMatchObject({
    name: real.name,
    settings: real.settings,
    queue: "platform",
  });
  expect(simulator.adapter.together).toBeUndefined();
});

test("whoever listens hears of every change, and of nothing after that", () => {
  const { simulator } = create("ios");
  const listener = vi.fn();
  const stop = simulator.state.subscribe(listener);

  simulator.set("camera", "granted");
  simulator.release("camera");
  expect(listener).toHaveBeenCalledTimes(2);

  const before = simulator.state.get();

  simulator.release("camera");
  expect(simulator.state.get()).toBe(before);
  stop();
  simulator.set("camera", "granted");
  expect(listener).toHaveBeenCalledTimes(2);
});

testPermissionAdapter("a simulator that simulates nothing", () => {
  const { adapter, app, prompts } = createMockAdapter({
    permissions: { camera: "granted", photos: "granted" },
  });

  let listeners = 0;

  return {
    adapter: createSimulator({
      ...adapter,
      watch: (look) => {
        const stop = adapter.watch(look);

        listeners += 1;

        return () => {
          stop();
          listeners -= 1;
        };
      },
    }).adapter,
    prompts: () => prompts.shown.length,
    listeners: () => listeners,
    comeBack: () => {
      app.resume().catch((error: unknown) => {
        throw error;
      });
    },
  };
});

test("a state that is picked while the phone is read wins", async () => {
  const { phone, simulator, iris, camera } = create("ios");

  await phone.settings.change({ camera: "granted" });

  const answer = camera.ensure();

  simulator.set("camera", "blocked");

  expect((await answer).status).toBe("blocked");
  expect(iris.permission("camera").get().status).toBe("blocked");
});

test("a state that is picked while a real prompt breaks wins", async () => {
  let fail = (_error: Error) => {};

  const adapter: Adapter<"camera"> = {
    name: "a prompt that breaks",
    native: undefined,
    settings: { kind: "explain" },
    sources: {
      camera: {
        read: async () => ({ status: "askable", proof: "platform" }),
        ask: () =>
          new Promise((_resolve, reject) => {
            fail = reject;
          }),
      },
    },
    watch: () => () => {},
  };

  const simulator = createSimulator(adapter);
  const { camera: definition } = permissions;

  const iris = new Iris({
    permissions: { camera: definition },
    adapter: simulator.adapter,
  });

  await iris.start();

  const answer = iris.permission("camera").ensure();

  await settle();
  simulator.set("camera", "granted");
  fail(new Error("The SDK is on fire."));

  expect((await answer).status).toBe("granted");
  expect(iris.permission("camera").get().status).toBe("granted");
});

describe("a real prompt for two that breaks", () => {
  const openBroken = async () => {
    const { adapter } = createMockAdapter({
      permissions: { camera: "askable", photos: "askable" },
    });

    const prompts: (() => void)[] = [];

    const simulator = createSimulator<"camera" | "photos", undefined>({
      ...adapter,
      together: (kinds) => ({
        kinds,
        ask: () =>
          new Promise((_, fail) => {
            prompts.push(() => fail(new Error("The module is gone.")));
          }),
      }),
    });

    const iris = new Iris({ permissions, adapter: simulator.adapter });

    await iris.start();

    const both = iris.group("camera", "photos");
    const asking = both.ensure();

    await settle();

    return {
      simulator,
      iris,
      both,
      asking,
      breakPrompt: () => {
        for (const fail of prompts) {
          fail();
        }
      },
    };
  };

  test("does not matter to states that were picked for both", async () => {
    const { simulator, asking, breakPrompt } = await openBroken();

    simulator.set("camera", "granted");
    simulator.set("photos", "limited");
    breakPrompt();

    expect(await asking).toEqual({ status: "granted" });
  });

  test("is an error for the other one, and the picked state stays", async () => {
    const { simulator, iris, asking, breakPrompt } = await openBroken();

    simulator.set("camera", "granted");
    breakPrompt();

    await expect(asking).rejects.toThrow("The module is gone.");
    await settle();
    expect(iris.permission("camera").get()).toEqual({ status: "granted" });
    expect(iris.permission("photos").get().status).toBe("askable");
  });
});

test("a state that is picked while a real change breaks wins", async () => {
  const { adapter } = createMockAdapter({ permissions: { photos: "limited" } });
  const prompts: (() => void)[] = [];

  const simulator = createSimulator<"photos", undefined>({
    ...adapter,
    sources: {
      photos: {
        ...adapter.sources.photos,
        change: () =>
          new Promise((_, fail) => {
            prompts.push(() => fail(new Error("The module is gone.")));
          }),
      },
    },
  });

  const first = simulator.adapter.sources.photos.change();

  prompts.at(0)?.();
  await expect(first).rejects.toThrow("The module is gone.");

  const second = simulator.adapter.sources.photos.change();

  simulator.set("photos", "granted");
  prompts.at(1)?.();

  expect(await second).toEqual({ status: "granted" });
});

test("the answers of the phone to a prompt for two stay as they are", async () => {
  const answers = Object.freeze({
    camera: { status: "granted" },
    microphone: { status: "granted" },
  } satisfies Record<string, Answer>);

  let finish = () => {};

  const createSource = (): Source<"camera" | "microphone"> => ({
    read: async () => ({ status: "askable", proof: "platform" }),
    ask: async () => ({ status: "granted" }),
  });

  const simulator = createSimulator<"camera" | "microphone", undefined>({
    name: "frozen",
    native: undefined,
    settings: { kind: "explain" },
    sources: { camera: createSource(), microphone: createSource() },
    together: () => ({
      kinds: ["camera", "microphone"],
      ask: async () => {
        await new Promise<void>((resolve) => {
          finish = resolve;
        });

        return answers;
      },
    }),
    watch: () => () => {},
  });

  const iris = new Iris({
    permissions: {
      camera: permission({ reason: "Show your face" }),
      microphone: permission({ reason: "Let the others hear you" }),
    },
    adapter: simulator.adapter,
  });

  await iris.start();

  const answer = iris.group("camera", "microphone").ensure();

  await settle();
  simulator.set("camera", "blocked");
  finish();

  expect(await answer).toMatchObject({ status: "blocked", by: ["camera"] });
});
