---
title: Devtools
description: "See every state of a permission on your phone without deleting the app, and find out why it says what it says."
---

# Devtools

iOS asks once, and Android twice. After that you delete the app to see the prompt again. `@priemskiyyy/iris-devtools` saves you that: it simulates one permission at a time, and the phone answers for the rest.

::: warning Not seen on a real device
Metro bundles the panel for iOS and Android, and it was used in Chrome. [What was checked](./verification.md).
:::

## A phone that says what you want

`createSimulator` stands in front of the real adapter. Everything comes from the phone until you pick a state, and then that one permission is simulated.

```ts
// src/permissions.ts
import { permission } from "@priemskiyyy/iris";

export const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
};
```

```ts
// src/iris.ts
import { Iris } from "@priemskiyyy/iris";
import { createSimulator } from "@priemskiyyy/iris-devtools";
import { expo } from "@priemskiyyy/iris-expo";
import { Camera } from "expo-camera";
import { AppState, Linking, Platform } from "react-native";
import { permissions } from "src/permissions";

export const simulator = createSimulator(
  expo({
    sdk: { camera: Camera },
    linking: Linking,
    appState: AppState,
    platform: Platform,
  }),
);

export const iris = new Iris({ permissions, adapter: simulator.adapter });
```

```ts
import { simulator } from "src/iris";

simulator.set("camera", "blocked");
simulator.release("camera");
```

- `set` also answers. When the app asks for a permission that you hold as `askable`, no prompt of the system opens. The next `set` is what the person says.
- `release` gives the permission back, and the phone answers again.
- A simulated `granted` opens no camera. The phone still refuses, and that is good to see once.

## The panel

`IrisPanel` has a button for every state. Put it on a screen that only developers reach.

```tsx
import { IrisPanel } from "@priemskiyyy/iris-devtools/react-native";
import { IrisProvider } from "@priemskiyyy/iris-react";
import { iris, simulator } from "src/iris";
import { permissions } from "src/permissions";

export const DeveloperScreen = () => (
  <IrisProvider iris={iris}>
    <IrisPanel permissions={permissions} simulator={simulator} />
  </IrisProvider>
);
```

`real` gives a permission back to the phone, and `why?` shows what `explain` says.

## In production

With the setup above, the simulator is in the app that your customers get. Keep it out with a file of its own, which only a development build loads.

```ts
// src/adapter.ts
import { expo } from "@priemskiyyy/iris-expo";
import { Camera } from "expo-camera";
import { AppState, Linking, Platform } from "react-native";

export const adapter = expo({
  sdk: { camera: Camera },
  linking: Linking,
  appState: AppState,
  platform: Platform,
});
```

```ts
// src/simulator.ts
import { createSimulator } from "@priemskiyyy/iris-devtools";
import { adapter } from "src/adapter";

export const simulator = createSimulator(adapter);
```

```ts
// src/pickAdapter.ts
import { adapter } from "src/adapter";

export const pickAdapter = () => {
  if (__DEV__) {
    const {
      simulator,
    }: typeof import("src/simulator") = require("src/simulator");

    return simulator.adapter;
  }

  return adapter;
};
```

Then write `new Iris({ permissions, adapter: pickAdapter() })`, and load the screen with the panel in the same way.

**Write `require` inside `if (__DEV__)`.** Metro then leaves the file out. After `if (!__DEV__) { return adapter; }` it stays in the bundle, although nothing runs it. On the web, `await import("src/simulator")` inside `if (import.meta.env.DEV)` does the same with Vite. All three were measured.

## Why does it say blocked?

```ts
import { explain } from "@priemskiyyy/iris-devtools";
import { iris } from "src/iris";

console.log(explain(iris, "camera"));
```

```text
camera is blocked. The platform says that no prompt opens any more. The settings of the phone or of the browser can change that.

10:02:01.000Z  askable  Iris looked at the platform, at the start or after a prompt that failed.
10:02:05.000Z  asking   Somebody asked. The prompt is open, or waits for its turn.
10:02:06.000Z  blocked  What the platform said when somebody asked.
10:02:07.000Z  blocked  The platform says askable, as it also does without a look. So the block was kept.
```

It is text, so you can give it to a coding agent. The times are in UTC, and only the last events are there.

## The gallery

`IrisGallery` draws the real screen once for every state, for Storybook and for screenshots. Everything else that the screen needs is `granted`.

```tsx
import { IrisGallery } from "@priemskiyyy/iris-devtools/react";
import { usePermission } from "@priemskiyyy/iris-react";
import { permissions } from "src/permissions";

const Scanner = () => <p>{usePermission("camera").status}</p>;

export const Gallery = () => (
  <IrisGallery kind="camera" permissions={permissions} platform="safari">
    {(status) => (
      <figure>
        <figcaption>{status}</figcaption>
        <Scanner />
      </figure>
    )}
  </IrisGallery>
);
```

It draws nothing of its own, so it works with React Native too. `unknown` is only here: an app that has started never goes back to it.
