// Typechecked, never run: one screen for the web and the phone, with the Iris of the app registered.
import * as MediaLibrary from "expo-media-library";
import { Camera } from "expo-camera";
import { AppState, Linking, Platform } from "react-native";
import * as Permissions from "react-native-permissions";
import { match } from "ts-pattern";
import { expectTypeOf } from "vitest";
import { Iris, permission } from "@priemskiyyy/iris";
import type { Group, IrisStatus, Permission } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";
import { expo } from "@priemskiyyy/iris-expo";
import { native } from "@priemskiyyy/iris-react-native-permissions";
import { createMockAdapter } from "@priemskiyyy/iris/mock";
import { IrisProvider } from "src/context/IrisProvider";
import { useIris } from "src/hooks/useIris";
import { useIrisStatus } from "src/hooks/useIrisStatus";
import { usePermission } from "src/hooks/usePermission";
import { usePermissions } from "src/hooks/usePermissions";
import type { IrisProviderProps } from "src/types/IrisProviderProps";

const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  photos: permission({ reason: "Show your gallery" }),
};

const location = { location: permission({ reason: "Show the map" }) };

export const iris = new Iris({ permissions, adapter: browser() });

declare module "src/types/Register" {
  interface Register {
    iris: typeof iris;
  }
}

const onExpo = new Iris({
  permissions,
  adapter: expo({
    sdk: { camera: Camera, photos: MediaLibrary },
    linking: Linking,
    appState: AppState,
    platform: Platform,
  }),
});

const onPhone = new Iris({
  permissions,
  adapter: native({
    sdk: Permissions,
    platform: Platform,
    appState: AppState,
  }),
});

const mocked = new Iris({
  permissions,
  adapter: createMockAdapter({
    permissions: { camera: "askable", photos: "limited" },
  }).adapter,
});

const elsewhere = new Iris({ permissions: location, adapter: browser() });

declare const isGranted: (state: Permission<"camera">) => boolean;
declare const isSameText: (previous: string, next: string) => boolean;

export const Screen = () => {
  const camera = usePermission("camera");
  const photos = usePermission("photos");
  const call = usePermissions("camera", "photos");

  const isOn = usePermission("camera", ({ status }) => status === "granted");

  const missing = usePermission(
    "photos",
    (state) => {
      if (state.status === "limited") {
        return [state.status];
      }

      return [];
    },
    { isEqual: (previous, next) => previous.length === next.length },
  );

  // A handle of any Iris works, also of one that is not registered.
  const place = usePermission(elsewhere.permission("location"));
  const group = usePermissions(elsewhere.group("location"));

  expectTypeOf(camera).toEqualTypeOf<Permission<"camera">>();
  expectTypeOf(photos).toEqualTypeOf<Permission<"photos">>();
  expectTypeOf(call).toEqualTypeOf<Group<"camera" | "photos">>();
  expectTypeOf(isOn).toEqualTypeOf<boolean>();
  expectTypeOf(missing).toEqualTypeOf<"limited"[]>();
  expectTypeOf(place).toEqualTypeOf<Permission<"location">>();
  expectTypeOf(group).toEqualTypeOf<Group<"location">>();
  expectTypeOf(useIris().permission("camera").kind).toEqualTypeOf<"camera">();
  expectTypeOf(useIrisStatus()).toEqualTypeOf<IrisStatus>();

  // @ts-expect-error contacts are not declared
  usePermission("contacts");

  // @ts-expect-error a camera is never limited, so there is nothing to select
  usePermission("camera", (state) => state.status === "limited");

  // @ts-expect-error equality compares what was selected, nothing else
  usePermission("camera", isGranted, { isEqual: isSameText });

  // @ts-expect-error one is not several
  usePermissions("camera");

  // @ts-expect-error contacts are not declared
  usePermissions("camera", "contacts");

  // @ts-expect-error nobody knows yet whether it can be asked
  camera.ask();

  return match(camera)
    .with({ status: "unknown" }, { status: "asking" }, () => <p>Wait</p>)
    .with({ status: "askable" }, ({ ask }) => (
      <button onClick={ask}>Allow the camera</button>
    ))
    .with({ status: "granted" }, () => <p>Scan</p>)
    .with({ status: "blocked", settings: { kind: "open" } }, ({ settings }) => (
      <button onClick={settings.open}>Open Settings</button>
    ))
    .with({ status: "blocked", settings: { kind: "explain" } }, () => (
      <p>Allow the camera next to the address</p>
    ))
    .with({ status: "unavailable" }, () => <p>No camera here</p>)
    .exhaustive();
};

// The provider takes the Iris of every platform, and one over a mock.
export const trees = [iris, onExpo, onPhone, mocked].map((one) => (
  <IrisProvider key={one.status.get().state} iris={one}>
    <Screen />
  </IrisProvider>
));

export const wrong = (
  // @ts-expect-error the screens below read a camera, and this one has none
  <IrisProvider iris={elsewhere}>
    <Screen />
  </IrisProvider>
);

// @ts-expect-error a component around the provider asks for the same
export const props: IrisProviderProps = { iris: elsewhere };

// @ts-expect-error a tree needs an Iris
export const empty = <IrisProvider />;
