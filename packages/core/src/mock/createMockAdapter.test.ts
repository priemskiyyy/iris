import { createMockAdapter } from "src/mock/createMockAdapter";
import { platforms } from "src/mock/platforms";
import type { Answer } from "src/types/Answer";
import type { Cause } from "src/types/Cause";
import type { Platform } from "src/types/mock/Platform";
import type { Reply } from "src/types/mock/Reply";
import type { Truth } from "src/types/mock/Truth";
import { describe, expect, test } from "vitest";

const openCamera = (
  platform: Platform,
  camera: "askable" | "blocked" = "askable",
) => {
  const mock = createMockAdapter({ platform, permissions: { camera } });

  return { ...mock, camera: mock.adapter.sources.camera };
};

test.each<[Platform, Answer]>([
  ["ios", { status: "askable", proof: "platform" }],
  ["android", { status: "askable", proof: "none" }],
  ["chrome", { status: "askable", proof: "none" }],
  ["safari", { status: "askable", proof: "none" }],
])(
  "on %s, before anybody asked, the camera is %j",
  async (platform, answer) => {
    expect(await openCamera(platform).camera.read()).toEqual(answer);
  },
);

test.each<[Platform, Answer]>([
  ["ios", { status: "blocked" }],
  ["android", { status: "askable", proof: "none" }],
  ["chrome", { status: "blocked" }],
  ["safari", { status: "askable", proof: "none" }],
])("on %s, a block that nobody asked about is %j", async (platform, answer) => {
  const { camera, prompts } = openCamera(platform, "blocked");

  expect(await camera.read()).toEqual(answer);

  // Asking is what makes the platform admit it, and nobody sees a prompt.
  expect(await camera.ask()).toEqual({ status: "blocked" });
  expect(await camera.read()).toEqual({ status: "blocked" });
  expect(prompts.shown).toEqual([]);
});

describe.each(platforms)("on %s", (platform) => {
  test("a change in Settings hides what was known before", async () => {
    const { camera, settings } = openCamera(platform, "blocked");
    const before = await camera.read();

    await camera.ask();
    await settings.change({ camera: "blocked" });

    expect(await camera.read()).toEqual(before);
  });

  test("every reply does what it says", async () => {
    const allowed = openCamera(platform);
    const yes = allowed.camera.ask();

    await allowed.prompts.answer("allow");

    expect(await yes).toEqual({ status: "granted" });

    const refused = openCamera(platform);
    const no = refused.camera.ask();

    await refused.prompts.answer("refuse for good");

    expect(await no).toEqual({ status: "blocked" });

    const dismissed = openCamera(platform);
    const later = dismissed.camera.ask();

    await dismissed.prompts.answer("dismiss");

    expect((await later).status).toBe("askable");
  });
});

describe("the camera and the microphone together", () => {
  const openBoth = (platform: Platform, camera: Truth<"camera"> = "askable") =>
    createMockAdapter({
      platform,
      permissions: { camera, microphone: "askable", location: "askable" },
    });

  const ask = (
    { adapter }: ReturnType<typeof openBoth>,
    ...wanted: string[]
  ) => {
    const prompt = adapter.together?.(wanted);

    if (prompt === undefined) {
      throw new Error(`There is no prompt for ${wanted.join(" and ")}.`);
    }

    return prompt.ask();
  };

  test.each<[Platform, boolean]>([
    ["ios", false],
    ["android", false],
    ["chrome", true],
    ["safari", true],
  ])("are one prompt on %s: %j", (platform, isOne) => {
    const { adapter } = openBoth(platform);
    const prompt = adapter.together?.(["camera", "location", "microphone"]);

    expect(prompt?.kinds).toEqual(isOne ? ["camera", "microphone"] : undefined);
    expect(adapter.together?.(["camera", "location"])).toBeUndefined();
  });

  test.each<[Reply<"camera">, Answer]>([
    ["allow", { status: "granted" }],
    ["refuse", { status: "blocked" }],
    ["dismiss", { status: "askable", proof: "none" }],
  ])("in a browser, %j is the answer for both", async (reply, answer) => {
    const mock = openBoth("safari");
    const answers = ask(mock, "camera", "microphone");

    await mock.prompts.answer(reply);

    expect(await answers).toEqual({ camera: answer, microphone: answer });
    expect(mock.prompts.shown).toEqual(["camera", "microphone"]);
  });

  test("one that was allowed before is not asked about", async () => {
    const mock = openBoth("chrome", "granted");
    const answers = ask(mock, "camera", "microphone");

    await mock.prompts.answer("refuse");

    expect(await answers).toEqual({
      camera: { status: "granted" },
      microphone: { status: "blocked" },
    });
    expect(mock.prompts.shown).toEqual(["microphone"]);
  });

  test("a block of one says no to both, without a prompt", async () => {
    const mock = openBoth("safari", "blocked");

    expect(await ask(mock, "camera", "microphone")).toEqual({
      camera: { status: "blocked" },
      microphone: { status: "askable", proof: "none" },
    });
    expect(mock.prompts.shown).toEqual([]);
  });

  test("overlapping another prompt is a mistake here too", async () => {
    const mock = openBoth("chrome");
    const first = ask(mock, "camera", "microphone");

    await expect(mock.adapter.sources.location.ask()).rejects.toThrow(
      '"location" was asked for while the prompt for "camera" and "microphone" was open. The platform would drop one of them.',
    );
    expect(first).toBeInstanceOf(Promise);
  });
});

test("photos can be allowed in part", async () => {
  const { adapter, prompts } = createMockAdapter({
    permissions: { photos: "askable" },
  });

  const answer = adapter.sources.photos.ask();

  await prompts.answer("allow a part");

  expect(await answer).toEqual({ status: "limited" });
});

test.each<[Reply<"photos">, Answer]>([
  ["allow", { status: "granted" }],
  ["allow a part", { status: "limited" }],
  ["refuse", { status: "limited" }],
  ["refuse for good", { status: "limited" }],
  ["dismiss", { status: "limited" }],
])(
  "changing the part opens something, and somebody says %j to it",
  async (reply, answer) => {
    const { adapter, prompts } = createMockAdapter({
      platform: "android",
      permissions: { photos: "limited" },
    });

    const changing = adapter.sources.photos.change();

    await prompts.answer(reply);

    expect(await changing).toEqual(answer);
    expect(await adapter.sources.photos.read()).toEqual(answer);
    expect(prompts.shown).toEqual(["photos"]);
  },
);

test("the picker of an iPhone has no button for all of them", async () => {
  const { adapter, prompts, settings } = createMockAdapter({
    platform: "ios",
    permissions: { photos: "limited" },
  });

  const changing = adapter.sources.photos.change();

  await prompts.answer("allow");

  expect(await changing).toEqual({ status: "limited" });

  await settings.change({ photos: "granted" });

  expect(await adapter.sources.photos.read()).toEqual({ status: "granted" });
});

test("there is nothing to change about what is allowed or blocked", async () => {
  const { adapter, prompts } = createMockAdapter({
    permissions: { photos: "granted", contacts: "blocked" },
  });

  expect(await adapter.sources.photos.change()).toEqual({ status: "granted" });
  expect(await adapter.sources.contacts.change()).toEqual({
    status: "blocked",
  });
  expect(prompts.shown).toEqual([]);
});

test("an iPhone changes the location in Settings, and nothing opens in the app", async () => {
  const { adapter, prompts, settings } = createMockAdapter({
    platform: "ios",
    permissions: { location: "limited" },
  });

  expect(await adapter.sources.location.change()).toEqual({
    status: "limited",
  });
  expect(prompts.shown).toEqual([]);

  await settings.change({ location: "granted" });

  expect(await adapter.sources.location.read()).toEqual({ status: "granted" });
});

test("two prompts at once are a mistake, and the message says which", async () => {
  const { adapter } = createMockAdapter({
    permissions: { camera: "askable", microphone: "askable" },
  });

  const first = adapter.sources.camera.ask();

  await expect(adapter.sources.microphone.ask()).rejects.toThrow(
    '"microphone" was asked for while the prompt for "camera" was open. The platform would drop one of them.',
  );
  expect(first).toBeInstanceOf(Promise);
});

test("answering a prompt that is not open is a mistake, and the message says what was shown", async () => {
  const { camera, prompts } = openCamera("ios");

  await expect(prompts.answer("allow")).rejects.toThrow(
    "No prompt is open. Shown so far: none.",
  );

  const answer = camera.ask();

  await prompts.answer("allow");
  await answer;

  await expect(prompts.answer("allow")).rejects.toThrow(
    "No prompt is open. Shown so far: camera.",
  );
});

test.each<[Platform, Cause[]]>([
  ["ios", ["returned"]],
  ["android", ["returned"]],
  ["chrome", ["changed", "returned"]],
  ["safari", ["returned"]],
])("on %s, a change in Settings is heard as %j", async (platform, expected) => {
  const { adapter, app, settings } = openCamera(platform);
  const causes: Cause[] = [];

  adapter.watch((cause) => {
    causes.push(cause);
  });

  await settings.change({ camera: "granted" });

  expect(causes).toEqual(expected);

  await app.resume();

  expect(causes).toEqual([...expected, "returned"]);
});

test("whoever watches hears that the person came back, until they stop", async () => {
  const { adapter, app, settings } = openCamera("ios");
  const causes: Cause[] = [];

  const stop = adapter.watch((cause) => {
    causes.push(cause);
  });

  await app.resume();
  await settings.change({ camera: "granted" });

  expect(causes).toEqual(["returned", "returned"]);

  stop();
  await app.resume();

  expect(causes).toHaveLength(2);
});

test("a phone has Settings to open, and a browser can only explain", () => {
  const kinds = platforms.map(
    (platform) => openCamera(platform).adapter.settings.kind,
  );

  expect(platforms).toEqual(["ios", "android", "chrome", "safari"]);
  expect(kinds).toEqual(["open", "open", "explain", "explain"]);
});
