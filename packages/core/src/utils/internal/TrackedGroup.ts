import type { Group } from "src/types/Group";
import type { Observable } from "src/types/Observable";
import type { Permission } from "src/types/Permission";
import type { Settings } from "src/types/Settings";
import { assertUnreachable } from "src/utils/common/assertUnreachable";
import { createGroupState } from "src/utils/internal/createGroupState";
import { subscribeToAll } from "src/utils/internal/subscribeToAll";

type Part = { kind: string; state: Observable<Permission> };

type TrackedGroupOptions = {
  members: [Part, ...Part[]];
  settings: Settings;
  /** Asks for these, one after the other, until somebody says no. */
  ask: (missing: string[], get: () => Group) => Promise<Group>;
  /** Waits until nobody is asked about any of these. */
  wait: (get: () => Group) => Promise<Group>;
};

const listKinds = (group: Group): string[] => {
  if (group.status === "askable") {
    return group.missing;
  }

  if (group.status === "blocked" || group.status === "unavailable") {
    return group.by;
  }

  if (
    group.status === "unknown" ||
    group.status === "asking" ||
    group.status === "granted"
  ) {
    return [];
  }

  return assertUnreachable(group);
};

const isSame = (one: Group, other: Group) =>
  one.status === other.status &&
  listKinds(one).join() === listKinds(other).join();

/** Several permissions as one, which changes only when what it says changes. */
export class TrackedGroup implements Observable<Group> {
  #options;
  #state: Group = Object.freeze({ status: "unknown" });
  #asking: Promise<Group> | null = null;

  constructor(options: TrackedGroupOptions) {
    this.#options = options;
  }

  get = () => {
    const { members, settings } = this.#options;
    const [first, ...others] = members;

    const describe = ({ kind, state }: Part) => ({
      kind,
      status: state.get().status,
    });

    const group = createGroupState([describe(first), ...others.map(describe)], {
      ask: this.#press,
      settings,
    });

    if (!isSame(group, this.#state)) {
      this.#state = group;
    }

    return this.#state;
  };

  subscribe = (notify: () => void) =>
    subscribeToAll(
      this.#options.members.map(({ state }) => state),
      { get: this.get, notify },
    );

  /** The button of a state. An old one gets what is so once nobody is asked any more, and asks for nothing. */
  #press = (missing: string[]) => {
    if (this.#asking !== null) {
      return this.#asking;
    }

    const group = this.get();

    if (group.status !== "askable") {
      return this.#options.wait(this.get);
    }

    this.#asking = this.#options.ask(missing, this.get).finally(() => {
      this.#asking = null;
    });

    return this.#asking;
  };
}
