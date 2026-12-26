import { createMockAdapter } from "src/mock/createMockAdapter";
import { Iris } from "src/utils/Iris";
import { tap } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { describe, expect, test } from "vitest";

const camera = permission({ reason: "Scan tickets" });
const location = permission({ reason: "Show the way" });
const backgroundLocation = permission({ reason: "Record the run" });

describe("background location", () => {
  const openRun = async (
    start: {
      camera?: "askable";
      location?: "askable" | "blocked" | "unavailable";
    } = {},
  ) => {
    const mock = createMockAdapter({
      permissions: {
        camera: "askable",
        location: "askable",
        backgroundLocation: "askable",
        ...start,
      },
    });

    const iris = new Iris({
      permissions: { camera, location, backgroundLocation },
      adapter: mock.adapter,
    });

    await iris.start();

    return { ...mock, iris, background: iris.permission("backgroundLocation") };
  };

  test("is blocked while the location is, because asking cannot help", async () => {
    const { background, iris, settings } = await openRun({
      location: "blocked",
    });

    const heard: string[] = [];

    background.subscribe(() => heard.push(background.get().status));

    expect(background.get().status).toBe("blocked");
    expect(background.get()).toBe(iris.permission("location").get());

    await settings.change({ location: "granted" });

    expect(background.get().status).toBe("askable");
    expect(heard).toEqual(["askable"]);
  });

  test("is not there when the location is not", async () => {
    const { background } = await openRun({ location: "unavailable" });

    expect(background.get()).toEqual({ status: "unavailable" });
  });

  test("nobody is asked for the camera when the location of the group is blocked", async () => {
    const { iris, prompts } = await openRun({ location: "blocked" });
    const group = iris.group("camera", "backgroundLocation");

    expect(group.get()).toMatchObject({
      status: "blocked",
      by: ["backgroundLocation"],
    });

    expect((await group.ensure()).status).toBe("blocked");
    expect(prompts.shown).toEqual([]);
  });

  test("a group with it joins somebody who asks for the location already", async () => {
    const { iris, prompts } = await openRun();
    const first = tap(iris.permission("location"));
    const second = tap(iris.group("camera", "backgroundLocation"));

    await prompts.answer("allow");
    await prompts.answer("allow");
    await prompts.answer("allow");

    expect(await first).toEqual({ status: "granted" });
    expect(await second).toEqual({ status: "granted" });
    expect(prompts.shown).toEqual(["location", "camera", "backgroundLocation"]);
  });

  test("nobody is asked for the camera when the location is probably blocked", async () => {
    const { adapter, prompts } = createMockAdapter({
      permissions: {
        camera: "askable",
        location: "askable",
        backgroundLocation: "askable",
      },
    });

    const iris = new Iris({
      permissions: { camera, location, backgroundLocation },
      adapter: {
        ...adapter,
        sources: {
          ...adapter.sources,
          location: {
            ...adapter.sources.location,
            read: async () => ({ status: "blocked", proof: "none" }),
            ask: async () => ({ status: "blocked" }),
          },
        },
      },
    });

    await iris.start();

    expect(
      await iris.group("camera", "backgroundLocation").ensure(),
    ).toMatchObject({ status: "blocked", by: ["backgroundLocation"] });
    expect(prompts.shown).toEqual([]);
  });
});
