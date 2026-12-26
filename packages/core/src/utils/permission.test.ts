import { permission } from "src/utils/permission";
import { expect, test } from "vitest";

test("a permission keeps its reason, and nobody can change it", () => {
  const camera = permission({ reason: "Scan tickets at the door" });

  expect(camera).toEqual({ reason: "Scan tickets at the door" });
  expect(Object.isFrozen(camera)).toBe(true);
});

test.each(["", "   "])("the reason %j says nothing", (reason) => {
  expect(() => permission({ reason })).toThrow(
    "Say why the app asks. iOS shows the reason in its prompt.",
  );
});
