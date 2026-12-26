// Public reads: ?active=true, Cache-Control and the in-memory lists.
const request = require("supertest");
const { SYNC_KEY, USERS, setTestEnv, signToken } = require("./helpers");

jest.mock("../src/models/user.model", () => ({ BCRYPT_COST: 4, findById: jest.fn(), findByUsername: jest.fn() }));
jest.mock("../src/models/event.model", () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  postEvent: jest.fn(),
  updateEvent: jest.fn(),
  deleteEvent: jest.fn(),
}));
jest.mock("../src/models/games.model", () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  findByName: jest.fn(),
  create: jest.fn(),
}));

const User = require("../src/models/user.model");
const Events = require("../src/models/event.model");
const Games = require("../src/models/games.model");
const { createApp } = require("../src/app");
const { createListCache } = require("../src/services/listCache");
const { onlyActive } = require("../src/services/publicLists");

const SYNC = { "x-api-key": SYNC_KEY };
const ADMIN = { Authorization: `Bearer ${signToken(1)}` };
const CACHED = "public, max-age=60";

const daysFromNow = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const ended = { event_id: 1, event_name: "Ended", start_date: "2025-01-01", expiry_date: "2025-01-20" };
const running = { event_id: 2, event_name: "Running", start_date: "2026-01-01", expiry_date: daysFromNow(5) };
const newEvent = { game_id: 1, event_name: "New", start_date: "2026-10-01", expiry_date: "2026-10-20", event_type: "side" };

let app;

beforeEach(() => {
  jest.resetAllMocks();
  setTestEnv();
  app = createApp();
  User.findById.mockImplementation(async (id) => USERS[id]);
  Events.findAll.mockResolvedValue([ended, running]);
  Events.findById.mockResolvedValue(running);
  Events.updateEvent.mockResolvedValue(true);
  Events.deleteEvent.mockResolvedValue(true);
  Games.findAll.mockResolvedValue([{ game_id: 1, game_name: "A" }]);
  Games.findById.mockResolvedValue({ game_id: 1, game_name: "A" });
  Games.create.mockResolvedValue(9);
});

const ids = (res) => res.body.map((event) => event.event_id);

describe("?active=true", () => {
  test("returns only events that haven't ended", async () => {
    expect(ids(await request(app).get("/api/events?active=true"))).toEqual([2]);
  });

  test("without it, or with another value, the whole list comes back as before", async () => {
    expect(ids(await request(app).get("/api/events"))).toEqual([1, 2]);
    expect(ids(await request(app).get("/api/events?active=false"))).toEqual([1, 2]);
  });

  test("an event stays one extra day after its expiry date", () => {
    const now = Date.parse("2026-12-26T23:59:00Z");
    const rows = ["2026-12-24", "2026-12-25", "2026-12-26", "2027-01-05"].map((expiry_date) => ({ expiry_date }));
    expect(onlyActive(rows, now).map((row) => row.expiry_date)).toEqual(["2026-12-25", "2026-12-26", "2027-01-05"]);
  });
});

describe("Cache-Control", () => {
  test.each(["/api/events", "/api/events?active=true", "/api/events/id/2", "/api/games", "/api/games/1"])("%s can be cached", async (path) => {
    const res = await request(app).get(path);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe(CACHED);
  });

  test("errors and private answers can't", async () => {
    Events.findById.mockResolvedValue(null);
    const missing = await request(app).get("/api/events/id/999");
    expect(missing.status).toBe(404);
    expect(missing.headers["cache-control"]).toBeUndefined();
    const me = await request(app).get("/api/auth/me").set(ADMIN);
    expect(me.status).toBe(200);
    expect(me.headers["cache-control"]).toBeUndefined();
  });
});

describe("lists in memory", () => {
  test("repeated reads query the database once", async () => {
    await request(app).get("/api/events");
    await request(app).get("/api/events?active=true");
    expect((await request(app).get("/api/events/id/1")).body).toEqual(ended);
    await request(app).get("/api/games");
    await request(app).get("/api/games");
    expect(Events.findAll).toHaveBeenCalledTimes(1);
    expect(Events.findById).not.toHaveBeenCalled();
    expect(Games.findAll).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["POST event", () => request(app).post("/api/events").set(SYNC).send(newEvent), 201],
    ["PUT event", () => request(app).put("/api/events/2").set(SYNC).send({ event_name: "Renamed" }), 200],
    ["DELETE event", () => request(app).delete("/api/events/2").set(ADMIN), 200],
    ["POST game", () => request(app).post("/api/games").set(ADMIN).send({ game_name: "New game" }), 201],
  ])("%s: the next read has the change", async (name, write, status) => {
    await request(app).get("/api/events");
    Events.findAll.mockResolvedValue([running]);
    expect((await write()).status).toBe(status);
    expect(ids(await request(app).get("/api/events"))).toEqual([2]);
  });
});

describe("createListCache", () => {
  let time;
  let load;
  let cache;
  const settle = () => new Promise(setImmediate);

  beforeEach(() => {
    time = 0;
    load = jest.fn();
    cache = createListCache({ name: "test", load, ttlMs: 1000, now: () => time });
  });

  test("an old copy is served at once and refreshed in the background", async () => {
    load.mockResolvedValueOnce(["old"]).mockResolvedValueOnce(["new"]);
    await cache.get();
    time = 1000;
    expect(await cache.get()).toEqual(["old"]);
    await settle();
    expect(await cache.get()).toEqual(["new"]);
    expect(load).toHaveBeenCalledTimes(2);
  });

  test("a failed refresh keeps the old copy and tries again", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    load.mockResolvedValueOnce(["old"]).mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce(["new"]);
    await cache.get();
    time = 1000;
    expect(await cache.get()).toEqual(["old"]);
    await settle();
    expect(await cache.get()).toEqual(["old"]);
    await settle();
    expect(await cache.get()).toEqual(["new"]);
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });

  test("a failed first load fails, and isn't remembered", async () => {
    load.mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce(["ok"]);
    await expect(cache.get()).rejects.toThrow("down");
    expect(await cache.get()).toEqual(["ok"]);
  });

  test("simultaneous reads share one load", async () => {
    load.mockResolvedValue(["a"]);
    await Promise.all([cache.get(), cache.get(), cache.get()]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  test("a load that started before a write isn't kept", async () => {
    let finishOld;
    load.mockReturnValueOnce(new Promise((resolve) => (finishOld = resolve))).mockResolvedValueOnce(["after"]);
    const before = cache.get();
    cache.clear();
    expect(await cache.get()).toEqual(["after"]);
    finishOld(["before"]);
    await before;
    expect(await cache.get()).toEqual(["after"]);
  });
});
