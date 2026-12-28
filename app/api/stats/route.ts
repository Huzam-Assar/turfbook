// Member 1: dashboard statistics using MongoDB aggregation (Lab 2)
import mongoose from "mongoose";
import { requireUser, route } from "@/lib/api";
import Booking from "@/models/Booking";
import Ground from "@/models/Ground";

export const GET = route(async (req) => {
  const user = await requireUser(req, ["owner", "admin"]);

  // Owners get figures for their own grounds only
  const scope: Record<string, unknown> = {};
  if (user.role === "owner") {
    scope.ground = { $in: await Ground.find({ owner: new mongoose.Types.ObjectId(user.id) }).distinct("_id") };
  }

  const byStatus = await Booking.aggregate([
    { $match: scope },
    { $group: { _id: "$status", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  const byGround = await Booking.aggregate([
    { $match: { ...scope, status: { $ne: "Cancelled" } } },
    {
      $group: {
        _id: "$ground",
        bookings: { $sum: 1 },
        // money counts only for slots that were actually played
        revenue: { $sum: { $cond: [{ $eq: ["$status", "Played"] }, "$price", 0] } },
      },
    },
    { $lookup: { from: "grounds", localField: "_id", foreignField: "_id", as: "ground" } },
    { $unwind: "$ground" },
    { $project: { _id: 1, name: "$ground.name", bookings: 1, revenue: 1 } },
    { $sort: { bookings: -1, revenue: -1 } },
  ]);

  const byHour = await Booking.aggregate([
    { $match: { ...scope, status: { $ne: "Cancelled" } } },
    { $group: { _id: "$hour", count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  return Response.json({ byStatus, byGround, byHour });
});
