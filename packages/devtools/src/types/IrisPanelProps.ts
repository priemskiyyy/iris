import type { RegisteredSchema } from "@priemskiyyy/iris-react";
import type { Simulator } from "src/types/Simulator";

/**
 * What the panel needs. The Iris comes from the provider.
 *
 * @example
 * ```tsx
 * const props: IrisPanelProps<"camera"> = { permissions, simulator };
 * ```
 */
export type IrisPanelProps<TKind extends string> = {
  /** The same object that your Iris takes. */
  permissions: RegisteredSchema;
  /** The one whose adapter your Iris has. */
  simulator: Simulator<TKind>;
};
