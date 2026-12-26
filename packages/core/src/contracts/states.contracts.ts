// Typechecked, never run: what a state offers, and what it does not.
import { match } from "ts-pattern";
import { expectTypeOf } from "vitest";
import type { Adapter } from "src/types/Adapter";
import type { Group } from "src/types/Group";
import type { GroupHandle } from "src/types/GroupHandle";
import type { Kind } from "src/types/Kind";
import type { Permission } from "src/types/Permission";
import type { PermissionHandle } from "src/types/PermissionHandle";
import type { Settled } from "src/types/Settled";
import { Iris } from "src/utils/Iris";
import { permission } from "src/utils/permission";

declare const phone: Adapter<Kind>;
declare const kind: string;

const iris = new Iris({
  permissions: {
    camera: permission({ reason: "Scan tickets at the door" }),
    microphone: permission({ reason: "Talk to the door" }),
    photos: permission({ reason: "Show your gallery" }),
  },
  adapter: phone,
});

const camera = iris.permission("camera").get();
const photos = iris.permission("photos").get();
const call = iris.group("camera", "microphone").get();

expectTypeOf(iris.permission("camera")).toEqualTypeOf<
  PermissionHandle<"camera">
>();

expectTypeOf(iris.permission("camera").kind).toEqualTypeOf<"camera">();

expectTypeOf(iris.group("camera", "microphone")).toEqualTypeOf<
  GroupHandle<"camera" | "microphone">
>();

expectTypeOf(iris.status.get().state).toEqualTypeOf<
  "idle" | "loading" | "ready" | "disposed"
>();

match(camera)
  .with({ status: "unknown" }, { status: "asking" }, () => "wait")
  .with({ status: "askable" }, ({ ask }) => ask)
  .with({ status: "granted" }, () => "scan")
  .with(
    { status: "blocked", settings: { kind: "open" } },
    ({ settings }) => settings.open,
  )
  .with({ status: "blocked", settings: { kind: "explain" } }, () => "explain")
  .with({ status: "unavailable" }, () => "no camera")
  .exhaustive();

match(photos)
  .with({ status: "unknown" }, { status: "asking" }, () => "wait")
  .with({ status: "askable" }, { status: "blocked" }, () => "ask")
  .with({ status: "granted" }, { status: "unavailable" }, () => "done")
  // @ts-expect-error photos can be limited, and nobody answered that
  .exhaustive();

match(camera)
  .with({ status: "unknown" }, { status: "asking" }, () => "wait")
  .with({ status: "askable" }, { status: "granted" }, () => "scan")
  .with({ status: "blocked", settings: { kind: "open" } }, () => "open")
  .with({ status: "unavailable" }, () => "no camera")
  // @ts-expect-error the web cannot open Settings, and nobody explained it
  .exhaustive();

// @ts-expect-error nobody knows yet whether it can be asked
camera.ask();

// @ts-expect-error a camera is never limited
if (camera.status === "limited") {
  expectTypeOf(camera).toBeNever();
}

if (camera.status === "blocked") {
  // @ts-expect-error the web has no Settings to open, so both have to be answered
  camera.settings.open();
}

if (camera.status === "askable") {
  expectTypeOf(camera.ask()).toEqualTypeOf<Promise<Permission<"camera">>>();
}

if (photos.status === "limited") {
  expectTypeOf(photos.change()).toEqualTypeOf<Promise<Permission<"photos">>>();
}

if (photos.status === "granted") {
  // @ts-expect-error there is nothing to add when all of it is granted
  photos.change();
}

// Somebody who only has the name as a string has to expect a limited one.
expectTypeOf<Permission["status"]>().toEqualTypeOf<
  Permission<"photos">["status"]
>();

if (call.status === "askable") {
  expectTypeOf(call.missing[0]).toEqualTypeOf<"camera" | "microphone">();
  expectTypeOf(call.ask()).toEqualTypeOf<
    Promise<Group<"camera" | "microphone">>
  >();
}

if (call.status === "blocked") {
  expectTypeOf(call.by).toExtend<("camera" | "microphone")[]>();
  expectTypeOf(call.by[0]).toEqualTypeOf<"camera" | "microphone">();
}

// @ts-expect-error a group counts limited as granted, so it is never limited itself
if (call.status === "limited") {
  expectTypeOf(call).toBeNever();
}

// @ts-expect-error location is not declared
iris.permission("location");

// @ts-expect-error a string may be any name, also one that is not declared
iris.permission(kind);

// @ts-expect-error location is not declared, so it is in no group
iris.group("camera", "location");

// @ts-expect-error a group of nothing would always be granted
iris.group();

export const save = async () => {
  const answer = await iris.permission("photos").ensure();

  expectTypeOf(answer).toEqualTypeOf<Settled<Permission<"photos">>>();
  expectTypeOf(answer.status).toEqualTypeOf<
    "askable" | "granted" | "limited" | "blocked" | "unavailable"
  >();

  // @ts-expect-error it is settled, so it is never still unknown
  if (answer.status === "unknown") {
    return;
  }

  const group = await iris.group("camera", "microphone").ensure();

  // @ts-expect-error it is settled, so no prompt is open
  if (group.status === "asking") {
    return;
  }

  return match(answer)
    .with({ status: "granted" }, { status: "limited" }, () => true)
    .with({ status: "askable" }, { status: "blocked" }, () => false)
    .with({ status: "unavailable" }, () => false)
    .exhaustive();
};
