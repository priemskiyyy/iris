import type { Permission } from "react-native";
import { AppState, PermissionsAndroid } from "react-native";

type Ensure = () => Promise<{ status: string }>;

const MICROPHONE = "android.permission.RECORD_AUDIO";
const CALENDAR = "android.permission.READ_CALENDAR";

/** An answer that is not there ten seconds after the app is back was lost. */
const PATIENCE = 10_000;

const describe = (error: unknown) => {
  if (error instanceof Error) {
    return error.message;
  }

  return "an error without a message";
};

/** Asks without Iris, and says after how many milliseconds the prompt covered the app. */
const ask = (permission: Permission, onOpen: (milliseconds: number) => void) =>
  new Promise<string>((resolve) => {
    const start = performance.now();
    let isOpen = false;

    const end = (answer: string) => {
      clearTimeout(timer);
      subscription.remove();
      resolve(answer);
    };

    const wait = () => setTimeout(() => end("no answer"), PATIENCE);
    let timer = wait();

    const subscription = AppState.addEventListener("change", (state) => {
      clearTimeout(timer);

      if (state === "active") {
        timer = wait();

        return;
      }

      if (!isOpen) {
        isOpen = true;
        onOpen(Math.round(performance.now() - start));
      }
    });

    PermissionsAndroid.request(permission).then(end, (error: unknown) =>
      end(describe(error)),
    );
  });

/**
 * What an app does that also asks without Iris: two prompts in a row, while Iris
 * waits with its own. React Native has one place for an answer, so Iris may only
 * ask when the second one is over.
 */
export const askInBetween = async (ensure: Ensure) => {
  const known = await Promise.all([
    PermissionsAndroid.check(MICROPHONE),
    PermissionsAndroid.check(CALENDAR),
  ]);

  if (known.includes(true)) {
    throw new Error("Start again with adb shell pm clear dev.iris.example");
  }

  let ours = Promise.resolve("Iris was not asked");
  let nextPromptAfter = "it did not open";

  const microphone = await ask(MICROPHONE, () => {
    ours = ensure().then(({ status }) => status, describe);
  });

  const calendar = await ask(CALENDAR, (milliseconds) => {
    nextPromptAfter = `${milliseconds} ms`;
  });

  return { microphone, calendar, camera: await ours, nextPromptAfter };
};
