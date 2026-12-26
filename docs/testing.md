---
title: Testing
description: "A phone and a person for your tests, every state for your previews, and a suite for an adapter of your own."
---

# Testing

`@priemskiyyy/iris/mock` has a phone and the person who holds it. It behaves as the platform does: iOS asks once, Android twice, Safari hides a block, and Chrome reports a change at once. Nothing waits for a timer. [What of that was seen](./verification.md), and what was only read, is another question: nobody has watched Safari itself yet.

## A phone and a person

```ts
import { Iris, permission } from "@priemskiyyy/iris";
import { createMockAdapter } from "@priemskiyyy/iris/mock";
import { expect, test } from "vitest";

test("whoever refuses can change it in Settings", async () => {
  const { adapter, prompts, settings } = createMockAdapter({
    platform: "ios",
    permissions: { camera: "askable" },
  });

  const iris = new Iris({
    permissions: { camera: permission({ reason: "Scan tickets" }) },
    adapter,
  });

  await iris.start();

  const answer = iris.permission("camera").ensure();

  await prompts.answer("refuse");

  expect((await answer).status).toBe("blocked");

  await settings.change({ camera: "granted" });

  expect(iris.permission("camera").get().status).toBe("granted");
  expect(prompts.shown).toEqual(["camera"]);
});
```

| What                       | Does                                                                                     |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| `prompts.answer(reply)`    | Answers the open prompt: `allow`, `allow a part`, `refuse`, `refuse for good`, `dismiss` |
| `prompts.shown`            | Every prompt that was really shown, in order                                             |
| `settings.change(changes)` | The person leaves the app, changes something in Settings and comes back                  |
| `app.resume()`             | The person was away, and changed nothing                                                 |

It throws when a test answers a prompt that is not open, and when two prompts overlap. Only `photos`, `contacts` and `location` can be allowed in part.

`change()` opens something too, and `prompts.answer` answers it. With "allow" everything is `granted`, and with any other reply it stays `limited`. An iPhone differs: its picker has no button for everything, and the exact location is only in Settings, so there nothing opens.

## A screen

A screen that reads its permissions with the hooks takes the Iris of the test from the provider.

```tsx
// src/Scanner.test.tsx
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Iris, permission } from "@priemskiyyy/iris";
import { IrisProvider, usePermission } from "@priemskiyyy/iris-react";
import { createMockAdapter } from "@priemskiyyy/iris/mock";
import { expect, test } from "vitest";

// In your app these two come from their own files.
const permissions = { camera: permission({ reason: "Scan tickets" }) };

const Scanner = () => {
  const camera = usePermission("camera");

  if (camera.status === "askable") {
    return <button onClick={camera.ask}>Scan a ticket</button>;
  }

  return <p>{camera.status}</p>;
};

test("whoever allows the camera can scan", async () => {
  const { adapter, prompts } = createMockAdapter({
    permissions: { camera: "askable" },
  });

  const iris = new Iris({ permissions, adapter });

  await iris.start();

  render(
    <IrisProvider iris={iris}>
      <Scanner />
    </IrisProvider>,
  );

  fireEvent.click(screen.getByRole("button", { name: "Scan a ticket" }));
  await act(() => prompts.answer("allow"));

  expect(screen.getByText("granted").textContent).toBe("granted");
});
```

- **`act` belongs around everything that the person does:** `prompts.answer`, `settings.change` and `app.resume`. They change what the screen shows. In Jest, and in Vitest with `globals`, React warns without it.
- **Take your real `permissions`.** Once `Register` knows your Iris, the provider takes only one that declares the same.
- **A screen that imports `iris` from your own file cannot see the mock.** Take the Iris with `useIris()` there, or pass a handle.

## On every platform

`platforms` runs one test on all four.

```ts
import { Iris, permission } from "@priemskiyyy/iris";
import { createMockAdapter, platforms } from "@priemskiyyy/iris/mock";
import { expect, test } from "vitest";

test.each(platforms)("starting on %s asks nobody", async (platform) => {
  const { adapter, prompts } = createMockAdapter({
    platform,
    permissions: { camera: "askable" },
  });

  const iris = new Iris({
    permissions: { camera: permission({ reason: "Scan tickets" }) },
    adapter,
  });

  await iris.start();

  expect(prompts.shown).toEqual([]);
});
```

- **The camera and the microphone are one prompt in a browser**, here too. So a group takes one answer on `chrome` and `safari`, and two on `ios` and `android`.
- **The mock has what you declare.** Its Chrome can have photos, and no real one has: [`browser()`](./adapters.md) knows the camera, the microphone and the location, and says `unavailable` for the rest.

## Every state on one page

`createStates` gives each state that a kind can have, for previews and screenshots. A new state does not compile until it is there.

```tsx
import type { Permission } from "@priemskiyyy/iris";
import { createStates } from "@priemskiyyy/iris/mock";

const Scanner = ({ camera }: { camera: Permission<"camera"> }) => (
  <p>{camera.status}</p>
);

export const Gallery = () =>
  Object.values(createStates("camera", "safari")).map((camera) => (
    <Scanner key={camera.status} camera={camera} />
  ));
```

That screen gets its state from outside. One that reads it with a hook goes into [the gallery](./devtools.md#the-gallery), which has an Iris for each state. In a test, look at the gallery after `await act(async () => {})`: in the very first render every state is still `unknown`.

## With Jest

The packages are ES modules, and Jest leaves `node_modules` as it is. So the first import fails with "Jest encountered an unexpected token". Add `@priemskiyyy` to what Jest compiles, in your `package.json`. With `jest-expo`:

```json
{
  "jest": {
    "preset": "jest-expo",
    "transformIgnorePatterns": [
      "/node_modules/(?!(\\.pnpm|react-native|@react-native|expo|@expo|@priemskiyyy))",
      "/node_modules/react-native-reanimated/plugin/",
      "/node_modules/@react-native/babel-preset/"
    ]
  }
}
```

Without Expo:

```json
{
  "jest": {
    "preset": "@react-native/jest-preset",
    "transformIgnorePatterns": [
      "node_modules/(?!(\\.pnpm|react-native|@react-native|@priemskiyyy)(/|$))"
    ]
  }
}
```

Your list takes the place of the one in the preset, so add the other packages that your app needs. The mock works in both. `testPermissionAdapter` needs Vitest.

## An adapter of your own

`testPermissionAdapter` from `@priemskiyyy/iris/testing` runs in your Vitest, over a fake of your SDK. It checks what every adapter keeps: reading never prompts, asking says what came of it and reading agrees, one prompt for several covers only what is wanted and answers for each of them, somebody who comes back is `returned` and not `changed`, and nothing listens after it was told to stop.

```ts
import type { Adapter } from "@priemskiyyy/iris";
import { testPermissionAdapter } from "@priemskiyyy/iris/testing";

testPermissionAdapter("health", () => {
  const listeners = new Set<() => void>();
  let isAllowed = false;
  let prompts = 0;

  const adapter: Adapter<"health"> = {
    name: "health",
    native: undefined,
    settings: { kind: "explain" },
    sources: {
      health: {
        read: async () =>
          isAllowed
            ? { status: "granted" }
            : { status: "askable", proof: "platform" },
        ask: async () => {
          prompts += 1;
          isAllowed = true;

          return { status: "granted" };
        },
      },
    },
    watch: (look) => {
      const comeBack = () => look("returned");

      listeners.add(comeBack);

      return () => listeners.delete(comeBack);
    },
  };

  return {
    adapter,
    prompts: () => prompts,
    listeners: () => listeners.size,
    comeBack: () => listeners.forEach((notify) => notify()),
  };
});
```

A kind that you add with `custom()` goes over a mock that has nothing else, because the real adapter needs a browser or a phone: `custom(createMockAdapter({ permissions: {} }).adapter, { health })`.

The person of the suite allows everything. **It says nothing about a real device**, only that the adapter and the fake agree.
