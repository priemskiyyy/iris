---
title: Troubleshooting
description: "What to look at when a permission stays unknown, is unavailable or blocked, or when the app ends at the first prompt."
---

# Troubleshooting

Ask Iris first. It keeps the reason for every state, and [`explain`](./devtools.md#why-does-it-say-blocked) says it in words.

## Every permission stays unknown

- Nobody called `iris.start()`.
- Or the SDK throws when it is read. The history then says `read failed`, and `ensure()` fails with that error as its `cause`.

## The app ends at the first prompt

`Info.plist` lacks the reason. That is iOS, and nothing can catch it. Write the line, or let [`withIris`](./adapters.md#with-expo) do it. [`iris-check`](https://github.com/priemskiyyy/iris/tree/main/packages/check) finds it in a test.

With Expo it can end before anybody asks. `expo-camera`, `expo-location` and `expo-tracking-transparency` look for the line when Iris reads the state, and end a released app without it. A development build shows an error, and the kind is `blocked`. `expo-audio` and `expo-sensors` only say `blocked` and write the reason into the log.

The location is different with `react-native-permissions`. Without its line no prompt opens, and the permission stays `asking`. That was read in the SDK, not seen.

A line that you added is there only after a new build. With Expo, run `expo prebuild` again if `ios/` is in your repository.

## ensure() throws, and says that Android gave no answer

Another prompt was open at the same time. Something else in the app asked for a permission, for example for notifications. Android tells only one of the two what the person said. The error is an `IrisError` with the code `NO_ANSWER`.

When Iris asks second, it waits until the other prompt is gone. When it asks first, only the other one can wait. So ask one after the other: first `await iris.permission("camera").ensure()`, and then `await requestNotifications()`.

A yes is not lost either, because Iris looks at the platform five seconds after the prompt is gone. A no is. The button is there again then, and the next tap asks again. With Expo no prompt opens any more until the app is started again, because Expo still waits for its answer.

When both ask in the very same moment, Android opens only one prompt. Yours can then be `blocked` with `react-native-permissions` and `askable` with Expo, though nobody was asked. `ensure()` asks again the next time.

## ensure() does not end

The app is not in front. On Android, Iris waits until the person can see it, and only then opens the prompt. So call `ensure()` after a tap, and never from a task in the background: the prompt would open whenever somebody comes back to the app.

## Everything is unavailable on iOS

With `react-native-permissions`, the `Podfile` has to [name each kind](./adapters.md#with-react-native-permissions). Run `pod install` after that, and build again.

## It is unavailable in a browser

The page has no `https`, or the server forbids it with `Permissions-Policy`, or the page is in a frame without `allow="camera"`.

## It says blocked, but nobody refused

- **The Android manifest does not name it.** Android then refuses without a prompt.
- **Somebody closed the first prompt on Android**, with "back" for example. `react-native-permissions` calls that a block, and nothing tells the two apart. With Expo it stays `askable` the first time. `ensure()` opens the prompt again in both.
- **`backgroundLocation`** says what `location` says while that one is blocked. On an iPhone it is also `blocked` after "Allow Once" for the location, because no prompt opens then.
- **Parents or a company forbid it on an iPhone.** Expo calls that a block.
- **Somebody closed the prompt in Firefox.** Firefox calls that a block, until the page is loaded again.

## It says granted, and a prompt opens all the same

That is Firefox, after "Allow" without "Remember". The page was loaded again, or it is another tab, and Firefox says `granted` there too.

## It says askable, and no prompt opens

Android and Safari admit a block only when somebody asks. Iris says `blocked` right after, and remembers it until the app starts again.

With Expo on Android it takes a second tap when Expo has not asked for all of it, and Android has a block already. Somebody took the permission away in Settings before the app ever asked, another library asked before Expo did, or an update of the app names one more permission. That looks the same as a first prompt that was closed.

## The prompt for tracking does not open

"Allow Apps to Request to Track" is off in the Settings of the iPhone. Apple then opens no prompt for any app.

## A yellow warning about Info.plist

While you develop, `react-native-permissions` warns about two lines that Iris does not need. `NSBluetoothPeripheralUsageDescription` was for iPhones before iOS 13. `NSLocationTemporaryUsageDescriptionDictionary` is for a prompt that Iris does not open. A released app says nothing.

## Bluetooth is unavailable in the simulator

The simulator has no Bluetooth, and `react-native-permissions` says so. Take a phone.

## A rough location is granted

The `Podfile` lacks `LocationAccuracy`. With it, a rough location is `limited`.

## Jest says "unexpected token"

Jest does not translate the packages by itself. [One pattern](./testing.md#with-jest) helps.

## The camera stays black, although it is granted

A simulated permission opens no camera. `simulator.state.get().held` says what is simulated.

## Still stuck?

[Open an issue](https://github.com/priemskiyyy/iris/issues) with what `explain` says.
