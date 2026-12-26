import type { Iris, Permission, PermissionHandle } from "@priemskiyyy/iris";
import { useContext } from "react";
import { IrisContext } from "src/context/IrisContext";
import { useSelection } from "src/hooks/internal/useSelection";
import type { RegisteredKind } from "src/types/RegisteredKind";
import type { RegisteredSchema } from "src/types/RegisteredSchema";
import type { SelectorOptions } from "src/types/SelectorOptions";
import { getProvided } from "src/utils/getProvided";

const UNKNOWN: Permission = Object.freeze({ status: "unknown" });

const findPermission = (
  provided: Iris<RegisteredSchema> | null,
  source: string | PermissionHandle,
): PermissionHandle => {
  if (typeof source !== "string") {
    return source;
  }

  const iris: Iris = getProvided(provided, {
    reader: `usePermission("${source}")`,
    advice: "Add the provider, or pass a handle.",
  });

  return iris.permission(source);
};

/**
 * Reads one permission, by its name or by its handle, and renders again when
 * it changes. With a selector, only when the selection changes. A server says
 * `unknown`, and so does the render that hydrates its page.
 *
 * @example
 * ```ts
 * const camera = usePermission("camera");
 * const isOn = usePermission("camera", ({ status }) => status === "granted");
 * ```
 */
export function usePermission<TKind extends string>(
  handle: PermissionHandle<TKind>,
): Permission<TKind>;

export function usePermission<TKind extends string, TSelected>(
  handle: PermissionHandle<TKind>,
  selector: (state: Permission<TKind>) => TSelected,
  options?: SelectorOptions<NoInfer<TSelected>>,
): TSelected;

// The names come last, because the compiler explains the last one that did not fit.
export function usePermission<TKind extends RegisteredKind>(
  kind: TKind,
): Permission<TKind>;

export function usePermission<TKind extends RegisteredKind, TSelected>(
  kind: TKind,
  selector: (state: Permission<TKind>) => TSelected,
  options?: SelectorOptions<NoInfer<TSelected>>,
): TSelected;

export function usePermission(
  source: string | PermissionHandle,
  selector: (state: Permission) => unknown = (state) => state,
  { isEqual = Object.is }: SelectorOptions<unknown> = {},
): unknown {
  const handle = findPermission(useContext(IrisContext), source);

  return useSelection(handle, { server: UNKNOWN, selector, isEqual });
}
