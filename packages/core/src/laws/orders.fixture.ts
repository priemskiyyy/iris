import { HeldPhone } from "src/laws/HeldPhone.fixture";
import type { HeldTruth, Honesty } from "src/laws/HeldPhone.fixture";
import type { Permission } from "src/types/Permission";
import { Iris } from "src/utils/Iris";
import { settle } from "src/utils/Iris.fixture";
import { permission } from "src/utils/permission";

const listSteps = <TStep extends string>(...steps: TStep[]) => steps;

const STEPS = listSteps(
  "tap",
  "tap the group",
  "ensure",
  "ensure the group",
  "come back",
  "it changed",
  "a read answers",
  "a later read answers",
  "allow",
  "refuse",
  "dismiss",
  "a prompt breaks",
  "a prompt breaks after a yes",
  "grant in Settings",
  "block in Settings",
  "reset in Settings",
);

type Step = (typeof STEPS)[number];

type Outcome = { isPossible: boolean; problems: string[] };

/** Runs the real Iris through one order of events, and checks the laws after each. */
const runOrder = async (path: Step[], honesty: Honesty): Promise<Outcome> => {
  const phone = new HeldPhone(["camera"], honesty);

  const iris = new Iris({
    permissions: { camera: permission({ reason: "Scan" }) },
    adapter: {
      name: "held",
      native: undefined,
      settings: { kind: "explain" },
      watch: phone.watch,
      sources: { camera: phone.createSource("camera") },
    },
    now: () => 0,
  });

  const camera = iris.permission("camera");
  const group = iris.group("camera");
  const { problems } = phone;
  let button: (() => Promise<Permission>) | null = null;
  let wasBlocked = false;

  phone.checkBlocks("camera", camera);
  camera.subscribe(() => {
    wasBlocked = wasBlocked || camera.get().status === "blocked";
  });

  const start = iris.start();

  await settle();

  const checkError = (error: unknown) => {
    if (!(error instanceof Error) || error.message !== "broken") {
      problems.push(`asking failed: ${String(error)}`);
    }
  };

  const reportAnswer = (answer: Promise<{ status: string }>) => {
    answer.then(({ status }) => {
      if (status === "unknown" || status === "asking") {
        problems.push(`ensure answered "${status}"`);
      }
    }, checkError);
  };

  const answerPrompt = (truth: HeldTruth) => {
    const { prompt } = phone;

    prompt?.answer(truth);

    return prompt !== null;
  };

  // Each says whether it could happen now.
  const steps: Record<Step, () => boolean> = {
    // A button that was drawn once can be tapped again later.
    tap: () => {
      const state = camera.get();

      if (state.status === "askable") {
        button = state.ask;
      }

      if (button === null) {
        return false;
      }

      phone.want(["camera"]);
      button().catch(checkError);

      return true;
    },
    "tap the group": () => {
      const state = group.get();

      if (state.status !== "askable") {
        return false;
      }

      phone.want(["camera"]);
      state.ask().catch(checkError);

      return true;
    },
    ensure: () => {
      phone.want(["camera"]);
      reportAnswer(camera.ensure());

      return true;
    },
    "ensure the group": () => {
      phone.want(["camera"]);
      reportAnswer(group.ensure());

      return true;
    },
    "come back": () => {
      phone.look("returned");

      return true;
    },
    "it changed": () => {
      phone.look("changed");

      return true;
    },
    "a read answers": () => {
      const read = phone.reads.shift();

      read?.answer();

      return read !== undefined;
    },
    "a later read answers": () => {
      if (phone.reads.length < 2) {
        return false;
      }

      phone.reads.pop()?.answer();

      return true;
    },
    allow: () => answerPrompt("granted"),
    refuse: () => answerPrompt("blocked"),
    dismiss: () => answerPrompt("askable"),
    "a prompt breaks": () => {
      const { prompt } = phone;

      prompt?.fail(false);

      return prompt !== null;
    },
    "a prompt breaks after a yes": () => {
      const { prompt } = phone;

      prompt?.fail(true);

      return prompt !== null;
    },
    "grant in Settings": () => phone.changeInSettings("camera", "granted"),
    "block in Settings": () => phone.changeInSettings("camera", "blocked"),
    "reset in Settings": () => phone.changeInSettings("camera", "askable"),
  };

  const check = () => {
    const { status } = camera.get();
    const isOpen = phone.prompt !== null;

    if ((status === "asking") !== isOpen) {
      problems.push(`says "${status}" while a prompt is open: ${isOpen}`);
    }

    if (group.get().status !== status) {
      problems.push(
        `the group says "${group.get().status}", the camera "${status}"`,
      );
    }

    if (iris.status.get().state === "ready" && status === "unknown") {
      problems.push("it is ready, and knows nothing");
    }
  };

  const checkRest = () => {
    const { status } = camera.get();
    const { status: admitted } = phone.admit("camera");

    const isKept =
      honesty !== "honest" &&
      status === "blocked" &&
      admitted === "askable" &&
      wasBlocked;

    if (status !== admitted && !isKept) {
      problems.push(`at rest it says "${status}", and the phone "${admitted}"`);
    }
  };

  const finish = async () => {
    while (phone.prompt !== null || phone.reads.length > 0) {
      phone.reads.shift()?.answer();
      phone.prompt?.answer("askable");
      await settle();
    }
  };

  for (const step of path) {
    if (!steps[step]()) {
      return { isPossible: false, problems };
    }

    await settle();
    check();

    if (problems.length > 0) {
      return { isPossible: true, problems };
    }
  }

  // Everything that is under way ends. Coming back once more would hide what got lost until here.
  await finish();

  if (!phone.get("camera").isUntold) {
    checkRest();
  }

  phone.look("returned");
  await settle();
  await finish();
  await start;
  checkRest();

  return { isPossible: true, problems };
};

const continueWith = (path: Step[]) => STEPS.map((step) => [...path, step]);

/**
 * Goes through every order of up to `depth` events, not a sample. The short
 * ones come first, so the order that breaks a law is also the shortest.
 */
export const runEveryOrder = async (depth: number, honesty: Honesty) => {
  let paths = continueWith([]);
  let count = 0;

  for (let length = 1; length <= depth; length += 1) {
    const possible: Step[][] = [];

    for (const path of paths) {
      const { isPossible, problems } = await runOrder(path, honesty);

      if (!isPossible) {
        continue;
      }

      count += 1;

      if (problems.length > 0) {
        return { count, broken: `${path.join(" > ")}: ${problems.join("; ")}` };
      }

      possible.push(path);
    }

    if (length < depth) {
      paths = possible.flatMap(continueWith);
    }
  }

  return { count, broken: null };
};
