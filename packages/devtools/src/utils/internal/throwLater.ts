/** Makes an error loud that nobody waits for. */
export const throwLater = (error: unknown) => {
  queueMicrotask(() => {
    throw error;
  });
};
