import type { IrisStatus } from "@priemskiyyy/iris";
import { useContext, useSyncExternalStore } from "react";
import { IrisContext } from "src/context/IrisContext";
import { getProvided } from "src/utils/getProvided";

const IDLE: IrisStatus = Object.freeze({ state: "idle" });

// A server never started its Iris, whatever the module that it shares with others says.
const getServerStatus = () => IDLE;

/**
 * Says where the Iris of this tree is, and renders again when that changes.
 *
 * @example
 * ```ts
 * const isReady = useIrisStatus().state === "ready";
 * ```
 */
export const useIrisStatus = (): IrisStatus => {
  const { status } = getProvided(useContext(IrisContext), {
    reader: "useIrisStatus()",
    advice: "Add the provider.",
  });

  return useSyncExternalStore(status.subscribe, status.get, getServerStatus);
};
