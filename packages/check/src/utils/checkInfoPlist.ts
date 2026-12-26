import type { PermissionSchema } from "@priemskiyyy/iris";
import { getNativeConfig } from "@priemskiyyy/iris";
import type { NativeProblem } from "src/types/NativeProblem";
import { readInfoPlist } from "src/utils/readInfoPlist";

// iOS 17 has a line of its own for a whole calendar and for reminders, and no longer reads these.
const olderKeys = [
  "NSCalendarsUsageDescription",
  "NSRemindersUsageDescription",
];

const explainMissing = (name: string) => {
  const sentence = "iOS ends the app at the first prompt without it.";

  if (olderKeys.includes(name)) {
    return `Before iOS 17, ${sentence}`;
  }

  return sentence;
};

export const checkInfoPlist = async (
  permissions: PermissionSchema,
  file: string,
) => {
  const texts = await readInfoPlist(file);
  const problems: NativeProblem[] = [];

  for (const [kind, definition] of Object.entries(permissions)) {
    const { ios } = getNativeConfig({ [kind]: definition });

    for (const [name, reason] of Object.entries(ios.infoPlist)) {
      const text = texts.get(name);

      if (text === undefined) {
        problems.push({
          kind,
          file,
          missing: name,
          because: explainMissing(name),
        });

        continue;
      }

      if (text !== reason) {
        problems.push({
          kind,
          file,
          missing: `${name} "${reason}"`,
          because: `The prompt says "${text}", and the app declares another reason.`,
        });
      }
    }
  }

  return problems;
};
