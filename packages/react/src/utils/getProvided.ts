import { IrisError } from "@priemskiyyy/iris";

/** What the tree provides, or an error that says who looked for it and what to do. */
export const getProvided = <TProvided extends object>(
  provided: TProvided | null,
  { reader, advice }: { reader: string; advice: string },
) => {
  if (provided === null) {
    throw new IrisError({
      code: "INVALID_CONFIGURATION",
      message: `${reader} was called outside an <IrisProvider>. ${advice}`,
    });
  }

  return provided;
};
