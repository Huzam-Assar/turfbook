"use client";
// Member 3: the queues you are waiting in
import { api } from "@/lib/client";
import { formatHour } from "@/lib/rules";
import { useLoad } from "@/lib/useLoad";

type Entry = { _id: string; date: string; hour: number; ground: { name: string } | null };

export function Waitlist() {
  const { data, run } = useLoad<Entry[]>("/waitlist");
  if (!data?.length) return null;
  return (
    <div className="card p-4">
      <p className="mb-1 font-bold">⏳ Waitlist</p>
      {data.map((w) => (
        <div key={w._id} className="flex items-center justify-between py-1 text-sm">
          <span>{w.ground?.name} · {w.date} · {formatHour(w.hour)}</span>
          <button className="btn-light" onClick={() => run(() => api(`/waitlist?id=${w._id}`, "DELETE"), "Left the waitlist")}>Leave</button>
        </div>
      ))}
    </div>
  );
}
