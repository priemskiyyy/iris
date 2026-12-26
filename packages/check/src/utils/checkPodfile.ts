import type { PermissionSchema } from "@priemskiyyy/iris";
import type { NativeProblem } from "src/types/NativeProblem";
import { podNames } from "src/utils/constants/podNames";
import { readPodNames } from "src/utils/readPodNames";

const explainMissing = (name: string) => {
  if (name === "LocationAccuracy") {
    return "A rough location is called granted without this name.";
  }

  return "react-native-permissions calls it unavailable on iOS without this name, and a released app does not say why.";
};

export const checkPodfile = async (
  permissions: PermissionSchema,
  file: string,
) => {
  const named = await readPodNames(file);

  return Object.entries(podNames).flatMap(([kind, names]): NativeProblem[] => {
    if (!(kind in permissions)) {
      return [];
    }

    const forgotten = names.filter((name) => !named.includes(name));

    return forgotten.map((missing) => ({
      kind,
      file,
      missing,
      because: explainMissing(missing),
    }));
  });
};
