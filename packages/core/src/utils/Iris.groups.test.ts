import { createMockAdapter } from "src/mock/createMockAdapter";
import { platforms } from "src/mock/platforms";
import type { Adapter } from "src/types/Adapter";
import type { Platform } from "src/types/mock/Platform";
import { Iris } from "src/utils/Iris";
import { openCall, permissions, settle, tap } from "src/utils/Iris.fixture";
import { IrisError } from "src/utils/IrisError";
import { permission } from "src/utils/permission";
import { describe, expect, test, vi } from "vitest";

const phones: Platform[] = ["ios", "android"];
const browsers: Platform[] = ["chrome", "safari"];

test("every platform is a phone or a browser", () => {
  expect([...phones, ...browsers]).toEqual(platforms);
});

describe.each(phones)("on %s", (platform) => {
  test("a group asks for what is missing, one after the other", async () => {
    const { call, prompts } = await openCall({ platform });

    expect(call.get()).toMatchObject({
      status: "askable",
      missing: ["camera", "microphone"],
    });

    const answer = tap(call);

    await prompts.answer("allow");

    expect(call.get()).toEqual({ status: "asking" });

    await prompts.answer("allow");

    expect(await answer).toEqual({ status: "granted" });
    expect(prompts.shown).toEqual(["camera", "microphone"]);
  });

  test("a group stops at the first no and says which", async () => {
    const { call, prompts } = await openCall({ platform });
    const answer = tap(call);

    await prompts.answer("refuse for good");

    expect(await answer).toMatchObject({ status: "blocked", by: ["camera"] });
    expect(prompts.shown).toEqual(["camera"]);
  });
});

describe.each(browsers)("on %s", (platform) => {
  test("a group asks for the camera and the microphone at once", async () => {
    const { call, prompts } = await openCall({ platform });
    const answer = tap(call);

    await prompts.answer("allow");

    expect(await answer).toEqual({ status: "granted" });
    await expect(prompts.answer("allow")).rejects.toThrow(
      "No prompt is open. Shown so far: camera, microphone.",
    );
  });

  test("a no is for both", async () => {
    const { call, prompts } = await openCall({ platform });
    const answer = tap(call);

    await prompts.answer("refuse");

    expect(await answer).toMatchObject({
      status: "blocked",
      by: ["camera", "microphone"],
    });
  });

  test("a block that nobody knew of is a no without a prompt", async () => {
    const { call, prompts } = await openCall({
      platform,
      start: { microphone: "blocked" },
    });

    expect(await call.ensure()).toMatchObject({
      status: "blocked",
      by: ["microphone"],
    });
    expect(prompts.shown).toEqual([]);
  });
});

test("a group asks only for what is missing", async () => {
  const { call, prompts } = await openCall({ start: { camera: "granted" } });

  expect(call.get()).toMatchObject({ missing: ["microphone"] });

  const answer = tap(call);

  await prompts.answer("allow");
  await answer;

  expect(prompts.shown).toEqual(["microphone"]);
});

test("limited counts as granted in a group", async () => {
  const { adapter } = createMockAdapter({
    permissions: { photos: "limited", camera: "granted" },
  });

  const iris = new Iris({
    permissions: {
      photos: permission({ reason: "Gallery" }),
      camera: permission({ reason: "Scan" }),
    },
    adapter,
  });

  await iris.start();

  expect(iris.group("photos", "camera").get()).toEqual({ status: "granted" });
});

test("what stands in the way comes first: unavailable, blocked, then what can be asked", async () => {
  const { call, settings } = await openCall({
    start: { camera: "blocked", microphone: "unavailable" },
  });

  expect(call.get()).toEqual({ status: "unavailable", by: ["microphone"] });

  await settings.change({ microphone: "askable" });

  expect(call.get()).toMatchObject({
    status: "blocked",
    by: ["camera"],
    settings: { kind: "open" },
  });

  await settings.change({ microphone: "blocked" });

  expect(call.get()).toMatchObject({ by: ["camera", "microphone"] });
});

test("a group hears only what changes it, and keeps its value until then", async () => {
  const { call, camera, iris, settings } = await openCall({
    start: { microphone: "blocked" },
  });

  let heard = 0;

  const stop = call.subscribe(() => {
    heard += 1;
  });

  const before = call.get();

  await iris.refresh();

  expect(heard).toBe(0);
  expect(call.get()).toBe(before);

  await settings.change({ camera: "granted" });

  expect(camera.get().status).toBe("granted");
  expect(heard).toBe(0);
  expect(call.get()).toBe(before);

  await settings.change({ microphone: "granted" });

  expect(heard).toBe(1);
  expect(call.get()).toEqual({ status: "granted" });

  stop();
  await settings.change({ camera: "askable" });

  expect(heard).toBe(1);
  expect(call.get().status).toBe("askable");
});

test("starting tells a group once that everything is known", async () => {
  const { adapter } = createMockAdapter({
    permissions: { camera: "granted", microphone: "granted" },
  });

  const iris = new Iris({ permissions, adapter });
  const call = iris.group("camera", "microphone");
  const seen: string[] = [];

  call.subscribe(() => {
    seen.push(call.get().status);
  });

  await iris.start();

  expect(seen).toEqual(["granted"]);
});

test("a kind that is named twice is asked for once", async () => {
  const { iris, prompts } = await openCall();
  const twice = iris.group("camera", "camera");

  expect(twice).toBe(iris.group("camera"));
  expect(twice.get()).toMatchObject({ missing: ["camera"] });

  const answer = tap(twice);

  await prompts.answer("allow");
  await answer;

  expect(prompts.shown).toEqual(["camera"]);
});

describe("one prompt for several", () => {
  const visit = {
    camera: permission({ reason: "Scan" }),
    microphone: permission({ reason: "Talk" }),
    location: permission({ reason: "Map" }),
  };

  /** A browser: the camera and the microphone share a prompt, and the location has its own. */
  const openVisit = async (reply: "granted" | "blocked" = "granted") => {
    const mock = createMockAdapter({
      platform: "chrome",
      permissions: {
        camera: "askable",
        microphone: "askable",
        location: "askable",
      },
    });

    const media: string[][] = [];

    const together: Adapter<"camera" | "microphone">["together"] = (wanted) => {
      const kinds = wanted.filter((kind) => kind !== "location");

      if (kinds.length < 2) {
        return undefined;
      }

      return {
        kinds,
        ask: async () => {
          media.push(kinds);

          return { camera: { status: reply }, microphone: { status: reply } };
        },
      };
    };

    const iris = new Iris({
      permissions: visit,
      adapter: { ...mock.adapter, together },
    });

    await iris.start();

    return { ...mock, iris, media };
  };

  test("camera and microphone ask once", async () => {
    const { iris, media, prompts } = await openVisit();

    expect(await tap(iris.group("camera", "microphone"))).toEqual({
      status: "granted",
    });
    expect(media).toEqual([["camera", "microphone"]]);
    expect(prompts.shown).toEqual([]);
  });

  test("a third one is a second prompt, and not a third", async () => {
    const { iris, media, prompts } = await openVisit();
    const answer = tap(iris.group("camera", "microphone", "location"));

    await prompts.answer("allow");

    expect(await answer).toEqual({ status: "granted" });
    expect(media).toEqual([["camera", "microphone"]]);
    expect(prompts.shown).toEqual(["location"]);
  });

  test("they are asked for in the order in which they were named", async () => {
    const { iris, media, prompts } = await openVisit();
    const answer = tap(iris.group("location", "camera", "microphone"));

    await settle();

    expect(prompts.shown).toEqual(["location"]);
    expect(media).toEqual([]);

    await prompts.answer("allow");

    expect(await answer).toEqual({ status: "granted" });
    expect(media).toEqual([["camera", "microphone"]]);
  });

  test("a no to the first prompt spares the person the second", async () => {
    const { iris, media, prompts } = await openVisit("blocked");

    expect(
      await tap(iris.group("camera", "microphone", "location")),
    ).toMatchObject({ status: "blocked", by: ["camera", "microphone"] });
    expect(media).toHaveLength(1);
    expect(prompts.shown).toEqual([]);
  });

  test("one that is missing alone uses its own prompt", async () => {
    const { iris, media, prompts, settings } = await openVisit();

    await settings.change({ camera: "granted" });

    const answer = tap(iris.group("camera", "microphone"));

    await prompts.answer("allow");

    expect(await answer).toEqual({ status: "granted" });
    expect(media).toEqual([]);
    expect(prompts.shown).toEqual(["microphone"]);
  });

  test("the adapter is not even asked about one alone", async () => {
    const { adapter, prompts } = await openVisit();
    const together = vi.fn(() => undefined);

    const iris = new Iris({
      permissions: visit,
      adapter: { ...adapter, together },
    });

    await iris.start();

    const answer = tap(iris.group("location"));

    await prompts.answer("allow");
    await answer;

    expect(together).not.toHaveBeenCalled();
  });

  test("it waits for a prompt that is open", async () => {
    const { iris, media, prompts } = await openVisit();
    const location = tap(iris.permission("location"));
    const call = tap(iris.group("camera", "microphone"));

    await settle();

    expect(prompts.shown).toEqual(["location"]);
    expect(media).toEqual([]);
    expect(iris.permission("camera").get().status).toBe("asking");

    await prompts.answer("allow");
    await Promise.all([location, call]);

    expect(media).toEqual([["camera", "microphone"]]);
  });

  test("a shared prompt that breaks puts both back", async () => {
    const { adapter } = await openVisit();

    const iris = new Iris({
      permissions: visit,
      adapter: {
        ...adapter,
        together: (kinds) => ({
          kinds,
          ask: () => Promise.reject(new Error("No camera answered.")),
        }),
      },
    });

    const call = iris.group("camera", "microphone");

    await iris.start();

    await expect(tap(call)).rejects.toThrow("No camera answered.");
    expect(call.get()).toMatchObject({
      status: "askable",
      missing: ["camera", "microphone"],
    });
  });

  test("an adapter that forgets one of them is told so", async () => {
    const { adapter } = await openVisit();

    const iris = new Iris({
      permissions: visit,
      adapter: {
        ...adapter,
        name: "mine",
        together: (kinds) => ({
          kinds,
          ask: async () => ({ camera: { status: "granted" } }),
        }),
      },
    });

    await iris.start();

    await expect(tap(iris.group("camera", "microphone"))).rejects.toThrow(
      new IrisError({
        code: "INVALID_ANSWER",
        message:
          'The adapter "mine" asked for microphone and did not say what came of it.',
      }),
    );
    expect(iris.permission("camera").get().status).toBe("granted");
    expect(iris.permission("microphone").get().status).toBe("askable");
  });
});
