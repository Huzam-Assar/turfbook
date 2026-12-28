"use client";
// Member 3: join other people's games
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { sportIcon } from "@/components/SportArt";
import { api } from "@/lib/client";
import { formatHour } from "@/lib/rules";
import { useLoad } from "@/lib/useLoad";

type Game = {
  _id: string; date: string; hour: number; left: number; note: string; host: string;
  phone?: string; myStatus: string | null; ground: { name: string; area: string; sport: string } | null;
};

export default function FindPlayers() {
  const { user, loading } = useAuth();
  const { data, run } = useLoad<Game[]>(user?.role === "player" ? "/find-players" : null);

  if (loading) return <p>Loading...</p>;
  if (user?.role !== "player") return <p>Please <Link className="underline" href="/login">log in</Link> as a player.</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">Find players</h1>
      <p className="text-slate-600">Games that need people. To list your own, open My bookings.</p>
      {data?.length === 0 && <p className="card text-center text-slate-500">No open games right now.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {data?.map((g) => (
          <article key={g._id} className="card space-y-1">
            <h2 className="font-bold">{sportIcon(g.ground?.sport ?? "")} {g.ground?.name}</h2>
            <p className="text-sm">{g.date} · {formatHour(g.hour)} · {g.ground?.area}</p>
            <p className="text-sm text-slate-600">Host: {g.host}{g.phone ? ` · ${g.phone}` : ""}</p>
            {g.note && <p className="text-sm">&ldquo;{g.note}&rdquo;</p>}
            <div className="flex items-center justify-between pt-2">
              <span className="text-sm font-semibold text-emerald-700">{g.left} {g.left === 1 ? "place" : "places"} left</span>
              {g.myStatus ? <span className="text-sm font-bold">{g.myStatus}</span>
                : <button className="btn" onClick={() => run(() => api(`/find-players/${g._id}`, "POST"), "Request sent to the host")}>Ask to join</button>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
