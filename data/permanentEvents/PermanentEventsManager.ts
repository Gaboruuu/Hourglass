import { weeklyEvents } from "./weeklyEvents";
import { monthlyEvents } from "./monthlyEvents";
import { fixedDurationEvents } from "./fixedDurationEvents";
import { complexEvents } from "./complexEvents";
import { currentPeriod } from "./recurrence";
import { PermanentEvent, ProcessedEvent } from "../EventInteface";
import { RegionType } from "@/utils/serverTime";

const ALL_EVENTS = [
  ...weeklyEvents,
  ...monthlyEvents,
  ...fixedDurationEvents,
  ...complexEvents,
] as PermanentEvent[];

export class PermanentEventsManager {
  private processedEvents: ProcessedEvent[] = [];
  private region: RegionType = "europe";

  constructor() {
    this.updateExpirationDates();
  }

  /**
   * Sync with RegionContext settings
   */
  public syncWithRegionContext(regionContext: { region: RegionType }): void {
    this.setRegion(regionContext.region);
  }

  /**
   * Change the region and recalculate every date
   */
  public setRegion(region: RegionType): void {
    this.region = region;
    this.updateExpirationDates();
  }

  private updateExpirationDates(): void {
    const now = Date.now();
    this.processedEvents = ALL_EVENTS.map((event) => {
      const { start, end } = currentPeriod(event, this.region, now);
      const upcoming = start > now;
      return {
        ...event,
        event_type: "permanent",
        // While an event is closed, its card counts down to the next opening
        expiry_date: new Date(upcoming ? start : end).toISOString(),
        // Only events that close between periods show a status
        ...(event.reset_type === "complex" && { status: upcoming ? "upcoming" : "ongoing" }),
      };
    });
  }

  /**
   * Get events sorted by expiration date (soonest first).
   * The date of an upcoming event is its start.
   */
  public getSortedByExpiration(): ProcessedEvent[] {
    return [...this.processedEvents].sort(
      (a, b) => new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime(),
    );
  }

  /**
   * Move events whose date has passed to their next period
   * @returns whether anything changed
   */
  public refreshExpiredEvents(): boolean {
    const now = Date.now();
    if (!this.processedEvents.some((event) => new Date(event.expiry_date).getTime() <= now)) return false;
    this.updateExpirationDates();
    return true;
  }
}

// Create a singleton instance to be used throughout the app
const permanentEventsManager = new PermanentEventsManager();
export default permanentEventsManager;
