// Member 3: your teams
import { HttpError, readBody, requireUser, route, text } from "@/lib/api";
import Team from "@/models/Team";
import "@/models/User";

export const GET = route(async (req) => {
  const user = await requireUser(req, ["player"]);
  const teams = await Team.find({ $or: [{ captain: user.id }, { members: user.id }] })
    .populate("captain", "name")
    .populate("members", "name");
  return Response.json(teams);
});

export const POST = route(async (req) => {
  const user = await requireUser(req, ["player"]);
  const name = text((await readBody(req)).name, "Team name", 40);
  if ((await Team.countDocuments({ captain: user.id })) >= 5) throw new HttpError(400, "You can create at most 5 teams");
  return Response.json(await Team.create({ name, captain: user.id }), { status: 201 });
});
