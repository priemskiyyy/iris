import { expect, jest, test } from "@jest/globals";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { Share } from "react-native";
import { App } from "src/App";
import { overExpo } from "src/overExpo";
import { overNative } from "src/overNative";

// The compiler checks the names of the real modules. Here they only have to answer. Jest moves its mocks to the top, so this is a declaration.
function mockModule() {
  let status = "undetermined";

  const answer = async () => ({
    status,
    granted: status === "granted",
    canAskAgain: true,
    expires: "never",
  });

  const ask = async () => {
    status = "granted";

    return answer();
  };

  return new Proxy(
    {},
    {
      get: (_target, name) => {
        if (name.toString().startsWith("request")) {
          return ask;
        }

        return answer;
      },
    },
  );
}

jest.mock("expo-audio", () => mockModule());
jest.mock("expo-calendar", () => mockModule());
jest.mock("expo-camera", () => ({ Camera: mockModule() }));
jest.mock("expo-contacts", () => mockModule());
jest.mock("expo-location", () => mockModule());
jest.mock("expo-media-library", () => mockModule());
jest.mock("expo-sensors", () => ({ Pedometer: mockModule() }));
jest.mock("expo-tracking-transparency", () => mockModule());
jest.mock("react-native-permissions", () =>
  jest.requireActual("react-native-permissions/mock"),
);

const press = (name: string) =>
  act(async () => {
    fireEvent.press(screen.getByRole("button", { name }));
  });

const pressIn = (kind: string, name: string) =>
  act(async () => {
    const card = within(screen.getByLabelText(kind));

    fireEvent.press(card.getByRole("button", { name }));
  });

test("it asks through the SDK, and the report says what was answered", async () => {
  const share = jest
    .spyOn(Share, "share")
    .mockResolvedValue({ action: "sharedAction", activityType: undefined });

  await act(() => overExpo.iris.start());
  render(<App />);

  expect(screen.getAllByRole("heading")).toHaveLength(11);

  await pressIn("camera", "Ask");
  expect(screen.getByLabelText("camera")).toHaveTextContent(/camera: granted/);

  await press("Record");
  await press("Share");

  const report = share.mock.lastCall?.[0];

  expect(report).toEqual({
    message: expect.stringMatching(
      /tapped "camera ask".*Camera\.requestCameraPermissionsAsync\(\) after \d+ ms: \{"status":"granted".*camera is granted/s,
    ),
  });
});

test("the other SDK has four kinds more", async () => {
  await act(() => overNative.iris.start());
  render(<App />);
  await press("react-native-permissions");

  expect(screen.getAllByRole("heading")).toHaveLength(15);
});

test("the panel and the gallery are there too", async () => {
  render(<App />);

  await press("Panel");
  await pressIn("microphone", "blocked");
  await press("Permissions");
  expect(screen.getByLabelText("microphone")).toHaveTextContent(
    /microphone: blocked.*Open Settings/,
  );

  await press("Gallery");
  expect(screen.getAllByLabelText("camera")).toHaveLength(6);
});
