"use client";
// Member 1: list of complaints; the admin can move them forward
import { useState } from "react";
import { api } from "@/lib/client";

export type Complaint = {
  _id: string; subject: string; message: string; status: "Open" | "In review" | "Resolved";
  response: string; user: { name: string; email: string } | null;
};

export function ComplaintList({ items, run }: { items: Complaint[]; run?: (action: () => Promise<unknown>, message: string) => Promise<unknown> }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  if (!items.length) return <p className="text-sm text-slate-500">No complaints.</p>;
  return (
    <ul className="divide-y">
      {items.map((c) => (
        <li key={c._id} className="space-y-1 py-3 text-sm">
          <p className="font-semibold">{c.subject} <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs">{c.status}</span></p>
          {run && <p className="text-xs text-slate-500">{c.user?.name} · {c.user?.email}</p>}
          <p>{c.message}</p>
          {c.response && <p className="text-emerald-700">Admin: {c.response}</p>}
          {run && c.status !== "Resolved" && (
            <div className="flex flex-wrap gap-2">
              <input aria-label="Response" className="input flex-1" placeholder="Response" value={answers[c._id] ?? c.response} onChange={(e) => setAnswers({ ...answers, [c._id]: e.target.value })} />
              {c.status === "Open" && <button className="btn-light" onClick={() => run(() => api(`/complaints/${c._id}`, "PUT", { status: "In review", response: answers[c._id] }), "In review")}>Start review</button>}
              <button className="btn" onClick={() => run(() => api(`/complaints/${c._id}`, "PUT", { status: "Resolved", response: answers[c._id] }), "Resolved")}>Resolve</button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
