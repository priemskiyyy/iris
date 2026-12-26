import { Iris } from "@priemskiyyy/iris";
import { createSimulator, explain } from "@priemskiyyy/iris-devtools";
import { IrisPanel } from "@priemskiyyy/iris-devtools/react-native";
import { expo } from "@priemskiyyy/iris-expo";
import * as Audio from "expo-audio";
import * as Calendar from "expo-calendar";
import { Camera } from "expo-camera";
import * as Contacts from "expo-contacts";
import * as Location from "expo-location";
import * as MediaLibrary from "expo-media-library";
import { Pedometer } from "expo-sensors";
import * as Tracking from "expo-tracking-transparency";
import { AppState, Linking, Platform } from "react-native";
import { permissions } from "src/permissions";
import { createRecord } from "src/utils/createRecord";
import { listKinds } from "src/utils/listKinds";
import { writeReport } from "src/utils/writeReport";

const record = createRecord();
const { listen } = record;

const simulator = createSimulator(
  expo({
    sdk: {
      camera: listen("Camera", Camera),
      microphone: listen("Audio", Audio),
      location: listen("Location", Location),
      backgroundLocation: listen("Location", Location),
      photos: listen("MediaLibrary", MediaLibrary),
      contacts: listen("Contacts", Contacts),
      calendar: listen("Calendar", Calendar),
      reminders: listen("Calendar", Calendar),
      motion: listen("Pedometer", Pedometer),
      tracking: listen("Tracking", Tracking),
    },
    linking: Linking,
    appState: AppState,
    platform: Platform,
  }),
);

const iris = new Iris({ permissions, adapter: simulator.adapter });
const kinds = listKinds(permissions);

/** Iris over the modules of Expo. */
export const overExpo = {
  name: "Expo",
  iris,
  permissions,
  record,
  handles: kinds.map((kind) => iris.permission(kind)),
  renderPanel: () => (
    <IrisPanel permissions={permissions} simulator={simulator} />
  ),
  report: () =>
    writeReport("Expo", {
      states: kinds.map((kind) => explain(iris, kind)),
      calls: record.get(),
    }),
};

declare module "@priemskiyyy/iris-react" {
  interface Register {
    iris: typeof overExpo.iris;
  }
}
