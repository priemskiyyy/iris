// Typechecked, never run: the real react-native-permissions and React Native go in as they are.
import { AppState, Platform } from "react-native";
import * as Permissions from "react-native-permissions";
import { expectTypeOf } from "vitest";
import { Iris, permission } from "@priemskiyyy/iris";
import type { Kind } from "@priemskiyyy/iris";
import { native } from "src/native";

const adapter = native({
  sdk: Permissions,
  platform: Platform,
  appState: AppState,
});

expectTypeOf<keyof typeof adapter.sources>().toEqualTypeOf<Kind>();

const iris = new Iris({
  permissions: {
    camera: permission({ reason: "Scan tickets at the door" }),
    bluetooth: permission({ reason: "Find your lock" }),
  },
  adapter,
});

// The SDK keeps its own type, also for what Iris does not use.
expectTypeOf(iris.native.requestNotifications).toEqualTypeOf<
  typeof Permissions.requestNotifications
>();

// A test says which phone it is.
native({
  sdk: Permissions,
  platform: { OS: "android", Version: 34 },
  appState: AppState,
});

native({
  sdk: Permissions,
  // @ts-expect-error the name alone does not say which permissions this Android knows
  platform: Platform.OS,
  appState: AppState,
});

native({
  sdk: Permissions,
  // @ts-expect-error Android counts its versions with a number
  platform: { OS: "android", Version: "14" },
  appState: AppState,
});

native({
  // @ts-expect-error not the SDK
  sdk: { check: Permissions.check },
  platform: Platform,
  appState: AppState,
});

// @ts-expect-error somebody has to say when the person comes back
native({ sdk: Permissions, platform: Platform });
