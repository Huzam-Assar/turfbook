"use client";
// Member 1: shows the aggregation results as cards and bar charts
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatHour } from "@/lib/rules";

type Data = {
  byStatus: { _id: string; count: number }[];
  byGround: { _id: string; name: string; bookings: number; revenue: number }[];
  byHour: { _id: number; count: number }[];
};

export function Stats({ refresh = 0 }: { refresh?: number }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Data>("/stats").then(setData).catch((e) => setError(e.message));
  }, [refresh]);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />;

  const count = (status: string) => data.byStatus.find((s) => s._id === status)?.count ?? 0;
  const revenue = data.byGround.reduce((sum, g) => sum + g.revenue, 0);
  const maxGround = Math.max(...data.byGround.map((g) => g.bookings), 1);
  const maxHour = Math.max(...data.byHour.map((h) => h.count), 1);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["💰", `Rs ${revenue.toLocaleString()}`, "Revenue from played slots"], ["⏳", count("Requested"), "Waiting for approval"], ["✅", count("Confirmed"), "Confirmed"], ["🏆", count("Played"), "Played"]].map(([icon, value, label]) => (
          <div key={label} className="card p-4"><div className="text-2xl">{icon}</div><div className="text-2xl font-extrabold">{value}</div><div className="text-xs text-slate-500">{label}</div></div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h3 className="mb-3 font-bold">Popular grounds</h3>
          {data.byGround.map((g) => (
            <div key={g._id} className="mb-3">
              <div className="flex justify-between text-sm"><span className="font-semibold">{g.name}</span><span>{g.bookings} bookings · Rs {g.revenue.toLocaleString()}</span></div>
              <div className="h-2.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${(g.bookings / maxGround) * 100}%` }} /></div>
            </div>
          ))}
          {!data.byGround.length && <p className="text-sm text-slate-500">No bookings yet.</p>}
        </div>
        <div className="card">
          <h3 className="mb-3 font-bold">Busiest hours</h3>
          <div className="flex h-36 items-end gap-2">
            {data.byHour.map((h) => (
              <div key={h._id} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs font-bold">{h.count}</span>
                <div className="w-full max-w-10 rounded-t-lg bg-lime-500" style={{ height: `${(h.count / maxHour) * 75}%` }} />
                <span className="text-[10px] whitespace-nowrap text-slate-500">{formatHour(h._id).replace(":00 ", "")}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
