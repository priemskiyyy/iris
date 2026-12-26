# @priemskiyyy/iris-react-native-permissions

The adapter of [Iris](https://github.com/priemskiyyy/iris) for [react-native-permissions](https://github.com/zoontek/react-native-permissions): all fourteen kinds over one SDK that you pass in. Its types are checked against version 5.7.1.

> Not published yet, and not seen on a real device. [What was checked](https://github.com/priemskiyyy/iris/blob/main/docs/verification.md).

```ts
import { Iris, permission } from "@priemskiyyy/iris";
import { native } from "@priemskiyyy/iris-react-native-permissions";
import { AppState, Platform } from "react-native";
import * as Permissions from "react-native-permissions";

export const iris = new Iris({
  permissions: {
    camera: permission({ reason: "Scan tickets at the door" }),
    bluetooth: permission({ reason: "Find the lock of the door" }),
  },
  adapter: native({
    sdk: Permissions,
    platform: Platform,
    appState: AppState,
  }),
});
```

- **On iOS your `Podfile` has to name each kind** in `setup_permissions`, or it is `unavailable`. A development build logs an error, and a released app says nothing. [How to write it](https://github.com/priemskiyyy/iris/blob/main/docs/adapters.md#with-react-native-permissions), and [a test that finds a forgotten one](https://github.com/priemskiyyy/iris/tree/main/packages/check).
- On Android the SDK cannot know a block before it asks. Iris then says `askable` until somebody asks, and remembers the block until the app is started again.
- It asks for what the version of Android has, from Android 9 on. [The lines for older ones](https://github.com/priemskiyyy/iris/blob/main/docs/adapters.md#what-the-native-projects-need) belong into your manifest.
- A rough location on iOS is `limited`, and `change()` opens Settings. Your Podfile has to name `LocationAccuracy` beside `LocationWhenInUse` for that, or a rough one is `granted`. On Android it asks once more, and opens Settings after that did not help.
- `photos` on Android asks for videos too when your manifest names `READ_MEDIA_VIDEO`.
- A first prompt that somebody closes on Android, with "back" for example, reads as `blocked`, because the SDK says the same of both. `ensure()` opens the prompt again.
- On Android a prompt waits until one that the app opened without Iris is gone, such as `requestNotifications()`. When the other one comes second, it takes the answer, and `ensure()` fails with `NO_ANSWER`. [Ask one after the other](https://github.com/priemskiyyy/iris/blob/main/docs/troubleshooting.md#ensure-throws-and-says-that-android-gave-no-answer).
- Only iOS and Android. Anything else throws when the adapter is made.
