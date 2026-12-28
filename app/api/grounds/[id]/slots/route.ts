// Member 2: which hours of a ground are free on a date
import { HttpError, objectId, route } from "@/lib/api";
import { isBlocked, VISIBLE } from "@/lib/booking";
import { priceFor, slotStart, today } from "@/lib/rules";
import Booking from "@/models/Booking";
import Ground from "@/models/Ground";

export const GET = route(async (req, { id }) => {
  const date = new URL(req.url).searchParams.get("date") ?? today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "Date must be YYYY-MM-DD");
  const ground = await Ground.findOne({ _id: objectId(id, "ground id"), ...VISIBLE });
  if (!ground) throw new HttpError(404, "Ground not found");

  const taken = new Set((await Booking.find({ ground: ground._id, date, active: true })).map((b) => b.hour));
  const slots = [];
  for (let hour = ground.openHour; hour < ground.closeHour; hour++) {
    const future = slotStart(date, hour) > new Date();
    const closed = isBlocked(ground, date, hour);
    slots.push({ hour, available: future && !closed && !taken.has(hour), booked: future && taken.has(hour), closed, price: priceFor(ground, hour) });
  }
  return Response.json(slots);
});
