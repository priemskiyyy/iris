# @priemskiyyy/iris-browser

The web adapter of [Iris](https://github.com/priemskiyyy/iris): camera, microphone and location. Every other kind is `unavailable` there, so one screen serves the web and the phone.

> Not published yet, and seen in Chrome, in Firefox and in WebKit, the engine of Safari. Not in Safari itself. [What was checked](https://github.com/priemskiyyy/iris/blob/main/docs/verification.md).

```ts
import { Iris, permission } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";

export const iris = new Iris({
  permissions: { camera: permission({ reason: "Scan tickets at the door" }) },
  adapter: browser(),
});
```

- **Asking for the camera opens it for a moment.** The web has no other way. Iris closes it at once, and the light goes off.
- Camera and microphone in one group are one prompt. A location in the same group is a second one.
- A camera that another app uses is `granted`: a browser finds out only after the person allowed it.
- A computer with a microphone and no camera says so before anybody is asked. One with neither says it after the first tap, because an empty list can also mean that the browser hides its devices.
- A location that never comes ends after ten seconds, and the state is read again. While the prompt is open, Iris waits for up to a minute.
- A page has no way to open the settings of a browser, so a blocked permission says `settings: { kind: "explain" }`.
- Without `https` a browser has no camera, and it is `unavailable`.
- When the system forbids the browser its camera, asking says `blocked`. A later look says `granted` again, because the browser does.
