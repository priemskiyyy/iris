import type { Status } from "src/types/internal/Status";
import type { Statuses } from "src/types/internal/Statuses";
import type { PermissionName } from "src/types/PermissionName";

/**
 * The part of react-native-permissions that the adapter uses. Pass the SDK as
 * it is.
 *
 * @example
 * ```ts
 * import * as Permissions from "react-native-permissions";
 *
 * const sdk: ReactNativePermissions = Permissions;
 * ```
 */
export type ReactNativePermissions = {
  check: (permission: PermissionName) => Promise<Status>;
  request: (permission: PermissionName) => Promise<Status>;
  checkMultiple: (permissions: PermissionName[]) => Promise<Statuses>;
  requestMultiple: (permissions: PermissionName[]) => Promise<Statuses>;
  /** Only on iOS, and only while the location is granted. */
  checkLocationAccuracy: () => Promise<"full" | "reduced">;
  openSettings: () => Promise<void>;
  openPhotoPicker: () => Promise<void>;
  openContactPicker: () => Promise<void>;
};
