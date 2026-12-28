// Member 1: register a team, draw the matches and record winners
import { HttpError, objectId, readBody, requireUser, route, text, wholeNumber } from "@/lib/api";
import { makeRound, type Match } from "@/lib/fixtures";
import { notify } from "@/lib/notify";
import Tournament from "@/models/Tournament";

async function find(id: string) {
  const tournament = await Tournament.findById(objectId(id, "tournament id"));
  if (!tournament) throw new HttpError(404, "Tournament not found");
  return tournament;
}

export const PUT = route(async (req, { id }) => {
  const user = await requireUser(req);
  const tournament = await find(id);
  const body = await readBody(req);
  const isOrganiser = user.role === "admin" || String(tournament.organiser) === user.id;

  if (body.action === "register") {
    if (user.role !== "player") throw new HttpError(403, "Only players can register a team");
    const name = text(body.teamName, "Team name", 40);
    if (tournament.status !== "Open") throw new HttpError(400, "Registration is closed");
    if (name.toUpperCase() === "BYE" || tournament.teams.some((t: { name: string }) => t.name.toLowerCase() === name.toLowerCase())) {
      throw new HttpError(409, "This team name is taken");
    }
    if (tournament.teams.some((t: { captain: unknown }) => String(t.captain) === user.id)) throw new HttpError(409, "You already registered a team");
    if (tournament.teams.length >= tournament.maxTeams) throw new HttpError(409, "The tournament is full");
    tournament.teams.push({ name, captain: user.id });
    await notify(tournament.organiser, `${name} registered for ${tournament.name}`, "/tournaments");
  } else if (!isOrganiser) {
    throw new HttpError(403, "Only the organiser can do this");
  } else if (body.action === "start") {
    if (tournament.status !== "Open") throw new HttpError(400, "Already started");
    if (tournament.teams.length < 2) throw new HttpError(400, "At least 2 teams are needed");
    const names = tournament.teams.map((t: { name: string }) => t.name).sort(() => Math.random() - 0.5);
    tournament.matches = makeRound(names, 1);
    tournament.status = "Running";
    for (const team of tournament.teams) await notify(team.captain, `The draw for ${tournament.name} is out`, "/tournaments");
  } else if (body.action === "winner") {
    if (tournament.status !== "Running") throw new HttpError(400, "The tournament is not running");
    const match = tournament.matches[wholeNumber(body.match, "Match", 0, 31)];
    if (!match || match.winner) throw new HttpError(400, "This match cannot be changed");
    const winner = text(body.winner, "Winner", 40);
    if (winner !== match.a && winner !== match.b) throw new HttpError(400, "Winner must be one of the two teams");
    match.winner = winner;

    // When every match of the round is done, draw the next round
    const current = tournament.matches.filter((m: Match) => m.round === match.round);
    if (current.every((m: Match) => m.winner)) {
      if (current.length === 1) {
        tournament.status = "Finished";
        tournament.champion = winner;
      } else {
        tournament.matches.push(...makeRound(current.map((m: Match) => m.winner!), match.round + 1));
      }
    }
  } else {
    throw new HttpError(400, "Unknown action");
  }
  await tournament.save();
  return Response.json(tournament);
});

export const DELETE = route(async (req, { id }) => {
  const user = await requireUser(req, ["owner", "admin"]);
  const tournament = await find(id);
  if (user.role !== "admin" && String(tournament.organiser) !== user.id) throw new HttpError(403, "This is not your tournament");
  await tournament.deleteOne();
  return Response.json({ message: "Deleted" });
});
