/** Writes an answer down as text. */
const describe = (value: unknown) => {
  if (value instanceof Error) {
    return `threw "${value.message}"`;
  }

  return JSON.stringify(value) ?? "nothing";
};

/** Everything that an SDK was asked, what it answered and how long it took. */
export const createRecord = () => {
  const listeners = new Set<() => void>();
  let lines: string[] = [];

  const publish = (next: string[]) => {
    lines = next;
    listeners.forEach((notify) => notify());
  };

  const write = (line: string) => {
    const time = new Date().toISOString().slice(11);

    publish([...lines, `${time}  ${line}`]);
  };

  return {
    get: () => lines,
    subscribe: (notify: () => void) => {
      listeners.add(notify);

      return () => {
        listeners.delete(notify);
      };
    },
    clear: () => publish([]),
    write,
    /** Runs what a button does, and writes down how it ended. */
    run: (name: string, action: () => unknown) => {
      write(`you tapped "${name}"`);

      const perform = async () => action();
      const finish = (value: unknown) => write(`${name}: ${describe(value)}`);

      perform().then(finish, finish);
    },
    /** Hands every call on to the SDK as it is, and writes down the answer. */
    listen: <TSdk extends object>(name: string, sdk: TSdk): TSdk =>
      new Proxy(sdk, {
        get: (target, key) => {
          const member: unknown = Reflect.get(target, key);

          if (typeof member !== "function") {
            return member;
          }

          return (...input: unknown[]) => {
            const start = performance.now();
            const answer: unknown = Reflect.apply(member, target, input);

            const finish = (value: unknown) => {
              const call = `${name}.${key.toString()}(${input.map(describe).join(", ")})`;
              const time = Math.round(performance.now() - start);

              write(`${call} after ${time} ms: ${describe(value)}`);
            };

            Promise.resolve(answer).then(finish, finish);

            return answer;
          };
        },
      }),
  };
};
