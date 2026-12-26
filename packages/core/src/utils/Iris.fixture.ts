import { createMockAdapter } from "src/mock/createMockAdapter";
import type { Group } from "src/types/Group";
import type { GroupHandle } from "src/types/GroupHandle";
import type { Platform } from "src/types/mock/Platform";
import type { Truth } from "src/types/mock/Truth";
import type { Permission } from "src/types/Permission";
import type { PermissionHandle } from "src/types/PermissionHandle";
import type { Source } from "src/types/Source";
import { Iris } from "src/utils/Iris";
import { permission } from "src/utils/permission";

type CallOptions = {
  platform?: Platform;
  start?: { camera?: Truth<"camera">; microphone?: Truth<"microphone"> };
};

export const permissions = {
  camera: permission({ reason: "Scan tickets" }),
  microphone: permission({ reason: "Record the talk" }),
};

/** An app that calls somebody, started on a phone where nobody was asked yet. */
export const openCall = async ({
  platform = "ios",
  start = {},
}: CallOptions = {}) => {
  const mock = createMockAdapter({
    platform,
    permissions: { camera: "askable", microphone: "askable", ...start },
  });

  const iris = new Iris({ permissions, adapter: mock.adapter, now: () => 0 });

  await iris.start();

  return {
    ...mock,
    iris,
    camera: iris.permission("camera"),
    microphone: iris.permission("microphone"),
    call: iris.group("camera", "microphone"),
  };
};

/** Taps the button that the state offers, as a screen would. */
export const tap = (
  handle: PermissionHandle | GroupHandle,
): Promise<Permission | Group> => {
  const state = handle.get();

  if (state.status !== "askable") {
    throw new Error(`There is no button to tap: ${state.status}.`);
  }

  return state.ask();
};

/** Lets everything that waits for nothing but its turn happen. */
export const settle = async () => {
  for (let index = 0; index < 30; index += 1) {
    await Promise.resolve();
  }
};

/** An Iris whose camera answers what a test says. */
export const openCamera = (source: Partial<Source<"camera">>) => {
  const { adapter } = createMockAdapter({ permissions: { camera: "askable" } });

  return new Iris({
    permissions: { camera: permissions.camera },
    adapter: {
      ...adapter,
      sources: { camera: { ...adapter.sources.camera, ...source } },
    },
  });
};
