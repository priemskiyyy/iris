# @priemskiyyy/iris-expo

The Expo adapter of [Iris](https://github.com/priemskiyyy/iris), over the Expo modules you pass in. It imports none of them, and it has the kinds that you pass a module for. It takes the modules of Expo SDK 57 and 58, and its types are checked against both.

> Not seen on a real device. [What was checked](https://github.com/priemskiyyy/iris/blob/main/docs/verification.md).

```ts
import { Iris, permission } from "@priemskiyyy/iris";
import { expo } from "@priemskiyyy/iris-expo";
import { Camera } from "expo-camera";
import * as Location from "expo-location";
import { AppState, Linking, Platform } from "react-native";

export const iris = new Iris({
  permissions: {
    camera: permission({ reason: "Scan tickets at the door" }),
    location: permission({ reason: "Show the way to the door" }),
  },
  adapter: expo({
    sdk: { camera: Camera, location: Location },
    linking: Linking,
    appState: AppState,
    platform: Platform,
  }),
});
```

| Kind                             | Module                                            |
| -------------------------------- | ------------------------------------------------- |
| `camera`                         | `Camera` from `expo-camera`                       |
| `microphone`                     | `* as Audio` from `expo-audio`                    |
| `location`, `backgroundLocation` | `* as Location` from `expo-location`              |
| `photos`                         | `* as MediaLibrary` from `expo-media-library`     |
| `contacts`                       | `* as Contacts` from `expo-contacts`              |
| `calendar`, `reminders`          | `* as Calendar` from `expo-calendar`              |
| `motion`                         | `Pedometer` or `DeviceMotion` from `expo-sensors` |
| `tracking`                       | `* as Tracking` from `expo-tracking-transparency` |

- Expo remembers a block between starts, so Iris knows it before anybody asks. Somebody can take it back in the Settings of Android, and `ensure()` then asks again.
- `withIris` from `@priemskiyyy/iris-expo/plugin` writes the lines for `Info.plist` and the Android manifest. [How to use it](https://github.com/priemskiyyy/iris/blob/main/docs/adapters.md#with-expo).
- `reminders` is `unavailable` on Android, which has none.
- A rough location on iOS is `limited`, and `change()` opens Settings. On Android it asks once more, and opens Settings after that did not help.
- On an iPhone, `tracking` and `backgroundLocation` wait until the prompt before them is gone. Apple opens none for tracking until then.
- On Android a prompt waits until one that the app opened without Iris is gone. When the other one comes second, it takes the answer, and Expo opens no prompt until the app is started again. `ensure()` then fails with `NO_ANSWER`. [Ask one after the other](https://github.com/priemskiyyy/iris/blob/main/docs/troubleshooting.md#ensure-throws-and-says-that-android-gave-no-answer).
- A first prompt that somebody closes on Android, with "back" for example, stays `askable` until the app is started again. Expo alone calls it a block, and `platform` is there to tell the two apart.
- In a browser `expo()` throws, because `expo-audio` opens a prompt there when it is only read. A page takes `browser()`.
