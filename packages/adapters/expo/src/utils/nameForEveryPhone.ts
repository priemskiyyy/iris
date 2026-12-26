import type { ManifestLine } from "src/types/internal/ManifestLine";

const LIMIT = "android:maxSdkVersion";

/** Makes a manifest name every permission for every version of Android, whatever its lines said before. */
export const nameForEveryPhone = (
  lines: ManifestLine[],
  names: string[],
): ManifestLine[] => {
  const missing = new Set(names);
  const named: ManifestLine[] = [];

  for (const line of lines) {
    const { $: attributes } = line;
    const name = attributes["android:name"];

    if (name === undefined || !names.includes(name)) {
      named.push(line);
      continue;
    }

    if (attributes["tools:node"] === "remove") {
      continue;
    }

    // Also a "tools:replace" that names the limit, because Android refuses to build with one that has nothing to replace.
    const unlimited = Object.entries(attributes).filter(
      (attribute) => !attribute.includes(LIMIT),
    );

    named.push({ $: Object.fromEntries(unlimited) });
    missing.delete(name);
  }

  const added = Array.from(missing, (name) => ({
    $: { "android:name": name },
  }));

  return [...named, ...added];
};
