import EventsDataManager from "./EventsDataManager";
import { apiFetch } from "@/data/api";

jest.mock("@/data/api", () => ({ apiFetch: jest.fn(), WAKE_UP_TIMEOUT_MS: 60000 }));
jest.mock("@/data/permanentEvents/PermanentEventsManager", () => ({
  __esModule: true,
  default: { getSortedByExpiration: () => [], syncWithRegionContext: jest.fn() },
}));
jest.mock("@/data/NotificationManager", () => ({ NotificationService: {} }));
jest.mock("@/data/FilterManager", () => ({ FilterManager: {} }));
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
