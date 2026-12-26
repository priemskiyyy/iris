// Typechecked, never run: the real browser goes in as it is.
import { expectTypeOf } from "vitest";
import { Iris, permission } from "@priemskiyyy/iris";
import type { Kind } from "@priemskiyyy/iris";
import { browser } from "src/browser";
import type { Browser } from "src/types/Browser";

export const host: Browser = globalThis;

const iris = new Iris({
  permissions: {
    camera: permission({ reason: "Scan tickets at the door" }),
    // The web has none. The shared screen still declares it, and reads "unavailable" here.
    photos: permission({ reason: "Show your gallery" }),
  },
  adapter: browser(),
});

expectTypeOf(iris.native).toEqualTypeOf<Browser["navigator"]>();
expectTypeOf<
  keyof ReturnType<typeof browser>["sources"]
>().toEqualTypeOf<Kind>();

// A browser without the Permissions API and without https.
browser({ navigator: {} });

// @ts-expect-error a browser has a navigator
browser({});

// @ts-expect-error it takes the window, not the navigator
browser(navigator);
