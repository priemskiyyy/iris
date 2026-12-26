import { createMockAdapter } from "src/mock/createMockAdapter";
import { reportError } from "src/utils/common/reportError";
import { Iris } from "src/utils/Iris";
import { openCall, tap } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { describe, expect, test } from "vitest";

const camera = permission({ reason: "Scan tickets" });

describe("a listener that acts at once", () => {
  test("does not change what came of asking", async () => {
    const { camera, prompts } = await openCall();
    const answer = tap(camera);
    let isFirst = true;

    camera.subscribe(() => {
      if (isFirst && camera.get().status === "askable") {
        isFirst = false;
        tap(camera).catch(reportError);
      }
    });

    await prompts.answer("dismiss");

    expect((await answer).status).toBe("askable");
  });

  test("a part that is changed at once still counts as a yes", async () => {
    const { adapter, prompts } = createMockAdapter({
      permissions: { photos: "askable", camera: "askable" },
    });

    const iris = new Iris({
      permissions: { photos: permission({ reason: "Show them" }), camera },
      adapter,
    });

    await iris.start();

    const photos = iris.permission("photos");
    let isFirst = true;

    photos.subscribe(() => {
      const state = photos.get();

      if (isFirst && state.status === "limited") {
        isFirst = false;
        state.change().catch(reportError);
      }
    });

    tap(iris.group("photos", "camera")).catch(reportError);
    await prompts.answer("allow a part");
    await prompts.answer("dismiss");

    expect(prompts.shown).toEqual(["photos", "photos", "camera"]);
  });

  test("the diagnostics say what is so already", async () => {
    const { camera, iris, settings } = await openCall();
    const seen: string[] = [];

    iris.diagnostics.subscribe(() => {
      const event = iris.diagnostics.get().at(-1);

      if (event?.kind === "camera") {
        seen.push(`${event.status}, and it is ${camera.get().status}`);
      }
    });

    await settings.change({ camera: "granted" });

    expect(seen).toEqual(["granted, and it is granted"]);
  });
});
