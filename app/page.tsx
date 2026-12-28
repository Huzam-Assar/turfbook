"use client";
// Member 2: home page with search, filters, sorting and favourites
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { GroundCard } from "@/components/GroundCard";
import { sportIcon } from "@/components/SportArt";
import { useToast } from "@/components/Toast";
import { api, type Ground, type User } from "@/lib/client";
import { SPORTS } from "@/lib/constants";

export default function Home() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [grounds, setGrounds] = useState<Ground[] | null>(null);
  const [q, setQ] = useState("");
  const [sport, setSport] = useState("");
  const [sort, setSort] = useState("price");
  const [maxPrice, setMaxPrice] = useState("");
  const [onlyFavourites, setOnlyFavourites] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false; // ignore answers to older searches
    const params = new URLSearchParams({ q, sport, sort, maxPrice });
    api<Ground[]>(`/grounds?${params}`)
      .then((data) => { if (!cancelled) { setGrounds(data); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [q, sport, sort, maxPrice]);

  const favourites = user?.favourites ?? [];
  const shown = grounds?.filter((g) => !onlyFavourites || favourites.includes(g._id));

  async function toggle(g: Ground) {
    const favourite = !favourites.includes(g._id);
    try {
      const data = await api<{ user: User }>(`/favourites/${g._id}`, "PUT", { favourite });
      updateUser(data.user);
      toast(favourite ? `${g.name} added to favourites` : `${g.name} removed from favourites`);
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  return (
    <div className="space-y-8">
      <section className="pop relative overflow-hidden rounded-3xl bg-linear-to-br from-emerald-600 via-emerald-800 to-emerald-950 px-6 py-12 text-white sm:px-10">
        <span aria-hidden className="absolute -top-6 -right-4 text-[11rem] opacity-15">⚽</span>
        <p className="font-semibold text-lime-300">Pick a slot. Bring your team.</p>
        <h1 className="mt-1 max-w-xl text-4xl leading-tight font-extrabold sm:text-5xl">Book your next match in seconds</h1>
        <p className="mt-3 max-w-lg text-emerald-100">See free hours live for futsal, cricket and badminton. Pay at the ground.</p>
        <div className="mt-6 flex max-w-xl flex-col gap-2 sm:flex-row">
          <input aria-label="Search by name or area" className="input py-3" placeholder="🔍 Search by ground name or area" value={q} onChange={(e) => setQ(e.target.value)} />
          <a href="#grounds" className="btn bg-lime-300 text-emerald-950 hover:bg-lime-200">Find grounds</a>
        </div>
        {!user && <p className="mt-4 text-sm">Own a ground? <Link className="font-bold underline" href="/register">List it on TurfBook</Link></p>}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[["1️⃣", "Choose a ground", "Filter by sport, price or rating"], ["2️⃣", "Pick a free hour", "Booked hours are crossed out"], ["3️⃣", "Play and review", "The owner confirms your slot"]].map(([n, title, text]) => (
          <div key={title} className="card flex items-center gap-3 p-4"><span className="text-2xl">{n}</span><div><p className="font-bold">{title}</p><p className="text-sm text-slate-500">{text}</p></div></div>
        ))}
      </section>

      <section id="grounds" className="scroll-mt-20 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {["", ...SPORTS].map((s) => (
            <button key={s} className={`chip ${sport === s ? "chip-on" : ""}`} onClick={() => setSport(s)}>{s ? `${sportIcon(s)} ${s}` : "All sports"}</button>
          ))}
          {user?.role === "player" && (
            <button className={`chip ${onlyFavourites ? "chip-on" : ""}`} aria-pressed={onlyFavourites} onClick={() => setOnlyFavourites(!onlyFavourites)}>❤️ Favourites</button>
          )}
          <div className="ml-auto flex gap-2">
            <input aria-label="Maximum price per hour" className="input w-32" type="number" min="0" placeholder="Max price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
            <select aria-label="Sort" className="input w-44" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="price">Price: low to high</option><option value="price-high">Price: high to low</option><option value="rating">Top rated</option>
            </select>
          </div>
        </div>
        {error && <p className="error">{error}</p>}
        {!grounds && !error && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((n) => <div key={n} className="h-80 animate-pulse rounded-2xl bg-slate-200" />)}</div>}
        {shown?.length === 0 && <p className="card text-center text-slate-500">🥅 No grounds match. Try clearing a filter.</p>}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown?.map((g) => (
            <GroundCard key={g._id} ground={g} favourite={favourites.includes(g._id)} onFavourite={user?.role === "player" ? () => toggle(g) : undefined} />
          ))}
        </div>
      </section>
    </div>
  );
}
