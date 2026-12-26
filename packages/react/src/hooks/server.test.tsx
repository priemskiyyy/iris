// @vitest-environment jsdom
import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { IrisProvider } from "src/context/IrisProvider";
import { createGallery } from "src/hooks/hooks.fixture";
import { useIrisStatus } from "src/hooks/useIrisStatus";
import { usePermission } from "src/hooks/usePermission";
import { usePermissions } from "src/hooks/usePermissions";
import { expect, test, vi } from "vitest";

const Page = () => {
  const { status } = usePermission("camera");

  const isGranted = usePermission(
    "camera",
    (camera) => camera.status === "granted",
  );

  const both = usePermissions("camera", "photos");
  const { state } = useIrisStatus();

  return <p>{`${status}, ${isGranted}, ${both.status}, ${state}`}</p>;
};

test("a server knows no device, whatever its Iris says", async () => {
  const { iris } = createGallery({ camera: "granted", photos: "granted" });

  await iris.start();

  expect(
    renderToString(
      <IrisProvider iris={iris}>
        <Page />
      </IrisProvider>,
    ),
  ).toBe("<p>unknown, false, unknown, idle</p>");
});

test("a page from the server hydrates without a mismatch, and then says what is so", async () => {
  const server = createGallery();

  const device = createGallery({ camera: "granted", photos: "limited" });
  const container = document.createElement("div");
  const onRecoverableError = vi.fn();

  container.innerHTML = renderToString(
    <IrisProvider iris={server.iris}>
      <Page />
    </IrisProvider>,
  );

  // The device is already read when the page wakes up, which is when a mismatch would show.
  await device.iris.start();

  const { firstChild } = container;

  const root = await act(() =>
    hydrateRoot(
      container,
      <IrisProvider iris={device.iris}>
        <Page />
      </IrisProvider>,
      { onRecoverableError },
    ),
  );

  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(container.firstChild).toBe(firstChild);
  expect(container.textContent).toBe("granted, true, granted, ready");

  act(() => root.unmount());
});

test("a selection that is the same on the server and on the device renders once", async () => {
  const { iris, settings } = createGallery({ camera: "blocked" });
  const container = document.createElement("div");
  let renders = 0;

  const List = () => {
    const list = usePermission(
      "camera",
      ({ status }) => [status === "granted"],
      { isEqual: (previous, next) => previous.join() === next.join() },
    );

    renders += 1;

    return <p>{list.join()}</p>;
  };

  const page = (
    <IrisProvider iris={iris}>
      <List />
    </IrisProvider>
  );

  container.innerHTML = renderToString(page);
  await iris.start();
  renders = 0;

  const root = await act(() => hydrateRoot(container, page));

  expect(renders).toBe(1);

  await act(() => settings.change({ camera: "unavailable" }));

  expect(renders).toBe(1);

  await act(() => settings.change({ camera: "granted" }));

  expect(renders).toBe(2);
  expect(container.textContent).toBe("true");

  act(() => root.unmount());
});
