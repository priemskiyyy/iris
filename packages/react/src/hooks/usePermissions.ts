import type { Group, GroupHandle, Iris } from "@priemskiyyy/iris";
import { useContext, useSyncExternalStore } from "react";
import { IrisContext } from "src/context/IrisContext";
import type { RegisteredKind } from "src/types/RegisteredKind";
import type { RegisteredSchema } from "src/types/RegisteredSchema";
import { getProvided } from "src/utils/getProvided";

const UNKNOWN: Group = Object.freeze({ status: "unknown" });

// Neither a server nor the render that hydrates its page knows the device.
const getServerState = () => UNKNOWN;

const findGroup = (
  provided: Iris<RegisteredSchema> | null,
  source: string | GroupHandle,
  others: string[],
): GroupHandle => {
  if (typeof source !== "string") {
    return source;
  }

  const names = [source, ...others].map((kind) => `"${kind}"`);

  const iris: Iris = getProvided(provided, {
    reader: `usePermissions(${names.join(", ")})`,
    advice: "Add the provider, or pass a handle.",
  });

  return iris.group(source, ...others);
};

/**
 * Reads several permissions that are only useful together, as one.
 *
 * @example
 * ```ts
 * const call = usePermissions("camera", "microphone");
 * ```
 */
export function usePermissions<TKind extends string>(
  group: GroupHandle<TKind>,
): Group<TKind>;

export function usePermissions<
  const TKinds extends [RegisteredKind, RegisteredKind, ...RegisteredKind[]],
>(...kinds: TKinds): Group<TKinds[number]>;

export function usePermissions(
  source: string | GroupHandle,
  ...others: string[]
): Group {
  const { get, subscribe } = findGroup(useContext(IrisContext), source, others);

  return useSyncExternalStore(subscribe, get, getServerState);
}
