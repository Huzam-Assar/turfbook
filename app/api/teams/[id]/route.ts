// Member 3: add or remove members, delete or leave a team
import { HttpError, objectId, readBody, requireUser, route, text } from "@/lib/api";
import { notify } from "@/lib/notify";
import Team from "@/models/Team";
import User from "@/models/User";

export const PUT = route(async (req, { id }) => {
  const user = await requireUser(req, ["player"]);
  const team = await Team.findOne({ _id: objectId(id, "team id"), captain: user.id });
  if (!team) throw new HttpError(404, "Team not found");
  const body = await readBody(req);

  if (body.removeId !== undefined) {
    team.members.pull(objectId(body.removeId, "member id"));
  } else {
    const email = text(body.email, "Email").toLowerCase();
    const member = await User.findOne({ email, role: "player" });
    if (!member) throw new HttpError(404, "No player has this email");
    if (String(member._id) === user.id) throw new HttpError(400, "You are already the captain");
    if (team.members.some((m: unknown) => String(m) === String(member._id))) throw new HttpError(409, "Already in the team");
    if (team.members.length >= 20) throw new HttpError(400, "The team is full");
    team.members.push(member._id);
    await notify(member._id, `${user.name} added you to ${team.name}`, "/teams");
  }
  await team.save();
  return Response.json(team);
});

// The captain deletes the team; a member just leaves it
export const DELETE = route(async (req, { id }) => {
  const user = await requireUser(req, ["player"]);
  const team = await Team.findById(objectId(id, "team id"));
  if (!team) throw new HttpError(404, "Team not found");
  if (String(team.captain) === user.id) await team.deleteOne();
  else if (team.members.some((m: unknown) => String(m) === user.id)) {
    team.members.pull(user.id);
    await team.save();
  } else throw new HttpError(403, "This is not your team");
  return Response.json({ message: "Done" });
});
