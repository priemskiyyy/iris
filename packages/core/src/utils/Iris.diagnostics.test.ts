import { createMockAdapter } from "src/mock/createMockAdapter";
import { reportError } from "src/utils/common/reportError";
import { Iris } from "src/utils/Iris";
import { openCall, openCamera, permissions, tap } from "src/utils/Iris.fixture";
import { expect, test } from "vitest";

test("the history says why, also why nothing changed", async () => {
  const { iris, camera, prompts, settings } = await openCall({
    platform: "safari",
  });

  const answer = tap(camera);

  await prompts.answer("refuse for good");
  await answer;
  await settings.change({ camera: "blocked" });

  const history = iris.diagnostics.get().flatMap((event) => {
    if (event.kind !== "camera") {
      return [];
    }

    return [`${event.status}: ${event.because}`];
  });

  expect(history).toEqual([
    "askable: read",
    "asking: prompt opened",
    "blocked: asked",
    "blocked: kept: the platform did not look",
  ]);
});

test("an event says when, what and why", async () => {
  const { iris, settings } = await openCall();

  await settings.change({ camera: "granted" });

  expect(iris.diagnostics.get().at(-1)).toEqual({
    at: 0,
    kind: "camera",
    status: "granted",
    because: "returned",
  });
});

test("the history stays in order when a listener acts at once", async () => {
  const { iris, camera, prompts, settings } = await openCall({
    start: { camera: "blocked" },
  });

  camera.subscribe(() => {
    if (camera.get().status === "askable") {
      tap(camera).catch(reportError);
    }
  });

  await settings.change({ camera: "askable" });
  await prompts.answer("allow");

  expect(
    iris.diagnostics.get().flatMap(({ kind, status }) => {
      if (kind !== "camera") {
        return [];
      }

      return [status];
    }),
  ).toEqual(["blocked", "askable", "asking", "granted"]);
});

test("the diagnostics tell whoever listens, until they stop", async () => {
  const { iris, settings } = await openCall();
  let heard = 0;

  const stop = iris.diagnostics.subscribe(() => {
    heard += 1;
  });

  await settings.change({ camera: "granted" });

  expect(heard).toBe(1);

  stop();
  await settings.change({ camera: "blocked" });

  expect(heard).toBe(1);
});

test("the history keeps the newest 200 events", async () => {
  const { iris, settings } = await openCall();

  for (let index = 0; index < 150; index += 1) {
    await settings.change({ camera: "granted" });
    await settings.change({ camera: "blocked" });
  }

  expect(iris.diagnostics.get()).toHaveLength(200);
  expect(iris.diagnostics.get().at(-1)).toMatchObject({ status: "blocked" });
});

test("a block that is kept on every return does not push out the others", async () => {
  let time = 0;

  const { adapter, app, settings } = createMockAdapter({
    platform: "android",
    permissions: { camera: "askable", microphone: "blocked" },
  });

  const iris = new Iris({ permissions, adapter, now: () => (time += 1) });

  await iris.start();
  await tap(iris.permission("microphone"));
  await settings.change({ microphone: "askable" });

  for (let index = 0; index < 249; index += 1) {
    await app.resume();
  }

  const events = iris.diagnostics.get();

  expect(events.map(({ kind, because }) => `${kind}: ${because}`)).toEqual([
    "camera: read",
    "microphone: read",
    "microphone: prompt opened",
    "microphone: asked",
    "microphone: kept: the platform did not look",
  ]);
  // The last time counts, because the first one says nothing about today.
  expect(events.at(-1)).toHaveProperty("at", 254);
});

test("a block that the platform only remembers is not called a silence", async () => {
  const iris = openCamera({
    read: async () => ({ status: "blocked", proof: "none" }),
  });

  await iris.start();
  await iris.refresh();

  expect(iris.diagnostics.get()).toMatchObject([
    { kind: "camera", status: "blocked", because: "read" },
  ]);
});

test.each<[string, (iris: ReturnType<typeof openCamera>) => Promise<unknown>]>([
  ["refresh()", (iris) => iris.refresh()],
  [
    "ensure()",
    (iris) => expect(iris.permission("camera").ensure()).rejects.toThrow(),
  ],
])(
  "a read of %s that fails is in the history, and the state stays",
  async (_name, look) => {
    let isBroken = false;

    const iris = openCamera({
      read: async () => {
        if (isBroken) {
          throw new Error("The SDK is on fire.");
        }

        return { status: "granted" };
      },
    });

    await iris.start();
    isBroken = true;
    await look(iris);

    expect(iris.diagnostics.get()).toMatchObject([
      { status: "granted", because: "read" },
      { status: "granted", because: "read failed" },
    ]);
  },
);

test("a failed read that a newer one overtook is left out", async () => {
  const waiting: (() => void)[] = [];

  const iris = openCamera({
    read: async () => {
      const isFirst = waiting.length === 0;

      await new Promise<void>((resolve) => {
        waiting.push(resolve);
      });

      if (isFirst) {
        throw new Error("The SDK is on fire.");
      }

      return { status: "granted" };
    },
  });

  const start = iris.start();
  const refresh = iris.refresh();

  waiting.forEach((finish) => finish());
  await Promise.all([start, refresh]);

  expect(iris.diagnostics.get()).toMatchObject([
    { status: "granted", because: "returned" },
  ]);
});
