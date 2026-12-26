import type { Permission } from "@priemskiyyy/iris";
import type { Platform } from "@priemskiyyy/iris/mock";
import type { RegisteredKind, RegisteredSchema } from "@priemskiyyy/iris-react";
import type { ReactNode } from "react";

/**
 * What a gallery needs: the permissions of the app, and the one that goes
 * through all of its states.
 *
 * @example
 * ```tsx
 * const props: IrisGalleryProps<"camera"> = {
 *   permissions,
 *   kind: "camera",
 *   children: () => <Scanner />,
 * };
 * ```
 */
export type IrisGalleryProps<TKind extends RegisteredKind> = {
  /** The same object that your Iris takes. */
  permissions: RegisteredSchema;
  kind: TKind;
  /** `ios` by default. A browser explains its settings, and a phone opens them. */
  platform?: Platform;
  /** Draws the screen, once for every state. */
  children: (status: Permission<TKind>["status"]) => ReactNode;
};
