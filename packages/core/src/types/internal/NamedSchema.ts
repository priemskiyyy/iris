import type { PermissionDefinition } from "src/types/PermissionDefinition";

// Wider than a schema: one kind of two schemas may be `undefined` in the other. Otherwise TypeScript forgets all names, and `Complete` cannot refuse it.
export type NamedSchema = { [kind: string]: PermissionDefinition | undefined };
