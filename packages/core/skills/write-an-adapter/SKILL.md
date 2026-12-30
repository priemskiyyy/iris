---
name: write-an-adapter
description: "Use when Iris has to read permissions from an SDK that has no adapter yet, or when one kind comes from somewhere else than the rest, such as health data: adding a kind with `custom()`, writing an `Adapter` or a `Source`, choosing `proof`, reporting changes with `watch`, one prompt for several kinds with `together`, and proving it with `testPermissionAdapter`. Not for using permissions in an app (ask-for-a-permission)."
metadata:
  purpose: "Teach how to connect an SDK to Iris without lying about what the SDK knows: how to read without a prompt, when an answer is proven, and how to test the adapter over a fake."
  type: core
  library: "@priemskiyyy/iris"
  library_version: "0.1.1"
sources:
  - src/types/Adapter.ts
  - src/types/Source.ts
  - src/types/Answer.ts
  - src/utils/custom.ts
  - src/testing/adapterLaws.ts
  - priemskiyyy/iris:docs/adapters.md
  - priemskiyyy/iris:docs/testing.md
requires: []
---

# Writing an adapter

## Rules

- `read` never opens a prompt. Iris calls it at the start and whenever the person comes back.
- Say `proof: "platform"` only when the SDK really knows that asking will show a prompt. Say `proof: "none"` when a block may be hidden behind it, as on Android and in Safari.
- Say `{ status: "blocked", proof: "none" }` when the SDK remembers a block that somebody may have taken back.
- Say `blocked` only when the SDK says that no prompt opens any more. After a plain no, say `{ status: "askable", proof: "none" }`: on Android the person can be asked once more.
- An answer that you do not know is an error, not a state. Throw, and Iris keeps what it had.
- Pass the SDK in and type only what you use of it. The adapter imports no SDK.
- `watch` returns a function that takes every listener away.
- Read the source of the SDK before you believe its documentation, and write down what only a device can show.

## One more kind

`custom` adds a kind to an adapter that you have, or takes a known one from somewhere else.

```ts
import { custom, Iris, permission } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";
import { sdk } from "src/sdk";

const adapter = custom(browser(), {
  health: {
    read: async () => {
      if (await sdk.isAllowed()) {
        return { status: "granted" };
      }

      return { status: "askable", proof: "none" };
    },
    ask: async () => {
      if (await sdk.request()) {
        return { status: "granted" };
      }

      return { status: "askable", proof: "none" };
    },
  },
});

export const iris = new Iris({
  permissions: { health: permission({ reason: "Count your steps" }) },
  adapter,
});
```

```ts
// src/sdk.ts
export const sdk = {
  isAllowed: () => Promise.resolve(false),
  request: () => Promise.resolve(true),
};
```

## A whole adapter

```ts
// src/health.ts
import type { Adapter } from "@priemskiyyy/iris";

export type HealthSdk = {
  isAllowed: () => Promise<boolean>;
  request: () => Promise<boolean>;
  onActive: (listener: () => void) => () => void;
};

export const health = (sdk: HealthSdk): Adapter<"health", HealthSdk> => ({
  name: "health",
  native: sdk,
  settings: { kind: "explain" },
  sources: {
    health: {
      read: async () => {
        if (await sdk.isAllowed()) {
          return { status: "granted" };
        }

        return { status: "askable", proof: "none" };
      },
      ask: async () => {
        if (await sdk.request()) {
          return { status: "granted" };
        }

        return { status: "askable", proof: "none" };
      },
    },
  },
  watch: (look) => sdk.onActive(() => look("returned")),
});
```

- Call `look("returned")` when the person comes back, and `look("changed")` only when the platform says that something changed. Iris believes a "changed" more.
- `photos`, `contacts` and `location` also need `change`, which opens what the platform has to choose another part.
- `together` is for a platform with one prompt for several kinds. Return `undefined` when it has none for what is wanted.
- `queue: "platform"` is for a platform that lets prompts wait for each other by itself.

## The test

```ts
import { testPermissionAdapter } from "@priemskiyyy/iris/testing";
import { health } from "src/health";

testPermissionAdapter("health", () => {
  const listeners = new Set<() => void>();
  let isAllowed = false;
  let prompts = 0;

  const adapter = health({
    isAllowed: async () => isAllowed,
    request: async () => {
      prompts += 1;
      isAllowed = true;

      return true;
    },
    onActive: (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
  });

  return {
    adapter,
    prompts: () => prompts,
    listeners: () => listeners.size,
    comeBack: () => listeners.forEach((notify) => notify()),
  };
});
```

The person of the suite allows everything. Write your own tests for a no, for a block and for an SDK that throws. All of it runs over a fake, so say plainly that no device was used until one was.

## Common mistakes

- **`proof: "platform"` on Android.** The person is then sent to a prompt that never opens.
- **Working out a block from "asked before and not granted".** On Android a refused permission can often be asked for once more.
- **Catching what the SDK throws and saying `unavailable`.** The device has it. Let it throw.
