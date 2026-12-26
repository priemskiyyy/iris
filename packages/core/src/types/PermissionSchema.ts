import type { PermissionDefinition } from "src/types/PermissionDefinition";

/**
 * The permissions of an app, by the name of their kind.
 *
 * @example
 * ```ts
 * const permissions = {
 *   camera: permission({ reason: "Scan tickets at the door" }),
 * } satisfies PermissionSchema;
 * ```
 */
export type PermissionSchema = { [kind: string]: PermissionDefinition };
