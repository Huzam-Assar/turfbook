"use client";
// Member 3: shows a rating, or lets the user pick one
export function Stars({ value, onPick }: { value: number; onPick?: (n: number) => void }) {
  return (
    <span className="inline-flex" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onPick ? (
          <button type="button" key={n} onClick={() => onPick(n)} aria-label={`${n} stars`} className={`text-3xl ${n <= value ? "text-amber-400" : "text-slate-300"}`}>★</button>
        ) : (
          <span key={n} className={n <= Math.round(value) ? "text-amber-400" : "text-slate-300"}>★</span>
        ),
      )}
    </span>
  );
}
