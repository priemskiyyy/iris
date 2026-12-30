---
title: Kinds and adapters
description: "Which adapter has which permission, and which one to take."
---

# Kinds and adapters

| Kind                                          | Expo                  | react-native-permissions     | Web |
| --------------------------------------------- | --------------------- | ---------------------------- | --- |
| `camera`, `microphone`                        | yes                   | yes                          | yes |
| `location`                                    | yes                   | yes                          | yes |
| `backgroundLocation`                          | yes, after `location` | yes, after `location`        | no  |
| `photos`, `contacts`                          | yes                   | yes                          | no  |
| `calendar`, `reminders`                       | yes                   | yes, no reminders on Android | no  |
| `motion`, `tracking`                          | yes                   | yes                          | no  |
| `savePhotos`, `speech`, `bluetooth`, `faceId` | no                    | yes                          | no  |

A kind that a platform does not have is `unavailable` there. Android asks nobody about `tracking` and `faceId`, so they are `granted`. Notifications belong to [Chime](https://github.com/priemskiyyy/chime).

## Which one to take

**Expo**, when the app uses the Expo modules anyway. There is nothing to install.

**react-native-permissions**, when the app needs many kinds or has no Expo. One SDK has all fourteen. On Android it cannot know a block before it asks.

## What each platform does

Iris hides none of this. It is here because it surprises people.

### On an iPhone

| About                          | What happens                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every kind                     | One prompt, once. After a no, only Settings can change it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `location`                     | A rough location is `limited`. `change()` opens Settings, where the exact one lasts. The prompt that an iPhone has for it is [only for a while](https://developer.apple.com/documentation/corelocation/cllocationmanager/requesttemporaryfullaccuracyauthorization%28withpurposekey:completion:%29), so Iris does not use it. Where a while is enough, open it yourself and call `iris.refresh()` after it: with `requestLocationAccuracy` of `react-native-permissions`, or with `accuracy: "full"` in `expo-location/next`. With `react-native-permissions` the Podfile has to name `LocationAccuracy` beside `LocationWhenInUse`: without it a rough location is `granted` |
| `backgroundLocation`           | Expo forgets between two starts that it asked. The button is there again, and asking answers `blocked` after a moment without a prompt. With both SDKs the same happens when the location was allowed with "Allow Once"                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `tracking`                     | No prompt opens while another one is closing. Iris waits for that, so a group can ask for both. Somebody who turned off "Allow Apps to Request to Track" in Settings never sees one                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `photos`                       | "Some photos" is `limited`, and `change()` opens the picker again. With Expo it is done as soon as the picker is open. `MediaLibrary.addListener` says when somebody chose other photos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `photos`, by itself            | An iPhone asks by itself for more photos, once after each start. [Apple wants that off](https://developer.apple.com/documentation/photokit/delivering-an-enhanced-privacy-experience-in-your-photos-app) in an app that has a button for it. The key is `PHPhotoLibraryPreventAutomaticLimitedAccessAlert` in `Info.plist`, and with Expo the option `preventAutomaticLimitedAccessAlert` of the `expo-media-library` plugin                                                                                                                                                                                                                                                  |
| `faceId`                       | `unavailable` while Face ID cannot be used, for example because no face is set up. Asking starts Face ID for a moment and stops it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Parents or a company forbid it | Expo says `blocked`, and Settings cannot help there. `react-native-permissions` says `unavailable`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

### On Android

| About             | What happens                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Every kind        | Two prompts, and the second no is for good. Up to Android 10 only "Deny & don't ask again" is. `react-native-permissions` admits a block only once somebody asks                                                                                                                                                                                                                                       |
| A closed prompt   | "Back" closes a prompt without an answer, and on Android 12 a tap beside it does too. On Android 10 nothing does. Both SDKs call that a block when nobody had refused before. With Expo it stays `askable`, and is `blocked` when the next prompt is closed too, or once the app was started again. With `react-native-permissions` it is `blocked` at once. `ensure()` opens the prompt again in both |
| `location`        | A rough location is `limited`. `change()` opens a prompt for the exact one. Android opens none once somebody kept the rough one twice, and does not say so. After the first time Iris therefore opens Settings, until the app is started again                                                                                                                                                         |
| "Only this time"  | It runs out, and the kind is `askable` again. Expo calls it a block when somebody closes the next prompt, and so does Iris. `ensure()` opens one all the same                                                                                                                                                                                                                                          |
| Expo and Settings | Expo remembers a block until it asks again. Somebody who picks "Ask every time" in Settings stays `blocked` on the screen. `ensure()` asks again                                                                                                                                                                                                                                                       |
| `photos`          | Photos, and videos too when the manifest names `READ_MEDIA_VIDEO`, in one prompt. `getNativeConfig` leaves the videos out. `photos` is `granted` when the photos are                                                                                                                                                                                                                                   |
| Some photos       | That is `limited`. `change()` opens a prompt: choose more, allow all, or leave it so. After "Don't select more" it opens the picker at once                                                                                                                                                                                                                                                            |

### In a browser

| About                         | What happens                                                                                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A block                       | A block can be changed only next to the address. No page can open that, so `settings` says `explain`                                                         |
| The camera and the microphone | Asking opens them for a moment, because the web has no other way. Iris closes them at once, and the light goes off                                           |
| Without https                 | There is nothing to ask for, so everything is `unavailable`. In Chrome the same goes for what the server or a frame forbids to the page                      |
| A page inside an Android app  | Its browser says of the camera and the microphone that it has to ask, whatever somebody allowed. Iris remembers a yes until the page is loaded again         |
| `location` in Chrome          | The time for it runs out while somebody still thinks about the prompt. Iris waits for a minute, and an answer after that is still heard                      |
| A block in Firefox            | "Block" and a prompt that was closed are the same: a block until the page is loaded again. With "Remember" it stays                                          |
| A yes in Firefox              | "Allow" without "Remember" is for the open page. After a reload and in another tab Firefox still says `granted`, and opening the camera prompts all the same |
| A block in Safari             | Safari says `prompt` for a block, until somebody asks                                                                                                        |

Camera and microphone together are one prompt in a browser and two on a phone. A group asks for both either way, and stops at the first no.

## What the native projects need

`getNativeConfig(permissions)` says which lines `Info.plist` and the Android manifest need for what you declared. An app without its line in `Info.plist` crashes at the first prompt, and [with Expo sometimes earlier](./troubleshooting.md#the-app-ends-at-the-first-prompt).

```ts
import { getNativeConfig, permission } from "@priemskiyyy/iris";

const { ios, android } = getNativeConfig({
  camera: permission({ reason: "Scan tickets at the door" }),
});

console.log(ios.infoPlist, android.permissions);
```

It names what Android 13 and newer ask for. An app that also runs on older phones needs these lines too:

```xml
<!-- photos, up to Android 12 -->
<uses-permission
  android:name="android.permission.READ_EXTERNAL_STORAGE"
  android:maxSdkVersion="32" />
<!-- savePhotos, up to Android 9 -->
<uses-permission
  android:name="android.permission.WRITE_EXTERNAL_STORAGE"
  android:maxSdkVersion="28" />
<!-- bluetooth, up to Android 11 -->
<uses-permission
  android:name="android.permission.ACCESS_FINE_LOCATION"
  android:maxSdkVersion="30" />
```

Leave out the last one when you declare `location`, which needs the same line for every version. Before Android 12, looking for Bluetooth devices asks for the exact location, and the prompt says so.

### With react-native-permissions

On iOS the SDK compiles only what the `Podfile` names. **Everything else is `unavailable`**. A development build logs an error, and a released app says nothing. Name each kind there, and run `pod install` again:

```ruby
setup_permissions([
  'Camera',
  'LocationWhenInUse',
  'LocationAccuracy',
])
```

[The SDK says](https://github.com/zoontek/react-native-permissions#ios) where `setup_permissions` comes from. With Expo, its config plugin has the option `iosPermissions` for the same names. With Swift Package Manager, they stand in `ios/react-native-permissions.json`.

[`checkNativeConfig`](https://github.com/priemskiyyy/iris/tree/main/packages/check) finds a forgotten one, when you pass it `podfile`.

### With Expo

`withIris` writes the lines, so nobody has to. The reason on your screen is then the reason in the prompt. It works with Expo SDK 57 and 58.

```ts
// src/permissions.ts
import { permission } from "@priemskiyyy/iris";

export const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
};
```

```ts
// app.config.ts
import { withIris } from "@priemskiyyy/iris-expo/plugin";
import { permissions } from "./src/permissions.ts";

export default withIris({ name: "Tickets", slug: "tickets" }, { permissions });
```

- Expo reads this file with Node, so the import needs its ending `.ts`, and `src/permissions.ts` can import nothing that only Metro understands. Set `allowImportingTsExtensions` in your `tsconfig.json`.
- The reason wins over a text that the config or another plugin has for the same line.
- The plugins of Expo add lines of their own. `expo-camera` names the microphone, and `expo-media-library` names videos and music. Their options turn off what you do not need, and never take away a line that you declare.
- What you name in `android.blockedPermissions` stays blocked. So an app can ask for `photos` on iOS and use the photo picker on Android.
- Expo writes the native projects only when it creates them. If `ios/` or `android/` are in your repository, run `expo prebuild` again after a new kind.
- The lines for older phones come from the Expo modules. None of them has the one for `bluetooth` before Android 12, [`ACCESS_FINE_LOCATION`](#what-the-native-projects-need). Most Bluetooth libraries name it. If yours does not, add it to `android.permissions`.

### The prompt in several languages

`reason` is one text, and iOS shows it to everybody. Give the other languages to Expo, under the name of the line. `getNativeConfig` says the names.

```ts
import { withIris } from "@priemskiyyy/iris-expo/plugin";
import { permissions } from "./src/permissions.ts";

export default withIris(
  {
    name: "Tickets",
    slug: "tickets",
    locales: {
      de: { ios: { NSCameraUsageDescription: "Tickets am Eingang scannen" } },
    },
  },
  { permissions },
);
```

Without Expo, the same names go into an `InfoPlist.strings` for each language. The screen before the prompt is yours, so translate it as the rest of your app. Android shows a text of its own.

### Without Expo

[`checkNativeConfig`](https://github.com/priemskiyyy/iris/tree/main/packages/check) reads your `Info.plist` and your manifest in a test, and says what is missing.

```ts
import { checkNativeConfig } from "@priemskiyyy/iris-check";
import { permissions } from "./src/permissions.ts";

const problems = await checkNativeConfig(permissions, {
  infoPlist: "ios/Tickets/Info.plist",
  manifest: "android/app/src/main/AndroidManifest.xml",
});

console.log(problems);
```

## What Google Play asks

Three kinds need a good reason in the Play Console, and most apps do not have one. [`checkNativeConfig`](https://github.com/priemskiyyy/iris/tree/main/packages/check) reminds you of `photos` and `backgroundLocation`, until you say that you declared them.

- **`photos`.** Only an app whose main purpose needs the whole library may ask for `READ_MEDIA_IMAGES` and `READ_MEDIA_VIDEO`, and it has to declare why. Add the videos to your manifest only when the app shows them. Everybody else uses the photo picker, which needs no permission. [Google's text](https://support.google.com/googleplay/android-developer/answer/14115180).
- **`contacts`.** From 27 January 2027 the same goes for `READ_CONTACTS`, for apps that target Android 17 and newer. [Google's text](https://support.google.com/googleplay/android-developer/answer/16935362).
- **`backgroundLocation`.** Only an app that needs it for its core features may ask for it, and Google has to approve that first. It wants a declaration, a video of the feature, and a text in the app before the prompt. Without that it can hold back an update. [Google's text](https://support.google.com/googleplay/android-developer/answer/9799150).

There are also two rules for `location`, from 27 January 2027 on. [Google's text](https://support.google.com/googleplay/android-developer/answer/17033915).

- **Every app that asks for the exact location has to declare it**, and `location` does. The form was announced for December 2026.
- **An app that targets Android 17 or newer, and needs the place only for a moment**, has to use the location button of Android instead. Iris has no part in that button.

Read these pages before you declare one of these kinds. The rules change, and the review is Google's.

## A kind of your own

`custom()` adds a kind that Iris does not know, or takes a known one from somewhere else. A source reads without a prompt, and asks with one.

```ts
import { custom, Iris, permission } from "@priemskiyyy/iris";
import type { Source } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";

const health: Source<"health"> = {
  read: async () => ({ status: "askable", proof: "platform" }),
  ask: async () => ({ status: "granted" }),
};

export const iris = new Iris({
  permissions: { health: permission({ reason: "Count your steps" }) },
  adapter: custom(browser(), { health }),
});
```

`proof` says whether an "askable" can be believed. Write `"none"` when the platform admits a block only once it is asked. Iris then keeps a block that it has seen. A `blocked` can have `proof: "none"` too, when it may be old: the screen shows it, and `ensure()` tries.

[`testPermissionAdapter`](./testing.md#an-adapter-of-your-own) says whether an adapter of your own keeps what the others keep.
