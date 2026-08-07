const Booking = require("../models/Booking");
const Parking = require("../models/Parking");
const Favorite = require("../models/Favorite");
const User = require("../models/User");

const getDashboard = async (req, res) => {

  try {

    // ==========================
    // Total Counts
    // ==========================

    const totalParking = await Parking.countDocuments();

    const totalBookings = await Booking.countDocuments();

    const totalUsers = await User.countDocuments();

    const totalFavorites = await Favorite.countDocuments();

    // ==========================
    // Available Slots
    // ==========================

    const slotData = await Parking.aggregate([
      {
        $group: {
          _id: null,
          total: {
            $sum: "$availableSlots",
          },
        },
      },
    ]);

    // ==========================
    // Revenue
    // ==========================

    const revenueData = await Parking.aggregate([
      {
        $group: {
          _id: null,
          revenue: {
            $sum: "$price",
          },
        },
      },
    ]);

    // ==========================
    // Latest Booking
    // ==========================

    const latestBooking = await Booking.findOne({
      user: req.user.id,
    })
      .populate("parking")
      .sort({ createdAt: -1 });

    // ==========================
    // Response
    // ==========================

    res.json({

      totalParking,

      totalBookings,

      totalUsers,

      totalFavorites,

      totalAvailableSlots:
        slotData[0]?.total || 0,

      totalRevenue:
        revenueData[0]?.revenue || 0,

      latestBooking,

    });

  }

  catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Server Error",
    });

  }

};

module.exports = {
  getDashboard,
};