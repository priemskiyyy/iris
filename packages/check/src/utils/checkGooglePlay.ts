import type { PermissionSchema } from "@priemskiyyy/iris";
import type { DeclaredKind } from "src/types/DeclaredKind";
import type { NativeProblem } from "src/types/NativeProblem";
import { playRules } from "src/utils/constants/playRules";

/** Google Play takes an app that asks for one of these only when somebody explained why. */
export const checkGooglePlay = (
  permissions: PermissionSchema,
  declared: DeclaredKind[],
): NativeProblem[] => {
  const explained = new Set<string>(declared);

  const open = Object.entries(playRules).filter(
    ([kind]) => Object.hasOwn(permissions, kind) && !explained.has(kind),
  );

  return open.map(([kind, rule]) => ({
    kind,
    file: "Google Play",
    missing: "a declaration in the Play Console",
    because: `${rule} Say declaredToGooglePlay: ["${kind}"] when it is done.`,
  }));
};
