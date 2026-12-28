// Member 3: bookings
import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    ground: { type: mongoose.Schema.Types.ObjectId, ref: "Ground", required: true },
    player: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    hour: { type: Number, required: true, min: 0, max: 23 },
    price: { type: Number, required: true },
    status: {
      type: String,
      enum: ["Requested", "Confirmed", "Played", "Cancelled"],
      default: "Requested",
    },
    // Booking pass: the player shows this code at the ground
    code: String,
    seriesId: String, // shared by the bookings of one weekly repeat
    teamName: String,
    discount: { type: Number, default: 0 },
    promo: String,
    loyalty: { type: Boolean, default: false },
    lateCancel: { type: Boolean, default: false },
    // Splitting the cost
    shares: [{ name: String, amount: Number, paid: { type: Boolean, default: false } }],
    // Find players
    lookingFor: { type: Number, default: 0, min: 0, max: 20 },
    lookingNote: { type: String, default: "", maxlength: 200 },
    joiners: [{
      player: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      status: { type: String, enum: ["Requested", "Accepted", "Declined"], default: "Requested" },
    }],
    // true while the booking occupies its slot (false once cancelled)
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// Double-booking prevention: the database itself allows only ONE active booking
// per ground, date and hour, even if two requests arrive at the same moment.
bookingSchema.index(
  { ground: 1, date: 1, hour: 1 },
  { unique: true, partialFilterExpression: { active: true } },
);

export default mongoose.models.Booking || mongoose.model("Booking", bookingSchema);
