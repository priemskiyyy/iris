import type { PermissionDefinition } from "src/types/PermissionDefinition";
import { IrisError } from "src/utils/IrisError";

/**
 * Declares one permission and says why the app asks. iOS shows the reason in
 * its prompt, and your own screen can too.
 *
 * @example
 * ```ts
 * export const permissions = {
 *   camera: permission({ reason: "Scan tickets at the door" }),
 * };
 * ```
 */
export const permission = ({
  reason,
}: PermissionDefinition): PermissionDefinition => {
  if (reason.trim() === "") {
    throw new IrisError({
      code: "INVALID_CONFIGURATION",
      message: "Say why the app asks. iOS shows the reason in its prompt.",
    });
  }

  return Object.freeze({ reason });
};
