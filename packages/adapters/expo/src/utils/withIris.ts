import { getNativeConfig } from "@priemskiyyy/iris";
import type { ExpoConfigLike } from "src/types/ExpoConfigLike";
import type { InfoPlistMod } from "src/types/internal/InfoPlistMod";
import type { ManifestMod } from "src/types/internal/ManifestMod";
import type { WithIrisOptions } from "src/types/WithIrisOptions";
import { nameForEveryPhone } from "src/utils/nameForEveryPhone";

/**
 * A config plugin that writes the lines `Info.plist` and the Android manifest
 * need, from the permissions that the app declares. The reason on your screen
 * is then the reason in the prompt of an iPhone, also when the config or
 * another plugin has a text of its own, or none. What the app itself names in
 * `android.blockedPermissions` stays blocked.
 *
 * @example
 * ```ts
 * // app.config.ts
 * export default withIris(
 *   { name: "Tickets", slug: "tickets" },
 *   { permissions },
 * );
 * ```
 */
export const withIris = <TConfig extends ExpoConfigLike>(
  config: TConfig,
  { permissions }: WithIrisOptions,
) => {
  const native = getNativeConfig(permissions);
  const { mods } = config;
  const previousInfoPlist = mods?.ios?.infoPlist;
  const previousManifest = mods?.android?.manifest;

  // The plugins of Expo overwrite these lines and delete some. Expo runs what was there first after all of them.
  const infoPlist = async (mod: InfoPlistMod): Promise<InfoPlistMod> => {
    const before = (await previousInfoPlist?.(mod)) ?? mod;

    return {
      ...before,
      modResults: { ...before.modResults, ...native.ios.infoPlist },
    };
  };

  const manifest = async (mod: ManifestMod): Promise<ManifestMod> => {
    const before = (await previousManifest?.(mod)) ?? mod;
    const blocked = before.android?.blockedPermissions ?? [];
    const lines = before.modResults.manifest["uses-permission"] ?? [];

    // Expo takes "CAMERA" for "android.permission.CAMERA".
    const names = native.android.permissions.filter(
      (name) =>
        !blocked.includes(name) &&
        !blocked.includes(name.replace("android.permission.", "")),
    );

    return {
      ...before,
      modResults: {
        ...before.modResults,
        manifest: {
          ...before.modResults.manifest,
          "uses-permission": nameForEveryPhone(lines, names),
        },
      },
    };
  };

  return {
    ...config,
    mods: {
      ...mods,
      ios: { ...mods?.ios, infoPlist },
      android: { ...mods?.android, manifest },
    },
    ios: {
      ...config.ios,
      infoPlist: { ...config.ios?.infoPlist, ...native.ios.infoPlist },
    },
    android: {
      ...config.android,
      permissions: [
        ...new Set([
          ...(config.android?.permissions ?? []),
          ...native.android.permissions,
        ]),
      ],
    },
  };
};
