---
name: ask-for-a-permission
description: "Use when an app with `@priemskiyyy/iris` needs a device permission: declaring a kind with its reason, showing a screen for each state in React or React Native, asking for several at once, asking from code with `ensure()`, handling a block, a partial grant or an error, and testing all of it. Not for writing an adapter (write-an-adapter) or for notifications, which Iris does not cover."
metadata:
  purpose: "Teach how to declare a permission once with its reason, draw every state that it can have, ask only where asking can help, and test the screen with a phone and a person who answers."
  type: core
  library: "@priemskiyyy/iris"
  library_version: "0.1.1"
sources:
  - src/types/Permission.ts
  - src/types/Group.ts
  - src/utils/Iris.ts
  - src/mock/createMockAdapter.ts
  - priemskiyyy/iris:docs/getting-started.md
  - priemskiyyy/iris:docs/adapters.md
  - priemskiyyy/iris:docs/testing.md
requires: []
---

# Asking for a permission

## Rules

- Never call the SDK to ask, such as `Camera.requestCameraPermissionsAsync()`. Iris would not know, and two prompts at once lose one of them.
- Declare the kind with a reason that says what the person gets, in one sentence. iOS shows it in the prompt.
- Match on `status` and handle every state. End with `.exhaustive()`, so a new state does not compile.
- Ask from a tap, never when a screen appears. The first no is often the last one.
- Take `ask`, `change` and `settings` from the state. Where one is missing, it could not help.
- Never store a permission in your own state. It changes while the app is away.
- Make one Iris for the app, and declare the same kinds on every platform. Two of them do not know of each other's prompts. A prompt that the app opens without Iris, for example for notifications, comes before or after, and never at the same time.

## Setup

```ts
// src/permissions.ts
import { permission } from "@priemskiyyy/iris";

export const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  microphone: permission({ reason: "Let the others hear you" }),
};
```

```ts
// src/iris.ts
import { Iris } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";
import { permissions } from "src/permissions";

export const iris = new Iris({ permissions, adapter: browser() });

declare module "@priemskiyyy/iris-react" {
  interface Register {
    iris: typeof iris;
  }
}
```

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

`start()` only reads. Without it every state stays `unknown`. The hooks need the provider.

Most apps have these files already. Then add the kind to `permissions`. A phone has `src/iris.native.ts` with `expo()` or `native()`. For `expo()`, also pass the Expo module of the new kind in `sdk`, or it does not compile.

A new kind also needs its lines in the native projects. An app without its line in `Info.plist` ends at the first prompt. With Expo, `withIris` from `@priemskiyyy/iris-expo/plugin` writes them. Without Expo, `checkNativeConfig` from `@priemskiyyy/iris-check` says in a test what is missing. With `native()`, the `Podfile` also has to name the kind in `setup_permissions`, or iOS says `unavailable`.

## One permission on a screen

On a phone, use `Pressable` with `onPress` and `Text`. The states are the same.

```tsx
// src/Scanner.tsx
import { usePermission } from "@priemskiyyy/iris-react";
import { match } from "ts-pattern";

export const Scanner = () =>
  match(usePermission("camera"))
    .with({ status: "unknown" }, { status: "asking" }, () => <p>One moment</p>)
    .with({ status: "askable" }, ({ ask }) => (
      <button onClick={ask}>Scan a ticket</button>
    ))
    .with({ status: "granted" }, () => <video />)
    .with({ status: "blocked", settings: { kind: "open" } }, ({ settings }) => (
      <button onClick={settings.open}>Allow the camera in Settings</button>
    ))
    .with({ status: "blocked", settings: { kind: "explain" } }, () => (
      <p>Allow the camera next to the address of this page</p>
    ))
    .with({ status: "unavailable" }, () => <p>There is no camera here</p>)
    .exhaustive();
```

- `blocked` is not an error. The screen says how to allow it, and hears of it when the person comes back.
- `photos`, `contacts` and `location` can also be `limited`. The app may use the part, and `change()` lets the person choose again.

## Several that are only useful together

```tsx
import { usePermissions } from "@priemskiyyy/iris-react";
import { match } from "ts-pattern";

export const Join = () =>
  match(usePermissions("camera", "microphone"))
    .with({ status: "unknown" }, { status: "asking" }, () => <p>One moment</p>)
    .with({ status: "askable" }, ({ ask }) => (
      <button onClick={ask}>Join the call</button>
    ))
    .with({ status: "granted" }, () => <p>You are in the call</p>)
    .with({ status: "blocked", settings: { kind: "open" } }, (call) => (
      <button onClick={call.settings.open}>
        Allow {call.by.join(" and ")} in Settings
      </button>
    ))
    .with({ status: "blocked", settings: { kind: "explain" } }, ({ by }) => (
      <p>Allow {by.join(" and ")} next to the address of this page</p>
    ))
    .with({ status: "unavailable" }, ({ by }) => <p>No {by[0]} here</p>)
    .exhaustive();
```

One tap asks for what is missing, one prompt after the other, and stops at the first no.

## From code

```ts
import { iris } from "src/iris";

export const canScan = async () => {
  const camera = await iris.permission("camera").ensure();

  return camera.status === "granted";
};
```

`ensure()` looks again, asks where asking can help, and gives the answer. A no is an answer. It throws an `IrisError` with the code `NO_ANSWER` when the platform says nothing, and its `cause` is what the SDK threw, if it did.

## A test

```ts
import { Iris } from "@priemskiyyy/iris";
import { createMockAdapter } from "@priemskiyyy/iris/mock";
import { permissions } from "src/permissions";
import { expect, test } from "vitest";

test("a person who refuses twice on Android is sent to Settings", async () => {
  const { adapter, prompts } = createMockAdapter({
    platform: "android",
    permissions: { camera: "askable", microphone: "granted" },
  });

  const camera = new Iris({ permissions, adapter }).permission("camera");
  const first = camera.ensure();

  await prompts.answer("refuse");
  expect((await first).status).toBe("askable");

  const second = camera.ensure();

  await prompts.answer("refuse");
  expect((await second).status).toBe("blocked");
});
```

The mock behaves as `ios`, `android`, `chrome` or `safari`. It says what we believe a phone does, so a green test does not replace a look at a real one.

## Common mistakes

- **Asking when the app starts.** Nobody knows yet what it is for, and iOS asks only once. Ask when the person taps on what needs it.
- **A spinner for everything that is not `granted`.** `blocked` and `unavailable` never end by themselves.
- **"It says blocked, so Iris is wrong."** Read `iris.diagnostics.get()` first. Each event says why. `explain(iris, "camera")` from `@priemskiyyy/iris-devtools` says it in words.
