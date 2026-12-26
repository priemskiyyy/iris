import { createMockAdapter } from "src/mock/createMockAdapter";
import { custom } from "src/utils/custom";
import { Iris } from "src/utils/Iris";
import { tap } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";
import { expect, test } from "vitest";

test("a kind of your own is asked for like any other", async () => {
  const { adapter } = createMockAdapter({ permissions: { camera: "askable" } });

  const iris = new Iris({
    permissions: {
      camera: permission({ reason: "Scan" }),
      health: permission({ reason: "Count your steps" }),
    },
    adapter: custom(adapter, {
      health: {
        read: async () => ({ status: "askable", proof: "platform" }),
        ask: async () => ({ status: "granted" }),
      },
    }),
  });

  await iris.start();

  expect(iris.permission("camera").get().status).toBe("askable");
  expect(await tap(iris.permission("health"))).toEqual({ status: "granted" });
});

test("a known kind can come from somewhere else, and the first adapter stays as it was", async () => {
  const { adapter } = createMockAdapter({ permissions: { camera: "askable" } });

  const granted = async (): Promise<{ status: "granted" }> => ({
    status: "granted",
  });

  const other = custom(adapter, { camera: { read: granted, ask: granted } });

  expect(await other.sources.camera.read()).toEqual({ status: "granted" });
  expect(await adapter.sources.camera.read()).toMatchObject({
    status: "askable",
  });
  expect(other.name).toBe(adapter.name);
  expect(other.settings).toBe(adapter.settings);
});

test("a kind that comes from somewhere else is not in the shared prompt any more", () => {
  const { adapter } = createMockAdapter({
    permissions: { camera: "askable", microphone: "askable" },
  });

  const granted = async (): Promise<{ status: "granted" }> => ({
    status: "granted",
  });

  const wanted: string[][] = [];

  const other = custom(
    {
      ...adapter,
      together: (kinds) => {
        wanted.push(kinds);

        return undefined;
      },
    },
    { camera: { read: granted, ask: granted } },
  );

  expect(other.together?.(["camera", "microphone"])).toBeUndefined();
  expect(wanted).toEqual([["microphone"]]);
  expect(custom(adapter, {})).not.toHaveProperty("together");
});

test("a platform with a queue of its own keeps it", () => {
  const { adapter } = createMockAdapter({ permissions: { camera: "askable" } });

  expect(custom({ ...adapter, queue: "platform" }, {}).queue).toBe("platform");
  expect(custom(adapter, {}).queue).toBe("iris");
});
