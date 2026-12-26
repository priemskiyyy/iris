import type { Reader } from "src/types/internal/Reader";
import type { Requirement } from "src/types/internal/Requirement";
import type { ReactNativePermissions } from "src/types/ReactNativePermissions";
import { getNames } from "src/utils/getNames";
import { joinStatuses } from "src/utils/joinStatuses";

export const createReader = (
  sdk: ReactNativePermissions,
  requirement: Requirement,
): Reader => {
  const names = getNames(requirement);
  const [name, ...others] = names;

  if (name === undefined) {
    const answer = async () => joinStatuses(requirement, {});

    return { read: answer, ask: answer };
  }

  if (others.length === 0) {
    return { read: () => sdk.check(name), ask: () => sdk.request(name) };
  }

  return {
    read: async () => joinStatuses(requirement, await sdk.checkMultiple(names)),
    ask: async () =>
      joinStatuses(requirement, await sdk.requestMultiple(names)),
  };
};
