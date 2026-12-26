import type { NativeConfig } from "src/types/NativeConfig";
import type { PermissionSchema } from "src/types/PermissionSchema";
import { NATIVE_NAMES } from "src/utils/constants/nativeNames";

/**
 * Says what `Info.plist` and the Android manifest need for the permissions
 * that an app declares.
 *
 * @example
 * ```ts
 * const { ios, android } = getNativeConfig(permissions);
 * ```
 */
export const getNativeConfig = (
  permissions: PermissionSchema,
): NativeConfig => {
  const infoPlist: NativeConfig["ios"]["infoPlist"] = {};
  const names = new Set<string>();

  for (const [kind, { reason }] of Object.entries(permissions)) {
    const { ios = [], android = [] } = NATIVE_NAMES.get(kind) ?? {};

    for (const key of ios) {
      infoPlist[key] = reason;
    }

    for (const name of android) {
      names.add(`android.permission.${name}`);
    }
  }

  return { ios: { infoPlist }, android: { permissions: [...names] } };
};
