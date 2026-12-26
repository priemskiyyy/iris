import { createStates } from "@priemskiyyy/iris/mock";
import type { RegisteredKind } from "@priemskiyyy/iris-react";
import type { ReactNode } from "react";
import { GalleryItem } from "src/components/internal/GalleryItem";
import type { IrisGalleryProps } from "src/types/IrisGalleryProps";

/**
 * Draws a screen once for every state that one permission can have, for
 * Storybook, for screenshots and for a look at all of them. The screen is the
 * real one and does not know. Everything else that it needs is granted. It
 * draws nothing of its own, so it works on the web and on a phone.
 *
 * @example
 * ```tsx
 * <IrisGallery permissions={permissions} kind="camera">
 *   {(status) => (
 *     <figure>
 *       <figcaption>{status}</figcaption>
 *       <Scanner />
 *     </figure>
 *   )}
 * </IrisGallery>
 * ```
 */
export function IrisGallery<TKind extends RegisteredKind>(
  props: IrisGalleryProps<TKind>,
): ReactNode;

export function IrisGallery({
  permissions,
  kind,
  platform = "ios",
  children,
}: IrisGalleryProps<string>) {
  return Object.values(createStates(kind, platform)).map(({ status }) => (
    <GalleryItem
      key={`${kind} ${platform} ${status}`}
      kind={kind}
      permissions={permissions}
      platform={platform}
      status={status}
    >
      {children(status)}
    </GalleryItem>
  ));
}
