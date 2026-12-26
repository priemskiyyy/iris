// More than Iris needs from a tap to the prompt, and it works under fake timers too.
const MICROTASKS = 50;

/** Lets everything happen that waits for nothing but its turn. */
export const waitForMicrotasks = async () => {
  for (let index = 0; index < MICROTASKS; index += 1) {
    await Promise.resolve();
  }
};
