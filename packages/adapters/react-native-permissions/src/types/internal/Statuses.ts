import type { Status } from "src/types/internal/Status";
import type { PermissionName } from "src/types/PermissionName";

export type Statuses = { [K in PermissionName]?: Status };
