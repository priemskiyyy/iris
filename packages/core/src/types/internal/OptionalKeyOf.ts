// Of each member by itself, because one of two schemas can lack what the other one has.
export type OptionalKeyOf<TObject> = TObject extends unknown
  ? keyof {
      [
        K in keyof TObject as Partial<Pick<TObject, K>> extends Pick<TObject, K>
          ? K
          : never
      ]: unknown;
    }
  : never;
