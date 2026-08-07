const Parking = require("../models/Parking");

// ===========================
// GET ALL PARKING
// ===========================

const getAllParking = async (req, res) => {

  try {

    const parking = await Parking.find();

    res.json(parking);

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });

  }

};

// ===========================
// GET PARKING BY ID
// ===========================

const getParkingById = async (req, res) => {

  try {

    const parking = await Parking.findById(req.params.id);

    if (!parking) {

      return res.status(404).json({
        message: "Parking Not Found",
      });

    }

    res.json(parking);

  }

  catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });

  }

};


// ===========================
// ADD PARKING
// ===========================

const addParking = async (req, res) => {

  try {

    const parking = await Parking.create(req.body);

    res.status(201).json(parking);

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });

  }

};
// ===========================
// DELETE PARKING
// ===========================

const deleteParking = async (req, res) => {

  try {

    const parking = await Parking.findById(req.params.id);

    if (!parking) {

      return res.status(404).json({
        message: "Parking Not Found",
      });

    }

    await parking.deleteOne();

    res.json({
      success: true,
      message: "Parking Deleted Successfully",
    });

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });

  }

};
// ===========================
// UPDATE PARKING
// ===========================

const updateParking = async (req, res) => {

  try {

    const parking = await Parking.findById(req.params.id);

    if (!parking) {

      return res.status(404).json({
        message: "Parking Not Found",
      });

    }

    const updatedParking = await Parking.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
      }
    );

    res.json(updatedParking);

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });

  }

};
module.exports = {
  getAllParking,
  getParkingById,
  addParking,
  deleteParking,
  updateParking,
};