import EventsDataManager from "./EventsDataManager";
import { apiFetch } from "@/data/api";
import { NotificationService } from "@/data/NotificationManager";
import permanentEventsManager from "@/data/permanentEvents/PermanentEventsManager";

jest.mock("@/data/api", () => ({ apiFetch: jest.fn(), WAKE_UP_TIMEOUT_MS: 60000 }));
jest.mock("@/data/permanentEvents/PermanentEventsManager", () => ({
  __esModule: true,
  default: { getSortedByExpiration: jest.fn(() => []), refreshExpiredEvents: jest.fn(() => false), setRegion: jest.fn() },
}));
jest.mock("@/data/NotificationManager", () => ({
  NotificationService: { cancelAllEventNotifications: jest.fn(), scheduleNotificationsForEvents: jest.fn() },
}));
jest.mock("@/data/FilterManager", () => ({
  FilterManager: {
    loadNotificationPreferences: jest.fn(async () => ({ enabled: true })),
    filterEventsByUserGames: jest.fn(async (events) => events),
  },
}));
jest.mock("@/utils/logger", () => ({
  logger: { info: jest.fn(), success: jest.fn(), error: jest.fn(), warn: jest.fn() },
}));

const mockedFetch = apiFetch as jest.Mock;
const event = { event_id: 1, event_name: "Running", game_name: "Genshin Impact", expiry_date: "2999-01-01" };

describe("EventsDataManager.refreshApiEvents", () => {
  test("asks only for active events, without a login and with time for the server to wake up", async () => {
    mockedFetch.mockResolvedValueOnce([event]);
    await EventsDataManager.refreshApiEvents();
    expect(mockedFetch).toHaveBeenCalledWith("/events?active=true", { auth: false, timeoutMs: 60000 });
    expect(EventsDataManager.getApiEvents()).toEqual([event]);
  });

  test.each([
    ["an error or timeout", () => mockedFetch.mockRejectedValueOnce(new Error("Request failed (500)"))],
    ["an answer that isn't a list", () => mockedFetch.mockResolvedValueOnce({ message: "hi" })],
  ])("keeps the loaded events after %s", async (_, fail) => {
    mockedFetch.mockResolvedValueOnce([event]);
    await EventsDataManager.refreshApiEvents();
    fail();
    await EventsDataManager.refreshApiEvents();
    expect(EventsDataManager.getApiEvents()).toEqual([event]);
  });
});

describe("EventsDataManager.updateEndedEvents", () => {
  const manager = permanentEventsManager as jest.Mocked<typeof permanentEventsManager>;
  const listener = jest.fn();
  let unsubscribe: () => void;

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2027-01-20T02:59Z"));
    mockedFetch.mockResolvedValueOnce([{ ...event, expiry_date: "2027-01-20" }, { ...event, event_id: 2 }]);
    await EventsDataManager.refreshApiEvents();
    listener.mockClear();
    unsubscribe = EventsDataManager.subscribe(listener);
  });
  afterEach(() => {
    unsubscribe();
    jest.useRealTimers();
  });

  test("does nothing before a reset", async () => {
    await EventsDataManager.updateEndedEvents();
    expect(EventsDataManager.getApiEvents()).toHaveLength(2);
    expect(listener).not.toHaveBeenCalled();
  });

  test("removes an event at its reset, without a new download", async () => {
    jest.setSystemTime(new Date("2027-01-20T03:00Z"));
    await EventsDataManager.updateEndedEvents();
    expect(EventsDataManager.getApiEvents().map((e) => e.event_id)).toEqual([2]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test("shows the next period of a recurring event", async () => {
    const next = { event_id: "sa_gi", expiry_date: "2027-02-16T03:00:00.000Z" };
    manager.refreshExpiredEvents.mockReturnValueOnce(true);
    manager.getSortedByExpiration.mockReturnValueOnce([next as any]);
    await EventsDataManager.updateEndedEvents();
    expect(EventsDataManager.getPermanentEvents()).toEqual([next]);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

// Last, because the manager can be initialized only once
test("the saved region is used from the first filter, and changed only once per change (HG-22)", async () => {
  jest.useFakeTimers();
  // This event has ended in Asia, but not in Europe
  jest.setSystemTime(new Date("2027-01-19T21:00Z"));
  mockedFetch.mockResolvedValueOnce([{ ...event, expiry_date: "2027-01-20" }]);
  const setRegion = permanentEventsManager.setRegion as jest.Mock;
  const schedule = NotificationService.scheduleNotificationsForEvents as jest.Mock;

  await EventsDataManager.initialize("asia");
  await EventsDataManager.setRegion("asia"); // what EventsContext does on its first render
  expect(EventsDataManager.getApiEvents()).toEqual([]);
  expect(setRegion.mock.calls).toEqual([["asia"]]);
  expect(schedule.mock.calls).toEqual([[[], "asia"]]);

  await EventsDataManager.setRegion("europe");
  expect(EventsDataManager.getApiEvents()).toHaveLength(1);
  expect(schedule).toHaveBeenCalledTimes(2);
  expect(schedule).toHaveBeenLastCalledWith([expect.objectContaining({ expiry_date: "2027-01-20" })], "europe");

  EventsDataManager.stopRefreshInterval();
  jest.useRealTimers();
});
