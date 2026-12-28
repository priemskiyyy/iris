# Iris

**Device permissions as one typed, reactive state, on phones and on the web.** Camera, microphone, location, photos and ten more. Iris says what is true, offers only what is possible, and never prompts by itself.

> Everything on this page runs, against fake SDKs, in Chrome, Firefox and WebKit, the engine of Safari, on Android in an emulator, and once by hand on an iPhone and an Android phone. **Nobody has seen it in Safari itself.** [What was checked, and what was not](docs/verification.md).

**You may not need a permission at all.** Picking a photo or a contact needs none, on any platform. `photos` and `contacts` are for reading the library.

Once it is published:

```sh
# The web
pnpm add @priemskiyyy/iris @priemskiyyy/iris-react @priemskiyyy/iris-browser

# A phone with Expo
pnpm add @priemskiyyy/iris @priemskiyyy/iris-react @priemskiyyy/iris-expo

# A phone without Expo
pnpm add @priemskiyyy/iris @priemskiyyy/iris-react @priemskiyyy/iris-react-native-permissions react-native-permissions
```

The examples match states with [`ts-pattern`](https://github.com/gvergnaud/ts-pattern), and `src/` is an alias for your own folder. You need neither.

Declare what the app needs, once:

```ts
// src/permissions.ts
import { permission } from "@priemskiyyy/iris";

export const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  photos: permission({ reason: "Show your gallery" }),
};
```

Set it up once for each platform. This is the web:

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

And this is a phone, with the Expo modules that the app has anyway:

```ts
// src/iris.native.ts
import { Iris } from "@priemskiyyy/iris";
import { expo } from "@priemskiyyy/iris-expo";
import { Camera } from "expo-camera";
import * as MediaLibrary from "expo-media-library";
import { AppState, Linking, Platform } from "react-native";
import { permissions } from "src/permissions";

export const iris = new Iris({
  permissions,
  adapter: expo({
    sdk: { camera: Camera, photos: MediaLibrary },
    linking: Linking,
    appState: AppState,
    platform: Platform,
  }),
});
```

A phone also needs its lines in `Info.plist` and in the Android manifest, or the app ends at the first prompt. [A config plugin writes them, and a test finds what is missing](docs/adapters.md#what-the-native-projects-need).

Start it where the app boots, and give it to the screens. It only reads. It never prompts:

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

Every screen then asks for the state it needs. A state that nobody answers does not compile. This is the web. On a phone the same states stand in a `Pressable` and a `Text`:

```tsx
// src/Scanner.tsx
import { usePermission } from "@priemskiyyy/iris-react";
import { match } from "ts-pattern";

export const Scanner = () =>
  match(usePermission("camera"))
    .with({ status: "unknown" }, { status: "asking" }, () => <p>One moment</p>)
    .with({ status: "askable" }, ({ ask }) => (
      <button onClick={ask}>Allow the camera</button>
    ))
    .with({ status: "granted" }, () => <p>Hold the ticket in front of it</p>)
    .with({ status: "blocked", settings: { kind: "open" } }, ({ settings }) => (
      <button onClick={settings.open}>Open Settings</button>
    ))
    .with({ status: "blocked", settings: { kind: "explain" } }, () => (
      <p>Allow the camera next to the address of this page</p>
    ))
    .with({ status: "unavailable" }, () => <p>This device has no camera</p>)
    .exhaustive();
```

And a function needs no screen. This one belongs to the web:

```ts
import { iris } from "src/iris";

export const scan = async () => {
  const camera = await iris.permission("camera").ensure();

  if (camera.status !== "granted") {
    return null;
  }

  return navigator.mediaDevices.getUserMedia({ video: true });
};
```

## What it takes care of

- **It never lies.** Android and Safari hide a block until somebody asks. Iris keeps what was proven, and says when it does not know.
- **What cannot be done is not offered.** `ask` exists only where asking can help, and `change` only where a part was granted.
- **One prompt at a time.** Two taps on the same button are one prompt, and both hear the answer.
- **Mistakes do not compile.** A kind that the adapter lacks, background location without location, a state without an answer. [Those of the core, with their messages](packages/core/contracts.messages.txt).

## Packages

| Package                                                                                    | What it is                                                                                                   |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| [`@priemskiyyy/iris`](packages/core)                                                       | The core. It depends on nothing. `/mock` has a phone for your tests, `/testing` a suite for your own adapter |
| [`@priemskiyyy/iris-react`](packages/react)                                                | The provider and the hooks                                                                                   |
| [`@priemskiyyy/iris-browser`](packages/adapters/browser)                                   | The web: camera, microphone and location                                                                     |
| [`@priemskiyyy/iris-expo`](packages/adapters/expo)                                         | Phones, over the Expo modules you pass in, and a config plugin                                               |
| [`@priemskiyyy/iris-react-native-permissions`](packages/adapters/react-native-permissions) | Phones, all fourteen kinds over react-native-permissions                                                     |
| [`@priemskiyyy/iris-check`](packages/check)                                                | A test that says what `Info.plist`, the manifest and the `Podfile` lack                                      |
| [`@priemskiyyy/iris-devtools`](packages/devtools)                                          | Every state on your phone without deleting the app, why it is so, and all states of a screen on one page     |

Coding agents find skills in the packages: [ask for a permission](packages/core/skills/ask-for-a-permission/SKILL.md), [write an adapter](packages/core/skills/write-an-adapter/SKILL.md) and [see every state](packages/devtools/skills/see-every-state/SKILL.md).

Notifications belong to [Chime](https://github.com/priemskiyyy/chime).

## Documentation

- [What Iris is](docs/index.md) and [how to start](docs/getting-started.md)
- [Kinds and adapters](docs/adapters.md), with what each platform does, the lines for older Android and what the stores ask
- [React](docs/react.md), the provider and the hooks
- [Testing](docs/testing.md), with a phone and a person who answers
- [Devtools](docs/devtools.md), for every state of a screen on a phone
- [Troubleshooting](docs/troubleshooting.md), when it stays unknown, unavailable or blocked
- [What was checked](docs/verification.md), and the list for real devices

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) says how the repository works.
