import type { Answer } from "src/types/Answer";
import type { PartialKind } from "src/types/PartialKind";

/**
 * How an adapter reads one permission and asks for it. `read` never prompts.
 * What can be granted in part also says how to change the part.
 *
 * @example
 * ```ts
 * const health: Source<"health"> = {
 *   read: async () => describe(await sdk.isAllowed()),
 *   ask: async () => describe(await sdk.request()),
 * };
 *
 * // A plain no is not a block. Somebody may be asked once more.
 * const describe = (isAllowed: boolean): Answer<"health"> => {
 *   if (isAllowed) {
 *     return { status: "granted" };
 *   }
 *
 *   return { status: "askable", proof: "none" };
 * };
 * ```
 */
export type Source<TKind extends string = string> = {
  read: () => Promise<Answer<TKind>>;
  ask: () => Promise<Answer<TKind>>;
} & (TKind extends PartialKind
  ? { change: () => Promise<Answer<TKind>> }
  : unknown);
