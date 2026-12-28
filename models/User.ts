// Member 1: accounts
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false means the hash is never returned unless we ask for it
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["player", "owner", "admin"], default: "player" },
    phone: { type: String, trim: true, maxlength: 20 },
    suspended: { type: Boolean, default: false },
    lateCancels: { type: Number, default: 0 },
    favourites: [{ type: mongoose.Schema.Types.ObjectId, ref: "Ground" }],
  },
  { timestamps: true },
);

export default mongoose.models.User || mongoose.model("User", userSchema);
