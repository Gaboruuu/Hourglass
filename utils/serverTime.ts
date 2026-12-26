// Game server time. Everything is calculated in UTC, so the phone's timezone never changes a result.

export type RegionType = "europe" | "northAmerica" | "asia";

export interface RegionConfig {
  utcOffset: number;
  resetHour: number;
}

/** Game servers don't use daylight saving, so these never change during the year. */
export const REGION_CONFIGS: Record<RegionType, RegionConfig> = {
  europe: { utcOffset: 1, resetHour: 4 },
  northAmerica: { utcOffset: -5, resetHour: 4 },
  asia: { utcOffset: 8, resetHour: 4 },
};

export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;

/** "2026-12-25" as UTC midnight. NaN when the text doesn't start with a date. */
export function parseDay(date: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  return match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : NaN;
}

/** Turns a server day (its UTC midnight) and a server hour into a real moment. */
export const serverTime = (day: number, hour: number, region: RegionType) =>
  day + (hour - REGION_CONFIGS[region].utcOffset) * HOUR;

/** The moment of the daily reset on a server day. */
export const resetTime = (day: number, region: RegionType) =>
  serverTime(day, REGION_CONFIGS[region].resetHour, region);

/**
 * When an event starts or ends. API events have only a date ("2026-12-25"), which means the reset on
 * that day. Recurring events already have the exact moment.
 */
export const eventTime = (date: string, region: RegionType) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) ? resetTime(parseDay(date), region) : new Date(date).getTime();
