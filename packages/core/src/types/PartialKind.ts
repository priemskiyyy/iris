/**
 * The kinds that can be granted in part: chosen photos, chosen contacts, or
 * an approximate place. Only they have the state `limited`.
 *
 * @example
 * ```ts
 * const kind: PartialKind = "photos";
 * ```
 */
export type PartialKind = "photos" | "contacts" | "location";
