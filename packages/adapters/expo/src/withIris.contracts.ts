// Typechecked, never run: the real types of Expo SDK 58.
import { permission } from "@priemskiyyy/iris";
import type { ConfigContext, ExpoConfig } from "expo/config";
import type { ConfigPlugin } from "expo/config-plugins";
import { expectTypeOf } from "vitest";
import type { WithIrisOptions } from "src/types/WithIrisOptions";
import { withIris } from "src/utils/withIris";

const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
};

// app.config.ts, as an object and as a function.
expectTypeOf(
  withIris({ name: "Tickets", slug: "tickets" }, { permissions }),
).toExtend<ExpoConfig>();

export const createConfig = ({ config }: ConfigContext): ExpoConfig => ({
  ...withIris(config, { permissions }),
  name: "Tickets",
  slug: "tickets",
});

// What an app says about itself has often nothing that the plugin knows.
expectTypeOf(
  withIris(
    {
      name: "Tickets",
      slug: "tickets",
      ios: { supportsTablet: true },
      android: { package: "com.example.tickets" },
    },
    { permissions },
  ),
).toExtend<ExpoConfig>();

// It also goes into `plugins`.
expectTypeOf(withIris).toExtend<ConfigPlugin<WithIrisOptions>>();

// @ts-expect-error a permission without a reason leaves the prompt empty
withIris({ name: "Tickets" }, { permissions: { camera: {} } });

// @ts-expect-error somebody has to say what the app declares
withIris({ name: "Tickets" }, {});

// @ts-expect-error a name that is misspelled is not in a config
withIris({ nome: "Tickets" }, { permissions });
