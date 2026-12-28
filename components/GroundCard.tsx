"use client";
// Member 2: one ground in the list, with a favourite button
import Link from "next/link";
import { type Ground } from "@/lib/client";
import { formatHour } from "@/lib/rules";
import { SportArt } from "./SportArt";

export function GroundCard({ ground: g, favourite, onFavourite }: {
  ground: Ground; favourite: boolean; onFavourite?: () => void;
}) {
  return (
    <article className="pop group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative">
        {g.photos?.[0] ? <img src={g.photos[0]} alt="" className="h-36 w-full object-cover" /> : <SportArt sport={g.sport} />}
        <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-black">{g.sport}</span>
        {onFavourite && (
          <button onClick={onFavourite} aria-pressed={favourite} aria-label={`Favourite ${g.name}`} className="absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-white/90 text-lg">
            {favourite ? "❤️" : "🤍"}
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-bold">{g.name}</h3>
          <span className="text-sm font-bold whitespace-nowrap">
            {g.reviews ? <><span className="text-amber-400">★</span> {g.rating.toFixed(1)} <span className="font-normal text-slate-500">({g.reviews})</span></> : <span className="rounded-full bg-lime-100 px-2 py-0.5 text-xs text-black">New</span>}
          </span>
        </div>
        <p className="text-sm text-slate-600">📍 {g.area} · 🕘 {formatHour(g.openHour)} to {formatHour(g.closeHour)}</p>
        <p className="text-sm">{g.description}</p>
        <div className="flex flex-wrap gap-1">
          {g.amenities?.map((a) => <span key={a} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{a}</span>)}
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <p><strong className="text-xl">Rs {g.pricePerHour.toLocaleString()}</strong><span className="text-sm text-slate-500"> /hour{g.peakPrice ? ` · Rs ${g.peakPrice} peak` : ""}</span></p>
          <Link className="btn" href={`/grounds/${g._id}`}>Book now →</Link>
        </div>
      </div>
    </article>
  );
}
