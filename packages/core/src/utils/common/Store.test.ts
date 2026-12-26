import { Store } from "src/utils/common/Store";
import { expect, test } from "vitest";

test("whoever listens hears of a new value", () => {
  const store = new Store("old");
  const heard: string[] = [];

  store.subscribe(() => heard.push(store.get()));
  store.set("new");

  expect(heard).toEqual(["new"]);
});

test("a value that a listener has replaced is not told twice", () => {
  const store = new Store("old");
  const heard: string[] = [];

  store.subscribe(() => {
    if (store.get() === "new") {
      store.set("newer");
    }
  });
  store.subscribe(() => heard.push(store.get()));
  store.set("new");

  expect(heard).toEqual(["newer"]);
});

test("whoever leaves while the others are told hears nothing", () => {
  const store = new Store("old");
  const heard: string[] = [];
  const stops: (() => void)[] = [];

  store.subscribe(() => {
    for (const stop of stops) {
      stop();
    }
  });
  stops.push(store.subscribe(() => heard.push(store.get())));
  store.set("new");

  expect(heard).toEqual([]);
});

test("the same function can listen twice, and leaves one at a time", () => {
  const store = new Store("old");
  let count = 0;

  const listen = () => {
    count += 1;
  };

  const stop = store.subscribe(listen);

  store.subscribe(listen);
  store.set("new");

  expect(count).toBe(2);

  stop();
  store.set("newer");

  expect(count).toBe(3);
});
