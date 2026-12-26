import {
  IrisProvider,
  useIris,
  useIrisStatus,
  usePermission,
  usePermissions,
} from "@priemskiyyy/iris-react";
import { useState } from "react";
import { iris } from "src/iris";
import { seen } from "src/seen";
import { match } from "ts-pattern";

const Call = () => {
  const call = usePermissions("camera", "microphone");

  return match(call)
    .with({ status: "unknown" }, { status: "asking" }, ({ status }) => (
      <output aria-label="call">{status}</output>
    ))
    .with({ status: "askable" }, ({ missing, ask }) => (
      <button onClick={ask}>allow {missing.join(" and ")}</button>
    ))
    .with({ status: "granted" }, () => <output aria-label="call">join</output>)
    .with({ status: "blocked" }, ({ by }) => (
      <output aria-label="call">blocked {by.join(" and ")}</output>
    ))
    .with({ status: "unavailable" }, ({ by }) => (
      <output aria-label="call">no {by.join(" and ")}</output>
    ))
    .exhaustive();
};

const Location = () => {
  const location = usePermission(useIris().permission("location"));

  if (location.status === "askable") {
    return <button onClick={location.ask}>allow location</button>;
  }

  return <output aria-label="location">{location.status}</output>;
};

const Selected = () => {
  const isGranted = usePermission(
    "camera",
    ({ status }) => status === "granted",
  );

  seen.renders.selected += 1;

  return <output aria-label="selected">{`${isGranted}`}</output>;
};

const Equal = () => {
  const list = usePermission("camera", ({ status }) => [status === "granted"], {
    isEqual: (previous, next) => previous.join() === next.join(),
  });

  seen.renders.equal += 1;

  return <output aria-label="equal">{list.join()}</output>;
};

/** Selects a new object every time and says nothing about equality. It must not render for ever. */
const Fresh = () => {
  const { status } = usePermission("camera", (camera) => ({
    status: camera.status,
  }));

  return <output aria-label="fresh">{status}</output>;
};

const Photos = () => (
  <output aria-label="photos">{usePermission("photos").status}</output>
);

const Status = () => (
  <output aria-label="status">{useIrisStatus().state}</output>
);

const Screen = () => (
  <>
    <Call />
    <Location />
    <Photos />
    <Selected />
    <Equal />
    <Fresh />
  </>
);

export const App = () => {
  const [isShown, setIsShown] = useState(true);

  return (
    <IrisProvider iris={iris}>
      <button onClick={() => setIsShown(!isShown)}>toggle</button>
      <Status />
      {isShown ? <Screen /> : null}
    </IrisProvider>
  );
};
