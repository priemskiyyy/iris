import { BEHAVIORS } from "src/mock/internal/behaviors";
import type { Platform } from "src/types/mock/Platform";
import type { States } from "src/types/mock/States";
import type { PartialKind } from "src/types/PartialKind";
import type { Permission } from "src/types/Permission";

const partialKinds: Record<PartialKind, true> = {
  photos: true,
  contacts: true,
  location: true,
};

const grant = async (): Promise<Permission> => ({ status: "granted" });

/**
 * Gives every state that a permission can have, for previews and screenshots.
 *
 * @example
 * ```ts
 * const { askable, blocked } = createStates("camera", "safari");
 * ```
 */
export function createStates<const TKind extends string>(
  kind: TKind,
  platform?: Platform,
): States<TKind>;

export function createStates(
  kind: string,
  platform: Platform = "ios",
): States<string> | Omit<States<string>, "limited"> {
  const { settings } = BEHAVIORS[platform];

  const states: States<string> = {
    unknown: { status: "unknown" },
    askable: { status: "askable", ask: grant },
    asking: { status: "asking" },
    granted: { status: "granted" },
    limited: { status: "limited", change: grant },
    blocked: { status: "blocked", settings },
    unavailable: { status: "unavailable" },
  };

  if (Object.keys(partialKinds).includes(kind)) {
    return states;
  }

  const { limited: _, ...others } = states;

  return others;
}
