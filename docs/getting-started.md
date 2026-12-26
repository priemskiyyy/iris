---
title: Getting started
description: "Declare what the app needs, set Iris up once for each platform, and write one screen."
---

# Getting started

::: warning Not published yet
These commands work from the first release on. [What was checked](./verification.md) says what you can rely on.
:::

## Install

```sh
# The web
pnpm add @priemskiyyy/iris @priemskiyyy/iris-react @priemskiyyy/iris-browser

# A phone with Expo
pnpm add @priemskiyyy/iris @priemskiyyy/iris-react @priemskiyyy/iris-expo

# A phone without Expo
pnpm add @priemskiyyy/iris @priemskiyyy/iris-react @priemskiyyy/iris-react-native-permissions react-native-permissions
```

The examples match states with [`ts-pattern`](https://github.com/gvergnaud/ts-pattern), and `src/` is an alias for your own folder. You need neither.

## Declare

One file says which permissions the app needs, and why. iOS shows the reason in the prompt itself.

```ts
// src/permissions.ts
import { permission } from "@priemskiyyy/iris";

export const permissions = {
  camera: permission({ reason: "Show you in the call" }),
  microphone: permission({ reason: "Let the others hear you" }),
  photos: permission({ reason: "Show your gallery" }),
};
```

## Set up

Each platform has its own file. The bundler picks the right one, and no screen imports a platform.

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

With Expo you pass in the module of each kind. [Which module that is](https://github.com/priemskiyyy/iris/tree/main/packages/adapters/expo#readme), and a declared kind without one does not compile.

```ts
// src/iris.native.ts
import { Iris } from "@priemskiyyy/iris";
import { expo } from "@priemskiyyy/iris-expo";
import * as Audio from "expo-audio";
import { Camera } from "expo-camera";
import * as MediaLibrary from "expo-media-library";
import { AppState, Linking, Platform } from "react-native";
import { permissions } from "src/permissions";

export const iris = new Iris({
  permissions,
  adapter: expo({
    sdk: { camera: Camera, microphone: Audio, photos: MediaLibrary },
    linking: Linking,
    appState: AppState,
    platform: Platform,
  }),
});
```

Without Expo the same file has one SDK for everything:

```ts
import { Iris } from "@priemskiyyy/iris";
import { native } from "@priemskiyyy/iris-react-native-permissions";
import { AppState, Platform } from "react-native";
import * as Permissions from "react-native-permissions";
import { permissions } from "src/permissions";

export const iris = new Iris({
  permissions,
  adapter: native({
    sdk: Permissions,
    platform: Platform,
    appState: AppState,
  }),
});
```

An adapter that lacks a declared kind does not compile. Neither does a kind that is declared only sometimes, because a screen could ask for it where it is missing. Declare it on every platform: the adapter knows [what each of them makes of it](./adapters.md).

Make one Iris for the app. Two of them do not know of each other's prompts, and a phone drops one of two at once. The same goes for a prompt that you open without Iris, for example for notifications: [ask one after the other](./troubleshooting.md#ensure-throws-and-says-that-android-gave-no-answer).

A phone also needs its lines in the native projects, or the app ends at the first prompt. [What the native projects need](./adapters.md#what-the-native-projects-need) says how to write them, and what `react-native-permissions` wants in the `Podfile`.

## Start

Start it where the application boots. It only reads, now and whenever the person comes back. It never prompts.

```tsx
// src/App.tsx
import { IrisProvider } from "@priemskiyyy/iris-react";
import { Call } from "src/Call";
import { iris } from "src/iris";

iris.start();

export const App = () => (
  <IrisProvider iris={iris}>
    <Call />
  </IrisProvider>
);
```

## Ask

`usePermissions` reads several that are only useful together. It asks for what is missing, and stops at the first no.

```tsx
// src/Call.tsx
import { usePermissions } from "@priemskiyyy/iris-react";
import { match } from "ts-pattern";

export const Call = () =>
  match(usePermissions("camera", "microphone"))
    .with({ status: "unknown" }, { status: "asking" }, () => <p>One moment</p>)
    .with({ status: "askable" }, ({ ask }) => (
      <button onClick={ask}>Join the call</button>
    ))
    .with({ status: "granted" }, () => <p>You are in the call</p>)
    .with({ status: "blocked" }, ({ by }) => <p>Blocked: {by.join(", ")}</p>)
    .with({ status: "unavailable" }, ({ by }) => <p>No {by[0]} here</p>)
    .exhaustive();
```

This is the web. On a phone the states are the same, and only the elements differ:

```tsx
// src/Call.native.tsx
import { usePermissions } from "@priemskiyyy/iris-react";
import { Pressable, Text } from "react-native";
import { match } from "ts-pattern";

export const Call = () =>
  match(usePermissions("camera", "microphone"))
    .with({ status: "unknown" }, { status: "asking" }, () => (
      <Text>One moment</Text>
    ))
    .with({ status: "askable" }, ({ ask }) => (
      <Pressable role="button" onPress={ask}>
        <Text>Join the call</Text>
      </Pressable>
    ))
    .with({ status: "granted" }, () => <Text>You are in the call</Text>)
    .with({ status: "blocked" }, ({ by }) => (
      <Text>Blocked: {by.join(", ")}</Text>
    ))
    .with({ status: "unavailable" }, ({ by }) => <Text>No {by[0]} here</Text>)
    .exhaustive();
```

## Without a screen

`ensure()` looks again, asks where asking can help, and gives the answer. Its type has no `unknown` and no `asking`.

```ts
import { iris } from "src/iris";

export const canRecord = async () => {
  const microphone = await iris.permission("microphone").ensure();

  return microphone.status === "granted";
};
```

Call it from a tap, so the person knows why they are asked.

## A part of it

On a phone the person can allow some photos, some contacts, or only a rough location. Iris says `limited`, and `change()` opens what the platform has for it: the picker again, or Settings.

```tsx
// src/Gallery.native.tsx
import { usePermission } from "@priemskiyyy/iris-react";
import { Pressable, Text } from "react-native";

export const Gallery = () => {
  const photos = usePermission("photos");

  if (photos.status === "limited") {
    return (
      <Pressable role="button" onPress={photos.change}>
        <Text>Choose more photos</Text>
      </Pressable>
    );
  }

  return <Text>{photos.status}</Text>;
};
```

The state follows by itself, also when somebody comes back from Settings. What it cannot say is which photos they are. With Expo on an iPhone, `change()` is done as soon as the picker is open, so [listen to the library](https://docs.expo.dev/versions/latest/sdk/media-library/) and load them again.

A browser has no photos to ask for, so they are `unavailable` there.

## When something breaks

A no is a state, and never an error. Two things are errors, and whoever asked gets them.

- **The SDK throws while it asks.** You get what it threw, and the state goes back to what it was.
- **The platform says nothing.** `ensure()` then throws an `IrisError` with the code `NO_ANSWER`, because it has no answer to give. If the SDK threw when it was read, that error is the `cause`, and it often says what to do. The code is the same when [another prompt took the answer](./troubleshooting.md#ensure-throws-and-says-that-android-gave-no-answer).

```ts
import { IrisError } from "@priemskiyyy/iris";
import { iris } from "src/iris";

export const openCamera = async () => {
  try {
    return await iris.permission("camera").ensure();
  } catch (error) {
    if (error instanceof IrisError && error.code === "NO_ANSWER") {
      return null;
    }

    throw error;
  }
};
```

Misuse has the code `INVALID_CONFIGURATION`, and an adapter that answers for less than it asked for has `INVALID_ANSWER`.

`onClick={ask}` hands nobody the error, so it arrives where your app reports unhandled rejections. ESLint calls that `no-misused-promises`. Say that a button may do it:

```ts
// eslint.config.js, after the configs of typescript-eslint
export default [
  {
    files: ["**/*.tsx"],
    rules: {
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
    },
  },
];
```

## Why does it say that?

Iris keeps the last things that happened, and why each state is what it is. What only repeats itself is there once, with its last time. Print them, or give them to whoever helps you. [`explain`](./devtools.md#why-does-it-say-blocked) says the same in words.

```ts
import { iris } from "src/iris";

console.table(iris.diagnostics.get());
```

| `because`                         | Means                                                                     |
| --------------------------------- | ------------------------------------------------------------------------- |
| `read`                            | the first look, at the start                                              |
| `read failed`                     | the SDK threw when it was read. `ensure()` fails with that as its `cause` |
| `returned`                        | the person came back to the app                                           |
| `changed`                         | the platform reported a change                                            |
| `looked before asking`            | `ensure()` looks again before it asks                                     |
| `prompt opened`                   | somebody asked. The prompt is open, or waits for its turn                 |
| `asked`                           | the answer of the person                                                  |
| `prompt failed`                   | the SDK threw an error. Whoever asked gets it, and the state is as before |
| `kept: the platform did not look` | the platform says "askable" without a look, and Iris has seen the block   |
