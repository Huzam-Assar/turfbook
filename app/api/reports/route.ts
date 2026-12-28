// Member 2: earnings by month and by weekday (aggregation)
import mongoose from "mongoose";
import { requireUser, route } from "@/lib/api";
import Booking from "@/models/Booking";
import Ground from "@/models/Ground";

export const GET = route(async (req) => {
  const user = await requireUser(req, ["owner", "admin"]);
  const match: Record<string, unknown> = { status: "Played" };
  if (user.role === "owner") {
    match.ground = { $in: await Ground.find({ owner: new mongoose.Types.ObjectId(user.id) }).distinct("_id") };
  }
  const totals = { bookings: { $sum: 1 }, revenue: { $sum: "$price" } };

  const byMonth = await Booking.aggregate([
    { $match: match },
    // the date is stored as YYYY-MM-DD, so the first 7 characters are the month
    { $group: { _id: { $substrBytes: ["$date", 0, 7] }, ...totals } },
    { $sort: { _id: 1 } },
  ]);
  const byWeekday = await Booking.aggregate([
    { $match: match },
    { $group: { _id: { $dayOfWeek: { $dateFromString: { dateString: "$date" } } }, ...totals } },
    { $sort: { _id: 1 } },
  ]);
  return Response.json({ byMonth, byWeekday }); // weekday 1 = Sunday
});
