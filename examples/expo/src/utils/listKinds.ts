/** The names of what an app declares. */
export const listKinds = <TKind extends string>(
  permissions: Record<TKind, unknown>,
) => {
  const isKind = (name: string): name is TKind => name in permissions;

  return Object.keys(permissions).filter(isKind);
};
