import type { Group } from "src/types/Group";
import type { Handle } from "src/types/internal/Handle";

/**
 * Several permissions of an Iris as one. The same kinds give the same handle.
 *
 * @example
 * ```ts
 * const call: GroupHandle<"camera" | "microphone"> = iris.group(
 *   "camera",
 *   "microphone",
 * );
 * ```
 */
export type GroupHandle<TKind extends string = string> = Handle<
  Group<TKind>
> & {
  kinds: TKind[];
};
