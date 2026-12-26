// @vitest-environment jsdom
import type { Group, Permission, PermissionHandle } from "@priemskiyyy/iris";
import type { Platform } from "@priemskiyyy/iris/mock";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { StrictMode, useEffect } from "react";
import type { PropsWithChildren } from "react";
import { IrisProvider } from "src/context/IrisProvider";
import { createGallery } from "src/hooks/hooks.fixture";
import { useIris } from "src/hooks/useIris";
import { useIrisStatus } from "src/hooks/useIrisStatus";
import { usePermission } from "src/hooks/usePermission";
import { usePermissions } from "src/hooks/usePermissions";
import { afterEach, describe, expect, test, vi } from "vitest";

afterEach(cleanup);

const provide = (iris: ReturnType<typeof createGallery>["iris"]) =>
  function Provider({ children }: PropsWithChildren) {
    return <IrisProvider iris={iris}>{children}</IrisProvider>;
  };

const getWhole = (state: Permission) => state;

const BY_STATUS = {
  isEqual: (previous: Permission, next: Permission) =>
    previous.status === next.status,
};

const Button = ({ state }: { state: Permission | Group }) => {
  if (state.status === "askable") {
    return <button onClick={state.ask}>Allow</button>;
  }

  return <p>{state.status}</p>;
};

describe.each<Platform>(["ios", "android", "chrome", "safari"])(
  "on %s",
  (platform) => {
    test("a screen shows what is so, asks, and shows the answer", async () => {
      const { iris, prompts } = createGallery({ platform });
      const Screen = () => <Button state={usePermission("camera")} />;

      render(<Screen />, { wrapper: provide(iris) });

      expect(document.body.textContent).toBe("unknown");

      await act(() => iris.start());

      fireEvent.click(screen.getByText("Allow"));

      expect(document.body.textContent).toBe("asking");

      await act(() => prompts.answer("allow"));

      expect(document.body.textContent).toBe("granted");
    });

    test("a screen hears what was changed in Settings", async () => {
      const { iris, settings } = createGallery({ platform, camera: "granted" });

      await iris.start();

      const { result } = renderHook(() => usePermission("camera"), {
        wrapper: provide(iris),
      });

      expect(result.current).toEqual({ status: "granted" });

      await act(() => settings.change({ camera: "unavailable" }));

      expect(result.current).toEqual({ status: "unavailable" });
    });

    test("several are one, and one button asks for all of them", async () => {
      const { iris, prompts } = createGallery({ platform });

      await iris.start();

      const Screen = () => (
        <Button state={usePermissions("camera", "photos")} />
      );

      render(<Screen />, { wrapper: provide(iris) });
      fireEvent.click(screen.getByText("Allow"));

      await act(() => prompts.answer("allow"));

      expect(document.body.textContent).toBe("asking");

      await act(() => prompts.answer("allow"));

      expect(document.body.textContent).toBe("granted");
      expect(prompts.shown).toEqual(["camera", "photos"]);
    });
  },
);

describe("a handle", () => {
  test("needs no provider", async () => {
    const { iris } = createGallery({ camera: "granted", photos: "limited" });

    await iris.start();

    const camera = renderHook(() => usePermission(iris.permission("camera")));

    const both = renderHook(() =>
      usePermissions(iris.group("camera", "photos")),
    );

    expect(camera.result.current).toEqual({ status: "granted" });
    expect(both.result.current).toEqual({ status: "granted" });
  });

  test("wins over the Iris of the tree", async () => {
    const near = createGallery({ camera: "blocked" });
    const other = createGallery({ camera: "granted" });

    await Promise.all([near.iris.start(), other.iris.start()]);

    const { result } = renderHook(
      () => usePermission(other.iris.permission("camera")),
      { wrapper: provide(near.iris) },
    );

    expect(result.current.status).toBe("granted");
  });

  test("another one is read at once, and the last one is left", async () => {
    const { iris, settings } = createGallery({
      camera: "granted",
      photos: "blocked",
    });

    await iris.start();

    const camera: PermissionHandle = iris.permission("camera");
    const seen: string[] = [];

    const { rerender, result } = renderHook(
      ({ handle }) => {
        const { status } = usePermission(handle);

        seen.push(status);

        return status;
      },
      { initialProps: { handle: camera } },
    );

    rerender({ handle: iris.permission("photos") });

    expect(result.current).toBe("blocked");
    expect(seen).toEqual(["granted", "blocked"]);

    await act(() => settings.change({ camera: "unavailable" }));

    expect(seen).toEqual(["granted", "blocked"]);
  });
});

describe("a selector", () => {
  test("renders only when the selection changes", async () => {
    const { iris, prompts } = createGallery();
    let renders = 0;

    await iris.start();

    const { result } = renderHook(
      () => {
        renders += 1;

        return usePermission("camera", ({ status }) => status === "granted");
      },
      { wrapper: provide(iris) },
    );

    const answer = iris.permission("camera").ensure();

    await act(async () => {});

    expect(iris.permission("camera").get().status).toBe("asking");
    expect(renders).toBe(1);

    await act(() => prompts.answer("allow"));
    await answer;

    expect(result.current).toBe(true);
    expect(renders).toBe(2);
  });

  test("may make a new object every time", async () => {
    const { iris, prompts } = createGallery();

    await iris.start();

    const { result } = renderHook(
      () => usePermission("camera", ({ status }) => ({ status })),
      { wrapper: provide(iris) },
    );

    const answer = iris.permission("camera").ensure();

    await act(() => prompts.answer("allow"));
    await answer;

    expect(result.current).toEqual({ status: "granted" });
  });

  test("written in the component, it keeps an equal selection when the parent renders again", async () => {
    const { iris } = createGallery();

    await iris.start();

    const effect = vi.fn();

    const { rerender } = renderHook(
      () => {
        const actions = usePermission(
          "camera",
          ({ status }) => [status === "askable"],
          { isEqual: (previous, next) => previous.join() === next.join() },
        );

        useEffect(() => {
          effect(actions);
        }, [actions]);
      },
      { wrapper: provide(iris) },
    );

    rerender();
    rerender();

    expect(effect).toHaveBeenCalledTimes(1);
  });

  test("keeps an equal selection when the state changes", async () => {
    const { iris, settings } = createGallery({ camera: "granted" });

    await iris.start();

    const seen = new Set<unknown>();
    let renders = 0;

    renderHook(
      () => {
        renders += 1;
        seen.add(
          usePermission("camera", ({ status }) => [status === "asking"], {
            isEqual: (previous, next) => previous.join() === next.join(),
          }),
        );
      },
      { wrapper: provide(iris) },
    );

    await act(() => settings.change({ camera: "blocked" }));

    expect(seen.size).toBe(1);
    expect(renders).toBe(1);
  });

  test.each<{ from: "camera" | "photos"; to: "camera" | "photos" }>([
    { from: "camera", to: "photos" },
    { from: "photos", to: "camera" },
  ])(
    "with a rule for what is equal, a button that was for the $from asks for the $to",
    async ({ from, to }) => {
      const { iris, prompts } = createGallery();

      const Screen = ({ kind }: { kind: "camera" | "photos" }) => {
        return <Button state={usePermission(kind, getWhole, BY_STATUS)} />;
      };

      await iris.start();

      const { rerender } = render(<Screen kind={from} />, {
        wrapper: provide(iris),
      });

      rerender(<Screen kind={to} />);
      await act(async () => {
        fireEvent.click(screen.getByText("Allow"));
      });

      expect(prompts.shown).toEqual([to]);

      await act(() => prompts.answer("allow"));

      expect(screen.getByText("granted")).toBeDefined();
    },
  );

  test("sees what the component knows now", async () => {
    const { iris } = createGallery();

    await iris.start();

    const { rerender, result } = renderHook(
      ({ name }) =>
        usePermission("camera", ({ status }) => `${name} is ${status}`),
      { initialProps: { name: "Ann" }, wrapper: provide(iris) },
    );

    rerender({ name: "Bob" });

    expect(result.current).toBe("Bob is askable");
  });
});

test("a component that is gone hears nothing, in strict mode too", async () => {
  const { iris } = createGallery();
  const camera = iris.permission("camera");
  let listeners = 0;

  const handle: PermissionHandle<"camera"> = {
    ...camera,
    subscribe: (notify) => {
      const stop = camera.subscribe(notify);

      listeners += 1;

      return () => {
        listeners -= 1;
        stop();
      };
    },
  };

  const { rerender, unmount } = renderHook(
    () => usePermission(handle, ({ status }) => status),
    { wrapper: StrictMode },
  );

  rerender();

  expect(listeners).toBe(1);

  unmount();

  expect(listeners).toBe(0);
});

test("the status of Iris goes from idle to ready", async () => {
  const { iris } = createGallery();

  const { result } = renderHook(() => useIrisStatus(), {
    wrapper: provide(iris),
  });

  expect(result.current).toEqual({ state: "idle" });

  await act(() => iris.start());

  expect(result.current).toEqual({ state: "ready" });
});

test("useIris gives the Iris of the tree", () => {
  const { iris } = createGallery();
  const { result } = renderHook(() => useIris(), { wrapper: provide(iris) });

  expect(result.current).toBe(iris);
});

describe("without a provider", () => {
  test.each<{ useIt: () => unknown; message: string }>([
    {
      useIt: () => usePermission("camera"),
      message:
        'usePermission("camera") was called outside an <IrisProvider>. Add the provider, or pass a handle.',
    },
    {
      useIt: () => usePermissions("camera", "photos"),
      message:
        'usePermissions("camera", "photos") was called outside an <IrisProvider>. Add the provider, or pass a handle.',
    },
    {
      useIt: () => useIris(),
      message:
        "useIris() was called outside an <IrisProvider>. Add the provider.",
    },
    {
      useIt: () => useIrisStatus(),
      message:
        "useIrisStatus() was called outside an <IrisProvider>. Add the provider.",
    },
  ])("$message", ({ useIt, message }) => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(useIt)).toThrow(message);
  });
});
