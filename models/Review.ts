// Member 3: one review per played booking
import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    ground: { type: mongoose.Schema.Types.ObjectId, ref: "Ground", required: true },
    player: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, unique: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 300, default: "" },
    reply: { type: String, trim: true, maxlength: 300, default: "" },
  },
  { timestamps: true },
);

export default mongoose.models.Review || mongoose.model("Review", reviewSchema);
