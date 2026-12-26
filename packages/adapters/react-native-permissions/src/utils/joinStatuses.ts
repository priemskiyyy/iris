import type { Requirement } from "src/types/internal/Requirement";
import type { Status } from "src/types/internal/Status";
import type { Statuses } from "src/types/internal/Statuses";
import { assertUnreachable } from "src/utils/common/assertUnreachable";

/** The worst one speaks for all of them. */
const WORST_FIRST: Status[] = [
  "unavailable",
  "blocked",
  "denied",
  "limited",
  "granted",
];

/** Makes one answer out of what the SDK says about every name. */
export const joinStatuses = (
  requirement: Requirement,
  statuses: Statuses,
): Status => {
  if (requirement.rule === "nothing") {
    return "granted";
  }

  if (requirement.rule === "impossible") {
    return "unavailable";
  }

  if (requirement.rule === "whole or part") {
    const whole = statuses[requirement.whole] ?? "unavailable";

    if (whole !== "granted" && statuses[requirement.part] === "granted") {
      return "limited";
    }

    return whole;
  }

  if (requirement.rule === "all") {
    const all = requirement.names.map(
      (name) => statuses[name] ?? "unavailable",
    );

    return WORST_FIRST.find((status) => all.includes(status)) ?? "granted";
  }

  return assertUnreachable(requirement);
};
