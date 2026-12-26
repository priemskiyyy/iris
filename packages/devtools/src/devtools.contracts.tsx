// Typechecked, never run.
import { Iris, permission } from "@priemskiyyy/iris";
import type { Kind } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";
import type { Simulator } from "src/types/Simulator";
import { createSimulator } from "src/utils/createSimulator";
import { explain } from "src/utils/explain";

const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
};

const simulator = createSimulator(browser());

// It is still the adapter of the browser, with its SDK.
export const { mediaDevices } = simulator.adapter.native;

const iris = new Iris({ permissions, adapter: simulator.adapter });

simulator.set("camera", "blocked");
simulator.set("photos", "limited");
simulator.release("camera");
explain(iris, "camera");

export const named: Simulator<Kind> = createSimulator(browser());

// @ts-expect-error a simulator is for the kinds of its adapter, so a type without them would fit none
export type Nameless = Simulator;

// @ts-expect-error nobody grants a part of a camera
simulator.set("camera", "limited");

// @ts-expect-error a prompt opens when the app asks, and not because somebody says so
simulator.set("camera", "asking");

// @ts-expect-error the adapter does not have this one
simulator.set("health", "granted");

// @ts-expect-error the app does not declare this one
explain(iris, "photos");
