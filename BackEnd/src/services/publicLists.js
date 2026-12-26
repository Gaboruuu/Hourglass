const Events = require("../models/event.model");
const Games = require("../models/games.model");
const { createListCache } = require("./listCache");

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * API writes clear the cache right away. The TTL is for changes made directly in the database
 * (e.g. from Workbench): those show up within a request or two after 5 minutes.
 */
const TTL_MS = 5 * 60 * 1000;

const events = createListCache({ name: "events", load: () => Events.findAll(), ttlMs: TTL_MS });
const games = createListCache({ name: "games", load: () => Games.findAll(), ttlMs: TTL_MS });

/**
 * Events that haven't ended, plus one extra day after expiry_date: each server region ends an event
 * at its own reset time, so no region loses one early. The clients work out the exact end.
 */
function onlyActive(rows, now = Date.now()) {
  const yesterday = new Date(now - DAY_MS).toISOString().slice(0, 10);
  return rows.filter((event) => !event.expiry_date || event.expiry_date >= yesterday);
}

function clearAll() {
  events.clear();
  games.clear();
}

/** Loads both lists at startup, so the first visitor doesn't wait for the database */
const warmUp = () => Promise.all([events.get(), games.get()]);

module.exports = { events, games, onlyActive, clearAll, warmUp };
