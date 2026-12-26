import { createMockAdapter } from "src/mock/createMockAdapter";
import { reportError } from "src/utils/common/reportError";
import { Iris } from "src/utils/Iris";
import { openCall, permissions, settle, tap } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { describe, expect, test } from "vitest";

const scanner = { camera: permission({ reason: "Scan" }) };

test("ensure asks where asking helps, and says what came of it", async () => {
  const { camera, prompts, settings } = await openCall();
  const first = camera.ensure();

  await prompts.answer("allow");

  expect(await first).toEqual({ status: "granted" });
  expect(await camera.ensure()).toEqual({ status: "granted" });
  expect(prompts.shown).toEqual(["camera"]);

  await settings.change({ camera: "blocked" });

  expect(await camera.ensure()).toMatchObject({
    status: "blocked",
    settings: { kind: "open" },
  });
  expect(prompts.shown).toEqual(["camera"]);
});

test("ensure works before start", async () => {
  const { adapter, prompts } = createMockAdapter({
    permissions: { camera: "askable" },
  });

  const camera = new Iris({ permissions: scanner, adapter }).permission(
    "camera",
  );

  expect(camera.get()).toEqual({ status: "unknown" });

  const answer = camera.ensure();

  await prompts.answer("refuse");

  expect((await answer).status).toBe("blocked");
});

test("ensure looks again, so it knows of a no that was given while nobody looked", async () => {
  const { adapter, settings } = createMockAdapter({
    permissions: { camera: "granted" },
  });

  const iris = new Iris({ permissions: scanner, adapter });
  const camera = iris.permission("camera");

  await iris.start();
  iris.dispose();
  await settings.change({ camera: "blocked" });

  expect(camera.get().status).toBe("granted");
  expect((await camera.ensure()).status).toBe("blocked");
});

test("ensure tries a hidden block again: Safari was reset and told nobody", async () => {
  const { camera, prompts, settings } = await openCall({ platform: "safari" });
  const refused = tap(camera);

  await prompts.answer("refuse for good");
  await refused;
  await settings.change({ camera: "askable" });

  expect(camera.get().status).toBe("blocked");

  const answer = camera.ensure();

  await prompts.answer("allow");

  expect((await answer).status).toBe("granted");
  expect(prompts.shown).toEqual(["camera", "camera"]);
});

test("ensure asks at once where it can, because a browser wants the prompt close to the tap", async () => {
  const { adapter, prompts } = createMockAdapter({
    permissions: { camera: "askable" },
  });

  let reads = 0;

  const camera = {
    ...adapter.sources.camera,
    read: () => {
      reads += 1;

      return adapter.sources.camera.read();
    },
  };

  const iris = new Iris({
    permissions: scanner,
    adapter: { ...adapter, sources: { camera } },
  });

  await iris.start();

  expect(reads).toBe(1);

  const answer = iris.permission("camera").ensure();

  await settle();

  expect(prompts.shown).toEqual(["camera"]);
  expect(reads).toBe(1);

  await prompts.answer("allow");
  await answer;
});

test("ensure joins the prompt that is open, alone and in a group", async () => {
  const { camera, call, prompts } = await openCall();
  const tapped = tap(camera);
  const alone = camera.ensure();
  const together = call.ensure();

  await prompts.answer("allow");

  expect((await tapped).status).toBe("granted");
  expect((await alone).status).toBe("granted");

  await prompts.answer("allow");

  expect((await together).status).toBe("granted");
  expect(prompts.shown).toEqual(["camera", "microphone"]);
});

test("a no to a prompt that was joined is a no, and nobody is asked twice", async () => {
  const { camera, call, prompts } = await openCall();
  const tapped = tap(camera);
  const alone = camera.ensure();
  const together = call.ensure();

  await prompts.answer("dismiss");
  await tapped;

  expect((await alone).status).toBe("askable");
  expect((await together).status).toBe("askable");
  expect(prompts.shown).toEqual(["camera"]);
});

test("calls at the same time share one look", async () => {
  const { adapter } = createMockAdapter({ permissions: { camera: "granted" } });
  let reads = 0;

  const camera = {
    ...adapter.sources.camera,
    read: () => {
      reads += 1;

      return adapter.sources.camera.read();
    },
  };

  const iris = new Iris({
    permissions: scanner,
    adapter: { ...adapter, sources: { camera } },
  });

  const handle = iris.permission("camera");

  await Promise.all([handle.ensure(), handle.ensure(), handle.ensure()]);

  expect(reads).toBe(1);

  await handle.ensure();

  expect(reads).toBe(2);
});

test("ensure says so when the platform says nothing", async () => {
  const { adapter } = createMockAdapter({ permissions: { camera: "askable" } });
  const broken = () => Promise.reject(new Error("The module is gone."));

  const iris = new Iris({
    permissions: scanner,
    adapter: { ...adapter, sources: { camera: { read: broken, ask: broken } } },
  });

  await iris.start();

  expect(iris.status.get()).toEqual({ state: "ready" });
  expect(iris.permission("camera").get()).toEqual({ status: "unknown" });
  await expect(iris.permission("camera").ensure()).rejects.toThrow(
    "The platform did not say whether camera is allowed.",
  );
});

test("ensure rejects when the prompt breaks", async () => {
  const { adapter } = createMockAdapter({ permissions: { camera: "askable" } });

  const camera = {
    ...adapter.sources.camera,
    ask: () => Promise.reject(new Error("The camera is on fire.")),
  };

  const iris = new Iris({
    permissions: scanner,
    adapter: { ...adapter, sources: { camera } },
  });

  await expect(iris.permission("camera").ensure()).rejects.toThrow("on fire");
  expect(iris.permission("camera").get().status).toBe("askable");
});

describe("a group", () => {
  test("stops at the first no", async () => {
    const { call, prompts } = await openCall();
    const answer = call.ensure();

    await prompts.answer("refuse");

    expect(await answer).toMatchObject({ status: "blocked", by: ["camera"] });
    expect(prompts.shown).toEqual(["camera"]);
  });

  test("waits for a prompt that a screen opened when it heard the no", async () => {
    const { camera, microphone, call, prompts } = await openCall();
    const answer = call.ensure();

    camera.subscribe(() => {
      if (camera.get().status === "askable") {
        tap(microphone).catch(reportError);
      }
    });

    await prompts.answer("dismiss");

    expect(prompts.shown).toEqual(["camera", "microphone"]);

    await prompts.answer("allow");

    expect(await answer).toMatchObject({
      status: "askable",
      missing: ["camera"],
    });
  });

  test("asks for nothing when one of them is blocked", async () => {
    const { call, prompts } = await openCall({
      start: { microphone: "blocked" },
    });

    expect(await call.ensure()).toMatchObject({
      status: "blocked",
      by: ["microphone"],
    });
    expect(prompts.shown).toEqual([]);
  });

  test("goes on after somebody else's prompt was opened while it looked", async () => {
    const { adapter, prompts } = createMockAdapter({
      permissions: { camera: "askable", microphone: "granted" },
    });

    let release = () => {};

    const microphone = {
      ...adapter.sources.microphone,
      read: async () => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });

        return adapter.sources.microphone.read();
      },
    };

    const iris = new Iris({
      permissions,
      adapter: { ...adapter, sources: { ...adapter.sources, microphone } },
    });

    const start = iris.start();

    await settle();
    release();
    await start;

    // The group looks at the microphone, and meanwhile somebody taps the button for the camera.
    const answer = iris.group("microphone", "camera").ensure();

    await settle();

    const tapped = tap(iris.permission("camera"));

    release();
    await prompts.answer("allow");
    await tapped;

    expect(await answer).toEqual({ status: "granted" });
    expect(prompts.shown).toEqual(["camera"]);
  });

  test("before start it joins a prompt, hears a no, and still says what is so", async () => {
    const { adapter, prompts } = createMockAdapter({
      permissions: { camera: "askable", microphone: "granted" },
    });

    const iris = new Iris({ permissions, adapter });
    const alone = iris.permission("camera").ensure();

    await settle();

    const together = iris.group("camera", "microphone").ensure();

    await prompts.answer("dismiss");
    await alone;

    expect(await together).toMatchObject({
      status: "askable",
      missing: ["camera"],
    });
    expect(prompts.shown).toEqual(["camera"]);
  });
});

describe("background location", () => {
  const run = {
    location: permission({ reason: "Map" }),
    backgroundLocation: permission({ reason: "Run" }),
  };

  test("before start it finds out about location first", async () => {
    const { adapter, prompts } = createMockAdapter({
      permissions: { location: "askable", backgroundLocation: "askable" },
    });

    const iris = new Iris({ permissions: run, adapter });
    const answer = iris.permission("backgroundLocation").ensure();

    await prompts.answer("allow");
    await prompts.answer("allow");

    expect((await answer).status).toBe("granted");
    expect(prompts.shown).toEqual(["location", "backgroundLocation"]);
  });

  test("before start it does not ask for location again when that is granted", async () => {
    const { adapter, prompts } = createMockAdapter({
      permissions: { location: "granted", backgroundLocation: "askable" },
    });

    const iris = new Iris({ permissions: run, adapter });
    const answer = iris.permission("backgroundLocation").ensure();

    await prompts.answer("allow");

    expect((await answer).status).toBe("granted");
    expect(prompts.shown).toEqual(["backgroundLocation"]);
  });

  test("a no to the open prompt for location is a no", async () => {
    const { adapter, prompts } = createMockAdapter({
      permissions: { location: "askable", backgroundLocation: "askable" },
    });

    const iris = new Iris({ permissions: run, adapter });

    await iris.start();

    const location = tap(iris.permission("location"));
    const background = iris.permission("backgroundLocation").ensure();

    await prompts.answer("dismiss");
    await location;

    expect((await background).status).toBe("askable");
    expect(prompts.shown).toEqual(["location"]);
  });
});
