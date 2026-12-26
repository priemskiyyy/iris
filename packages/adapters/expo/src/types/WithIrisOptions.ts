import type { PermissionSchema } from "@priemskiyyy/iris";

/**
 * What the app declares, from the same file that its Iris takes it from.
 *
 * @example
 * ```ts
 * const options: WithIrisOptions = {
 *   permissions: { camera: { reason: "Scan tickets at the door" } },
 * };
 * ```
 */
export type WithIrisOptions = { permissions: PermissionSchema };
