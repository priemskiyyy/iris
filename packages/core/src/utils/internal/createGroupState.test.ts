import type { Group } from "src/types/Group";
import type { Permission } from "src/types/Permission";
import { createGroupState } from "src/utils/internal/createGroupState";
import { expect, test } from "vitest";

type Status = Permission["status"];

const ask = async (): Promise<Group> => ({ status: "granted" });

// What stands in the way the most comes first.
const ORDER: Status[] = [
  "unavailable",
  "blocked",
  "asking",
  "unknown",
  "askable",
];

const statuses: Status[] = [...ORDER, "limited", "granted"];

test.each(
  statuses.flatMap((first) => statuses.map((second) => ({ first, second }))),
)("$first and $second", ({ first, second }) => {
  const state = createGroupState(
    [
      { kind: "camera", status: first },
      { kind: "microphone", status: second },
    ],
    { ask, settings: { kind: "explain" } },
  );

  const status =
    ORDER.find((one) => one === first || one === second) ?? "granted";

  expect(state.status).toBe(status);
});
