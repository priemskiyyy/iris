import { Iris } from "@priemskiyyy/iris";
import { createSimulator, explain } from "@priemskiyyy/iris-devtools";
import { IrisPanel } from "@priemskiyyy/iris-devtools/react-native";
import { native } from "@priemskiyyy/iris-react-native-permissions";
import { AppState, Platform } from "react-native";
import * as Permissions from "react-native-permissions";
import { allPermissions } from "src/permissions";
import { createRecord } from "src/utils/createRecord";
import { listKinds } from "src/utils/listKinds";
import { writeReport } from "src/utils/writeReport";

const record = createRecord();

const simulator = createSimulator(
  native({
    sdk: record.listen("Permissions", Permissions),
    platform: Platform,
    appState: AppState,
  }),
);

const iris = new Iris({
  permissions: allPermissions,
  adapter: simulator.adapter,
});

const kinds = listKinds(allPermissions);

/** Iris over react-native-permissions. */
export const overNative = {
  name: "react-native-permissions",
  iris,
  permissions: allPermissions,
  record,
  handles: kinds.map((kind) => iris.permission(kind)),
  renderPanel: () => (
    <IrisPanel permissions={allPermissions} simulator={simulator} />
  ),
  report: () =>
    writeReport("react-native-permissions", {
      states: kinds.map((kind) => explain(iris, kind)),
      calls: record.get(),
    }),
};
