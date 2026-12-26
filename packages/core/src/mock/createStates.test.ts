import { createStates } from "src/mock/createStates";
import { platforms } from "src/mock/platforms";
import { expect, test } from "vitest";

test("photos have every state, by its own name", () => {
  const states = createStates("photos");

  expect(Object.keys(states)).toEqual([
    "unknown",
    "askable",
    "asking",
    "granted",
    "limited",
    "blocked",
    "unavailable",
  ]);

  for (const [status, state] of Object.entries(states)) {
    expect(state.status).toBe(status);
  }
});

test.each(["camera", "health"])(
  "%s is never granted in part, so a gallery does not show it",
  (kind) => {
    expect(Object.keys(createStates(kind))).not.toContain("limited");
  },
);

test("the buttons of a preview answer", async () => {
  const { askable, limited } = createStates("photos");

  expect(await askable.ask()).toEqual({ status: "granted" });
  expect(await limited.change()).toEqual({ status: "granted" });
});

test("a block is undone where the platform has it", () => {
  const kinds = platforms.map(
    (platform) => createStates("camera", platform).blocked.settings.kind,
  );

  expect(kinds).toEqual(["open", "open", "explain", "explain"]);
  expect(createStates("camera").blocked.settings.kind).toBe("open");
});
