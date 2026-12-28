"use client";
// Member 3: booking pass, find players and cost splitting for one of your bookings
import { useState } from "react";
import { api, type Booking } from "@/lib/client";
import { slotStart } from "@/lib/rules";
import { Modal } from "./Modal";

type Run = (action: () => Promise<unknown>, message: string) => Promise<unknown>;

export function BookingExtras({ booking: b, run }: { booking: Booking; run: Run }) {
  const [open, setOpen] = useState<"players" | "split" | null>(null);
  const [needed, setNeeded] = useState(b.lookingFor || 2);
  const [note, setNote] = useState(b.lookingNote ?? "");
  const [names, setNames] = useState("");

  const upcoming = (b.status === "Requested" || b.status === "Confirmed") && slotStart(b.date, b.hour) > new Date();
  const waiting = b.joiners?.filter((j) => j.status === "Requested").length ?? 0;

  return (
    <div className="flex w-full flex-wrap items-center gap-2 border-t pt-3">
      {b.status === "Confirmed" && b.code && (
        <span className="rounded-lg border-2 border-dashed border-emerald-500 px-3 py-1 text-sm">🎫 Booking pass <strong className="font-mono tracking-widest" data-testid="pass">{b.code}</strong></span>
      )}
      {upcoming && <button className="btn-light" onClick={() => setOpen("players")}>🙋 Find players{waiting ? ` (${waiting} new)` : ""}</button>}
      {b.status !== "Cancelled" && <button className="btn-light" onClick={() => setOpen("split")}>💸 Split cost</button>}

      {open === "players" && (
        <Modal title="Find players" onClose={() => setOpen(null)}>
          <label className="label">How many players do you need?
            <input className="input" type="number" min="0" max="20" value={needed} onChange={(e) => setNeeded(Number(e.target.value))} />
          </label>
          <label className="label mt-2">Note
            <input className="input" maxLength={200} placeholder="For example: need a goalkeeper" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button className="btn mt-3" onClick={() => run(() => api(`/bookings/${b._id}/players`, "PUT", { needed, note }), needed ? "Your game is listed" : "Listing removed")}>Save</button>
          <ul className="mt-3 divide-y text-sm">
            {b.joiners?.map((j) => j.player && (
              <li key={j.player._id} className="flex items-center justify-between gap-2 py-2">
                <span>{j.player.name}{j.player.phone ? ` · ${j.player.phone}` : ""}</span>
                {j.status === "Requested" ? (
                  <span className="flex gap-1">
                    {(["Accepted", "Declined"] as const).map((answer) => (
                      <button key={answer} className={answer === "Accepted" ? "btn" : "btn-light"} onClick={() => run(() => api(`/bookings/${b._id}/players`, "PUT", { playerId: j.player!._id, answer }), `Request ${answer.toLowerCase()}`)}>
                        {answer === "Accepted" ? "Accept" : "Decline"}
                      </button>
                    ))}
                  </span>
                ) : <span className="text-slate-500">{j.status}</span>}
              </li>
            ))}
          </ul>
          <button className="btn-light mt-3" onClick={() => setOpen(null)}>Close</button>
        </Modal>
      )}

      {open === "split" && (
        <Modal title={`Split Rs ${b.price.toLocaleString()}`} onClose={() => setOpen(null)}>
          <label className="label">Players, separated by commas
            <input className="input" placeholder="Ali, Hamza, Sara" value={names} onChange={(e) => setNames(e.target.value)} />
          </label>
          <button className="btn mt-3" onClick={() => run(() => api(`/bookings/${b._id}/split`, "PUT", { names: names.split(",") }), "Cost split")}>Split equally</button>
          <ul className="mt-3 divide-y text-sm">
            {b.shares?.map((s, i) => (
              <li key={i} className="flex items-center justify-between py-2">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={s.paid} onChange={(e) => run(() => api(`/bookings/${b._id}/split`, "PUT", { index: i, paid: e.target.checked }), "Saved")} />
                  {s.name}
                </label>
                <span className={s.paid ? "text-emerald-700" : "font-semibold"}>Rs {s.amount}{s.paid ? " paid" : ""}</span>
              </li>
            ))}
          </ul>
          <button className="btn-light mt-3" onClick={() => setOpen(null)}>Close</button>
        </Modal>
      )}
    </div>
  );
}
