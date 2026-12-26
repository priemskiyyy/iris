import type { Permission, PermissionSchema } from "@priemskiyyy/iris";
import { Iris } from "@priemskiyyy/iris";
import { createMockAdapter } from "@priemskiyyy/iris/mock";
import type { Platform } from "@priemskiyyy/iris/mock";
import { createSimulator } from "src/utils/createSimulator";

type Options = {
  permissions: PermissionSchema;
  kind: string;
  platform: Platform;
};

/**
 * An Iris whose one permission is in the given state, and stays there.
 * Everything else is granted. `enter` brings it there, and never opens a
 * prompt that anybody sees.
 */
export const createIrisIn = (
  status: Permission["status"],
  { permissions, kind, platform }: Options,
) => {
  const { adapter } = createMockAdapter({
    platform,
    permissions: Object.fromEntries(
      Object.keys(permissions).map((name) => [name, "granted"]),
    ),
  });

  const simulator = createSimulator(adapter);
  const iris = new Iris({ permissions, adapter: simulator.adapter });

  const enter = async () => {
    // React runs an effect again when it shows what was hidden, and the state is there already.
    if (status === "unknown" || iris.status.get().state !== "idle") {
      return;
    }

    simulator.set(kind, status === "asking" ? "askable" : status);
    await iris.start();

    if (status === "asking") {
      await iris.permission(kind).ensure();
    }
  };

  return { iris, enter };
};
