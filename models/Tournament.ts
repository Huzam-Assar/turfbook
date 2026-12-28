// Member 1: knockout tournament at a ground
import mongoose from "mongoose";

const tournamentSchema = new mongoose.Schema(
  {
    organiser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    ground: { type: mongoose.Schema.Types.ObjectId, ref: "Ground", required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    date: { type: String, required: true },
    fee: { type: Number, default: 0 },
    maxTeams: { type: Number, required: true, min: 2, max: 16 },
    teams: [{ name: String, captain: { type: mongoose.Schema.Types.ObjectId, ref: "User" } }],
    matches: [{ round: Number, a: String, b: String, winner: String }],
    status: { type: String, enum: ["Open", "Running", "Finished"], default: "Open" },
    champion: String,
  },
  { timestamps: true },
);

export default mongoose.models.Tournament || mongoose.model("Tournament", tournamentSchema);
