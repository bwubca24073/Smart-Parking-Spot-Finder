const Booking = require("../models/Booking");
const Parking = require("../models/Parking");

// ===========================
// CREATE BOOKING
// ===========================

const createBooking = async (req, res) => {
  try {
    const { parkingId } = req.body;

    const parking = await Parking.findById(parkingId);

    if (!parking) {
      return res.status(404).json({
        message: "Parking not found",
      });
    }

    if (parking.availableSlots <= 0) {
      return res.status(400).json({
        message: "No parking slots available",
      });
    }

    const booking = await Booking.create({
      user: req.user.id,
      parking: parkingId,
    });

    parking.availableSlots -= 1;
    await parking.save();

    res.status(201).json({
      success: true,
      booking,
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });
  }
};

// ===========================
// GET MY BOOKINGS
// ===========================

const getMyBookings = async (req, res) => {

  try {

    const bookings = await Booking.find({

      user: req.user.id,

      status: "Active",

    })
      .populate("parking")
      .sort({ createdAt: -1 });

    res.json(bookings);

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });

  }

};
// ===========================
// CANCEL BOOKING
// ===========================

const cancelBooking = async (req, res) => {

  try {

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    if (booking.status === "Cancelled") {
      return res.status(400).json({
        message: "Booking already cancelled",
      });
    }

    booking.status = "Cancelled";
    await booking.save();

    const parking = await Parking.findById(booking.parking);

    if (parking) {
      parking.availableSlots += 1;
      await parking.save();
    }

    res.json({
      success: true,
      message: "Booking Cancelled Successfully",
    });

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });

  }

};
module.exports = {
  createBooking,
  getMyBookings,
  cancelBooking,
};