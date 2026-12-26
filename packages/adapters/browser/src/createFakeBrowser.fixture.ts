import type { Browser } from "src/types/Browser";

type Name = "camera" | "microphone" | "geolocation";

type State = "granted" | "denied" | "prompt";

type Reply = "allow" | "block" | "dismiss" | "ignore";

type FakeOptions = {
  permissions?: Partial<Record<Name, State>>;
  devices?: ("videoinput" | "audioinput" | "audiooutput")[];
  /** What the person does with every prompt. */
  reply?: Reply;
  /** What the browser admits: everything, no block until somebody asks, or nothing at all. */
  admits?: "everything" | "no block" | "nothing";
  /** Refuses first and writes the block down a moment later, as Firefox 155 does. A question in between hears of the old state, after the change was reported. */
  isLate?: boolean;
};

const wait = (milliseconds: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

const createError = (name: string) =>
  Object.assign(new Error(`The browser says ${name}.`), { name });

/** Counts who listens, and tells them. */
class Listeners {
  #all = new Map<string, Set<() => void>>();

  get size() {
    return [...this.#all.values()].reduce((sum, { size }) => sum + size, 0);
  }

  add = (type: string, listener: () => void) => {
    const listeners = this.#all.get(type) ?? new Set();

    listeners.add(listener);
    this.#all.set(type, listeners);
  };

  remove = (type: string, listener: () => void) => {
    this.#all.get(type)?.delete(listener);
  };

  tell = (type: string) => {
    for (const listener of [...(this.#all.get(type) ?? [])]) {
      listener();
    }
  };
}

/** A browser with a person in front of it, who answers every prompt in the same way. */
export const createFakeBrowser = ({
  permissions = {},
  devices = ["videoinput", "audioinput"],
  reply = "allow",
  admits = "everything",
  isLate = false,
}: FakeOptions = {}) => {
  const states = new Map<Name, State>([
    ["camera", permissions.camera ?? "prompt"],
    ["microphone", permissions.microphone ?? "prompt"],
    ["geolocation", permissions.geolocation ?? "prompt"],
  ]);

  const admitted = new Set<Name>();
  const listeners = new Listeners();
  const prompts: string[][] = [];
  const tracks: { isStopped: boolean }[] = [];
  const positions: { timeout?: number; maximumAge?: number }[] = [];

  const forbidden: string[] = [];

  const fake = {
    /** What goes wrong with the hardware, after the person allowed it. */
    trouble: "",
    /** How finding the place ends once it is allowed: with a place, or with this code. */
    positionCode: 0,
    /** How many calls run out of time while the person still looks at the prompt. Chrome counts that time too. */
    thinks: 0,
    /** What the page may not have, whoever allows it. */
    forbidden,
    isVisible: true,
    hasFocus: true,
    devices,
  };

  /** Asks the person, once for everything that can still be asked for. */
  const prompt = (names: Name[]) => {
    const open = names.filter((name) => states.get(name) === "prompt");

    if (open.length > 0) {
      prompts.push(open);
    }

    for (const name of open) {
      if (reply === "allow") {
        states.set(name, "granted");
      }

      if (reply === "block" && !isLate) {
        states.set(name, "denied");
      }

      if (reply === "block" && isLate) {
        setTimeout(() => {
          states.set(name, "denied");
          listeners.tell(name);
        }, 1);
      }
    }

    for (const name of names) {
      admitted.add(name);
    }

    return names.every((name) => states.get(name) === "granted");
  };

  const hasDevices = (names: Name[]) =>
    (!names.includes("camera") || fake.devices.includes("videoinput")) &&
    (!names.includes("microphone") || fake.devices.includes("audioinput"));

  const navigator: Browser["navigator"] = {
    permissions: {
      query: async ({ name }) => {
        if (admits === "nothing") {
          throw new TypeError(`${name} is not a permission.`);
        }

        const state = states.get(name) ?? "prompt";
        const isHidden = admits === "no block" && !admitted.has(name);

        if (isLate) {
          await wait(5);
        }

        return {
          state: state === "denied" && isHidden ? "prompt" : state,
          addEventListener: (_, listener) => listeners.add(name, listener),
          removeEventListener: (_, listener) =>
            listeners.remove(name, listener),
        };
      },
    },
    mediaDevices: {
      enumerateDevices: async () => fake.devices.map((kind) => ({ kind })),
      getUserMedia: async ({ video = false, audio = false }) => {
        const names: Name[] = [];

        if (video) {
          names.push("camera");
        }

        if (audio) {
          names.push("microphone");
        }

        // A browser looks for the devices first, and asks nobody when one is not there.
        if (!hasDevices(names)) {
          throw createError("NotFoundError");
        }

        if (!prompt(names)) {
          throw createError("NotAllowedError");
        }

        if (fake.trouble !== "") {
          throw createError(fake.trouble);
        }

        const opened = names.map(() => {
          const track = { isStopped: false };

          tracks.push(track);

          return {
            stop: () => {
              track.isStopped = true;
            },
          };
        });

        return { getTracks: () => opened };
      },
      addEventListener: (type, listener) => listeners.add(type, listener),
      removeEventListener: (type, listener) => listeners.remove(type, listener),
    },
    geolocation: {
      getCurrentPosition: (found, failed, options = {}) => {
        positions.push(options);

        if (reply === "ignore") {
          prompts.push(["geolocation"]);

          return;
        }

        if (fake.thinks > 0) {
          fake.thinks -= 1;
          queueMicrotask(() => failed({ code: 3 }));

          return;
        }

        const isAllowed = prompt(["geolocation"]);

        queueMicrotask(() => {
          if (!isAllowed) {
            failed({ code: 1 });

            return;
          }

          if (fake.positionCode > 0) {
            failed({ code: fake.positionCode });

            return;
          }

          found();
        });
      },
    },
  };

  const host: Browser = {
    navigator,
    isSecureContext: true,
    addEventListener: (type, listener) => listeners.add(type, listener),
    removeEventListener: (type, listener) => listeners.remove(type, listener),
    document: {
      get visibilityState() {
        if (fake.isVisible) {
          return "visible";
        }

        return "hidden";
      },
      hasFocus: () => fake.hasFocus,
      featurePolicy: {
        allowsFeature: (name) => !fake.forbidden.includes(name),
      },
      addEventListener: (type, listener) => listeners.add(type, listener),
      removeEventListener: (type, listener) => listeners.remove(type, listener),
    },
  };

  return {
    host,
    navigator,
    fake,
    prompts,
    tracks,
    positions,
    listeners,
    /** The page is shown first and has the focus a moment later. Measured in Chrome 159. */
    comeBack: () => {
      fake.isVisible = true;
      fake.hasFocus = false;
      listeners.tell("visibilitychange");
      fake.hasFocus = true;
      listeners.tell("focus");
    },
    /** The person changes it next to the address, and the browser says so. */
    change: (name: Name, state: State) => {
      states.set(name, state);
      admitted.delete(name);
      listeners.tell(name);
    },
    plug: (now: FakeOptions["devices"]) => {
      fake.devices = now ?? [];
      listeners.tell("devicechange");
    },
  };
};
