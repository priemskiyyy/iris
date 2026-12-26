import type {
  DiagnosticEvent,
  IrisStatus,
  Permission,
} from "@priemskiyyy/iris";

/**
 * The parts of an Iris that say what it knows and why.
 *
 * @example
 * ```ts
 * const source: Explainable<"camera"> = iris;
 * ```
 */
export type Explainable<TKind extends string = string> = {
  permission: (kind: TKind) => { get: () => Permission };
  diagnostics: { get: () => DiagnosticEvent[] };
  status: { get: () => IrisStatus };
};
