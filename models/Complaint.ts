// Member 1: Open -> In review -> Resolved
import mongoose from "mongoose";

const complaintSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    subject: { type: String, required: true, maxlength: 80 },
    message: { type: String, required: true, maxlength: 500 },
    status: { type: String, enum: ["Open", "In review", "Resolved"], default: "Open" },
    response: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true },
);

export default mongoose.models.Complaint || mongoose.model("Complaint", complaintSchema);
