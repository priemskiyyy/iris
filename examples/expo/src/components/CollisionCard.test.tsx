import { afterEach, expect, jest, test } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AppState, PermissionsAndroid } from "react-native";
import { CollisionCard } from "src/components/CollisionCard";
import { createRecord } from "src/utils/createRecord";

type Listener = Parameters<typeof AppState.addEventListener>[1];

afterEach(() => {
  jest.useRealTimers();
});

const open = () => {
  const listeners = new Set<Listener>();
  const record = createRecord();

  jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
    listeners.add(listener);

    return { remove: () => listeners.delete(listener) };
  });

  return {
    record,
    listeners,
    press: () =>
      act(async () => {
        fireEvent.press(screen.getByRole("button", { name: "Ask for three" }));
      }),
    turn: (state: "active" | "background") =>
      act(async () => {
        for (const listener of [...listeners]) {
          listener(state);
        }
      }),
  };
};

test("two prompts of somebody else come first, and the record says how long the second one took", async () => {
  const { listeners, press, record, turn } = open();
  const asked: string[] = [];
  const answers: (() => void)[] = [];

  jest.spyOn(PermissionsAndroid, "check").mockResolvedValue(false);
  jest.spyOn(PermissionsAndroid, "request").mockImplementation((name) => {
    asked.push(name);

    return new Promise((resolve) => {
      answers.push(() => resolve("granted"));
    });
  });

  const ensure = jest.fn(async () => {
    asked.push("Iris");

    return { status: "granted" };
  });

  render(<CollisionCard ensure={ensure} run={record.run} />);
  await press();
  await turn("active");
  expect(asked).toEqual(["android.permission.RECORD_AUDIO"]);

  await turn("background");
  await turn("background");
  expect(asked).toEqual(["android.permission.RECORD_AUDIO", "Iris"]);

  await turn("active");
  await act(async () => answers[0]?.());
  await turn("background");
  await turn("active");
  await act(async () => answers[1]?.());

  expect(asked).toEqual([
    "android.permission.RECORD_AUDIO",
    "Iris",
    "android.permission.READ_CALENDAR",
  ]);
  expect(record.get().at(-1)).toMatch(
    /three prompts: \{"microphone":"granted","calendar":"granted","camera":"granted","nextPromptAfter":"\d+ ms"\}/,
  );
  expect(listeners.size).toBe(0);
});

test("an app that has a yes already hears what to do first", async () => {
  const { press, record } = open();

  jest.spyOn(PermissionsAndroid, "check").mockResolvedValue(true);
  render(
    <CollisionCard
      ensure={async () => ({ status: "granted" })}
      run={record.run}
    />,
  );
  await press();

  expect(record.get().at(-1)).toMatch(/adb shell pm clear dev\.iris\.example/);
});

test("an answer that gets lost is written down too", async () => {
  jest.useFakeTimers();

  const { listeners, press, record, turn } = open();

  jest.spyOn(PermissionsAndroid, "check").mockResolvedValue(false);
  jest
    .spyOn(PermissionsAndroid, "request")
    .mockResolvedValueOnce("granted")
    .mockReturnValueOnce(new Promise(() => {}));

  render(
    <CollisionCard
      ensure={async () => ({ status: "granted" })}
      run={record.run}
    />,
  );
  await press();
  await turn("background");
  await act(() => jest.advanceTimersByTimeAsync(60_000));
  expect(record.get()).toHaveLength(1);

  await turn("active");
  await act(() => jest.advanceTimersByTimeAsync(9999));
  expect(record.get()).toHaveLength(1);

  await act(() => jest.advanceTimersByTimeAsync(1));
  expect(record.get().at(-1)).toMatch(
    /"microphone":"granted","calendar":"no answer"/,
  );
  expect(listeners.size).toBe(0);
});

test("a prompt that does not open is written down too", async () => {
  const { listeners, press, record } = open();
  const ensure = jest.fn(async () => ({ status: "granted" }));

  jest.spyOn(PermissionsAndroid, "check").mockResolvedValue(false);
  jest
    .spyOn(PermissionsAndroid, "request")
    .mockResolvedValue("never_ask_again");

  render(<CollisionCard ensure={ensure} run={record.run} />);
  await press();

  expect(record.get().at(-1)).toMatch(
    /"microphone":"never_ask_again","calendar":"never_ask_again","camera":"Iris was not asked","nextPromptAfter":"it did not open"/,
  );
  expect(ensure).not.toHaveBeenCalled();
  expect(listeners.size).toBe(0);
});

test("no prompt and no answer is written down after twenty seconds", async () => {
  jest.useFakeTimers();

  const { press, record } = open();

  jest.spyOn(PermissionsAndroid, "check").mockResolvedValue(false);
  jest
    .spyOn(PermissionsAndroid, "request")
    .mockReturnValue(new Promise(() => {}));

  render(
    <CollisionCard
      ensure={async () => ({ status: "granted" })}
      run={record.run}
    />,
  );
  await press();
  await act(() => jest.advanceTimersByTimeAsync(20_000));

  expect(record.get().at(-1)).toMatch(
    /"microphone":"no answer","calendar":"no answer","camera":"Iris was not asked","nextPromptAfter":"it did not open"/,
  );
});
