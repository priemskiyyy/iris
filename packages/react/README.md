# @priemskiyyy/iris-react

The provider and the hooks of [Iris](https://github.com/priemskiyyy/iris), for React on the web and React Native.

> Not published yet, and not seen on a real device. [What was checked](https://github.com/priemskiyyy/iris/blob/main/docs/verification.md).

```tsx
import { Iris, permission } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";
import {
  IrisProvider,
  usePermission,
  usePermissions,
} from "@priemskiyyy/iris-react";

const iris = new Iris({
  permissions: {
    camera: permission({ reason: "Show you in the call" }),
    microphone: permission({ reason: "Let the others hear you" }),
  },
  adapter: browser(),
});

declare module "@priemskiyyy/iris-react" {
  interface Register {
    iris: typeof iris;
  }
}

const Call = () => {
  const call = usePermissions("camera", "microphone");
  const isVisible = usePermission("camera", ({ status }) => {
    return status === "granted";
  });

  if (call.status === "askable") {
    return <button onClick={call.ask}>Join with {call.missing.join()}</button>;
  }

  return <p>{isVisible ? "They see you" : "They do not see you"}</p>;
};

export const App = () => (
  <IrisProvider iris={iris}>
    <Call />
  </IrisProvider>
);
```

- `usePermission(kind)` reads one, `usePermissions(...kinds)` several as one. Both take a handle too, and then need no provider.
- A selector as the second argument renders again only when what it gives changes. `isEqual` compares, `Object.is` by default.
- `useIris()` gives the Iris of the provider, `useIrisStatus()` whether it is ready.
- A server says `unknown`, and so does the first render of its page. What the device says comes right after.

The provider starts nothing and disposes nothing. Call `iris.start()` where the application boots: it only reads, and never prompts.
