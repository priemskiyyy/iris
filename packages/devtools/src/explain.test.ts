import { Iris, permission } from "@priemskiyyy/iris";
import type { DiagnosticEvent } from "@priemskiyyy/iris";
import { createMockAdapter } from "@priemskiyyy/iris/mock";
import type { Platform } from "@priemskiyyy/iris/mock";
import { explain } from "src/utils/explain";
import { expect, test } from "vitest";

const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  contacts: permission({ reason: "Find your friends" }),
};

const create = (platform: Platform) => {
  let seconds = 0;

  const phone = createMockAdapter({
    platform,
    permissions: { camera: "askable", contacts: "askable" },
  });

  const iris = new Iris({
    permissions,
    adapter: phone.adapter,
    now: () => {
      seconds += 1;

      return Date.UTC(2026, 0, 1, 10, 2, seconds);
    },
  });

  return { ...phone, iris };
};

test("why does it say blocked, although Android says that it can be asked", async () => {
  const { iris, prompts, settings } = create("android");

  await iris.start();

  for (let refusal = 0; refusal < 2; refusal += 1) {
    const answer = iris.permission("camera").ensure();

    await prompts.answer("refuse");
    await answer;
  }

  await settings.change({ camera: "askable" });

  expect(explain(iris, "camera")).toBe(
    `camera is blocked. The platform says that no prompt opens any more. The settings of the phone or of the browser can change that.

10:02:01.000Z  askable  Iris looked at the platform, at the start or after a prompt that failed.
10:02:03.000Z  asking   Somebody asked. The prompt is open, or waits for its turn.
10:02:04.000Z  askable  What the platform said when somebody asked.
10:02:05.000Z  asking   Somebody asked. The prompt is open, or waits for its turn.
10:02:06.000Z  blocked  What the platform said when somebody asked.
10:02:07.000Z  blocked  The platform says askable, as it also does without a look. So the block was kept.`,
  );
});

test("nobody started it", () => {
  const { iris } = create("ios");

  expect(explain(iris, "camera")).toBe(
    `camera is unknown. The platform has not answered yet.

Nobody called iris.start() so far.`,
  );
});

test("the SDK never answers, and that is not the fault of whoever started it", async () => {
  const { adapter } = createMockAdapter({ permissions: { camera: "askable" } });

  const iris = new Iris({
    permissions: { camera: permissions.camera },
    adapter: {
      ...adapter,
      sources: {
        camera: {
          ...adapter.sources.camera,
          read: () => new Promise(() => {}),
        },
      },
    },
  });

  iris.start().catch(expect.unreachable);

  expect(explain(iris, "camera")).toBe(
    `camera is unknown. The platform has not answered yet.

iris.start() is waiting for the SDK, which has not answered for every permission.`,
  );
});

test("an Iris that was disposed says so", () => {
  const { iris } = create("ios");

  iris.dispose();

  expect(explain(iris, "camera")).toContain(
    "This Iris was disposed before the SDK answered.",
  );
});

test("a long history that forgot this one does not ask who started it", async () => {
  const { iris, settings } = create("ios");

  await iris.start();

  for (let index = 0; index < 110; index += 1) {
    await settings.change({ contacts: "granted" });
    await settings.change({ contacts: "blocked" });
  }

  const text = `camera is askable. Asking may open a prompt.

The history no longer goes back to when this began.`;

  expect(explain(iris, "camera")).toBe(text);

  iris.dispose();

  // The SDK did answer, so nobody may say that it did not.
  expect(explain(iris, "camera")).toBe(text);
});

test("what follows the location is explained with the location", async () => {
  const phone = createMockAdapter({
    platform: "ios",
    permissions: { location: "askable", backgroundLocation: "askable" },
  });

  const iris = new Iris({
    permissions: {
      location: permission({ reason: "Show the way" }),
      backgroundLocation: permission({ reason: "Open the door" }),
    },
    adapter: phone.adapter,
    now: () => 0,
  });

  await iris.start();

  const answer = iris.permission("location").ensure();

  await phone.prompts.answer("refuse");
  await answer;

  expect(explain(iris, "backgroundLocation")).toBe(
    `backgroundLocation is blocked. The platform says that no prompt opens any more. The settings of the phone or of the browser can change that.
It needs location, so what happened to that one is here too.

00:00:00.000Z  location            askable  Iris looked at the platform, at the start or after a prompt that failed.
00:00:00.000Z  backgroundLocation  askable  Iris looked at the platform, at the start or after a prompt that failed.
00:00:00.000Z  location            asking   Somebody asked. The prompt is open, or waits for its turn.
00:00:00.000Z  location            blocked  What the platform said when somebody asked.`,
  );
});

test("every reason has a sentence of its own", () => {
  const reasons: DiagnosticEvent["because"][] = [
    "read",
    "read failed",
    "returned",
    "changed",
    "asked",
    "prompt opened",
    "prompt failed",
    "looked before asking",
    "kept: the platform did not look",
  ];

  const { iris } = create("ios");

  const text = explain(
    {
      status: iris.status,
      permission: (kind) => iris.permission(kind),
      diagnostics: {
        get: () =>
          reasons.map((because) => ({
            at: 0,
            kind: "camera",
            status: "blocked",
            because,
          })),
      },
    },
    "camera",
  );

  const sentences = text
    .split("\n")
    .slice(2)
    .map((line) => line.replace(/^\S+ {2}blocked {2}/, ""));

  expect(new Set(sentences).size).toBe(reasons.length);
  expect(sentences[reasons.indexOf("returned")]).toBe(
    "Iris looked again: somebody came back to the app, called refresh() or used the simulator.",
  );
  expect(sentences.at(-1)).toBe(
    "The platform says askable, as it also does without a look. So the block was kept.",
  );
});
