import { registerRootComponent } from "expo";
import { App } from "src/App";
import { overExpo } from "src/overExpo";
import { overNative } from "src/overNative";

// It only reads. Nobody is asked before somebody taps.
overExpo.record.run("start", () => overExpo.iris.start());
overNative.record.run("start", () => overNative.iris.start());

registerRootComponent(App);
