import type { Permission } from "@priemskiyyy/iris";
import type { Platform } from "@priemskiyyy/iris/mock";
import type { RegisteredSchema } from "@priemskiyyy/iris-react";
import { IrisProvider } from "@priemskiyyy/iris-react";
import { useEffect, useState } from "react";
import type { PropsWithChildren } from "react";
import { createIrisIn } from "src/utils/internal/createIrisIn";
import { throwLater } from "src/utils/internal/throwLater";

type GalleryItemProps = PropsWithChildren<{
  status: Permission["status"];
  permissions: RegisteredSchema;
  kind: string;
  platform: Platform;
}>;

/** One screen, in a provider whose Iris is in one state for good. */
export const GalleryItem = ({
  status,
  permissions,
  kind,
  platform,
  children,
}: GalleryItemProps) => {
  const [{ iris, enter }] = useState(() =>
    createIrisIn(status, { permissions, kind, platform }),
  );

  useEffect(() => {
    enter().catch(throwLater);
  }, [enter]);

  return <IrisProvider iris={iris}>{children}</IrisProvider>;
};
