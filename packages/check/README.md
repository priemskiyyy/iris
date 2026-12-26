# @priemskiyyy/iris-check

Checks from a test that the native projects name what your app declares with [Iris](https://github.com/priemskiyyy/iris). A forgotten line in `Info.plist` ends the app at the first prompt, and one in the Android manifest refuses without a prompt.

> Not published yet, and tried only on the project template of React Native 0.89. [What was checked](https://github.com/priemskiyyy/iris/blob/main/docs/verification.md).

```ts
import { permission } from "@priemskiyyy/iris";
import { checkNativeConfig } from "@priemskiyyy/iris-check";
import { expect, test } from "vitest";

// Your app has this in a file of its own.
const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
};

test("the native projects name what the app declares", async () => {
  const problems = await checkNativeConfig(permissions, {
    infoPlist: "ios/Tickets/Info.plist",
    podfile: "ios/Podfile",
    manifest: "android/app/src/main/AndroidManifest.xml",
  });

  expect(problems).toEqual([]);
});
```

Each problem says which permission it is about, the file, what is missing and why that matters.

- **`Info.plist`** needs the reason that you declare, word for word. So your screen and the prompt say the same.
- **The manifest** also needs the names that older phones ask for, from Android 9 on. Say `oldestAndroid: 31` when your `minSdkVersion` is higher.
- **`photos`** and **`backgroundLocation`** are a problem until you say `declaredToGooglePlay: ["photos", "backgroundLocation"]`. Google Play takes such an app only with a good reason, and most apps want the photo picker, or the location only while they are open. [What Google Play asks](https://github.com/priemskiyyy/iris/blob/main/docs/adapters.md#what-google-play-asks).
- **`podfile`** is for an app with `react-native-permissions`. A kind that `setup_permissions` does not name is `unavailable` on iOS, and a released app does not say why. With Swift Package Manager, pass `ios/react-native-permissions.json`.
- **It reads the `Podfile` with a pattern**, and does not run Ruby. A list that the `Podfile` puts together with code is not found.
- A binary `Info.plist`, a text in `InfoPlist.strings` and a permission that only a library names are not read. For the last one, give it the merged manifest of a build.

It works in Vitest and in Jest. An app with Expo needs it only when `ios/` and `android/` are in its repository. Otherwise [the config plugin](https://github.com/priemskiyyy/iris/blob/main/docs/adapters.md#with-expo) writes the lines each time.
