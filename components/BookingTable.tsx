"use client";
// Member 3: list of bookings with only the buttons the rules allow
import { useState } from "react";
import { api, type Booking } from "@/lib/client";
import { formatHour, isLateCancel, CANCEL_HOURS, TRANSITIONS, transitionError, type Role, type Status } from "@/lib/rules";
import { BookingExtras } from "./BookingExtras";
import { Modal } from "./Modal";
import { sportIcon } from "./SportArt";
import { Stars } from "./Stars";
import { useToast } from "./Toast";

const COLORS: Record<Status, string> = {
  Requested: "bg-amber-100 text-amber-800",
  Confirmed: "bg-sky-100 text-sky-800",
  Played: "bg-emerald-100 text-emerald-800",
  Cancelled: "bg-slate-200 text-slate-600",
};
const LABELS: Record<Status, string> = { Requested: "Request", Confirmed: "Confirm", Played: "Mark played", Cancelled: "Cancel" };
const FILTERS = ["All", "Requested", "Confirmed", "Played", "Cancelled"];

export function BookingTable({ bookings, role, onChange }: { bookings: Booking[]; role: Role; onChange: () => void }) {
  const toast = useToast();
  const [filter, setFilter] = useState("All");
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [reviewing, setReviewing] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  async function run(action: () => Promise<unknown>, message: string) {
    try {
      await action();
      toast(message);
    } catch (error) {
      toast((error as Error).message, "error");
    }
    onChange();
  }
  const setStatus = (b: Booking, status: Status) => run(() => api(`/bookings/${b._id}`, "PUT", { status }), `Booking ${status.toLowerCase()}`);
  const shown = bookings.filter((b) => filter === "All" || b.status === filter);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f} className={`chip ${filter === f ? "chip-on" : ""}`} onClick={() => setFilter(f)}>
            {f} ({f === "All" ? bookings.length : bookings.filter((b) => b.status === f).length})
          </button>
        ))}
      </div>
      {!shown.length && <p className="card text-center text-slate-500">📭 No bookings here yet.</p>}
      {shown.map((b) => (
        <article key={b._id} className="pop flex flex-wrap items-center gap-4 rounded-2xl border bg-white p-4 shadow-sm">
          <span className="grid size-12 place-items-center rounded-xl bg-slate-100 text-2xl">{sportIcon(b.ground?.sport ?? "")}</span>
          <div className="min-w-48 flex-1">
            <p className="font-bold">{b.ground?.name ?? "Removed ground"} <span className="ml-1 text-xs font-normal text-slate-400">#{b._id.slice(-6).toUpperCase()}</span></p>
            <p className="text-sm text-slate-600">📅 {b.date} · 🕘 {formatHour(b.hour)} · Rs {b.price.toLocaleString()}{b.discount ? ` (Rs ${b.discount} off)` : ""}{b.teamName ? ` · 👥 ${b.teamName}` : ""}{b.lateCancel ? " · late cancellation" : ""}</p>
            {role !== "player" && <p className="text-sm text-slate-500">👤 {b.player?.name} · {b.player?.phone}</p>}
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${COLORS[b.status]}`}>{b.status}</span>
          <div className="flex gap-2">
            {TRANSITIONS[b.status]
              .filter((next) => !transitionError(b.status, next, role, b.date, b.hour))
              .map((next) => (
                <button key={next} className={next === "Cancelled" ? "btn-light" : "btn"} onClick={() => (next === "Cancelled" ? setCancelling(b) : setStatus(b, next))}>
                  {LABELS[next]}
                </button>
              ))}
            {role === "player" && b.status === "Played" && (b.reviewed
              ? <span className="text-sm text-slate-500">⭐ Reviewed</span>
              : <button className="btn" onClick={() => { setRating(5); setComment(""); setReviewing(b); }}>⭐ Review</button>)}
            {role === "player" && b.status === "Cancelled" && (
              <button className="btn-light" onClick={() => run(() => api(`/bookings/${b._id}`, "DELETE"), "Booking deleted")}>Delete</button>
            )}
          </div>
          {role === "player" && <BookingExtras booking={b} run={run} />}
        </article>
      ))}

      {cancelling && (
        <Modal title="Cancel this booking?" onClose={() => setCancelling(null)}>
          <p className="text-sm text-slate-600">{cancelling.ground?.name} on {cancelling.date} at {formatHour(cancelling.hour)}. The slot becomes free for others.</p>
          {role === "player" && isLateCancel(cancelling.date, cancelling.hour) && <p className="error mt-2">It starts in less than {CANCEL_HOURS} hours, so this counts as a late cancellation.</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button className="btn-light" onClick={() => setCancelling(null)}>Keep it</button>
            <button className="btn bg-red-600 hover:bg-red-700" onClick={() => { setStatus(cancelling, "Cancelled"); setCancelling(null); }}>Yes, cancel</button>
          </div>
        </Modal>
      )}
      {reviewing && (
        <Modal title={`How was ${reviewing.ground?.name}?`} onClose={() => setReviewing(null)}>
          <Stars value={rating} onPick={setRating} />
          <textarea aria-label="Comment" className="input mt-3" rows={3} maxLength={300} placeholder="Tell other players about it (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
          <div className="mt-4 flex justify-end gap-2">
            <button className="btn-light" onClick={() => setReviewing(null)}>Not now</button>
            <button className="btn" onClick={() => { run(() => api("/reviews", "POST", { bookingId: reviewing._id, rating, comment }), "Thanks for your review!"); setReviewing(null); }}>Post review</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
