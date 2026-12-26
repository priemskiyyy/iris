/**
 * What `ensure()` answers: the same union without `unknown` and `asking`.
 *
 * @example
 * ```ts
 * const camera: Settled<Permission<"camera">> = await iris
 *   .permission("camera")
 *   .ensure();
 * ```
 */
export type Settled<TState extends { status: string }> = Exclude<
  TState,
  { status: "unknown" | "asking" }
>;
