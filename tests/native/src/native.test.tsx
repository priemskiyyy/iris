import { expect, test } from "@jest/globals";
import { IrisGallery } from "@priemskiyyy/iris-devtools/react";
import { IrisPanel } from "@priemskiyyy/iris-devtools/react-native";
import { IrisProvider, usePermission } from "@priemskiyyy/iris-react";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { StrictMode } from "react";
import { Pressable, Text, View } from "react-native";
import { createPhone, permissions } from "src/iris";

const Scanner = () => {
  const camera = usePermission("camera");

  if (camera.status === "askable") {
    return (
      <Pressable onPress={camera.ask} role="button">
        <Text>Allow the camera</Text>
      </Pressable>
    );
  }

  return <Text>The camera is {camera.status}</Text>;
};

const expectScreen = (text: string) => {
  expect(screen.getByText(text)).toBeOnTheScreen();
};

test("a button of the state opens the prompt, and the screen follows", async () => {
  const { iris, phone } = createPhone();

  render(
    <StrictMode>
      <IrisProvider iris={iris}>
        <Scanner />
      </IrisProvider>
    </StrictMode>,
  );

  expectScreen("The camera is unknown");

  await act(() => iris.start());
  expectScreen("Allow the camera");
  expect(phone.prompts.shown).toEqual([]);

  await act(async () => {
    fireEvent.press(screen.getByRole("button"));
  });
  expectScreen("The camera is asking");
  expect(phone.prompts.shown).toEqual(["camera"]);

  await act(() => phone.prompts.answer("allow"));
  expectScreen("The camera is granted");
});

test("a selection renders only when it changes", async () => {
  const { iris, phone } = createPhone();
  const seen: boolean[] = [];

  const Selected = () => {
    seen.push(usePermission("camera", ({ status }) => status === "granted"));

    return null;
  };

  render(
    <IrisProvider iris={iris}>
      <Selected />
    </IrisProvider>,
  );
  await act(() => iris.start());

  await act(() => phone.settings.change({ camera: "blocked" }));
  await act(() => phone.settings.change({ camera: "granted" }));

  expect(seen).toEqual([false, true]);
});

test("the panel goes through every state and answers a prompt", async () => {
  const { iris, phone, simulator } = createPhone();

  render(
    <IrisProvider iris={iris}>
      <Scanner />
      <IrisPanel permissions={permissions} simulator={simulator} />
    </IrisProvider>,
  );
  await act(() => iris.start());

  const row = within(screen.getByLabelText("camera"));

  const press = (name: string) =>
    act(async () => {
      fireEvent.press(row.getByRole("button", { name }));
    });

  for (const status of ["granted", "blocked", "unavailable"]) {
    await press(status);
    expectScreen(`The camera is ${status}`);
    expect(row.getByRole("button", { name: status })).toBeSelected();
  }

  await press("askable");
  await act(async () => {
    fireEvent.press(screen.getByText("Allow the camera"));
  });
  expect(row.getByRole("alert")).toHaveTextContent(/The app asks/);

  await press("granted");
  expectScreen("The camera is granted");

  await press("real");
  expectScreen("Allow the camera");
  expect(phone.prompts.shown).toEqual([]);
});

test("the gallery shows the same screen in every state", async () => {
  render(
    <IrisGallery kind="camera" permissions={permissions}>
      {(status) => (
        <View aria-label={status}>
          <Scanner />
        </View>
      )}
    </IrisGallery>,
  );
  await screen.findByLabelText("askable");

  const expectState = (status: string, text: string) => {
    const state = within(screen.getByLabelText(status));

    expect(state.getByText(text)).toBeOnTheScreen();
  };

  expectState("askable", "Allow the camera");

  for (const status of [
    "unknown",
    "asking",
    "granted",
    "blocked",
    "unavailable",
  ]) {
    expectState(status, `The camera is ${status}`);
  }
});
