// @vitest-environment jsdom
import { permission } from "@priemskiyyy/iris";
import { platforms } from "@priemskiyyy/iris/mock";
import { usePermission, usePermissions } from "@priemskiyyy/iris-react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { Activity, StrictMode } from "react";
import { IrisGallery } from "src/components/IrisGallery";
import { afterEach, describe, expect, test } from "vitest";

const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  microphone: permission({ reason: "Let the others hear you" }),
  photos: permission({ reason: "Show your gallery" }),
};

afterEach(cleanup);

const Camera = () => {
  const camera = usePermission("camera");

  if (camera.status === "blocked") {
    return <p>blocked, {camera.settings.kind}</p>;
  }

  return <p>{camera.status}</p>;
};

const Call = () => <p>{usePermissions("camera", "microphone").status}</p>;

const Photos = () => <p>{usePermission("photos").status}</p>;

const read = () =>
  screen.getAllByRole("figure").map(({ textContent }) => textContent);

const draw = (gallery: React.ReactNode) =>
  act(async () => {
    render(<StrictMode>{gallery}</StrictMode>);
  });

describe.each(platforms)("on %s", (platform) => {
  test("the screen is there once for every state, and each shows its own", async () => {
    await draw(
      <IrisGallery kind="camera" permissions={permissions} platform={platform}>
        {(status) => (
          <figure>
            {status}: <Camera />
          </figure>
        )}
      </IrisGallery>,
    );

    const isPhone = platform === "ios" || platform === "android";

    expect(read()).toEqual([
      "unknown: unknown",
      "askable: askable",
      "asking: asking",
      "granted: granted",
      `blocked: blocked, ${isPhone ? "open" : "explain"}`,
      "unavailable: unavailable",
    ]);
  });
});

test("what can be granted in part has one more", async () => {
  await draw(
    <IrisGallery kind="photos" permissions={permissions}>
      {() => (
        <figure>
          <Photos />
        </figure>
      )}
    </IrisGallery>,
  );

  expect(read()).toEqual([
    "unknown",
    "askable",
    "asking",
    "granted",
    "limited",
    "blocked",
    "unavailable",
  ]);
});

test("everything else that the screen needs is granted", async () => {
  await draw(
    <IrisGallery kind="camera" permissions={permissions}>
      {() => (
        <figure>
          <Call />
        </figure>
      )}
    </IrisGallery>,
  );

  expect(read()).toEqual([
    "unknown",
    "askable",
    "asking",
    "granted",
    "blocked",
    "unavailable",
  ]);
});

test("a gallery that was hidden comes back as it was", async () => {
  const Page = ({ mode }: { mode: "hidden" | "visible" }) => (
    <Activity mode={mode}>
      <IrisGallery kind="camera" permissions={permissions}>
        {() => (
          <figure>
            <Camera />
          </figure>
        )}
      </IrisGallery>
    </Activity>
  );

  await draw(<Page mode="visible" />);

  const before = read();

  cleanup();

  const { rerender } = render(<Page mode="visible" />);

  await act(async () => rerender(<Page mode="hidden" />));
  await act(async () => rerender(<Page mode="visible" />));

  expect(read()).toEqual(before);
});
