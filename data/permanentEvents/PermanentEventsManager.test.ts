import { PermanentEventsManager } from "./PermanentEventsManager";
import { RegionType } from "@/utils/serverTime";

const REGIONS: RegionType[] = ["europe", "northAmerica", "asia"];

function eventAt(id: string, region: RegionType, now: string) {
  jest.setSystemTime(new Date(now));
  const manager = new PermanentEventsManager();
  manager.setRegion(region);
  const event = manager.getSortedByExpiration().find((candidate) => candidate.event_id === id);
  if (!event) throw new Error(`No recurring event ${id}`);
  return { date: event.expiry_date.slice(0, 16) + "Z", status: event.status };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

// The examples from HG-78, and every other event on the same day
test.each([
  ["sa_gi", "2026-12-25T12:00Z", "2027-01-16T03:00Z"],
  ["it_gi", "2026-12-25T12:00Z", "2027-01-01T03:00Z"],
  ["sd_zzz", "2027-04-15T12:00Z", "2027-04-16T03:00Z"],
  ["er_hi3", "2027-01-05T23:00Z", "2027-01-11T03:00Z"],
  ["sd_zzz", "2026-12-25T12:00Z", "2027-01-08T03:00Z"],
  ["toa_wuwa", "2026-12-25T12:00Z", "2027-01-04T03:00Z"],
  ["ww_wuwa", "2026-12-25T12:00Z", "2027-01-18T03:00Z"],
  ["moc_hsr", "2026-12-25T12:00Z", "2027-02-01T03:00Z"],
  ["pf_hsr", "2026-12-25T12:00Z", "2027-01-18T03:00Z"],
  ["as_hsr", "2026-12-25T12:00Z", "2027-01-04T03:00Z"],
  ["aa_hsr", "2026-12-25T12:00Z", "2026-12-29T03:00Z"],
])("%s at %s ends at %s in Europe", (id, now, expected) => {
  expect(eventAt(id, "europe", now).date).toBe(expected);
});

test.each<[string, RegionType, string, string]>([
  ["er_hi3", "europe", "2026-12-28T03:00Z", "2027-01-04T03:00Z"],
  ["er_hi3", "northAmerica", "2026-12-28T09:00Z", "2027-01-04T09:00Z"],
  ["er_hi3", "asia", "2026-12-27T20:00Z", "2027-01-03T20:00Z"],
  ["it_gi", "europe", "2027-01-01T03:00Z", "2027-02-01T03:00Z"],
  ["it_gi", "northAmerica", "2027-01-01T09:00Z", "2027-02-01T09:00Z"],
  ["it_gi", "asia", "2026-12-31T20:00Z", "2027-01-31T20:00Z"],
  ["toa_wuwa", "europe", "2027-01-04T03:00Z", "2027-02-01T03:00Z"],
  ["toa_wuwa", "northAmerica", "2027-01-04T09:00Z", "2027-02-01T09:00Z"],
  ["toa_wuwa", "asia", "2027-01-03T20:00Z", "2027-01-31T20:00Z"],
])("%s in %s moves on exactly at the reset, %s", (id, region, reset, next) => {
  const before = new Date(new Date(reset).getTime() - 1).toISOString();
  expect(eventAt(id, region, before).date).toBe(reset);
  expect(eventAt(id, region, reset).date).toBe(next);
});

describe("Superstring Dimension", () => {
  test.each([
    ["Monday before it opens", "2026-12-28T13:59Z", "2026-12-28T14:00Z", "upcoming"],
    ["Tuesday, open", "2026-12-29T12:00Z", "2026-12-30T21:00Z", "ongoing"],
    ["Wednesday, the moment it closes", "2026-12-30T21:00Z", "2027-01-01T14:00Z", "upcoming"],
    ["Sunday, open since Friday", "2026-12-27T12:00Z", "2026-12-27T21:00Z", "ongoing"],
  ])("%s", (_, now, date, status) => {
    expect(eventAt("hi3_abyss", "europe", now)).toEqual({ date, status });
  });

  test("uses the server's hours in other regions", () => {
    expect(eventAt("hi3_abyss", "northAmerica", "2026-12-26T12:00Z").date).toBe("2026-12-28T03:00Z");
    expect(eventAt("hi3_abyss", "asia", "2026-12-26T12:00Z").date).toBe("2026-12-27T14:00Z");
  });
});

test("refreshExpiredEvents changes something only after a date has passed", () => {
  for (const region of REGIONS) {
    jest.setSystemTime(new Date("2026-12-25T12:00Z"));
    const manager = new PermanentEventsManager();
    manager.setRegion(region);
    expect(manager.refreshExpiredEvents()).toBe(false);

    jest.setSystemTime(new Date("2027-01-10T12:00Z"));
    expect(manager.refreshExpiredEvents()).toBe(true);
    const dates = manager.getSortedByExpiration().map((event) => new Date(event.expiry_date).getTime());
    expect(Math.min(...dates)).toBeGreaterThan(Date.now());
    expect(manager.refreshExpiredEvents()).toBe(false);
  }
});
