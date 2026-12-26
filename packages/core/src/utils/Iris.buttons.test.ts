import { HeldPhone } from "src/laws/HeldPhone.fixture";
import { createMockAdapter } from "src/mock/createMockAdapter";
import type { Adapter } from "src/types/Adapter";
import { reportError } from "src/utils/common/reportError";
import { Iris } from "src/utils/Iris";
import {
  openCall,
  openCamera,
  permissions,
  settle,
  tap,
} from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { describe, expect, test } from "vitest";

describe("a group", () => {
  test("tells the answer to both taps on its button", async () => {
    const { call, prompts } = await openCall();
    const state = call.get();

    if (state.status !== "askable") {
      throw new Error("There is no button to tap.");
    }

    const answers = [state.ask(), state.ask()];

    await prompts.answer("allow");
    await prompts.answer("allow");

    for (const answer of await Promise.all(answers)) {
      expect(answer).toEqual({ status: "granted" });
    }
  });

  test("an old button asks for nothing that it did not name", async () => {
    const { call, prompts, settings } = await openCall({
      start: { microphone: "granted" },
    });

    const old = call.get();

    if (old.status !== "askable") {
      throw new Error("There is no button to tap.");
    }

    await settings.change({ camera: "granted", microphone: "askable" });

    expect((await old.ask()).status).toBe("askable");
    expect(prompts.shown).toEqual([]);
  });

  test("can be asked again after the prompt was closed", async () => {
    const { call, prompts } = await openCall();
    const first = tap(call);

    await prompts.answer("dismiss");
    expect((await first).status).toBe("askable");

    const second = tap(call);

    await prompts.answer("allow");
    await prompts.answer("allow");
    expect(await second).toEqual({ status: "granted" });
  });

  test("an old button asks for nothing when the rest of the group is blocked now", async () => {
    const { call, prompts, settings } = await openCall({
      start: { microphone: "granted" },
    });

    const old = call.get();

    if (old.status !== "askable") {
      throw new Error("There is no button to tap.");
    }

    await settings.change({ microphone: "blocked" });

    expect((await old.ask()).status).toBe("blocked");
    expect(prompts.shown).toEqual([]);
  });
});

test.each(Array.from({ length: 40 }, (_, ticks) => ticks))(
  "ensure hears about all of a group when somebody taps on one of it %i ticks later",
  async (ticks) => {
    const { call, camera, prompts } = await openCall();
    const answer = call.ensure();

    for (let tick = 0; tick < ticks; tick += 1) {
      await Promise.resolve();
    }

    const state = camera.get();

    if (state.status === "askable") {
      state.ask().catch(reportError);
    }

    await prompts.answer("allow");
    await prompts.answer("allow");

    expect(await answer).toEqual({ status: "granted" });
    expect(prompts.shown).toEqual(["camera", "microphone"]);
  },
);

test.each(Array.from({ length: 40 }, (_, ticks) => ticks))(
  "a group does not ask again for what somebody refused to a tap %i ticks later",
  async (ticks) => {
    const phone = new HeldPhone(["camera", "microphone"], "honest");

    const iris = new Iris({
      permissions,
      adapter: {
        name: "held",
        native: undefined,
        settings: { kind: "explain" },
        watch: phone.watch,
        sources: {
          camera: phone.createSource("camera"),
          microphone: phone.createSource("microphone"),
        },
      },
    });

    const answerReads = async () => {
      while (phone.reads.length > 0) {
        phone.reads.shift()?.answer();
        await settle();
      }
    };

    const start = iris.start();

    await answerReads();
    await start;

    phone.want(["camera", "microphone"]);

    const answer = iris.group("camera", "microphone").ensure();

    for (let tick = 0; tick < ticks; tick += 1) {
      await Promise.resolve();
    }

    const state = iris.permission("microphone").get();

    if (state.status === "askable") {
      phone.want(["microphone"]);
      state.ask().catch(reportError);
    }

    await settle();

    while (phone.prompt !== null) {
      const { answer: reply, kinds } = phone.prompt;

      reply(kinds.includes("microphone") ? "askable" : "granted");
      await settle();
    }

    expect((await answer).status).toBe("askable");
    expect(phone.problems).toEqual([]);
  },
);

test("a group stops when somebody refuses one of it while another prompt is open", async () => {
  const { adapter } = createMockAdapter({
    permissions: { camera: "askable", microphone: "askable" },
  });

  const asked: string[] = [];

  let allowCamera = () => {};

  const iris = new Iris({
    permissions,
    adapter: {
      ...adapter,
      // Some browsers show the second prompt beside the first.
      queue: "platform",
      sources: {
        camera: {
          ...adapter.sources.camera,
          ask: () => {
            asked.push("camera");

            return new Promise((resolve) => {
              allowCamera = () => resolve({ status: "granted" });
            });
          },
        },
        microphone: {
          ...adapter.sources.microphone,
          ask: async () => {
            asked.push("microphone");

            return { status: "askable", proof: "platform" };
          },
        },
      },
    },
  });

  await iris.start();

  const answer = iris.group("camera", "microphone").ensure();

  await settle();
  await tap(iris.permission("microphone"));
  allowCamera();

  expect((await answer).status).toBe("askable");
  expect(asked).toEqual(["camera", "microphone"]);
});

test.each(Array.from({ length: 30 }, (_, ticks) => ticks))(
  "ensure answers although somebody taps %i ticks after its prompt was closed",
  async (ticks) => {
    let answerPrompt = () => {};

    const iris = openCamera({
      ask: () =>
        new Promise((resolve) => {
          answerPrompt = () =>
            resolve({ status: "askable", proof: "platform" });
        }),
    });

    await iris.start();

    const camera = iris.permission("camera");
    const answer = camera.ensure();

    await settle();
    answerPrompt();

    for (let tick = 0; tick < ticks; tick += 1) {
      await Promise.resolve();
    }

    const state = camera.get();

    if (state.status === "askable") {
      state.ask().catch(reportError);
    }

    await settle();
    answerPrompt();

    expect((await answer).status).toBe("askable");
  },
);

test("a group stops at one that is blocked before its turn", async () => {
  const { adapter, prompts } = createMockAdapter({
    permissions: {
      camera: "askable",
      microphone: "askable",
      photos: "askable",
    },
  });

  let look: Parameters<Adapter["watch"]>[0] = () => {};

  let isBlocked = false;

  const iris = new Iris({
    permissions: {
      ...permissions,
      photos: permission({ reason: "Show them" }),
    },
    adapter: {
      ...adapter,
      sources: {
        ...adapter.sources,
        microphone: {
          ...adapter.sources.microphone,
          read: async () => {
            if (isBlocked) {
              return { status: "blocked" };
            }

            return adapter.sources.microphone.read();
          },
        },
      },
      watch: (tell) => {
        look = tell;

        return () => {};
      },
    },
  });

  await iris.start();

  const answer = tap(iris.group("camera", "microphone", "photos"));

  isBlocked = true;
  look("changed");
  await settle();
  await prompts.answer("allow");

  expect(await answer).toMatchObject({ status: "blocked", by: ["microphone"] });
  expect(prompts.shown).toEqual(["camera"]);
});
