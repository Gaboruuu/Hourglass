import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RegionProvider, useRegionContext } from "./RegionContext";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("@/utils/logger", () => ({ logger: { error: jest.fn() } }));

/** Opens the app: every region its screens saw, and the context they have now */
async function open() {
  const seen: string[] = [];
  let context!: ReturnType<typeof useRegionContext>;
  function Screen() {
    context = useRegionContext();
    seen.push(context.region);
    return null;
  }
  let app!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    app = TestRenderer.create(<RegionProvider><Screen /></RegionProvider>);
  });
  return { seen, get context() { return context; }, close: () => act(() => app.unmount()) };
}

beforeEach(() => AsyncStorage.clear());

test("starts with Europe when nothing is saved", async () => {
  expect((await open()).seen).toEqual(["europe"]);
});

test("remembers the region, and never shows another one first", async () => {
  const first = await open();
  await act(async () => first.context.setRegion("asia"));
  expect(first.context.region).toBe("asia");
  first.close();
  expect((await open()).seen).toEqual(["asia"]);
});

test("falls back to Europe when the saved value is unknown or can't be read", async () => {
  await AsyncStorage.setItem("app-region", "moon");
  expect((await open()).seen).toEqual(["europe"]);
  (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error("broken"));
  expect((await open()).seen).toEqual(["europe"]);
});

test.each([
  ["europe", "2027-01-20T03:00:00.000Z"],
  ["northAmerica", "2027-01-20T09:00:00.000Z"],
  ["asia", "2027-01-19T20:00:00.000Z"],
] as const)("getResetTimeForDate gives the reset in %s", async (region, expected) => {
  const app = await open();
  await act(async () => app.context.setRegion(region));
  expect(app.context.getResetTimeForDate("2027-01-20").toISOString()).toBe(expected);
});
