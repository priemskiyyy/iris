import { createMockAdapter } from "src/mock/createMockAdapter";
import { platforms } from "src/mock/platforms";
import { Iris } from "src/utils/Iris";
import { openCall, permissions, settle, tap } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { describe, expect, test } from "vitest";

describe.each(platforms)("on %s", (platform) => {
  test("starting never prompts", async () => {
    const { camera, prompts } = await openCall({ platform });

    expect(camera.get().status).toBe("askable");
    expect(prompts.shown).toEqual([]);
  });

  test("a tap opens the prompt, and the answer is what comes back", async () => {
    const { camera, prompts } = await openCall({ platform });
    const answer = tap(camera);

    expect(camera.get()).toEqual({ status: "asking" });

    await prompts.answer("allow");

    expect(await answer).toEqual({ status: "granted" });
    expect(camera.get()).toEqual({ status: "granted" });
    expect(prompts.shown).toEqual(["camera"]);
  });

  test("a prompt that was dismissed can be shown again", async () => {
    const { camera, prompts } = await openCall({ platform });
    const answer = tap(camera);

    await prompts.answer("dismiss");

    expect((await answer).status).toBe("askable");

    const again = tap(camera);

    await prompts.answer("allow");

    expect((await again).status).toBe("granted");
  });

  test("a block that the platform hides is found by asking, without a prompt", async () => {
    const { camera, prompts } = await openCall({
      platform,
      start: { camera: "blocked" },
    });

    if (camera.get().status === "askable") {
      await tap(camera);
    }

    expect(camera.get().status).toBe("blocked");
    expect(prompts.shown).toEqual([]);
  });
});

test("one no blocks on iOS, and two on Android", async () => {
  const iphone = await openCall({ platform: "ios" });
  const pixel = await openCall({ platform: "android" });

  const first = tap(iphone.camera);

  await iphone.prompts.answer("refuse");

  expect((await first).status).toBe("blocked");

  const second = tap(pixel.camera);

  await pixel.prompts.answer("refuse");

  expect((await second).status).toBe("askable");

  const third = tap(pixel.camera);

  await pixel.prompts.answer("refuse");

  expect((await third).status).toBe("blocked");
});

test("two taps on one button are one prompt, and both hear the answer", async () => {
  const { camera, prompts } = await openCall();
  const state = camera.get();

  if (state.status !== "askable") {
    throw new Error(state.status);
  }

  const answers = Promise.all([state.ask(), state.ask()]);

  await prompts.answer("allow");

  expect(await answers).toEqual([{ status: "granted" }, { status: "granted" }]);
  expect(prompts.shown).toEqual(["camera"]);
});

test("the old button of a group waits for whoever is asking already, and asks for nothing", async () => {
  const { call, camera, prompts } = await openCall();
  const old = call.get();

  if (old.status !== "askable") {
    throw new Error(old.status);
  }

  const first = tap(camera);
  const second = old.ask();

  await prompts.answer("allow");

  expect((await first).status).toBe("granted");
  expect(await second).toMatchObject({
    status: "askable",
    missing: ["microphone"],
  });
  expect(prompts.shown).toEqual(["camera"]);
});

test("an old button does nothing once the state has moved on", async () => {
  const { camera, prompts, settings } = await openCall();
  const old = camera.get();

  await settings.change({ camera: "granted" });
  await settings.change({ camera: "blocked" });

  if (old.status !== "askable") {
    throw new Error(old.status);
  }

  expect((await old.ask()).status).toBe("blocked");
  expect(prompts.shown).toEqual([]);
});

test("two different buttons at once are one prompt after the other", async () => {
  const { camera, microphone, prompts } = await openCall();
  const answers = Promise.all([tap(camera), tap(microphone)]);

  await settle();

  expect(prompts.shown).toEqual(["camera"]);

  await prompts.answer("allow");

  expect(prompts.shown).toEqual(["camera", "microphone"]);

  await prompts.answer("refuse");

  expect(await answers).toMatchObject([
    { status: "granted" },
    { status: "blocked" },
  ]);
});

test("a prompt that breaks goes back to where it was, and the caller hears why", async () => {
  const { adapter } = createMockAdapter({
    permissions: { camera: "askable", microphone: "askable" },
  });

  const camera = {
    ...adapter.sources.camera,
    ask: () => Promise.reject(new Error("The camera is on fire.")),
  };

  const iris = new Iris({
    permissions,
    adapter: { ...adapter, sources: { ...adapter.sources, camera } },
  });

  await iris.start();

  const before = iris.permission("camera").get();

  await expect(tap(iris.permission("camera"))).rejects.toThrow("on fire");
  expect(iris.permission("camera").get()).toBe(before);

  // The next prompt does not wait for the one that broke.
  const next = tap(iris.permission("microphone"));

  await settle();

  expect(iris.permission("microphone").get().status).toBe("asking");
  expect(next).toBeInstanceOf(Promise);
});

test("an SDK that throws instead of rejecting is a prompt that breaks", async () => {
  const { adapter } = createMockAdapter({
    permissions: { camera: "askable", microphone: "askable" },
  });

  const camera = {
    ...adapter.sources.camera,
    ask: () => {
      throw new Error("The module is not linked.");
    },
  };

  const iris = new Iris({
    permissions,
    adapter: { ...adapter, sources: { ...adapter.sources, camera } },
  });

  await iris.start();

  await expect(tap(iris.permission("camera"))).rejects.toThrow("not linked");
  expect(iris.permission("camera").get().status).toBe("askable");
});

test("photos that are limited can be changed, and somebody who allows all of them is granted", async () => {
  const { adapter, settings } = createMockAdapter({
    permissions: { photos: "askable" },
  });

  let picked = 0;

  const photos = {
    ...adapter.sources.photos,
    change: async () => {
      picked += 1;

      return adapter.sources.photos.read();
    },
  };

  const iris = new Iris({
    permissions: { photos: permission({ reason: "Show your gallery" }) },
    adapter: { ...adapter, sources: { photos } },
  });

  const handle = iris.permission("photos");

  await iris.start();
  await settings.change({ photos: "limited" });

  const limited = handle.get();

  if (limited.status !== "limited") {
    throw new Error(limited.status);
  }

  expect(await limited.change()).toBe(handle.get());
  expect(handle.get().status).toBe("limited");
  expect(picked).toBe(1);

  await settings.change({ photos: "granted" });

  expect(await limited.change()).toEqual({ status: "granted" });
  expect(picked).toBe(1);
});

test("a picker waits for a prompt that is open", async () => {
  const { adapter, prompts } = createMockAdapter({
    permissions: { photos: "limited", camera: "askable" },
  });

  let picked = 0;

  const photos = {
    ...adapter.sources.photos,
    change: async () => {
      picked += 1;

      return adapter.sources.photos.read();
    },
  };

  const iris = new Iris({
    permissions: {
      photos: permission({ reason: "Show your gallery" }),
      camera: permission({ reason: "Take a picture" }),
    },
    adapter: { ...adapter, sources: { ...adapter.sources, photos } },
  });

  await iris.start();

  const answer = tap(iris.permission("camera"));
  const limited = iris.permission("photos").get();

  if (limited.status !== "limited") {
    throw new Error(limited.status);
  }

  const change = limited.change();

  await settle();

  expect(picked).toBe(0);

  await prompts.answer("allow");
  await Promise.all([answer, change]);

  expect(picked).toBe(1);
});

describe("background location", () => {
  const schema = {
    location: permission({ reason: "Show the map" }),
    backgroundLocation: permission({ reason: "Record your run" }),
  };

  const openRun = async (location: "askable" | "granted" = "askable") => {
    const mock = createMockAdapter({
      permissions: { location, backgroundLocation: "askable" },
    });

    const iris = new Iris({ permissions: schema, adapter: mock.adapter });

    await iris.start();

    return { ...mock, iris, background: iris.permission("backgroundLocation") };
  };

  test.each<"allow" | "allow a part">(["allow", "allow a part"])(
    "asks for location first, and then for itself after %j",
    async (reply) => {
      const { background, prompts } = await openRun();
      const answer = tap(background);

      await prompts.answer(reply);
      await prompts.answer("allow");

      expect((await answer).status).toBe("granted");
      expect(prompts.shown).toEqual(["location", "backgroundLocation"]);
    },
  );

  test("is not asked for when location was refused", async () => {
    const { background, prompts } = await openRun();
    const answer = tap(background);

    await prompts.answer("refuse");

    expect((await answer).status).toBe("blocked");
    expect(prompts.shown).toEqual(["location"]);
  });

  test("is read again after a no to location, because it often goes with it", async () => {
    const { adapter } = createMockAdapter({
      permissions: { location: "askable", backgroundLocation: "askable" },
    });

    let isRefused = false;

    // Nothing wakes this app up when a prompt closes.
    const iris = new Iris({
      permissions: schema,
      adapter: {
        ...adapter,
        sources: {
          location: {
            ...adapter.sources.location,
            ask: async () => {
              isRefused = true;

              return { status: "blocked" };
            },
          },
          backgroundLocation: {
            ...adapter.sources.backgroundLocation,
            read: async () => {
              if (isRefused) {
                return { status: "blocked" };
              }

              return adapter.sources.backgroundLocation.read();
            },
          },
        },
      },
    });

    await iris.start();

    expect((await tap(iris.permission("backgroundLocation"))).status).toBe(
      "blocked",
    );
  });

  test("asks only for itself when location is granted", async () => {
    const { background, prompts } = await openRun("granted");
    const answer = tap(background);

    await prompts.answer("allow");

    expect((await answer).status).toBe("granted");
    expect(prompts.shown).toEqual(["backgroundLocation"]);
  });

  test("an old button asks for neither", async () => {
    const { background, prompts, settings } = await openRun();
    const old = background.get();

    await settings.change({ backgroundLocation: "blocked" });

    if (old.status !== "askable") {
      throw new Error(old.status);
    }

    expect((await old.ask()).status).toBe("blocked");
    expect(prompts.shown).toEqual([]);
  });
});
