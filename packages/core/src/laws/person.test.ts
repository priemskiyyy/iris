import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation } from "@tanstack/oracles";
import fc from "fast-check";
import {
  countPrompts,
  getShown,
  listStates,
  mapHistory,
} from "src/laws/person.fixture";
import type { Act, CameraTruth, History } from "src/laws/person.fixture";
import { platforms } from "src/mock/platforms";
import { openCall, settle } from "src/utils/Iris.fixture";

const truth = fc.constantFrom<CameraTruth>(
  "askable",
  "granted",
  "blocked",
  "unavailable",
);

const act = fc.oneof<fc.WeightedArbitrary<Act>[]>(
  {
    weight: 3,
    arbitrary: fc.record({
      did: fc.constant("ask"),
      reply: fc.constantFrom("allow", "refuse", "refuse for good", "dismiss"),
    }),
  },
  {
    weight: 2,
    arbitrary: fc.record({
      did: fc.constant("change it in Settings"),
      to: truth,
    }),
  },
  { weight: 1, arbitrary: fc.record({ did: fc.constant("come back") }) },
);

const constructed: { name: string; history: History }[] = [
  {
    name: "a hidden block was found by asking",
    history: {
      platform: "safari",
      start: "blocked",
      acts: [{ did: "ask", reply: "allow" }, { did: "come back" }],
    },
  },
  {
    name: "a proven block was kept",
    history: {
      platform: "safari",
      start: "askable",
      acts: [
        { did: "ask", reply: "refuse for good" },
        { did: "change it in Settings", to: "blocked" },
      ],
    },
  },
  {
    name: "Android was asked twice",
    history: {
      platform: "android",
      start: "askable",
      acts: [
        { did: "ask", reply: "refuse" },
        { did: "ask", reply: "refuse" },
      ],
    },
  },
  {
    name: "granted in Settings",
    history: {
      platform: "ios",
      start: "askable",
      acts: [
        { did: "ask", reply: "refuse" },
        { did: "change it in Settings", to: "granted" },
      ],
    },
  },
];

const histories = {
  arbitrary: fc.record({
    platform: fc.constantFrom(...platforms),
    start: truth,
    acts: fc.array(act, { minLength: 1, maxLength: 9 }),
  }),
  runs: 1_500,
  fixedSeeds: [20261223],
  states: constructed.map(({ name }) => name),
  constructed: constructed.map(({ name, history }) => ({
    name,
    build: () => history,
    enters: [name],
  })),
};

type Seen = { status: string; prompts: number };

type Observe = (checkpoint: string, value: unknown) => void;

/** Lives a history with the real Iris and the mock, and looks at the screen after each act. */
const drive =
  (look: (seen: Seen) => unknown) =>
  async (history: History, observe: Observe) => {
    const { camera, prompts, settings, app } = await openCall({
      platform: history.platform,
      start: { camera: history.start },
    });

    const report = (when: string) => {
      observe(
        when,
        look({ status: camera.get().status, prompts: prompts.shown.length }),
      );
    };

    const ask = async (
      reply: "allow" | "refuse" | "refuse for good" | "dismiss",
    ) => {
      const state = camera.get();

      if (state.status !== "askable") {
        return;
      }

      const before = prompts.shown.length;
      const answer = state.ask();

      await settle();

      if (prompts.shown.length > before) {
        await prompts.answer(reply);
      }

      await answer;
    };

    report("at the start");

    for (const [index, next] of history.acts.entries()) {
      if (next.did === "ask") {
        await ask(next.reply);
      }

      if (next.did === "change it in Settings") {
        await settings.change({ camera: next.to });
      }

      if (next.did === "come back") {
        await app.resume();
      }

      report(`after act ${index + 1}`);
    }
  };

const compare = (law: string, trace: Observation[], expected: unknown[]) => {
  for (const [index, { checkpoint, value }] of trace.entries()) {
    const verdict = differs(checkpoint, law, value, expected[index]);

    if (verdict !== undefined) {
      return verdict;
    }
  }

  return (
    differs("acts", law, trace.length, expected.length, "one look per act") ??
    pass
  );
};

const replaceLast = (trace: Observation[], value: unknown) =>
  trace.map((observation, index) => {
    if (index < trace.length - 1) {
      return observation;
    }

    return { ...observation, value };
  });

const authority =
  "README.md, What it takes care of: a permission shows what the platform lets anybody know, and nothing it was not told.";

oracleProperty({
  id: "iris.shown",
  law: {
    statement:
      "After everything that a person does, a permission shows the truth as far as the platform admits it, and a refusal that was proven stays until something says otherwise.",
    authority,
    limits: "One kind, and one thing at a time. orders.test.ts has the rest.",
  },
  owns: ["packages/core/src/utils"],
  histories,
  reached: listStates,
  model: (history: History) => mapHistory(history, getShown),
  driver: drive(({ status }) => status),
  check: (_, trace, expected) => compare("what is shown", [...trace], expected),
  calibrations: [
    {
      name: "a proven block is forgotten on return",
      law: "what is shown",
      history: { constructed: "a proven block was kept" },
      corrupt: (trace) => replaceLast([...trace], "askable"),
    },
  ],
});

oracleProperty({
  id: "iris.prompts",
  law: {
    statement:
      "The prompt opens exactly when a person asks for something that can still be asked for.",
    authority,
    limits: "It counts prompts, and says nothing about their order.",
  },
  owns: ["packages/core/src/utils"],
  histories,
  reached: listStates,
  model: (history: History) => mapHistory(history, countPrompts),
  driver: drive(({ prompts }) => prompts),
  check: (_, trace, expected) => compare("prompts", [...trace], expected),
  calibrations: [
    {
      name: "a prompt too many",
      law: "prompts",
      history: { constructed: "Android was asked twice" },
      corrupt: (trace) => replaceLast([...trace], 3),
    },
  ],
});
