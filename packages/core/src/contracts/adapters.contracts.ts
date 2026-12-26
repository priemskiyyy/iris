// Typechecked, never run: what somebody who writes an adapter or a kind of their own has to keep.
import { expectTypeOf } from "vitest";
import type { Adapter } from "src/types/Adapter";
import type { Answer } from "src/types/Answer";
import type { Kind } from "src/types/Kind";
import type { Source } from "src/types/Source";
import { custom } from "src/utils/custom";
import { Iris } from "src/utils/Iris";
import { permission } from "src/utils/permission";

type Sdk = { version: string };

declare const phone: Adapter<Kind, Sdk>;
declare const health: Source<"health">;
declare const camera: Source<"camera">;
declare const photos: Source<"photos">;
declare const read: () => Promise<{ status: "granted" }>;
declare const part: () => Promise<{ status: "limited" }>;

const adapter = custom(phone, { health });

expectTypeOf(adapter).toEqualTypeOf<Adapter<Kind | "health", Sdk>>();

const iris = new Iris({
  permissions: {
    camera: permission({ reason: "Scan" }),
    health: permission({ reason: "Count your steps" }),
  },
  adapter,
});

expectTypeOf(iris.permission("health").kind).toEqualTypeOf<"health">();

// One of the known kinds can come from somewhere else.
custom(phone, { camera });

// Written where it is used, without a type.
custom(phone, { health: { read, ask: read } });

new Iris({
  permissions: { health: permission({ reason: "Count your steps" }) },
  // @ts-expect-error health is declared, and nobody added it
  adapter: phone,
});

// @ts-expect-error a source also has to ask
custom(phone, { health: { read } });

// @ts-expect-error only photos, contacts and location can be granted in part, so no screen would answer this
custom(phone, { health: { read: part, ask: read } });

// @ts-expect-error a camera is never granted in part
custom(phone, { camera: { read, ask: part } });

// @ts-expect-error photos can be limited, and then somebody wants to change it
custom(phone, { photos: { read, ask: read } });

custom(phone, { photos: { read: part, ask: read, change: read } });

export const guess: Answer = {
  status: "askable",
  // @ts-expect-error an answer that may be wrong has to say so
  proof: undefined,
};

// @ts-expect-error "askable" says whether it can be believed
export const silent: Answer = { status: "askable" };

// @ts-expect-error an answer is what the platform says, and it never says "asking"
export const asking: Answer = { status: "asking" };

// Whoever does not care about the kind takes any source.
expectTypeOf(camera).toExtend<Source>();
expectTypeOf(photos).toExtend<Source>();

// @ts-expect-error a list of sources has one for every kind that it promises
export const incomplete: Adapter<"camera" | "photos">["sources"] = { camera };

// @ts-expect-error a camera is never granted in part, also not together with others
export const both: Adapter<"camera">["together"] = (kinds) => ({
  kinds,
  ask: async () => ({ camera: { status: "limited" } }),
});

// @ts-expect-error a shared prompt says which kinds it covers, so that Iris asks for the others itself
export const silentPrompt: Adapter<"camera">["together"] = () => ({
  ask: async () => ({ camera: { status: "granted" } }),
});

export const queued: Adapter<"camera"> = {
  name: "mine",
  native: undefined,
  sources: { camera },
  settings: { kind: "explain" },
  watch: () => () => {},
  // @ts-expect-error either Iris or the platform makes prompts wait
  queue: "nobody",
};
