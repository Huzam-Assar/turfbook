// Member 2: the owner closes or reopens one hour
import { HttpError, readBody, requireUser, route, text, wholeNumber } from "@/lib/api";
import { checkSlot, isBlocked } from "@/lib/booking";
import { ownedGround } from "@/lib/owned";
import Booking from "@/models/Booking";

export const POST = route(async (req, { id }) => {
  const ground = await ownedGround(id, await requireUser(req, ["owner", "admin"]));
  const body = await readBody(req);
  const date = text(body.date, "Date", 10);
  const hour = wholeNumber(body.hour, "Hour", 0, 23);
  checkSlot(date, hour, 90);
  if (hour < ground.openHour || hour >= ground.closeHour) throw new HttpError(400, "The ground is already closed at that time");
  if (isBlocked(ground, date, hour)) throw new HttpError(409, "Already blocked");
  if (await Booking.exists({ ground: ground._id, date, hour, active: true })) throw new HttpError(409, "Someone has booked this slot");
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 80) : "";
  ground.blocked.push({ date, hour, reason });
  await ground.save();
  return Response.json(ground.blocked, { status: 201 });
});

export const DELETE = route(async (req, { id }) => {
  const ground = await ownedGround(id, await requireUser(req, ["owner", "admin"]));
  ground.blocked.pull({ _id: new URL(req.url).searchParams.get("block") });
  await ground.save();
  return Response.json(ground.blocked);
});
