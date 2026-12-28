"use client";
// Member 1: tournaments with registration, a knockout draw and winners
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { api, type Ground } from "@/lib/client";
import type { Match } from "@/lib/fixtures";
import { today } from "@/lib/rules";
import { useLoad } from "@/lib/useLoad";

type Tournament = {
  _id: string; name: string; date: string; fee: number; maxTeams: number; organiser: string;
  status: "Open" | "Running" | "Finished"; champion?: string; matches: Match[];
  teams: { name: string; captain: string }[]; ground: { name: string; sport: string } | null;
};

export default function Tournaments() {
  const { user } = useAuth();
  const { data, run } = useLoad<Tournament[]>("/tournaments");
  const manager = user?.role === "owner" || user?.role === "admin";
  const grounds = useLoad<Ground[]>(manager ? "/grounds?mine=1" : null).data;
  const [names, setNames] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ name: "", groundId: "", date: "", maxTeams: "8", fee: "0" });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">🏆 Tournaments</h1>
      {manager && (
        <form className="card grid gap-3 sm:grid-cols-3" onSubmit={async (e) => { e.preventDefault(); await run(() => api("/tournaments", "POST", { ...form, groundId: form.groundId || grounds?.[0]?._id }), "Tournament created"); }}>
          <label className="label">Name<input className="input" required value={form.name} onChange={set("name")} /></label>
          <label className="label">Ground<select className="input" value={form.groundId} onChange={set("groundId")}>{grounds?.map((g) => <option key={g._id} value={g._id}>{g.name}</option>)}</select></label>
          <label className="label">Date<input className="input" type="date" min={today()} required value={form.date} onChange={set("date")} /></label>
          <label className="label">Teams (2 to 16)<input className="input" type="number" min="2" max="16" value={form.maxTeams} onChange={set("maxTeams")} /></label>
          <label className="label">Entry fee (Rs)<input className="input" type="number" min="0" value={form.fee} onChange={set("fee")} /></label>
          <button className="btn self-end">Create</button>
        </form>
      )}
      {data?.length === 0 && <p className="card text-center text-slate-500">No tournaments yet.</p>}
      {data?.map((t) => {
        const organiser = user?.role === "admin" || user?.id === t.organiser;
        const registered = t.teams.some((x) => x.captain === user?.id);
        const rounds = [...new Set(t.matches.map((m) => m.round))];
        return (
          <article key={t._id} className="card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold">{t.name}</h2>
                <p className="text-sm text-slate-600">{t.ground?.name} · {t.ground?.sport} · {t.date} · Entry Rs {t.fee}</p>
              </div>
              <span className="rounded-full bg-lime-100 px-3 py-1 text-xs font-bold text-slate-800">{t.status} · {t.teams.length}/{t.maxTeams} teams</span>
            </div>
            {t.champion && <p className="text-lg font-extrabold">🥇 Champion: {t.champion}</p>}
            <div className="flex flex-wrap gap-1">{t.teams.map((x) => <span key={x.name} className="rounded-md bg-slate-100 px-2 py-1 text-xs">{x.name}</span>)}</div>
            {rounds.length > 0 && (
              <div className="flex gap-4 overflow-x-auto">
                {rounds.map((round) => (
                  <div key={round} className="min-w-52 space-y-2">
                    <p className="text-sm font-bold text-slate-500">Round {round}</p>
                    {t.matches.map((m, i) => m.round === round && (
                      <div key={i} className="rounded-xl border p-2 text-sm">
                        {[m.a, m.b].map((team) => (
                          <div key={team} className="flex justify-between gap-2 py-0.5">
                            <span className={m.winner === team ? "font-bold text-emerald-700" : ""}>{team}{m.winner === team ? " ✓" : ""}</span>
                            {organiser && !m.winner && <button className="text-xs font-bold text-emerald-700 underline" onClick={() => run(() => api(`/tournaments/${t._id}`, "PUT", { action: "winner", match: i, winner: team }), `${team} won`)}>Won</button>}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
            {t.status === "Open" && user?.role === "player" && !registered && (
              <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); await run(() => api(`/tournaments/${t._id}`, "PUT", { action: "register", teamName: names[t._id] }), "Team registered"); }}>
                <input aria-label={`Team name for ${t.name}`} className="input" maxLength={40} placeholder="Your team name" value={names[t._id] ?? ""} onChange={(e) => setNames({ ...names, [t._id]: e.target.value })} />
                <button className="btn">Register</button>
              </form>
            )}
            {organiser && (
              <div className="flex gap-2">
                {t.status === "Open" && <button className="btn" onClick={() => run(() => api(`/tournaments/${t._id}`, "PUT", { action: "start" }), "Matches drawn")}>Draw matches</button>}
                <button className="btn-light" onClick={() => run(() => api(`/tournaments/${t._id}`, "DELETE"), "Deleted")}>Delete</button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
