// Member 1: list tournaments and create one
import { HttpError, readBody, requireUser, route, text, wholeNumber } from "@/lib/api";
import { checkDate } from "@/lib/booking";
import { ownedGround } from "@/lib/owned";
import { today } from "@/lib/rules";
import Tournament from "@/models/Tournament";
import "@/models/Ground";

export const GET = route(async () => {
  const list = await Tournament.find().populate("ground", "name area sport").sort({ date: 1 });
  return Response.json(list);
});

export const POST = route(async (req) => {
  const user = await requireUser(req, ["owner", "admin"]);
  const body = await readBody(req);
  const ground = await ownedGround(body.groundId, user);
  const date = text(body.date, "Date", 10);
  checkDate(date);
  if (date < today()) throw new HttpError(400, "The date is in the past");
  const tournament = await Tournament.create({
    organiser: user.id, ground: ground._id, date,
    name: text(body.name, "Name", 60),
    maxTeams: wholeNumber(body.maxTeams, "Number of teams", 2, 16),
    fee: wholeNumber(body.fee || 0, "Entry fee", 0, 100000),
  });
  return Response.json(tournament, { status: 201 });
});
