import { HeldPhone } from "src/laws/HeldPhone.fixture";
import type { Honesty } from "src/laws/HeldPhone.fixture";
import type { Adapter } from "src/types/Adapter";
import type { Permission } from "src/types/Permission";
import { Iris } from "src/utils/Iris";
import { settle } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";

export type HeldKind =
  "camera" | "microphone" | "location" | "backgroundLocation";

/** What a screen can have a button for: one permission, or several as one. */
export type Target = [HeldKind, ...HeldKind[]];

export type PhoneModel = {
  honesty: Honesty;
  queue: NonNullable<Adapter["queue"]>;
  /** Whether the camera and the microphone share a prompt. */
  isShared: boolean;
};

export const KINDS: HeldKind[] = [
  "camera",
  "microphone",
  "location",
  "backgroundLocation",
];

const permissions = {
  camera: permission({ reason: "Scan" }),
  microphone: permission({ reason: "Talk" }),
  location: permission({ reason: "Map" }),
  backgroundLocation: permission({ reason: "Run" }),
};

/** Everything that a call for these may open a prompt for. */
const listAsked = (target: Target): HeldKind[] => {
  if (target.includes("backgroundLocation")) {
    return [...new Set<HeldKind>(["location", ...target])];
  }

  return target;
};

/** What `ensure` may say of a phone that has everything. */
const CAN_ANSWER: Record<Permission["status"], boolean> = {
  askable: true,
  granted: true,
  blocked: true,
  limited: false,
  unavailable: false,
  unknown: false,
  asking: false,
};

/** An app with four permissions on a phone that is held at every call. */
export class FourPermissions {
  phone: HeldPhone;
  iris: Iris<typeof permissions>;
  /** How many calls of ensure() have not answered yet. */
  waiting = 0;
  problems: string[];

  constructor({ honesty, queue, isShared }: PhoneModel) {
    const phone = new HeldPhone(KINDS, honesty, queue);

    const together: Adapter<HeldKind>["together"] = (wanted) => {
      const kinds = wanted.filter(
        (kind) => kind === "camera" || kind === "microphone",
      );

      if (!isShared || kinds.length < 2) {
        return undefined;
      }

      return {
        kinds,
        ask: async () => {
          await phone.ask(kinds);

          return {
            camera: phone.answer("camera"),
            microphone: phone.answer("microphone"),
          };
        },
      };
    };

    this.phone = phone;
    this.problems = phone.problems;
    this.iris = new Iris({
      permissions,
      adapter: {
        name: "held",
        native: undefined,
        settings: { kind: "explain" },
        watch: phone.watch,
        queue,
        together,
        sources: {
          camera: phone.createSource("camera"),
          microphone: phone.createSource("microphone"),
          location: phone.createSource("location"),
          backgroundLocation: phone.createSource("backgroundLocation"),
        },
      },
      now: () => 0,
    });

    // The background is also blocked while the location is, and that ends with it.
    for (const kind of KINDS.filter((one) => one !== "backgroundLocation")) {
      phone.checkBlocks(kind, this.iris.permission(kind));
    }
  }

  find = (target: Target) => {
    const [kind, ...others] = target;

    if (others.length === 0) {
      return this.iris.permission(kind);
    }

    return this.iris.group(...target);
  };

  tap = (target: Target) => {
    const state = this.find(target).get();

    if (state.status !== "askable") {
      return;
    }

    this.phone.want(listAsked(target));
    state.ask().catch(this.#checkError);
  };

  ensure = (target: Target) => {
    this.phone.want(listAsked(target));
    this.waiting += 1;
    this.find(target)
      .ensure()
      .then(({ status }) => {
        if (!CAN_ANSWER[status]) {
          this.problems.push(`ensure answered "${status}"`);
        }
      }, this.#checkError)
      .finally(() => {
        this.waiting -= 1;
      })
      .catch(this.#checkError);
  };

  /** Everything that is under way ends, and the person comes back once more. */
  finish = async () => {
    await this.#answerAll();

    // Coming back once more would hide what got lost until here.
    for (const kind of KINDS) {
      const { status } = this.iris.permission(kind).get();
      const { status: admitted } = this.phone.admit(kind);
      const isKept = status === "blocked" && admitted === "askable";

      if (!this.phone.get(kind).isUntold && status !== admitted && !isKept) {
        this.problems.push(`${kind} says "${status}", the phone "${admitted}"`);
      }
    }

    this.phone.look("returned");
    await settle();
    await this.#answerAll();
  };

  #answerAll = async () => {
    await settle();

    while (this.phone.prompt !== null || this.phone.reads.length > 0) {
      this.phone.reads.shift()?.answer();
      this.phone.prompt?.answer("askable");
      await settle();
    }
  };

  #checkError = (error: unknown) => {
    if (!(error instanceof Error) || error.message !== "broken") {
      this.problems.push(`failed: ${String(error)}`);
    }
  };
}
