// Member 3: players waiting for a slot that is already taken
import mongoose from "mongoose";

const waitlistSchema = new mongoose.Schema(
  {
    ground: { type: mongoose.Schema.Types.ObjectId, ref: "Ground", required: true },
    player: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true },
    hour: { type: Number, required: true },
  },
  { timestamps: true },
);
// A player can join a queue only once
waitlistSchema.index({ ground: 1, date: 1, hour: 1, player: 1 }, { unique: true });

export default mongoose.models.Waitlist || mongoose.model("Waitlist", waitlistSchema);
