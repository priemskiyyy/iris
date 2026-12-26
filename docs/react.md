---
title: React
description: "The provider and the hooks: one permission, several as one, and a component that renders only when its part changes."
---

# React

`@priemskiyyy/iris-react` is the same on the web and in React Native. It needs React 19.2.

## The provider

It hands an Iris to the screens below it, and does nothing else. You start Iris yourself, where the app boots.

```tsx
// src/App.tsx
import { IrisProvider } from "@priemskiyyy/iris-react";
import { iris } from "src/iris";
import { Scanner } from "src/Scanner";

iris.start();

export const App = () => (
  <IrisProvider iris={iris}>
    <Scanner />
  </IrisProvider>
);
```

```ts
// src/iris.ts
import { Iris, permission } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";

export const iris = new Iris({
  permissions: {
    camera: permission({ reason: "Scan tickets at the door" }),
    microphone: permission({ reason: "Let the others hear you" }),
  },
  adapter: browser(),
});

declare module "@priemskiyyy/iris-react" {
  interface Register {
    iris: typeof iris;
  }
}
```

`Register` tells the hooks which kinds your app declares. After that a wrong name does not compile.

## One permission

```tsx
// src/Scanner.tsx
import { usePermission } from "@priemskiyyy/iris-react";

export const Scanner = () => {
  const camera = usePermission("camera");

  if (camera.status === "askable") {
    return <button onClick={camera.ask}>Scan a ticket</button>;
  }

  return <p>{camera.status}</p>;
};
```

## Several as one

`usePermissions` asks for what is missing with one tap, and stops at the first no. `missing` says what is still to be asked for, and `by` who is in the way. A part counts as a yes: with `limited` photos and a camera that is allowed, the group is `granted`.

```tsx
import { usePermissions } from "@priemskiyyy/iris-react";

export const Join = () => {
  const call = usePermissions("camera", "microphone");

  if (call.status === "askable") {
    return <button onClick={call.ask}>Allow {call.missing.join(", ")}</button>;
  }

  if (call.status === "blocked") {
    return <p>Blocked: {call.by.join(", ")}</p>;
  }

  return <p>{call.status}</p>;
};
```

## Only what you need

A function as the last argument picks a part of the state. The component then renders only when that part changes.

```tsx
import { usePermission } from "@priemskiyyy/iris-react";

export const Light = () => {
  const isOn = usePermission("camera", ({ status }) => status === "granted");

  return <p>{isOn ? "on" : "off"}</p>;
};
```

## Without a provider

Both hooks take a handle in place of a name. Then the component belongs to that one Iris, and needs no provider.

```tsx
import { usePermission } from "@priemskiyyy/iris-react";
import { iris } from "src/iris";

const camera = iris.permission("camera");

export const Status = () => <p>{usePermission(camera).status}</p>;
```

`iris.group("camera", "microphone")` is the handle for several. Every handle has `get()`, `subscribe()` and `ensure()`, so code without React uses the same ones.

## The Iris itself

`useIris()` gives the Iris of the provider, for what has no hook of its own:

| What               | Does                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `permission(kind)` | One handle, with the `reason` that you declared                                            |
| `group(...kinds)`  | A handle for several                                                                       |
| `refresh()`        | Reads everything again, and never prompts. Iris does it by itself when somebody comes back |
| `dispose()`        | Stops listening, for good. What was read last stays readable                               |
| `diagnostics`      | What happened and why. [`explain`](./devtools.md#why-does-it-say-blocked) says it in words |

`useIrisStatus()` says where that Iris is. Its `state` is `idle`, `loading`, `ready` or `disposed`:

```tsx
import { useIrisStatus } from "@priemskiyyy/iris-react";

export const Splash = () => {
  const { state } = useIrisStatus();

  return <p>{state === "ready" ? "Welcome" : "One moment"}</p>;
};
```

## On a server

A server knows no device, so every state is `unknown` there, and in the first render of its page. What the device says comes right after, without a mismatch.
