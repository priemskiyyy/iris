import { createMockAdapter } from "src/mock/createMockAdapter";
import type { Cause } from "src/types/Cause";
import type { PermissionSchema } from "src/types/PermissionSchema";
import { Iris } from "src/utils/Iris";
import { openCall, permissions, settle } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { expect, test, vi } from "vitest";

const openWatched = () => {
  const mock = createMockAdapter({
    permissions: { camera: "askable", microphone: "askable" },
  });

  const watched = { now: 0, look: (_: Cause) => {} };

  const iris = new Iris({
    permissions,
    adapter: {
      ...mock.adapter,
      watch: (look) => {
        const stop = mock.adapter.watch(look);

        watched.now += 1;
        watched.look = look;

        return () => {
          watched.now -= 1;
          stop();
        };
      },
    },
  });

  return { ...mock, iris, watched };
};

test("constructing does nothing, and everything is unknown until it is read", async () => {
  const { iris, watched } = openWatched();

  await settle();

  expect(iris.status.get()).toEqual({ state: "idle" });
  expect(iris.permission("camera").get()).toEqual({ status: "unknown" });
  expect(iris.group("camera", "microphone").get()).toEqual({
    status: "unknown",
  });
  expect(watched.now).toBe(0);
});

test("idle, loading, ready, disposed: once each and in that order", async () => {
  const { iris, watched } = openWatched();
  const states = [iris.status.get().state];

  iris.status.subscribe(() => {
    states.push(iris.status.get().state);
  });

  const first = iris.start();
  const second = iris.start();

  await second;

  expect(iris.status.get()).toEqual({ state: "ready" });

  await first;

  expect(watched.now).toBe(1);

  iris.dispose();
  iris.dispose();
  await iris.start();

  expect(states).toEqual(["idle", "loading", "ready", "disposed"]);
  expect(watched.now).toBe(0);
});

test("disposed while it was starting stays disposed", async () => {
  const { iris, watched } = openWatched();
  const start = iris.start();

  iris.dispose();
  await start;

  expect(iris.status.get()).toEqual({ state: "disposed" });
  expect(watched.now).toBe(0);
});

test("disposed before it started never starts", async () => {
  const { iris, watched } = openWatched();

  iris.dispose();
  await iris.start();

  expect(iris.status.get()).toEqual({ state: "disposed" });
  expect(watched.now).toBe(0);
});

test("after dispose nothing is read, also when the platform goes on talking", async () => {
  const { iris, settings, watched } = openWatched();

  await iris.start();
  iris.dispose();
  await settings.change({ camera: "granted" });
  watched.look("changed");
  await settle();

  expect(iris.permission("camera").get().status).toBe("askable");
});

test("refresh reads again and never prompts", async () => {
  const { iris, prompts, settings, watched } = openWatched();

  await iris.start();
  iris.dispose();
  await settings.change({ camera: "granted" });
  await iris.refresh();

  expect(iris.permission("camera").get().status).toBe("granted");
  expect(prompts.shown).toEqual([]);
  expect(watched.now).toBe(0);
});

test("handles are stable, and carry what the screen needs", async () => {
  const { iris, camera, call } = await openCall();

  expect(iris.permission("camera")).toBe(camera);
  expect(iris.group("camera", "microphone")).toBe(call);
  expect(camera.kind).toBe("camera");
  expect(camera.reason).toBe("Scan tickets");
  expect(call.kinds).toEqual(["camera", "microphone"]);
});

test("a kind that was not declared is refused by name", async () => {
  const { iris } = await openCall();

  const message =
    '"contacts" is not declared. Declared permissions: camera, microphone.';

  // One that forgot what it declares, so the compiler cannot help.
  const loose: Iris = iris;

  expect(() => loose.permission("contacts")).toThrow(message);
  expect(() => loose.group("camera", "contacts")).toThrow(message);
});

test("a declared kind that the adapter cannot answer is refused at once", () => {
  const loose: PermissionSchema = permissions;

  const { adapter } = createMockAdapter({
    permissions: { camera: "askable" },
    platform: "safari",
  });

  expect(() => new Iris({ permissions: loose, adapter })).toThrow(
    'The adapter "mock safari" has no source for "microphone". Add one with custom().',
  );
});

test("background location without location is refused at once", () => {
  const { adapter } = createMockAdapter({
    permissions: { backgroundLocation: "askable" },
  });

  const loose: PermissionSchema = {
    backgroundLocation: permission({ reason: "Run" }),
  };

  expect(() => new Iris({ permissions: loose, adapter })).toThrow(
    '"backgroundLocation" is asked for after "location". Declare "location" too.',
  );
});

test("native is the SDK that was passed in", () => {
  const { adapter } = createMockAdapter({ permissions: { camera: "askable" } });
  const native = { version: "1.0.0" };

  const iris = new Iris({
    permissions: { camera: permission({ reason: "Scan" }) },
    adapter: { ...adapter, native },
  });

  expect(iris.native).toBe(native);
});

test("a source may be an object with methods of its own", async () => {
  class Health {
    #isAllowed = false;

    async read(): Promise<{ status: "granted" | "blocked" }> {
      return { status: this.#isAllowed ? "granted" : "blocked" };
    }

    async ask() {
      this.#isAllowed = true;

      return this.read();
    }
  }

  const { adapter } = createMockAdapter({ permissions: { health: "askable" } });
  const health = new Health();

  await health.ask();

  const iris = new Iris({
    permissions: { health: permission({ reason: "Count steps" }) },
    adapter: { ...adapter, sources: { health } },
  });

  await iris.start();

  expect(iris.permission("health").get()).toEqual({ status: "granted" });
});

test("a listener that throws stops neither Iris nor the other listeners", async () => {
  const { camera, prompts } = await openCall();
  const reported: unknown[] = [];
  const seen: string[] = [];

  vi.stubGlobal("queueMicrotask", (report: () => void) => {
    try {
      report();
    } catch (error) {
      reported.push(error);
    }
  });

  camera.subscribe(() => {
    throw new Error("A screen is broken.");
  });
  camera.subscribe(() => {
    seen.push(camera.get().status);
  });

  const answer = camera.ensure();

  await prompts.answer("allow");

  expect(await answer).toEqual({ status: "granted" });
  expect(seen).toEqual(["asking", "granted"]);
  expect(reported).toEqual([
    new Error("A screen is broken."),
    new Error("A screen is broken."),
  ]);

  vi.unstubAllGlobals();
});

test("what Iris says cannot be changed from outside", async () => {
  const { camera, call, iris } = await openCall();
  const group = call.get();

  expect(Object.isFrozen(camera.get())).toBe(true);
  expect(Object.isFrozen(group)).toBe(true);
  expect(group.status === "askable" && Object.isFrozen(group.missing)).toBe(
    true,
  );
  expect(Object.isFrozen(call.kinds)).toBe(true);
  expect(Object.isFrozen(iris.status.get())).toBe(true);
  expect(Object.isFrozen(iris.diagnostics.get())).toBe(true);
});
