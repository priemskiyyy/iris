import type { IrisStatus, Permission } from "@priemskiyyy/iris";
import type { Explainable } from "src/types/Explainable";
import { meanings } from "src/utils/constants/meanings";
import { reasons } from "src/utils/constants/reasons";

// The history is short, so the day says nothing.
const writeTime = (at: number) => new Date(at).toISOString().slice(11);

/** The core blocks it with the location, and writes that down there. */
const followed: { [kind: string]: string } = { backgroundLocation: "location" };

const FORGOTTEN = "The history no longer goes back to when this began.";

/** Why there is no answer yet, by where the Iris is. */
const silences: Record<IrisStatus["state"], string> = {
  idle: "Nobody called iris.start() so far.",
  loading:
    "iris.start() is waiting for the SDK, which has not answered for every permission.",
  ready: FORGOTTEN,
  disposed: "This Iris was disposed before the SDK answered.",
};

const explainNothing = (
  status: Permission["status"],
  state: IrisStatus["state"],
) => {
  if (status !== "unknown") {
    return FORGOTTEN;
  }

  return silences[state];
};

/**
 * Says in words what a permission is and how it came to that, for a person
 * and for a coding agent. The times are in UTC.
 *
 * @example
 * ```ts
 * console.log(explain(iris, "camera"));
 * ```
 */
export const explain = <TKind extends string>(
  iris: Explainable<TKind>,
  kind: TKind,
) => {
  const { status } = iris.permission(kind).get();
  const lines = [`${kind} is ${status}. ${meanings[status]}`];
  const leader = followed[kind];

  const events = iris.diagnostics
    .get()
    .filter((event) => event.kind === kind || event.kind === leader);

  if (leader !== undefined) {
    lines.push(`It needs ${leader}, so what happened to that one is here too.`);
  }

  lines.push("");

  if (events.length === 0) {
    lines.push(explainNothing(status, iris.status.get().state));
  }

  const width = Math.max(...events.map((event) => event.status.length), 0);
  const names = Math.max(...events.map((event) => event.kind.length), 0);

  for (const { at, because, kind: name, status: next } of events) {
    const named = leader === undefined ? [] : [name.padEnd(names)];

    const columns = [
      writeTime(at),
      ...named,
      next.padEnd(width),
      reasons[because],
    ];

    lines.push(columns.join("  "));
  }

  return lines.join("\n");
};
