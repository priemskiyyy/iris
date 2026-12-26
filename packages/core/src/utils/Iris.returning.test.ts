import { platforms } from "src/mock/platforms";
import type { Answer } from "src/types/Answer";
import type { Cause } from "src/types/Cause";
import { Iris } from "src/utils/Iris";
import { openCall, settle, tap } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { describe, expect, test } from "vitest";

describe.each(platforms)("on %s", (platform) => {
  test("a proven block survives coming back", async () => {
    const { camera, prompts, app } = await openCall({ platform });
    const answer = tap(camera);

    await prompts.answer("refuse for good");
    await answer;
    await app.resume();

    expect(camera.get().status).toBe("blocked");
  });

  test("what was allowed in Settings is noticed", async () => {
    const { camera, prompts, settings } = await openCall({ platform });
    const answer = tap(camera);

    await prompts.answer("refuse for good");
    await answer;
    await settings.change({ camera: "granted" });

    expect(camera.get().status).toBe("granted");
  });

  test("what was taken away in Settings is noticed, by the group too", async () => {
    const { camera, call, settings } = await openCall({
      platform,
      start: { camera: "granted", microphone: "granted" },
    });

    expect(call.get().status).toBe("granted");

    await settings.change({ camera: "askable" });

    expect(camera.get().status).toBe("askable");
    expect(call.get().status).toBe("askable");
  });
});

/** A platform that answers when the test says so. */
const openHeld = () => {
  const reads: {
    answer: (answer: Answer<"camera">) => void;
    fail: (error: Error) => void;
  }[] = [];

  const looks = new Set<(cause: Cause) => void>();
  const prompts: typeof reads = [];

  const iris = new Iris({
    permissions: { camera: permission({ reason: "Scan" }) },
    adapter: {
      name: "held",
      native: undefined,
      settings: { kind: "explain" },
      watch: (look) => {
        looks.add(look);

        return () => looks.delete(look);
      },
      sources: {
        camera: {
          read: () =>
            new Promise((answer, fail) => {
              reads.push({ answer, fail });
            }),
          ask: () =>
            new Promise((answer, fail) => {
              prompts.push({ answer, fail });
            }),
        },
      },
    },
  });

  const take = <TItem>(list: TItem[], index: number): TItem => {
    const item = list[index];

    if (item === undefined) {
      throw new Error(`There are ${list.length}, and no number ${index}.`);
    }

    return item;
  };

  return {
    iris,
    camera: iris.permission("camera"),
    reads,
    answerRead: async (index: number, answer: Answer<"camera">) => {
      take(reads, index).answer(answer);
      await settle();
    },
    failRead: async (index: number) => {
      take(reads, index).fail(new Error("The camera is on fire."));
      await settle();
    },
    answerPrompt: async (answer: Answer<"camera">, index = 0) => {
      take(prompts, index).answer(answer);
      await settle();
    },
    failPrompt: async () => {
      take(prompts, 0).fail(new Error("The prompt is on fire."));
      await settle();
    },
    look: async (cause: Cause) => {
      for (const look of looks) {
        look(cause);
      }

      await settle();
    },
  };
};

test("an answer that was overtaken by a newer read is thrown away", async () => {
  const { iris, camera, look, answerRead } = openHeld();
  const start = iris.start();

  await look("returned");
  await answerRead(1, { status: "granted" });
  await answerRead(0, { status: "blocked" });
  await start;

  expect(camera.get().status).toBe("granted");
});

test.each(["returned", "changed"] satisfies Cause[])(
  "it is not ready before it knows, also when somebody comes back meanwhile: %s",
  async (cause) => {
    const { iris, camera, look, answerRead } = openHeld();
    const start = iris.start();

    await look(cause);
    await answerRead(0, { status: "granted" });

    expect(iris.status.get()).toEqual({ state: "loading" });
    expect(camera.get()).toEqual({ status: "unknown" });

    await answerRead(1, { status: "granted" });
    await start;

    expect(iris.status.get()).toEqual({ state: "ready" });
    expect(camera.get()).toEqual({ status: "granted" });
  },
);

test("start and ensure at once look once more, and both know then", async () => {
  const { iris, camera, reads, answerRead } = openHeld();
  const start = iris.start();
  const ensured = camera.ensure();

  await answerRead(0, { status: "blocked" });

  expect(iris.status.get()).toEqual({ state: "loading" });

  await answerRead(1, { status: "granted" });
  await start;

  expect(await ensured).toEqual({ status: "granted" });
  expect(reads).toHaveLength(2);
});

test("ensure waits for whoever looked later, and does not look a third time", async () => {
  const { iris, camera, reads, look, answerRead } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "granted" });
  await start;

  const ensured = camera.ensure();

  await look("returned");
  await answerRead(1, { status: "granted" });
  await answerRead(2, { status: "blocked" });

  expect((await ensured).status).toBe("blocked");
  expect(reads).toHaveLength(3);
});

test("a read that began before the prompt never wins over the answer to it", async () => {
  const { iris, camera, look, answerRead, answerPrompt } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "askable", proof: "platform" });
  await start;
  await look("returned");

  const answer = tap(camera);

  await answerRead(1, { status: "askable", proof: "platform" });

  expect(camera.get().status).toBe("asking");

  await answerPrompt({ status: "granted" });

  expect((await answer).status).toBe("granted");
  expect(camera.get().status).toBe("granted");
});

test("a look that is late does not close a prompt that was opened meanwhile", async () => {
  const { iris, camera, answerRead, answerPrompt, look } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "blocked" });
  await start;

  // It looks before it asks, and then the person comes back and taps.
  const ensured = camera.ensure();

  await look("changed");
  await answerRead(2, { status: "askable", proof: "platform" });

  const tapped = tap(camera);

  await answerRead(1, { status: "blocked" });

  expect(camera.get().status).toBe("asking");

  await answerPrompt({ status: "granted" });

  expect(await tapped).toEqual({ status: "granted" });
  expect(await ensured).toEqual({ status: "granted" });
});

test("nothing is read while a prompt is open, because closing it wakes the app up", async () => {
  const { iris, camera, reads, look, answerRead, answerPrompt } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "askable", proof: "platform" });
  await start;

  const answer = tap(camera);

  await look("returned");

  expect(reads).toHaveLength(1);

  await answerPrompt({ status: "granted" });
  await answer;
  await look("returned");

  expect(reads).toHaveLength(2);
});

test("an answer that is only a guess is looked up again when a change was reported meanwhile", async () => {
  const { iris, camera, look, answerRead, answerPrompt } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "askable", proof: "none" });
  await start;

  const answer = tap(camera);

  await look("changed");
  await answerPrompt({ status: "askable", proof: "none" });

  // The prompt is closed, so it is not "asking" any more.
  expect(camera.get().status).toBe("askable");

  await answerRead(1, { status: "blocked" });

  expect(await answer).toHaveProperty("status", "blocked");
  expect(camera.get().status).toBe("blocked");
});

test.each<[string, Cause, Answer<"camera">]>([
  ["a sure answer", "changed", { status: "blocked" }],
  [
    "a guess, when the person only came back",
    "returned",
    { status: "askable", proof: "none" },
  ],
])("%s is not looked up again", async (_, cause, said) => {
  const { iris, camera, reads, look, answerRead, answerPrompt } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "askable", proof: "none" });
  await start;

  const answer = tap(camera);

  await look(cause);
  await answerPrompt(said);

  expect((await answer).status).toBe(said.status);
  expect(reads).toHaveLength(1);
});

test("a tap while a guess is looked up again answers the first tap too", async () => {
  const { iris, camera, look, answerRead, answerPrompt } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "askable", proof: "none" });
  await start;

  const first = tap(camera);

  await look("changed");
  await answerPrompt({ status: "askable", proof: "none" });

  const second = tap(camera);

  await answerRead(1, { status: "askable", proof: "none" });
  await answerPrompt({ status: "granted" }, 1);

  expect(await first).toEqual({ status: "granted" });
  expect(await second).toEqual({ status: "granted" });
});

test("whoever asked hears what is so when somebody comes back while a guess is looked up again", async () => {
  const { iris, camera, look, answerRead, answerPrompt } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "askable", proof: "none" });
  await start;

  const answer = tap(camera);

  await look("changed");
  await answerPrompt({ status: "askable", proof: "none" });
  await look("returned");
  await answerRead(1, { status: "blocked" });
  await answerRead(2, { status: "blocked" });

  expect((await answer).status).toBe("blocked");
});

test("a prompt that breaks after somebody allowed it does not hide the yes", async () => {
  const { iris, camera, answerRead, failPrompt } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "askable", proof: "platform" });
  await start;

  const answer = tap(camera);
  const failed = expect(answer).rejects.toThrow("The prompt is on fire.");

  await settle();
  await failPrompt();

  // The prompt is gone, so it is not "asking" any more.
  expect(camera.get().status).toBe("askable");

  await answerRead(1, { status: "granted" });
  await failed;

  expect(camera.get()).toEqual({ status: "granted" });
});

test("a change that was reported before the prompt broke ends a block", async () => {
  const { iris, camera, look, answerRead, failPrompt } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "blocked" });
  await start;
  await look("returned");
  await answerRead(1, { status: "askable", proof: "none" });

  const ensured = camera.ensure();

  await answerRead(2, { status: "askable", proof: "none" });

  const failed = expect(ensured).rejects.toThrow("The prompt is on fire.");

  expect(camera.get().status).toBe("asking");

  await look("changed");
  await failPrompt();
  await answerRead(3, { status: "askable", proof: "none" });
  await failed;

  expect(camera.get().status).toBe("askable");
});

test("a guess stays when looking it up again fails", async () => {
  const { iris, camera, look, answerRead, answerPrompt, failRead } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "askable", proof: "none" });
  await start;

  const answer = tap(camera);

  await look("changed");
  await answerPrompt({ status: "askable", proof: "none" });
  await failRead(1);

  expect((await answer).status).toBe("askable");
  expect(camera.get().status).toBe("askable");
});

test("a guess never ends a proven block, and only the platform itself can", async () => {
  const { iris, camera, look, answerRead } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "blocked" });
  await start;
  await look("returned");
  await answerRead(1, { status: "askable", proof: "none" });

  expect(camera.get().status).toBe("blocked");

  await look("changed");
  await answerRead(2, { status: "askable", proof: "none" });

  expect(camera.get().status).toBe("askable");
});

test("an askable that the platform proves ends a block", async () => {
  const { iris, camera, look, answerRead } = openHeld();
  const start = iris.start();

  await answerRead(0, { status: "blocked" });
  await start;
  await look("returned");
  await answerRead(1, { status: "askable", proof: "platform" });

  expect(camera.get().status).toBe("askable");
});
