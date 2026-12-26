import { readXml } from "src/utils/readXml";

const tags = ["uses-permission", "uses-permission-sdk-23"];

/** Every permission that a manifest names, with the last version of the Android SDK that it is for. */
export const readManifest = async (file: string) => {
  const manifest = await readXml(file);

  if (manifest?.name !== "manifest") {
    throw new Error(`${file} is not an Android manifest.`);
  }

  const versions = new Map<string, number>();

  for (const { name: tag, attributes } of manifest.children) {
    const name = attributes.get("android:name");
    const isRemoved = attributes.get("tools:node") === "remove";

    if (!tags.includes(tag) || name === undefined || isRemoved) {
      continue;
    }

    const last = attributes.get("android:maxSdkVersion");
    const version = last === undefined ? Infinity : parseInt(last, 10);

    // Android takes the wider one of two lines.
    versions.set(name, Math.max(version, versions.get(name) ?? 0));
  }

  return versions;
};
