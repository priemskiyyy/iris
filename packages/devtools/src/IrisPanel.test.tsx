// @vitest-environment jsdom
import { Iris, permission } from "@priemskiyyy/iris";
import { createMockAdapter } from "@priemskiyyy/iris/mock";
import { IrisProvider } from "@priemskiyyy/iris-react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { IrisPanel } from "src/components/IrisPanel";
import { createSimulator } from "src/utils/createSimulator";
import { afterEach, expect, test } from "vitest";

const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  photos: permission({ reason: "Show your gallery" }),
};

afterEach(cleanup);

const open = async () => {
  const phone = createMockAdapter({
    platform: "android",
    permissions: {
      camera: "askable",
      photos: "granted",
      microphone: "askable",
    },
  });

  const simulator = createSimulator(phone.adapter);
  const iris = new Iris({ permissions, adapter: simulator.adapter });

  render(
    <IrisProvider iris={iris}>
      <IrisPanel permissions={permissions} simulator={simulator} />
    </IrisProvider>,
  );
  await act(() => iris.start());

  const row = (kind: string) => within(screen.getByLabelText(kind));

  const press = (kind: string, name: string) =>
    act(async () => {
      fireEvent.click(row(kind).getByRole("button", { name }));
    });

  const listButtons = (kind: string) =>
    row(kind)
      .getAllByRole("button")
      .map(({ textContent }) => textContent);

  return { iris, listButtons, phone, press, row };
};

test("it lists what the app declares, and what each one can be", async () => {
  const { listButtons } = await open();

  expect(listButtons("camera")).toEqual([
    "real",
    "askable",
    "granted",
    "blocked",
    "unavailable",
    "why?",
  ]);
  expect(listButtons("photos")).toEqual([
    "real",
    "askable",
    "granted",
    "limited",
    "blocked",
    "unavailable",
    "why?",
  ]);
  expect(screen.queryByLabelText("microphone")).toBeNull();
});

test("a tap changes the permission, and another one gives it back", async () => {
  const { iris, press, row } = await open();
  const camera = iris.permission("camera");

  expect(row("camera").getByRole("heading").textContent).toBe(
    "camera is askable",
  );

  await press("camera", "blocked");

  expect(camera.get().status).toBe("blocked");
  expect(row("camera").getByRole("heading").textContent).toBe(
    "camera is blocked",
  );
  expect(
    row("camera")
      .getByRole("button", { name: "blocked" })
      .getAttribute("aria-selected"),
  ).toBe("true");
  expect(iris.permission("photos").get().status).toBe("granted");

  await press("camera", "real");

  expect(camera.get().status).toBe("askable");
});

test("it says when the app asks, and a tap is the answer", async () => {
  const { iris, phone, press, row } = await open();

  await press("camera", "askable");

  expect(row("camera").queryByRole("alert")).toBeNull();

  let answer: Promise<{ status: string }> | undefined;

  await act(async () => {
    answer = iris.permission("camera").ensure();
  });

  expect(row("camera").getByRole("alert").textContent).toBe(
    'The app asks: "Scan tickets at the door". Pick what the person answers.',
  );

  await press("camera", "granted");

  expect(await answer).toEqual({ status: "granted" });
  expect(row("camera").queryByRole("alert")).toBeNull();
  expect(phone.prompts.shown).toEqual([]);
});

test("it says why", async () => {
  const { press, row } = await open();

  expect(row("camera").queryByText(/Iris looked/)).toBeNull();

  await press("camera", "why?");

  expect(row("camera").getByText(/Iris looked/).textContent).toContain(
    "camera is askable. Asking may open a prompt.",
  );

  await press("camera", "why?");

  expect(row("camera").queryByText(/Iris looked/)).toBeNull();
});
