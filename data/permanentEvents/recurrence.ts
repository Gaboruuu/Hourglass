import { PermanentEvent } from "@/data/EventInteface";
import { DAY, HOUR, parseDay, REGION_CONFIGS, RegionType, resetTime, serverTime } from "@/utils/serverTime";

export interface Period {
  start: number;
  end: number;
}

/**
 * The period running now, or the next one if nothing is running. A period is over at its exact end.
 * Same logic as src/domain/recurrence.ts in Hourglass-Web.
 */
export function currentPeriod(event: PermanentEvent, region: RegionType, now: number): Period {
  const { utcOffset, resetHour } = REGION_CONFIGS[region];
  const serverNow = now + utcOffset * HOUR;
  // The game's day starts at the reset, not at midnight
  const gameDay = Math.floor((serverNow - resetHour * HOUR) / DAY) * DAY;

  switch (event.reset_type) {
    case "daily":
      return { start: resetTime(gameDay, region), end: resetTime(gameDay + DAY, region) };
    case "weekly": {
      const start = gameDay - daysSince(event.reset_day ?? 1, gameDay) * DAY;
      return { start: resetTime(start, region), end: resetTime(start + 7 * DAY, region) };
    }
    case "monthly": {
      // reset_day must exist in every month, so 1 to 28
      const resetDay = event.reset_day ?? 1;
      const date = new Date(gameDay);
      const year = date.getUTCFullYear();
      const month = date.getUTCMonth() - (date.getUTCDate() < resetDay ? 1 : 0);
      return {
        start: resetTime(Date.UTC(year, month, resetDay), region),
        end: resetTime(Date.UTC(year, month + 1, resetDay), region),
      };
    }
    case "fixed": {
      const first = parseDay(event.start_date ?? "");
      if (Number.isNaN(first) || !event.duration_days) {
        throw new Error(`${event.event_id} needs a start_date and duration_days`);
      }
      const length = event.duration_days * DAY;
      const start = first + Math.max(0, Math.floor((gameDay - first) / length)) * length;
      return { start: resetTime(start, region), end: resetTime(start + length, region) };
    }
    case "complex": {
      const { start_days = [], end_days = [], start_time = "00:00", end_time = "23:59" } = event;
      const today = Math.floor(serverNow / DAY) * DAY;
      const sunday = today - daysSince(0, today) * DAY;
      // Last week too, because a window can cross into this week
      const periods = [-7, 0, 7].flatMap((week) =>
        start_days.map((startDay, index) => {
          const day = sunday + (week + startDay) * DAY;
          const length = (end_days[index] - startDay + 7) % 7;
          return {
            start: serverTime(day, parseHour(start_time), region),
            end: serverTime(day + length * DAY, parseHour(end_time), region),
          };
        }),
      );
      const next = periods.filter((period) => period.end > now).sort((a, b) => a.start - b.start)[0];
      if (!next) throw new Error(`${event.event_id} needs start_days and end_days`);
      return next;
    }
  }
}

/** Days from the last `weekday` (0 = Sunday) to `day` (a UTC midnight). 0 when it is that weekday. */
const daysSince = (weekday: number, day: number) => (new Date(day).getUTCDay() - weekday + 7) % 7;

/** "15:30" as 15.5 */
const parseHour = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours + minutes / 60;
};
