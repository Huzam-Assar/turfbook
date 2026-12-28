// Member 3: join, list and leave the queue for a taken slot
import { HttpError, objectId, readBody, requireUser, route, text, wholeNumber } from "@/lib/api";
import { checkSlot, findOpenGround } from "@/lib/booking";
import Booking from "@/models/Booking";
import Waitlist from "@/models/Waitlist";
import "@/models/Ground";

export const GET = route(async (req) => {
  const user = await requireUser(req, ["player"]);
  return Response.json(await Waitlist.find({ player: user.id }).populate("ground", "name").sort({ date: 1, hour: 1 }));
});

export const POST = route(async (req) => {
  const user = await requireUser(req, ["player"]);
  const body = await readBody(req);
  const ground = objectId(body.groundId, "ground id");
  const date = text(body.date, "Date", 10);
  const hour = wholeNumber(body.hour, "Hour", 0, 23);
  checkSlot(date, hour);
  await findOpenGround(ground, hour);

  const taken = await Booking.findOne({ ground, date, hour, active: true });
  if (!taken) throw new HttpError(400, "This slot is free. Book it now");
  if (String(taken.player) === user.id) throw new HttpError(400, "You already hold this slot");
  if (await Waitlist.exists({ ground, date, hour, player: user.id })) throw new HttpError(409, "You are already on the waitlist");
  await Waitlist.create({ ground, date, hour, player: user.id });
  const position = await Waitlist.countDocuments({ ground, date, hour });
  return Response.json({ position }, { status: 201 });
});

export const DELETE = route(async (req) => {
  const user = await requireUser(req, ["player"]);
  const id = objectId(new URL(req.url).searchParams.get("id"), "waitlist id");
  await Waitlist.deleteOne({ _id: id, player: user.id });
  return Response.json({ message: "Removed" });
});
