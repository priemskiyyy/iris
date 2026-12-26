import type { Iris, PermissionSchema } from "@priemskiyyy/iris";
import type { Register } from "src/types/Register";

/**
 * The permissions of the registered Iris, or any when none is registered.
 *
 * @example
 * ```ts
 * type Declared = keyof RegisteredSchema;
 * ```
 */
export type RegisteredSchema = Register extends {
  iris: Iris<infer TSchema, infer _TNative>;
}
  ? TSchema
  : PermissionSchema;
