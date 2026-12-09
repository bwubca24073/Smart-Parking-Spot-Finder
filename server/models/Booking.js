const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
<<<<<<< HEAD
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    parking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Parking",
      required: true,
    },

    bookingTime: {
      type: Date,
      default: Date.now,
    },

    status: {
      type: String,
      enum: ["Active", "Completed", "Cancelled"],
      default: "Active",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Booking", bookingSchema);
=======
    code: { type: String, required: true, unique: true }, // shown as QR / typed at the gate
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    parking: { type: mongoose.Schema.Types.ObjectId, ref: "Parking", required: true },
    slotNumber: { type: Number, required: true },

    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },

    vehicleNumber: { type: String, required: true },
    vehicleType: { type: String, enum: ["bike", "car", "suv"], default: "car" },

    pricing: {
      baseRate: Number,
      vehicleMultiplier: Number,
      demandMultiplier: Number,
    },
    totalPrice: { type: Number, required: true },
    overstayFee: { type: Number, default: 0 },
    refundAmount: { type: Number, default: 0 },

    paymentMethod: { type: String, enum: ["upi", "card", "pay_at_venue"], default: "upi" },
    paymentStatus: {
      type: String,
      enum: ["paid", "pending", "refunded", "partially_refunded"],
      default: "paid",
    },
    paymentProvider: { type: String, enum: ["razorpay", null], default: null },
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },

    status: {
      type: String,
      enum: ["Confirmed", "CheckedIn", "Completed", "Cancelled", "NoShow"],
      default: "Confirmed",
    },
    checkInAt: Date,
    checkOutAt: Date,
    cancelledAt: Date,
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, startTime: -1 });
bookingSchema.index({ parking: 1, startTime: 1 });
bookingSchema.index({ status: 1, endTime: 1 });
bookingSchema.index({ vehicleNumber: 1, status: 1 });

module.exports = mongoose.model("Booking", bookingSchema);
>>>>>>> afafc7c (Update Smart Parking Spot Finder project)
