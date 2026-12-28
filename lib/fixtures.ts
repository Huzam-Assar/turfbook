// Member 1: knockout draw. "BYE" means a team goes through without playing
export type Match = { round: number; a: string; b: string; winner?: string };

export function makeRound(teams: string[], round: number): Match[] {
  const matches: Match[] = [];
  for (let i = 0; i < teams.length; i += 2) {
    const a = teams[i];
    const b = teams[i + 1] ?? "BYE";
    matches.push({ round, a, b, winner: b === "BYE" ? a : undefined });
  }
  return matches;
}
