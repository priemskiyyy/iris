import type { Adapter } from "src/types/Adapter";
import type { Complete } from "src/types/internal/Complete";
import type { KindOf } from "src/types/internal/KindOf";
import type { NamedSchema } from "src/types/internal/NamedSchema";

/**
 * What an Iris is made of: the permissions of the app, and the platform that
 * answers for every one of them.
 *
 * @example
 * ```ts
 * const options: IrisOptions<typeof permissions, Browser["navigator"]> = {
 *   permissions,
 *   adapter: browser(),
 * };
 * ```
 */
export type IrisOptions<TSchema extends NamedSchema, TNative> = {
  permissions: TSchema & Complete<TSchema>;
  adapter: Adapter<KindOf<TSchema>, TNative>;
  /** The clock of the diagnostics, `Date.now` by default. */
  now?: () => number;
};
