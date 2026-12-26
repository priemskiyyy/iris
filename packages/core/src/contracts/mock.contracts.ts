// Typechecked, never run: the test kit cannot reach a state that no phone has.
import { expectTypeOf } from "vitest";
import { createMockAdapter } from "src/mock/createMockAdapter";
import { createStates } from "src/mock/createStates";
import { platforms } from "src/mock/platforms";
import type { Platform } from "src/types/mock/Platform";
import type { Permission } from "src/types/Permission";
import { Iris } from "src/utils/Iris";
import { permission } from "src/utils/permission";

const permissions = {
  camera: permission({ reason: "Scan tickets" }),
  photos: permission({ reason: "Show your gallery" }),
};

const mock = createMockAdapter({
  permissions: { camera: "askable", photos: "limited" },
  platform: "safari",
});

export const iris = new Iris({ permissions, adapter: mock.adapter });

expectTypeOf(iris.native).toEqualTypeOf<undefined>();
expectTypeOf(mock.prompts.shown).toEqualTypeOf<("camera" | "photos")[]>();
expectTypeOf(mock.prompts.answer("allow")).toEqualTypeOf<Promise<void>>();
expectTypeOf(platforms).toExtend<Platform[]>();

await mock.settings.change({ camera: "blocked" });

// @ts-expect-error location is not part of this mock
await mock.settings.change({ location: "granted" });

// @ts-expect-error a camera is never limited, also not in a test
await mock.settings.change({ camera: "limited" });

// @ts-expect-error a person cannot answer this
await mock.prompts.answer("maybe");

const scanner = createMockAdapter({ permissions: { camera: "askable" } });

await mock.prompts.answer("allow a part");

// @ts-expect-error a prompt for the camera has no such button
await scanner.prompts.answer("allow a part");

// @ts-expect-error a camera is never limited, also not in a test
createMockAdapter({ permissions: { camera: "limited" } });

// @ts-expect-error there is no such platform
createMockAdapter({ permissions: { camera: "askable" }, platform: "firefox" });

new Iris({
  permissions,
  // @ts-expect-error photos are declared, and this mock has none
  adapter: createMockAdapter({ permissions: { camera: "askable" } }).adapter,
});

const states = createStates("photos");

expectTypeOf(states.limited.change).toBeFunction();
expectTypeOf(states).toHaveProperty("blocked");

expectTypeOf<keyof typeof states>().toEqualTypeOf<
  Permission<"photos">["status"]
>();

// @ts-expect-error a camera has no such state
export const never = createStates("camera").limited;
