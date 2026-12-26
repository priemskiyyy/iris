import { createMockAdapter } from "src/mock/createMockAdapter";
import type { IrisErrorCode } from "src/types/IrisErrorCode";
import type { PermissionSchema } from "src/types/PermissionSchema";
import { Iris } from "src/utils/Iris";
import { openCamera } from "src/utils/Iris.fixture";
import { IrisError } from "src/utils/IrisError";
import { permission } from "src/utils/permission";
import { expect, test, vi } from "vitest";

const camera = permission({ reason: "Scan tickets" });

/** Whatever the compiler would have refused. */
const createLoose = (permissions: PermissionSchema) => {
  const { adapter } = createMockAdapter({ permissions: { camera: "askable" } });

  return new Iris({ permissions, adapter });
};

const misuses: Record<string, () => unknown> = {
  "a reason that says nothing": () => permission({ reason: " " }),
  "a permission without a source": () =>
    createLoose({ contacts: permission({ reason: "Find friends" }) }),
  "a permission that nobody declared": () =>
    createLoose({ camera }).permission("contacts"),
};

test.each(Object.entries(misuses))("%s is misuse", (_, misuse) => {
  expect(misuse).toThrow(
    expect.objectContaining({
      name: "IrisError",
      code: "INVALID_CONFIGURATION" satisfies IrisErrorCode,
    }),
  );
});

test("a platform that says nothing has a code of its own", async () => {
  const iris = openCamera({
    read: async () => {
      throw new Error("The SDK is on fire.");
    },
  });

  await iris.start();

  const error = await iris
    .permission("camera")
    .ensure()
    .catch((reason: unknown) => reason);

  expect(error).toBeInstanceOf(IrisError);
  expect(error).toBeInstanceOf(Error);
  expect(error).toHaveProperty("code", "NO_ANSWER" satisfies IrisErrorCode);
  // The SDK often says what to do, such as a name that the manifest lacks.
  expect(error).toHaveProperty("cause", new Error("The SDK is on fire."));
});

test("what the SDK threw comes as it was thrown", async () => {
  const cause = new Error("The camera is on fire.");

  const iris = openCamera({
    ask: async () => {
      throw cause;
    },
  });

  await iris.start();

  await expect(iris.permission("camera").ensure()).rejects.toBe(cause);
});

test("only an error that something caused has a cause", async () => {
  const error = new IrisError({ code: "NO_ANSWER", message: "Silence." });

  expect("cause" in error).toBe(false);
});

test("the cause belongs to the one that did not answer", async () => {
  const { adapter } = createMockAdapter({
    permissions: { camera: "askable", microphone: "granted" },
  });

  const { camera: source, microphone } = adapter.sources;
  let isCameraBroken = false;

  const iris = new Iris({
    permissions: {
      camera,
      microphone: permission({ reason: "Let the others hear you" }),
    },
    adapter: {
      ...adapter,
      sources: {
        camera: {
          ...source,
          read: async () => {
            if (isCameraBroken) {
              throw new Error("The camera was on fire.");
            }

            return source.read();
          },
        },
        microphone: {
          ...microphone,
          read: async () => {
            throw new Error("The microphone is on fire.");
          },
        },
      },
    },
  });

  await iris.start();
  isCameraBroken = true;
  await iris.refresh();

  // Asking looks closer than reading does, so the camera is not read again.
  expect(iris.permission("camera").get().status).toBe("askable");

  await expect(
    iris.group("camera", "microphone").ensure(),
  ).rejects.toHaveProperty("cause", new Error("The microphone is on fire."));
});

test("the cause is the error of now, and not one from before", async () => {
  const { adapter } = createMockAdapter({
    permissions: { camera: "granted", microphone: "granted" },
  });

  const { camera: source, microphone } = adapter.sources;
  let isCameraBroken = true;

  const iris = new Iris({
    permissions: {
      camera,
      microphone: permission({ reason: "Let the others hear you" }),
    },
    adapter: {
      ...adapter,
      sources: {
        camera: {
          ...source,
          read: async () => {
            if (isCameraBroken) {
              throw new Error("The camera was on fire.");
            }

            return source.read();
          },
        },
        microphone: {
          ...microphone,
          read: async () => {
            throw new Error("The microphone is on fire.");
          },
        },
      },
    },
  });

  await iris.start();
  isCameraBroken = false;

  await expect(iris.group("camera", "microphone").ensure()).rejects.toThrow(
    expect.objectContaining({
      code: "NO_ANSWER" satisfies IrisErrorCode,
      cause: new Error("The microphone is on fire."),
    }),
  );
});

test("a read that begins later does not take the cause away", async () => {
  const { adapter, app } = createMockAdapter({
    permissions: { camera: "granted", microphone: "granted" },
  });

  const { camera: source, microphone } = adapter.sources;
  const cause = new Error("The camera is on fire.");

  let answerSlowly = () => {};

  const iris = new Iris({
    permissions: {
      camera,
      microphone: permission({ reason: "Let the others hear you" }),
    },
    adapter: {
      ...adapter,
      sources: {
        camera: {
          ...source,
          read: vi
            .fn(source.read)
            .mockResolvedValueOnce({ status: "granted" })
            .mockRejectedValueOnce(cause)
            .mockReturnValueOnce(new Promise(() => {})),
        },
        microphone: {
          ...microphone,
          read: vi
            .fn(microphone.read)
            .mockResolvedValueOnce({ status: "granted" })
            .mockReturnValueOnce(
              new Promise((resolve) => {
                answerSlowly = () => {
                  resolve({ status: "granted" });
                };
              }),
            ),
        },
      },
    },
  });

  await iris.start();

  const failure = iris
    .group("camera", "microphone")
    .ensure()
    .catch((error: unknown) => error);

  await vi.waitFor(() => {
    expect(iris.diagnostics.get()).toContainEqual(
      expect.objectContaining({ kind: "camera", because: "read failed" }),
    );
  });

  // The camera is read again, and that read never answers.
  await app.resume();
  answerSlowly();

  expect(await failure).toHaveProperty("cause", cause);
});
