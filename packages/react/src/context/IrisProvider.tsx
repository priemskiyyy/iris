import { IrisContext } from "src/context/IrisContext";
import type { IrisProviderProps } from "src/types/IrisProviderProps";

/**
 * Hands one Iris to the tree below, and does nothing else: start it where the
 * application boots.
 *
 * @example
 * ```tsx
 * <IrisProvider iris={iris}>
 *   <App />
 * </IrisProvider>
 * ```
 */
export const IrisProvider = ({ iris, children }: IrisProviderProps) => (
  <IrisContext value={iris}>{children}</IrisContext>
);
