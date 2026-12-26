import type { Iris } from "@priemskiyyy/iris";
import { useContext } from "react";
import { IrisContext } from "src/context/IrisContext";
import type { RegisteredSchema } from "src/types/RegisteredSchema";
import { getProvided } from "src/utils/getProvided";

/**
 * Gives the Iris of this tree, for everything the other hooks do not cover.
 *
 * @example
 * ```ts
 * const { reason } = useIris().permission("camera");
 * ```
 */
// Written out, because the build would put in the schema of an app that registered nothing.
export const useIris = (): Iris<RegisteredSchema> =>
  getProvided(useContext(IrisContext), {
    reader: "useIris()",
    advice: "Add the provider.",
  });
