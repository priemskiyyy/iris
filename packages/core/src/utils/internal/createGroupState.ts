import type { Group } from "src/types/Group";
import type { Permission } from "src/types/Permission";
import type { Settings } from "src/types/Settings";
import { assertUnreachable } from "src/utils/common/assertUnreachable";

type Member = { kind: string; status: Permission["status"] };

type Actions = {
  ask: (missing: string[]) => Promise<Group>;
  settings: Settings;
};

// The lowest rank that a member has is what the whole group has.
const RANKS: Record<Permission["status"], number> = {
  unavailable: 0,
  blocked: 1,
  asking: 2,
  unknown: 3,
  askable: 4,
  limited: 5,
  granted: 6,
};

/** Says what several permissions are together, and which of them make it so. */
export const createGroupState = (
  members: [Member, ...Member[]],
  { ask, settings }: Actions,
): Group => {
  const decisive = members.reduce((lowest, member) => {
    if (RANKS[member.status] < RANKS[lowest.status]) {
      return member;
    }

    return lowest;
  });

  const { status } = decisive;

  const others = members.flatMap((member) => {
    if (member === decisive || member.status !== status) {
      return [];
    }

    return [member.kind];
  });

  const kinds: [string, ...string[]] = [decisive.kind, ...others];

  Object.freeze(kinds);

  if (status === "unavailable") {
    return Object.freeze({ status, by: kinds });
  }

  if (status === "blocked") {
    return Object.freeze({ status, by: kinds, settings });
  }

  if (status === "askable") {
    return Object.freeze({ status, missing: kinds, ask: () => ask(kinds) });
  }

  if (status === "asking" || status === "unknown") {
    return Object.freeze({ status });
  }

  if (status === "limited" || status === "granted") {
    return Object.freeze({ status: "granted" });
  }

  return assertUnreachable(status);
};
