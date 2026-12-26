import type { ManifestLine } from "src/types/internal/ManifestLine";

/** What Expo hands from one plugin to the next, as far as this one reads it. */
export type ManifestMod = {
  android?: { blockedPermissions?: string[] | undefined } | undefined;
  modResults: { manifest: { "uses-permission"?: ManifestLine[] | undefined } };
};
