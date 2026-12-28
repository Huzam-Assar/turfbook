"use client";
// Member 2: grounds on OpenStreetMap (needs internet for the map pictures)
import Link from "next/link";
import { useState } from "react";
import { type Ground } from "@/lib/client";
import { useLoad } from "@/lib/useLoad";

export default function MapPage() {
  const { data } = useLoad<Ground[]>("/grounds");
  const [chosen, setChosen] = useState("");
  const located = data?.filter((g) => g.lat != null && g.lng != null) ?? [];
  const g = located.find((x) => x._id === chosen) ?? located[0];

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">Map</h1>
      {data && !located.length && <p className="card">No ground has a map location yet.</p>}
      {g && (
        <div className="grid gap-4 md:grid-cols-3">
          <ul className="space-y-2">
            {located.map((x) => (
              <li key={x._id}>
                <button onClick={() => setChosen(x._id)} className={`w-full rounded-xl border p-3 text-left ${x._id === g._id ? "border-emerald-600 ring-2 ring-emerald-500" : ""}`}>
                  <span className="font-bold">{x.name}</span>
                  <span className="block text-sm text-slate-500">{x.area} · {x.sport} · Rs {x.pricePerHour}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="space-y-2 md:col-span-2">
            <iframe title={`Map of ${g.name}`} className="h-96 w-full rounded-2xl border"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${g.lng! - 0.01}%2C${g.lat! - 0.006}%2C${g.lng! + 0.01}%2C${g.lat! + 0.006}&layer=mapnik&marker=${g.lat}%2C${g.lng}`} />
            <Link className="btn" href={`/grounds/${g._id}`}>Book {g.name}</Link>
          </div>
        </div>
      )}
    </div>
  );
}
