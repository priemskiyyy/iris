---
title: What Iris is
description: "Device permissions as one typed, reactive state, on phones and on the web."
---

# Iris

**Device permissions as one typed, reactive state, on phones and on the web.** Iris says what is true, offers only what is possible, and never prompts by itself.

::: warning Not seen on a real phone
Everything here runs against fake SDKs, in Chrome, Firefox and WebKit, the engine of Safari, and on Android in an emulator. Nobody has seen it on a real phone, on iOS or in Safari itself. [What was checked](./verification.md) says more.
:::

::: tip You may not need a permission at all
Picking a photo or a contact needs no permission, on any platform. `photos` and `contacts` are for reading the library.
:::

## Why it exists

Every SDK answers "may I use the camera?" a little differently, and each has a way to be wrong:

| What happens                                                      | What the platform says                                        |
| ----------------------------------------------------------------- | ------------------------------------------------------------- |
| Android, blocked for good, not asked yet in this session          | `react-native-permissions` says `denied`, as if one could ask |
| Safari, blocked by the person                                     | `prompt`, until `getUserMedia` is called                      |
| iOS, refused once                                                 | the prompt never opens again                                  |
| Only some photos, some contacts, or a rough location were allowed | "granted", with a detail in another field                     |
| Two prompts at once                                               | the platform drops one                                        |
| The person changes it in Settings                                 | nobody tells the app                                          |

Iris turns this into one union. An honest "I do not know" is better than a wrong "you can ask".

## The states

| Status        | Means                                            | Offers                            |
| ------------- | ------------------------------------------------ | --------------------------------- |
| `unknown`     | not read yet                                     |                                   |
| `askable`     | asking may help                                  | `ask()`                           |
| `asking`      | a prompt is open or waits for its turn           |                                   |
| `granted`     | all of it                                        |                                   |
| `limited`     | a part: `photos`, `contacts` and `location` only | `change()`                        |
| `blocked`     | only Settings can change it                      | `settings`, to open or to explain |
| `unavailable` | not on this device or platform                   |                                   |

[Get started](./getting-started.md), see [which adapter has which kind](./adapters.md), or [test a screen](./testing.md) without a phone.
