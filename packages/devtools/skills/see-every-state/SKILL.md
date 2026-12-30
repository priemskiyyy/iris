---
name: see-every-state
description: "Use when somebody has to see or test every state of a permission screen built with `@priemskiyyy/iris`, on a phone, in a browser or in Storybook, without deleting the app: `createSimulator`, `IrisPanel` for React Native, `IrisGallery` for all states on one page, and `explain` for why a permission says what it says. Not for unit tests, which use the mock of the core (ask-for-a-permission)."
metadata:
  purpose: "Teach how to put a simulator in front of the real adapter, answer prompts from the panel, draw all states of a screen, and find out why a permission is blocked."
  type: core
  library: "@priemskiyyy/iris-devtools"
  library_version: "0.1.1"
sources:
  - src/utils/createSimulator.ts
  - src/utils/explain.ts
  - src/components/IrisPanel.tsx
  - src/components/IrisGallery.tsx
  - priemskiyyy/iris:docs/devtools.md
requires:
  - "@priemskiyyy/iris#ask-for-a-permission"
---

# Seeing every state

## Rules

- Wrap the real adapter, and give `simulator.adapter` to the one Iris that the app has. Do not make a second Iris.
- Keep the simulator and the panel out of a release: load the file that imports them with `require` inside `if (__DEV__)`. An early return on `!__DEV__` leaves them in the bundle. On the web, use `await import()` inside `if (import.meta.env.DEV)`.
- A simulated `granted` opens no camera. Release the permission before you test the camera itself.
- Never call a simulated state proof that a phone behaves so.

## Setup

```ts
// src/iris.ts
import { Iris, permission } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";
import { createSimulator } from "@priemskiyyy/iris-devtools";

export const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
};

export const simulator = createSimulator(browser());
export const iris = new Iris({ permissions, adapter: simulator.adapter });
```

A phone passes `expo()` or `native()` in place of `browser()`.

## Go through the states

```ts
import { simulator } from "src/iris";

simulator.set("camera", "askable");
simulator.set("camera", "blocked");
simulator.release("camera");
```

- `asking` is not one to pick. Hold the permission as `askable` and tap the button of your screen. The next `set` is the answer of the person.
- `unknown` is there only before the first answer. The gallery shows it.

On a phone, the panel has the same as buttons:

```tsx
import { IrisPanel } from "@priemskiyyy/iris-devtools/react-native";
import { IrisProvider } from "@priemskiyyy/iris-react";
import { iris, permissions, simulator } from "src/iris";

export const DeveloperScreen = () => (
  <IrisProvider iris={iris}>
    <IrisPanel permissions={permissions} simulator={simulator} />
  </IrisProvider>
);
```

## All states on one page

```tsx
import { IrisGallery } from "@priemskiyyy/iris-devtools/react";
import { usePermission } from "@priemskiyyy/iris-react";
import { permissions } from "src/iris";

const Scanner = () => <p>{usePermission("camera").status}</p>;

export const Gallery = () => (
  <IrisGallery kind="camera" permissions={permissions}>
    {(status) => (
      <section>
        <h2>{status}</h2>
        <Scanner />
      </section>
    )}
  </IrisGallery>
);
```

The screen has to read its permission by name, with `usePermission("camera")`. A handle belongs to one Iris, and the gallery has one for each state.

## Why does it say that?

```ts
import { explain } from "@priemskiyyy/iris-devtools";
import { iris } from "src/iris";

console.log(explain(iris, "camera"));
```

Read it before you change code. "The platform says askable, as it also does without a look" means that Iris saw a real block and keeps it.

## Common mistakes

- **The screen says `granted`, and the camera stays black.** The permission is simulated. `simulator.state.get().held` lists what is held.
- **The button does nothing.** The app asks, and the panel waits for your answer.
