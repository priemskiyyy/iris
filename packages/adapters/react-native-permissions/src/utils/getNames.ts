import type { Requirement } from "src/types/internal/Requirement";
import type { PermissionName } from "src/types/PermissionName";
import { assertUnreachable } from "src/utils/common/assertUnreachable";

export const getNames = (requirement: Requirement): PermissionName[] => {
  if (requirement.rule === "all") {
    return requirement.names;
  }

  if (requirement.rule === "whole or part") {
    const { whole, part, also } = requirement;

    return [whole, part, ...(also === undefined ? [] : [also])];
  }

  if (requirement.rule === "nothing" || requirement.rule === "impossible") {
    return [];
  }

  return assertUnreachable(requirement);
};
