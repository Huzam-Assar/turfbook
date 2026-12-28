// Member 2: discount code for one ground
import mongoose from "mongoose";

const promoSchema = new mongoose.Schema(
  {
    ground: { type: mongoose.Schema.Types.ObjectId, ref: "Ground", required: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    percent: { type: Number, required: true, min: 5, max: 50 },
    expires: { type: String, required: true },
  },
  { timestamps: true },
);

export default mongoose.models.Promo || mongoose.model("Promo", promoSchema);
