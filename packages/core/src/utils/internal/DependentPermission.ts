import type { Observable } from "src/types/Observable";
import type { Permission } from "src/types/Permission";
import { isOutOfReach } from "src/utils/internal/isOutOfReach";
import { subscribeToAll } from "src/utils/internal/subscribeToAll";

type DependentPermissionOptions = {
  permission: Observable<Permission>;
  /** The one that has to be allowed first. */
  need: Observable<Permission>;
};

/** A permission that is asked for after another one, so it offers nothing while that one cannot be had. */
export class DependentPermission implements Observable<Permission> {
  #options;

  constructor(options: DependentPermissionOptions) {
    this.#options = options;
  }

  get = () => {
    const state = this.#options.permission.get();
    const need = this.#options.need.get();

    if (state.status === "askable" && isOutOfReach(need)) {
      return need;
    }

    return state;
  };

  subscribe = (notify: () => void) => {
    const { need, permission } = this.#options;

    return subscribeToAll([permission, need], { get: this.get, notify });
  };
}
