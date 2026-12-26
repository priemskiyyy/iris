/**
 * One declared permission, made by `permission()`.
 *
 * @example
 * ```ts
 * const camera: PermissionDefinition = permission({ reason: "Scan tickets" });
 * ```
 */
export type PermissionDefinition = {
  /** Why the app asks. iOS shows it in the prompt, and your screen can too. */
  reason: string;
};
