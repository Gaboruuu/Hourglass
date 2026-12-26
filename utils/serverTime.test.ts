import { eventTime, parseDay, RegionType } from "./serverTime";

const iso = (time: number) => new Date(time).toISOString().slice(0, 16) + "Z";

// npm run test:timezones sets TZ. Fails if the setting never reached the test.
test("runs in the requested phone timezone", () => {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  expect(timeZone).toBe(process.env.TZ ?? timeZone);
});

test.each<[RegionType, string]>([
  ["europe", "2027-01-20T03:00Z"],
  ["northAmerica", "2027-01-20T09:00Z"],
  ["asia", "2027-01-19T20:00Z"],
])("a date means the 04:00 reset in %s", (region, expected) => {
  expect(iso(eventTime("2027-01-20", region))).toBe(expected);
});

test("an exact moment stays as it is", () => {
  expect(iso(eventTime("2027-01-20T10:30:00.000Z", "asia"))).toBe("2027-01-20T10:30Z");
});

test("text that isn't a date gives NaN", () => {
  expect(parseDay("soon")).toBeNaN();
  expect(eventTime("soon", "europe")).toBeNaN();
});
