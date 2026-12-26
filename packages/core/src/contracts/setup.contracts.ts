// Typechecked, never run: what a declaration, an adapter and `new Iris()` accept.
import { expectTypeOf } from "vitest";
import type { Adapter } from "src/types/Adapter";
import type { Kind } from "src/types/Kind";
import type { NativeConfig } from "src/types/NativeConfig";
import type { PermissionDefinition } from "src/types/PermissionDefinition";
import type { PermissionSchema } from "src/types/PermissionSchema";
import { getNativeConfig } from "src/utils/getNativeConfig";
import { Iris } from "src/utils/Iris";
import { permission } from "src/utils/permission";

type Sdk = { version: string };

declare const phone: Adapter<Kind, Sdk>;
declare const cameraOnly: Adapter<"camera">;
declare const anything: Adapter;
declare const declared: PermissionSchema;
declare const loose: { [kind: string]: PermissionDefinition | undefined };
declare const isIphone: boolean;
declare const sometimes: {
  camera: PermissionDefinition;
  photos?: PermissionDefinition;
};
declare const scan: (iris: Iris<Pick<typeof permissions, "camera">>) => void;

const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  photos: permission({ reason: "Show your gallery" }),
};

const iris = new Iris({ permissions, adapter: phone });

expectTypeOf(permissions.camera).toEqualTypeOf<PermissionDefinition>();
expectTypeOf(iris.native).toEqualTypeOf<Sdk>();
expectTypeOf(iris.start()).toEqualTypeOf<Promise<void>>();
expectTypeOf(getNativeConfig(permissions)).toEqualTypeOf<NativeConfig>();

// An adapter may know more kinds than the app declares.
new Iris({
  permissions: { camera: permission({ reason: "Scan" }) },
  adapter: phone,
});

// The order of a declaration does not matter.
new Iris({
  permissions: {
    backgroundLocation: permission({ reason: "Record your run" }),
    location: permission({ reason: "Show the map" }),
  },
  adapter: phone,
});

// Any Iris goes where an Iris is expected, whatever it declares.
expectTypeOf(iris).toExtend<Iris>();

// A schema that lost its names cannot say what it lacks.
new Iris({ permissions: declared, adapter: anything });

// @ts-expect-error a schema without names, which may lack a reason
new Iris({ permissions: loose, adapter: anything });

// Whoever needs a camera takes an Iris that declares more.
scan(iris);

scan(
  // @ts-expect-error this Iris declares no camera
  new Iris({
    permissions: { location: permission({ reason: "Show the map" }) },
    adapter: phone,
  }),
);

// @ts-expect-error a permission says why
permission({});

// @ts-expect-error a permission is declared with an object, so that it can say more later
permission("Scan tickets");

// @ts-expect-error a typo in what a permission takes
permission({ reason: "Scan", platfrom: "ios" });

// @ts-expect-error photos are declared, and this adapter has none
new Iris({ permissions, adapter: cameraOnly });

new Iris({
  permissions: { camra: permission({ reason: "Scan" }) },
  // @ts-expect-error a typo in the name of a kind
  adapter: phone,
});

new Iris({
  // @ts-expect-error background location needs location
  permissions: {
    backgroundLocation: permission({ reason: "Record your run" }),
  },
  adapter: phone,
});

new Iris({
  // @ts-expect-error a kind that is there only sometimes, and permission("tracking") would throw
  permissions: {
    camera: permission({ reason: "Scan" }),
    ...(isIphone && { tracking: permission({ reason: "Show fitting ads" }) }),
  },
  adapter: phone,
});

new Iris({
  // @ts-expect-error the same, with a schema for each platform
  permissions: isIphone
    ? { camera: permissions.camera, photos: permissions.photos }
    : { camera: permissions.camera },
  adapter: phone,
});

// @ts-expect-error the same, declared somewhere else
new Iris({ permissions: sometimes, adapter: phone });

new Iris({
  // @ts-expect-error a reason that nobody wrote down as one
  permissions: { camera: "Scan tickets" },
  adapter: phone,
});

// @ts-expect-error an Iris needs an adapter
new Iris({ permissions });

// @ts-expect-error the SDK belongs to who passed it in
iris.native = { version: "2" };
