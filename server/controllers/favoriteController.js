const Favorite = require("../models/Favorite");

// ===========================
// ADD FAVORITE
// ===========================

const addFavorite = async (req, res) => {

  try {

    const { parkingId } = req.body;

    const alreadyExists = await Favorite.findOne({
      user: req.user.id,
      parking: parkingId,
    });

    if (alreadyExists) {
      return res.status(400).json({
        message: "Already in favorites",
      });
    }

    const favorite = await Favorite.create({
      user: req.user.id,
      parking: parkingId,
    });

    res.status(201).json({
      success: true,
      favorite,
    });

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });

  }

};

// ===========================
// GET MY FAVORITES
// ===========================

const getFavorites = async (req, res) => {

  try {

    const favorites = await Favorite.find({
      user: req.user.id,
    }).populate("parking");

    res.json(favorites);

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });

  }

};

// ===========================
// REMOVE FAVORITE
// ===========================

const removeFavorite = async (req, res) => {

  try {

    await Favorite.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Favorite Removed",
    });

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });

  }

};

module.exports = {
  addFavorite,
  getFavorites,
  removeFavorite,
};