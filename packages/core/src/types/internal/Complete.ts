import type { Needs } from "src/types/internal/Needs";
import type { OptionalKeyOf } from "src/types/internal/OptionalKeyOf";
import type { PermissionDefinition } from "src/types/PermissionDefinition";
import type { PermissionSchema } from "src/types/PermissionSchema";

// Adds what a schema needs and does not have, or has only sometimes, so the compiler names it. A schema without names lacks nothing.
export type Complete<TSchema> = string extends keyof TSchema
  ? PermissionSchema
  : {
      [K in keyof TSchema & keyof Needs as Needs[K]]: PermissionDefinition;
    } & { [K in OptionalKeyOf<TSchema>]-?: PermissionDefinition };
