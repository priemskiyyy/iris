import type { InfoPlistMod } from "src/types/internal/InfoPlistMod";
import type { ManifestMod } from "src/types/internal/ManifestMod";

// `object` lets an app in that says nothing about either. TypeScript refuses an object that has no field of a type whose fields are all optional.
type WithInfoPlist = object & {
  infoPlist?: { [name: string]: unknown } | undefined;
};

type WithPermissions = object & { permissions?: string[] | undefined };

type WithMods = object & {
  ios?:
    | (object & {
        // A method, because Expo hands over more than this names, and only methods may ask for more.
        infoPlist?(
          this: void,
          mod: InfoPlistMod,
        ): InfoPlistMod | Promise<InfoPlistMod>;
      })
    | undefined;
  android?:
    | (object & {
        manifest?(
          this: void,
          mod: ManifestMod,
        ): ManifestMod | Promise<ManifestMod>;
      })
    | undefined;
};

/**
 * The parts of an Expo config that the plugin fills in.
 *
 * @example
 * ```ts
 * const config: ExpoConfigLike = {
 *   ios: { infoPlist: { ITSAppUsesNonExemptEncryption: false } },
 * };
 * ```
 */
export type ExpoConfigLike = {
  name?: string | undefined;
  ios?: WithInfoPlist | undefined;
  android?: WithPermissions | undefined;
  mods?: WithMods | null | undefined;
};
