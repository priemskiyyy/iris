import type { Permission } from "src/types/Permission";

/**
 * One permission in every state it can have, by the name of the state.
 *
 * @example
 * ```ts
 * const { limited }: States<"photos"> = createStates("photos");
 * ```
 */
export type States<TKind extends string> = {
  [TStatus in Permission<TKind>["status"]]: Extract<
    Permission<TKind>,
    { status: TStatus }
  >;
};
