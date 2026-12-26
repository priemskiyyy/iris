import type { Handle } from "src/types/internal/Handle";
import type { Permission } from "src/types/Permission";

/**
 * One permission of an Iris. The same kind always gives the same handle.
 *
 * @example
 * ```ts
 * const camera: PermissionHandle<"camera"> = iris.permission("camera");
 * ```
 */
export type PermissionHandle<TKind extends string = string> = Handle<
  Permission<TKind>
> & {
  kind: TKind;
  /** The reason it was declared with, for the screen that explains before asking. */
  reason: string;
};
