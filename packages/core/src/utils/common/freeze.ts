/** Freezes a value and leaves its type alone, because nothing Iris publishes has readonly in it. */
export const freeze = <TValue>(value: TValue) => {
  Object.freeze(value);

  return value;
};
