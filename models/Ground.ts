// Member 2: grounds
import mongoose from "mongoose";

const groundSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    area: { type: String, required: true, trim: true, maxlength: 80 },
    sport: { type: String, enum: ["Futsal", "Cricket", "Badminton"], required: true },
    pricePerHour: { type: Number, required: true, min: 100, max: 100000 },
    openHour: { type: Number, required: true, min: 0, max: 23 },
    closeHour: { type: Number, required: true, min: 1, max: 24 },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    amenities: { type: [String], default: [] },
    // Peak price applies from peakFrom onwards (0 means no peak price)
    peakPrice: { type: Number, default: 0, min: 0, max: 100000 },
    peakFrom: { type: Number, default: 17, min: 0, max: 23 },
    lat: { type: Number, min: -90, max: 90 },
    lng: { type: Number, min: -180, max: 180 },
    photos: { type: [String], default: [] },
    // Hours the owner has closed, for example for maintenance
    blocked: [{ date: String, hour: Number, reason: String }],
    approval: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Approved" },
    // "Deleting" a ground only hides it, so old bookings keep their details
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.models.Ground || mongoose.model("Ground", groundSchema);
