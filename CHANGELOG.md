# Changelog

Every package has the same version. Nothing has been published yet, and nobody has seen it on a real phone, on iOS or in Safari itself. On Android it ran in an emulator. [What was checked](docs/verification.md).

## @priemskiyyy/iris 0.1.0 - Unreleased

- `Iris`, `permission()`, `custom()` and `getNativeConfig()`. One prompt at a time, groups, `ensure()`, and the reason for every state in `diagnostics`.
- What goes wrong is an `IrisError` with a code, and with what the SDK threw as its `cause`.
- `ready` and the end of `ensure()` wait for the newest answer, also when somebody comes back while the platform is still read. After a prompt that broke, Iris looks at the platform again.
- A kind that is declared only sometimes does not compile, also when each platform has a schema of its own.
- `/mock`: a phone and the person who holds it, as iOS, Android, Chrome or Safari behave. Changing a part opens something there too, and a browser asks for the camera and the microphone at once.
- `/testing`: `testPermissionAdapter`, for an adapter of your own.
- Skills for coding agents: asking for a permission, and writing an adapter.

## @priemskiyyy/iris-react 0.1.0 - Unreleased

- The provider, `usePermission`, `usePermissions`, `useIris` and `useIrisStatus`. All of them know the kinds of the Iris that you registered.

## @priemskiyyy/iris-browser 0.1.0 - Unreleased

- Camera, microphone and location.
- A camera that is not there is not offered, also not to somebody who comes back to the page.
- What the browser opened stays `granted`, also where the browser does not say so.
- On a phone `browser()` throws, and names the adapters for it.

## @priemskiyyy/iris-expo 0.1.0 - Unreleased

- Ten kinds over the modules of Expo SDK 58.
- A first prompt that somebody closes on Android stays `askable`. Expo alone calls it a block. `expo()` requires `platform` for that.
- On an iPhone, `tracking` and `backgroundLocation` wait until the prompt before them is gone, so a group loses none.
- On Android every prompt waits until one of somebody else is gone. When somebody else takes the answer, `ensure()` fails with `NO_ANSWER` instead of waiting for good.
- Somebody who keeps a rough location on Android gets to Settings with the next `change()`. Android opens no prompt after the second time.
- In a browser `expo()` throws, because `expo-audio` opens a prompt there when it is only read.
- `withIris` from `/plugin`: a config plugin that writes the lines of `Info.plist` and the Android manifest. No option of another plugin takes away what the app declares.

## @priemskiyyy/iris-react-native-permissions 0.1.0 - Unreleased

- All fourteen kinds over react-native-permissions 5.7.1, from Android 9 on.
- Somebody who keeps a rough location on Android gets to Settings with the next `change()`. Android opens no prompt after the second time.
- On Android every prompt waits until one of somebody else is gone. When somebody else takes the answer, `ensure()` fails with `NO_ANSWER` instead of waiting for good, and a yes to another prompt is never taken for one to yours.
- On an iPhone, `faceId` waits until the prompt before it is gone. The SDK took its end for a yes.
- On an iPhone, `ensure()` asks again for a `backgroundLocation` that is blocked. The SDK calls it a block after the first request, also when no prompt opened.

## @priemskiyyy/iris-check 0.1.0 - Unreleased

- `checkNativeConfig`: a test that says what `Info.plist`, the Android manifest and the `Podfile` lack.
- It reminds you of the declaration that Google Play wants for `photos` and `backgroundLocation`.

## @priemskiyyy/iris-devtools 0.1.0 - Unreleased

- `createSimulator` and `IrisPanel` for every state on a phone, `explain` for the reasons, and `IrisGallery` for all states of a screen.
- A skill for coding agents: seeing every state.
