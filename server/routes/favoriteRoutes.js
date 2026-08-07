const express = require("express");

const router = express.Router();

const {
  addFavorite,
  getFavorites,
  removeFavorite,
} = require("../controllers/favoriteController");

const authMiddleware = require("../middleware/authMiddleware");

// ===========================
// ADD FAVORITE
// ===========================

router.post("/", authMiddleware, addFavorite);

// ===========================
// GET FAVORITES
// ===========================

router.get("/", authMiddleware, getFavorites);

// ===========================
// REMOVE FAVORITE
// ===========================

router.delete("/:id", authMiddleware, removeFavorite);

module.exports = router;