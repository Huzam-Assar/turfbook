"use client";
// Member 3: create a team and add players by email
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { api } from "@/lib/client";
import { useLoad } from "@/lib/useLoad";

type Person = { _id: string; name: string };
type Team = { _id: string; name: string; captain: Person; members: Person[] };

export default function Teams() {
  const { user, loading } = useAuth();
  const { data, run } = useLoad<Team[]>(user?.role === "player" ? "/teams" : null);
  const [name, setName] = useState("");
  const [emails, setEmails] = useState<Record<string, string>>({});

  if (loading) return <p>Loading...</p>;
  if (user?.role !== "player") return <p>Please <Link className="underline" href="/login">log in</Link> as a player.</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">My teams</h1>
      <form className="card flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (await run(() => api("/teams", "POST", { name }), "Team created")) setName(""); }}>
        <input aria-label="Team name" className="input" maxLength={40} placeholder="Team name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn">Create team</button>
      </form>
      <div className="grid gap-4 sm:grid-cols-2">
        {data?.map((t) => {
          const captain = t.captain._id === user.id;
          return (
            <article key={t._id} className="card space-y-2">
              <h2 className="text-lg font-bold">👥 {t.name}</h2>
              <p className="text-sm text-slate-600">Captain: {t.captain.name}</p>
              <ul className="text-sm">
                {t.members.map((m) => (
                  <li key={m._id} className="flex justify-between py-0.5">{m.name}
                    {captain && <button className="text-xs text-red-600" onClick={() => run(() => api(`/teams/${t._id}`, "PUT", { removeId: m._id }), "Removed")}>Remove</button>}
                  </li>
                ))}
              </ul>
              {captain && (
                <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (await run(() => api(`/teams/${t._id}`, "PUT", { email: emails[t._id] }), "Player added")) setEmails({ ...emails, [t._id]: "" }); }}>
                  <input aria-label={`Player email for ${t.name}`} className="input" type="email" placeholder="Player's email" value={emails[t._id] ?? ""} onChange={(e) => setEmails({ ...emails, [t._id]: e.target.value })} />
                  <button className="btn">Add</button>
                </form>
              )}
              <button className="btn-light" onClick={() => run(() => api(`/teams/${t._id}`, "DELETE"), captain ? "Team deleted" : "You left the team")}>{captain ? "Delete team" : "Leave team"}</button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
