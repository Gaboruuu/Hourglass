const express = require("express");
const Games = require("../models/games.model");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { asyncHandler, HttpError } = require("../middleware/errorHandler");
const { allowCaching } = require("../middleware/publicCache");
const publicLists = require("../services/publicLists");
const { createGameSchema } = require("../schemas/game.schema");

const router = express.Router();

// Get all games
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const games = await publicLists.games.get();
    allowCaching(res).status(200).json(games);
  }),
);

// Get a single game by ID
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const game = await Games.findById(req.params.id);
    if (!game) throw new HttpError(404, "Game not found");
    allowCaching(res).status(200).json(game);
  }),
);

// Add a game (admin only, used by the app's Add Game screen)
router.post(
  "/",
  authorize("admin"),
  validate(createGameSchema),
  asyncHandler(async (req, res) => {
    const { game_name } = req.body;
    if (await Games.findByName(game_name)) {
      throw new HttpError(409, "This game already exists");
    }
    const gameId = await Games.create(game_name);
    publicLists.clearAll(); // events carry the game name too
    res.status(201).json({ message: "Game created", game_id: gameId });
  }),
);

module.exports = router;
