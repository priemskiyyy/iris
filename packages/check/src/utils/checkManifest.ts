import type { PermissionSchema } from "@priemskiyyy/iris";
import { getNativeConfig } from "@priemskiyyy/iris";
import type { NativeProblem } from "src/types/NativeProblem";
import { olderNames } from "src/utils/constants/olderNames";
import { readManifest } from "src/utils/readManifest";

const findOlderName = (kind: string) =>
  Object.entries(olderNames).find(([known]) => known === kind)?.[1];

export const checkManifest = async (
  permissions: PermissionSchema,
  { file, oldest }: { file: string; oldest: number },
) => {
  const versions = await readManifest(file);
  const problems: NativeProblem[] = [];

  /** Whether the name is there up to this version, or for all that will come. */
  const isNamed = (name: string, until: number) =>
    (versions.get(name) ?? 0) >= until;

  for (const [kind, definition] of Object.entries(permissions)) {
    const { android } = getNativeConfig({ [kind]: definition });
    const older = findOlderName(kind);

    for (const missing of android.permissions) {
      if (!isNamed(missing, Infinity)) {
        problems.push({
          kind,
          file,
          missing,
          because: "Android refuses what the manifest does not name.",
        });
      }
    }

    if (older === undefined || older.until < oldest) {
      continue;
    }

    if (!isNamed(older.name, older.until)) {
      problems.push({
        kind,
        file,
        missing: older.name,
        because: `Android asks for this one up to version ${older.until} of its SDK.`,
      });
    }
  }

  return problems;
};
