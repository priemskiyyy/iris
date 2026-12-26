import type { RegisteredSchema } from "src/types/RegisteredSchema";

/**
 * The kinds that the registered Iris declares.
 *
 * @example
 * ```ts
 * const kind: RegisteredKind = "camera";
 * ```
 */
export type RegisteredKind = Extract<keyof RegisteredSchema, string>;
