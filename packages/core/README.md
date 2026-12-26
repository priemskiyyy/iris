# @priemskiyyy/iris

The core of [Iris](https://github.com/priemskiyyy/iris): device permissions as one typed, reactive state. It depends on nothing and imports no SDK.

> Not published yet, and not seen on a real device. [What was checked](https://github.com/priemskiyyy/iris/blob/main/docs/verification.md).

```ts
import { Iris, permission } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";

const iris = new Iris({
  permissions: {
    camera: permission({ reason: "Scan tickets at the door" }),
  },
  adapter: browser(),
});

await iris.start();

const camera = await iris.permission("camera").ensure();

if (camera.status === "blocked" && camera.settings.kind === "open") {
  await camera.settings.open();
}
```

`@priemskiyyy/iris/mock` has a phone and the person who uses it, for your tests:

```ts
import { Iris, permission } from "@priemskiyyy/iris";
import { createMockAdapter } from "@priemskiyyy/iris/mock";

const { adapter, prompts, settings } = createMockAdapter({
  platform: "android",
  permissions: { camera: "askable" },
});

const iris = new Iris({
  permissions: { camera: permission({ reason: "Scan tickets" }) },
  adapter,
});

const answer = iris.permission("camera").ensure();

await prompts.answer("allow");
await answer;
await settings.change({ camera: "blocked" });
```

`@priemskiyyy/iris/testing` has a suite for an adapter of your own. [Testing](https://github.com/priemskiyyy/iris/blob/main/docs/testing.md) shows both.

A kind that Iris does not know, such as health data, goes in with `custom()`:

```ts
import { custom, Iris, permission } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";

export const iris = new Iris({
  permissions: { health: permission({ reason: "Count your steps" }) },
  adapter: custom(browser(), {
    health: {
      read: async () => ({ status: "askable", proof: "platform" }),
      ask: async () => ({ status: "granted" }),
    },
  }),
});
```
