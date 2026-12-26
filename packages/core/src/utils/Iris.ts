import type { Cause } from "src/types/Cause";
import type { DiagnosticEvent } from "src/types/DiagnosticEvent";
import type { GroupHandle } from "src/types/GroupHandle";
import type { AnyAdapter } from "src/types/internal/AnyAdapter";
import type { KindOf } from "src/types/internal/KindOf";
import type { NamedSchema } from "src/types/internal/NamedSchema";
import type { IrisOptions } from "src/types/IrisOptions";
import type { IrisStatus } from "src/types/IrisStatus";
import type { Observable } from "src/types/Observable";
import type { Permission } from "src/types/Permission";
import type { PermissionHandle } from "src/types/PermissionHandle";
import type { PermissionSchema } from "src/types/PermissionSchema";
import type { Settled } from "src/types/Settled";
import { freeze } from "src/utils/common/freeze";
import { reportError } from "src/utils/common/reportError";
import { Store } from "src/utils/common/Store";
import { HISTORY_LENGTH } from "src/utils/constants/history";
import { NEEDS } from "src/utils/constants/needs";
import { DependentPermission } from "src/utils/internal/DependentPermission";
import { isOutOfReach } from "src/utils/internal/isOutOfReach";
import { isUsable } from "src/utils/internal/isUsable";
import { PromptQueue } from "src/utils/internal/PromptQueue";
import { TrackedGroup } from "src/utils/internal/TrackedGroup";
import { TrackedPermission } from "src/utils/internal/TrackedPermission";
import { IrisError } from "src/utils/IrisError";

/** Whether a state is an answer, and not only on the way to one. */
const isSettled = <TState extends { status: string }>(
  state: TState,
): state is Settled<TState> =>
  state.status !== "unknown" && state.status !== "asking";

const listOpenPrompts = (permissions: TrackedPermission[]) =>
  permissions.flatMap(({ openPrompt }) => openPrompt ?? []);

const countRefusals = (permissions: TrackedPermission[]) =>
  permissions.reduce((sum, { refusals }) => sum + refusals, 0);

/**
 * The permissions of an app as one typed, reactive state. It says what is
 * true, offers only what is possible, and never prompts by itself.
 *
 * @example
 * ```ts
 * const iris = new Iris({ permissions, adapter: browser() });
 *
 * await iris.start();
 * ```
 */
export class Iris<
  // Without `out`, an Iris that lacks a camera goes where one is needed: methods are compared both ways.
  out TSchema extends NamedSchema = PermissionSchema,
  TNative = unknown,
> {
  #adapter: AnyAdapter<TNative>;
  #now: () => number;
  #queue: PromptQueue;
  #tracked = new Map<string, TrackedPermission>();
  #handles = new Map<string, PermissionHandle>();
  #groups = new Map<string, GroupHandle>();
  #status = new Store<IrisStatus>(Object.freeze({ state: "idle" }));
  #history = new Store<DiagnosticEvent[]>(freeze([]));
  #starting: Promise<void> = Promise.resolve();
  #stop = () => {};

  constructor({
    permissions,
    adapter,
    now = Date.now,
  }: IrisOptions<TSchema, TNative>) {
    this.#adapter = adapter;
    this.#now = now;
    this.#queue = new PromptQueue(adapter.queue);

    const schema: PermissionSchema = permissions;

    for (const kind of Object.keys(schema)) {
      this.#tracked.set(kind, this.#track(kind));
    }

    for (const [kind, need] of NEEDS) {
      if (this.#tracked.has(kind) && !this.#tracked.has(need)) {
        throw new IrisError({
          code: "INVALID_CONFIGURATION",
          message: `"${kind}" is asked for after "${need}". Declare "${need}" too.`,
        });
      }
    }

    for (const [kind, { reason }] of Object.entries(schema)) {
      this.#handles.set(kind, this.#createHandle(kind, reason));
    }
  }

  /** The SDK behind the adapter, with its own type. */
  get native() {
    return this.#adapter.native;
  }

  status: Observable<IrisStatus> = {
    get: this.#status.get,
    subscribe: this.#status.subscribe,
  };

  /** What happened and why, the newest last. */
  diagnostics: Observable<DiagnosticEvent[]> = {
    get: this.#history.get,
    subscribe: this.#history.subscribe,
  };

  /** Reads everything, now and whenever the person comes back. It never prompts. */
  start() {
    if (this.#status.get().state === "idle") {
      this.#starting = this.#watchAndRead();
    }

    return this.#starting;
  }

  /** Reads everything again. It never prompts. */
  refresh() {
    return this.#readAll("returned");
  }

  /** Stops listening for good. What was read last stays readable. */
  dispose() {
    if (this.#isDisposed) {
      return;
    }

    this.#stop();

    for (const permission of this.#tracked.values()) {
      permission.forgetReads();
    }

    this.#become("disposed");
  }

  /** One permission. The same kind always gives the same handle. */
  permission<TKind extends KindOf<TSchema>>(
    kind: TKind,
  ): PermissionHandle<TKind>;

  permission(kind: string) {
    return this.#take(this.#handles, kind);
  }

  /** Several that are only useful together, as one. */
  group<const TKinds extends [KindOf<TSchema>, ...KindOf<TSchema>[]]>(
    ...kinds: TKinds
  ): GroupHandle<TKinds[number]>;

  group(...named: string[]) {
    const kinds = [...new Set(named)];
    const key = JSON.stringify(kinds);
    const group = this.#groups.get(key) ?? this.#createGroup(kinds);

    this.#groups.set(key, group);

    return group;
  }

  get #isDisposed() {
    return this.#status.get().state === "disposed";
  }

  #track(kind: string) {
    const { name, settings, sources } = this.#adapter;
    const source = sources[kind];

    if (source === undefined) {
      throw new IrisError({
        code: "INVALID_CONFIGURATION",
        message: `The adapter "${name}" has no source for "${kind}". Add one with custom().`,
      });
    }

    return new TrackedPermission({
      source,
      settings,
      queue: this.#queue,
      askInOrder: () => this.#press(kind),
      record: (event) => this.#record({ kind, ...event }),
    });
  }

  #createHandle(kind: string, reason: string): PermissionHandle {
    const state = this.#observe(kind);

    return Object.freeze({
      kind,
      reason,
      get: state.get,
      subscribe: state.subscribe,
      ensure: () => this.#ensure([kind], state.get),
    });
  }

  /** What everybody sees of a permission, together with the one it needs. */
  #observe(kind: string): Observable<Permission> {
    const permission = this.#take(this.#tracked, kind);
    const need = NEEDS.get(kind);

    if (need === undefined) {
      return permission;
    }

    return new DependentPermission({
      permission,
      need: this.#take(this.#tracked, need),
    });
  }

  #createGroup(kinds: string[]): GroupHandle {
    const [first, ...others] = kinds.map((kind) => ({
      kind,
      state: this.#take(this.#handles, kind),
    }));

    if (first === undefined) {
      throw new IrisError({
        code: "INVALID_CONFIGURATION",
        message: "A group needs at least one permission.",
      });
    }

    const group = new TrackedGroup({
      members: [first, ...others],
      settings: this.#adapter.settings,
      ask: async (missing, get) => {
        await this.#askFor(missing);

        return this.#doAtRest(missing, get);
      },
      wait: (get) => this.#doAtRest(kinds, get),
    });

    return Object.freeze({
      kinds: freeze(kinds),
      get: group.get,
      subscribe: group.subscribe,
      ensure: () => this.#ensure(kinds, group.get),
    });
  }

  #take<TItem>(items: Map<string, TItem>, kind: string) {
    const item = items.get(kind);

    if (item === undefined) {
      throw new IrisError({
        code: "INVALID_CONFIGURATION",
        message: `"${kind}" is not declared. Declared permissions: ${[...items.keys()].join(", ")}.`,
      });
    }

    return item;
  }

  async #watchAndRead() {
    this.#stop = this.#adapter.watch((cause) => {
      if (this.#isDisposed) {
        return;
      }

      this.#readAll(cause).catch(reportError);
    });
    this.#become("loading");

    // Whoever heard "loading" may have disposed it.
    if (this.#isDisposed) {
      return;
    }

    await this.#readAll("read");

    if (this.#status.get().state === "loading") {
      this.#become("ready");
    }
  }

  async #readAll(because: Cause | "read") {
    const reads = [...this.#tracked.values()].map((permission) =>
      permission.read(because),
    );

    await Promise.all(reads);
  }

  /**
   * Looks at everything first, so nobody is asked for one half when the other
   * half is blocked. Then asks, unless somebody said no in the meantime:
   * asking again right after a no is nagging.
   */
  async #ensure<TState extends { status: string }>(
    kinds: string[],
    get: () => TState,
  ): Promise<Settled<TState>> {
    const permissions = this.#listWithNeeds(kinds);
    const refusals = countRefusals(permissions);

    const looks = await Promise.all(permissions.map(({ look }) => look()));
    const isAnswered = !looks.includes(false);

    await this.#doAtRest(kinds, async () => {
      if (isAnswered && countRefusals(permissions) === refusals) {
        await this.#askFor(kinds);
      }
    });

    const state = await this.#doAtRest(kinds, get);

    // A no still holds when the platform is silent. A yes from before does not.
    const isKnown = isAnswered || isOutOfReach(state);

    if (!isKnown || !isSettled(state)) {
      throw new IrisError({
        code: "NO_ANSWER",
        message: `The platform did not say whether ${kinds.join(" and ")} is allowed.`,
        cause: permissions[looks.indexOf(false)]?.readError,
      });
    }

    return state;
  }

  #listWithNeeds(kinds: string[]) {
    const needed = kinds.flatMap((kind) => NEEDS.get(kind) ?? []);

    return [...new Set([...needed, ...kinds])].map((kind) =>
      this.#take(this.#tracked, kind),
    );
  }

  /** Does something when no prompt is open. At once, because in the next tick there may be another. */
  async #doAtRest<TResult>(kinds: string[], act: () => TResult) {
    const permissions = this.#listWithNeeds(kinds);

    while (listOpenPrompts(permissions).length > 0) {
      await Promise.all(listOpenPrompts(permissions));
    }

    return act();
  }

  /** The button of one permission. An old one gets the state that is so now, and asks for nothing. */
  #press(kind: string) {
    const state = this.#take(this.#handles, kind).get();

    if (state.status !== "askable") {
      return Promise.resolve(state);
    }

    return this.#ask(kind);
  }

  /** Asks for one, and before that for what it needs. */
  async #ask(kind: string) {
    const permission = this.#take(this.#tracked, kind);
    const need = NEEDS.get(kind);

    if (need === undefined || !permission.canTry) {
      return permission.ask();
    }

    const { get } = this.#take(this.#tracked, need);

    if (!isUsable(get()) && !isUsable(await this.#ask(need))) {
      return this.#take(this.#handles, kind).get();
    }

    return permission.ask();
  }

  /** Whether asking may help, for this one and for what it needs. Somebody else may be asking already. */
  #canTry(kind: string): boolean {
    const { canTry, openPrompt } = this.#take(this.#tracked, kind);
    const need = NEEDS.get(kind);

    if (!canTry && openPrompt === null) {
      return false;
    }

    return need === undefined || this.#isUsable(need) || this.#canTry(need);
  }

  /** Whether nobody knows if this one, or what it needs, is still blocked. */
  #isInDoubt(kind: string): boolean {
    const need = NEEDS.get(kind);

    if (need !== undefined && this.#isInDoubt(need)) {
      return true;
    }

    return this.#take(this.#tracked, kind).isInDoubt;
  }

  #isUsable(kind: string) {
    return isUsable(this.#take(this.#tracked, kind).get());
  }

  /**
   * Asks for what is missing, one after the other, and stops at the first no.
   * Nobody is asked for anything when one of them cannot be had. What may be
   * blocked comes first, because a real block says so without a prompt.
   */
  async #askFor(kinds: string[]) {
    const missing = kinds.filter((kind) => !this.#isUsable(kind));

    if (!missing.every((kind) => this.#canTry(kind))) {
      return;
    }

    const permissions = this.#listWithNeeds(missing);
    const refusals = countRefusals(permissions);

    const doubtful = missing.filter((kind) => this.#isInDoubt(kind));

    for (const kind of new Set([...doubtful, ...missing])) {
      const answers = await this.#askWithOthers(kind, missing);

      // Somebody can also have refused one of the others meanwhile.
      if (!answers.every(isUsable) || countRefusals(permissions) !== refusals) {
        return;
      }
    }
  }

  /** Asks for one, and for whatever the platform can ask for in the same prompt. */
  #askWithOthers(kind: string, missing: string[]): Promise<Permission[]> {
    const askable = missing.filter(
      (one) => this.#take(this.#tracked, one).canTry,
    );

    if (askable.length < 2) {
      return Promise.all([this.#ask(kind)]);
    }

    const shared = this.#adapter.together?.(askable);
    const covered = askable.filter((one) => shared?.kinds.includes(one));

    if (shared === undefined || !covered.includes(kind)) {
      return Promise.all([this.#ask(kind)]);
    }

    const answers = this.#queue.add(() => shared.ask());

    return Promise.all(
      covered.map((one) =>
        this.#take(this.#tracked, one).askTogether(async () => {
          const { [one]: answer } = await answers;

          if (answer === undefined) {
            throw new IrisError({
              code: "INVALID_ANSWER",
              message: `The adapter "${this.#adapter.name}" asked for ${one} and did not say what came of it.`,
            });
          }

          return answer;
        }),
      ),
    );
  }

  #become(state: IrisStatus["state"]) {
    this.#status.set(Object.freeze({ state }));
  }

  /** An event that only repeats the last one of its kind takes its place, or a block that is kept on every return would push out the rest. */
  #record(event: Omit<DiagnosticEvent, "at">) {
    const history = this.#history.get();
    const last = history.filter(({ kind }) => kind === event.kind).at(-1);

    const isRepeated =
      last?.status === event.status && last.because === event.because;

    const events = [
      ...history.filter((other) => !isRepeated || other !== last),
      freeze({ at: this.#now(), ...event }),
    ];

    this.#history.set(freeze(events.slice(-HISTORY_LENGTH)));
  }
}
