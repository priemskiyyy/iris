import { assert, choice, expect, host, test } from "@anomaly/tear/mbt";
import type { Choice } from "@anomaly/tear/mbt";
import { FourPermissions, KINDS } from "src/laws/FourPermissions.fixture";
import type {
  HeldKind,
  PhoneModel,
  Target,
} from "src/laws/FourPermissions.fixture";
import type { HeldTruth } from "src/laws/HeldPhone.fixture";
import { assertUnreachable } from "src/utils/common/assertUnreachable";
import { reportError } from "src/utils/common/reportError";
import { settle } from "src/utils/Iris.fixture";

// orders.test.ts goes through every order with one permission. This one plays with four at once: groups,
// a permission that needs another one, a prompt for two, and a platform with a queue of its own.

type Act =
  | { op: "take a phone"; model: PhoneModel }
  | { op: "tap" | "ensure"; target: Target }
  | { op: "a read answers"; index: number }
  | { op: "the person answers"; truth: HeldTruth }
  | { op: "the prompt breaks"; isAllowed: boolean }
  | { op: "come back" | "it changed" }
  | { op: "change it in Settings"; kind: HeldKind; truth: HeldTruth }
  | { op: "everything ends" };

type App = { four: FourPermissions | null };

type Snapshot = {
  problems: string[];
  prompt: string[] | null;
  waiting: number;
  permissions: { kind: HeldKind; status: string; admitted: string }[];
  groups: { target: Target; status: string }[];
};

const GROUPS: Target[] = [
  ["camera", "microphone"],
  ["location", "camera", "microphone"],
  ["backgroundLocation", "camera"],
];

const TARGETS: Target[] = [...KINDS.map((kind): Target => [kind]), ...GROUPS];

const TRUTHS: HeldTruth[] = ["askable", "granted", "blocked"];

const MODELS: PhoneModel[] = [
  { honesty: "honest", queue: "iris", isShared: false },
  { honesty: "hides a block", queue: "iris", isShared: false },
  { honesty: "honest", queue: "platform", isShared: true },
  { honesty: "hides a block", queue: "platform", isShared: true },
  { honesty: "honest", queue: "iris", isShared: true },
  { honesty: "never admits a block", queue: "iris", isShared: false },
  { honesty: "never admits a block", queue: "platform", isShared: true },
  { honesty: "remembers a block", queue: "iris", isShared: false },
];

const perform = async (app: App, action: Act) => {
  if (action.op === "take a phone") {
    app.four = new FourPermissions(action.model);
    app.four.iris.start().catch(reportError);

    return;
  }

  const { four } = app;

  if (four === null) {
    return;
  }

  const { phone } = four;

  if (action.op === "tap") {
    four.tap(action.target);

    return;
  }

  if (action.op === "ensure") {
    four.ensure(action.target);

    return;
  }

  if (action.op === "a read answers") {
    const read = phone.reads[action.index];

    phone.reads = phone.reads.filter((other) => other !== read);
    read?.answer();

    return;
  }

  if (action.op === "the person answers") {
    phone.prompt?.answer(action.truth);

    return;
  }

  if (action.op === "the prompt breaks") {
    phone.prompt?.fail(action.isAllowed);

    return;
  }

  if (action.op === "come back") {
    phone.look("returned");

    return;
  }

  if (action.op === "it changed") {
    phone.look("changed");

    return;
  }

  if (action.op === "change it in Settings") {
    phone.changeInSettings(action.kind, action.truth);

    return;
  }

  if (action.op === "everything ends") {
    await four.finish();

    return;
  }

  assertUnreachable(action.op);
};

const phone = host<App, Act, null, Snapshot>({
  open: async () => ({ four: null }),
  act: async (app, action) => {
    await perform(app, action);
    await settle();

    return null;
  },
  observe: ({ four }) => {
    if (four === null) {
      return {
        problems: [],
        prompt: null,
        waiting: 0,
        permissions: [],
        groups: [],
      };
    }

    return {
      problems: [...four.problems],
      prompt: four.phone.prompt?.kinds ?? null,
      waiting: four.waiting,
      permissions: KINDS.map((kind) => ({
        kind,
        status: four.iris.permission(kind).get().status,
        admitted: four.phone.admit(kind).status,
      })),
      groups: GROUPS.map((target) => ({
        target,
        status: four.find(target).get().status,
      })),
    };
  },
  close: ({ four }) => four?.iris.dispose(),
});

const listChoices = ({ four }: App): Choice<Act>[] => {
  if (four === null) {
    return MODELS.map((model) => choice<Act>({ op: "take a phone", model }));
  }

  const { prompt, reads } = four.phone;

  const answers = TRUTHS.map((truth) =>
    choice<Act>({ op: "the person answers", truth }, 4),
  );

  const changes = KINDS.flatMap((kind) =>
    TRUTHS.map((truth) =>
      choice<Act>({ op: "change it in Settings", kind, truth }),
    ),
  );

  const looks = [
    ...reads.map((_, index) => choice<Act>({ op: "a read answers", index }, 3)),
    ...TARGETS.map((target) => choice<Act>({ op: "tap", target }, 2)),
    ...TARGETS.map((target) => choice<Act>({ op: "ensure", target }, 2)),
    choice<Act>({ op: "come back" }),
    choice<Act>({ op: "it changed" }),
    choice<Act>({ op: "everything ends" }),
  ];

  if (prompt === null) {
    return [...looks, ...changes];
  }

  return [
    ...looks,
    ...answers,
    choice<Act>({ op: "the prompt breaks", isAllowed: false }),
    choice<Act>({ op: "the prompt breaks", isAllowed: true }),
  ];
};

// The first of these that a member says is what its group says.
const ORDER = ["blocked", "asking", "unknown", "askable"];

export default test<
  Act,
  { isEnded: boolean; blocked: string[] },
  { phone: typeof phone }
>({
  id: "permissions",
  description:
    "Four permissions under taps, slow reads and late answers: never two prompts, never one that nobody called for, never again right after a no, and the truth once everything has ended.",
  maxSteps: 40,
  hosts: { phone },
  cover: { "a prompt for two": 1, "one waits for another": 1 },
  state: () => ({ isEnded: false, blocked: [] }),
  choices: ({ apps }) => listChoices(apps.phone),
  act: ({ hosts, state }, action) => {
    state.isEnded = action.op === "everything ends";
    hosts.phone.send(action);
  },
  check: (world) => {
    const { problems, prompt, waiting, permissions, groups } =
      world.snapshots.phone;

    const statuses = new Map<string, string>(
      permissions.map(({ kind, status }) => [kind, status]),
    );

    const asking = permissions.flatMap(({ kind, status }) => {
      if (status !== "asking") {
        return [];
      }

      return [kind];
    });

    if (prompt !== null && prompt.length > 1) {
      world.collect("a prompt for two");
    }

    if (prompt !== null && asking.length > prompt.length) {
      world.collect("one waits for another");
    }

    expect(problems, "no-problems").toEqual([]);
    assert(
      (prompt !== null) === asking.length > 0,
      "asking-while-a-prompt-is-open",
      `${asking.join(" and ") || "nobody"} says "asking", and the prompt is for ${prompt?.join(" and ") ?? "nobody"}`,
    );

    for (const kind of prompt ?? []) {
      expect(statuses.get(kind), "the-open-one-says-asking").toEqual("asking");
    }

    for (const { target, status } of groups) {
      const members = target.map((kind) => statuses.get(kind));

      expect(status, "a-group-is-its-members").toEqual(
        ORDER.find((one) => members.includes(one)) ?? "granted",
      );
    }

    if (!world.state.isEnded) {
      return;
    }

    expect(waiting, "ensure-always-answers").toEqual(0);

    for (const { kind, status, admitted } of permissions) {
      // A guess of the phone never ends a block that was proven.
      if (status === "blocked" && admitted === "askable") {
        continue;
      }

      expect(status, `${kind}-is-true-at-rest`).toEqual(admitted);
    }
  },
});
