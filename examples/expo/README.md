# The app for a real phone

It has every permission that Iris knows, over Expo and over react-native-permissions, and it writes down what the SDK answered and how long that took. It ran on Android 10, 12, 13, 14 and 16 in an emulator, and [on an iPhone 12 Pro (iOS 18.3) and a Samsung Galaxy A14 (Android 15)](../../docs/verification.md#what-was-seen). Metro bundles it and Hermes compiles it in `pnpm check`.

```sh
pnpm install
pnpm build
pnpm --filter example-expo android
pnpm --filter example-expo ios
```

Expo makes the `android/` and `ios/` projects by itself, and Git ignores them. An emulator or a simulator is good for a first look. A phone is better.

## What is where

| Tab                                | Shows                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| `Expo`, `react-native-permissions` | The adapter under everything below                                                               |
| `Permissions`                      | A card for each permission, with the button that its state offers. `Ensure` is there in each one |
| `Record`                           | Every tap, every call to the SDK, its answer and the milliseconds. `Share` sends it as text      |
| `Panel`                            | The panel of `@priemskiyyy/iris-devtools`                                                        |
| `Gallery`                          | The card of the camera in every state                                                            |

## The first one to look at, on Android

What happens when somebody closes the prompt? An emulator has answered it, and a real phone should say the same. Start with an app that was never asked:

```sh
adb shell pm clear dev.iris.example
```

1. Open the app and stay on `Expo`. The camera says `askable`.
2. Tap `Ask`. When the prompt is there, go "back" without an answer.
3. Look at the card. **`askable` is right. `blocked` means that Iris is wrong here.**
4. Tap `Ensure`. A prompt has to open. Close it the same way, and the card says `blocked`.
5. Go to `Record`, tap `Share`, and keep the text.
6. Run the first command again, and do the same on `react-native-permissions`. There the card says `blocked` at once, and `Ensure` opens the prompt all the same.

Then the same with a real block, for comparison: clear the app, refuse the camera twice, tap `Ensure`, and share the record. The milliseconds of the last call say how long an answer takes when no prompt opens.

## The second one: is one second enough?

An app can ask twice in a row without Iris, for example for notifications and then for something else. Iris waits until the first prompt is gone, and one second longer, so that the second one can open. An emulator was too slow for that second. How long does a phone need?

1. Run `adb shell pm clear dev.iris.example`, and open the app.
2. Scroll to the end of `Permissions`, tap `Ask for three`, and allow everything.
3. **Three prompts have to open, one after the other: the microphone, the calendar, the camera.**
4. Go to `Record`, and look for the last line with `three prompts`. All three are `granted`. `nextPromptAfter` says how long the second prompt took to cover the app. It should be far below 1000 ms.
   If only two prompts opened, wait ten seconds more. `no answer` means that Iris came too early and an answer got lost, so one second is not enough.
5. `Share` it, clear the app, and do the same on `react-native-permissions`.

The rest of the list is in [What was checked](../../docs/verification.md#the-list-for-real-devices).
