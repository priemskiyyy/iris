import type { Iris } from "@priemskiyyy/iris";
import type { PropsWithChildren } from "react";
import type { RegisteredSchema } from "src/types/RegisteredSchema";

/**
 * The Iris to publish: the one of the app, or one over a mock. It has to
 * declare everything that the registered Iris declares.
 *
 * @example
 * ```tsx
 * const props: IrisProviderProps = { iris };
 * ```
 */
export type IrisProviderProps = PropsWithChildren<{
  iris: Iris<RegisteredSchema>;
}>;
