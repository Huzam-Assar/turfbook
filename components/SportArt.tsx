// Member 2: drawn artwork for each sport, so no image files are needed
const STYLE: Record<string, { from: string; to: string; icon: string }> = {
  Futsal: { from: "from-emerald-500", to: "to-green-800", icon: "⚽" },
  Cricket: { from: "from-amber-500", to: "to-orange-800", icon: "🏏" },
  Badminton: { from: "from-sky-500", to: "to-indigo-800", icon: "🏸" },
};

export const sportIcon = (sport: string) => STYLE[sport]?.icon ?? "🏟️";

export function SportArt({ sport, className = "h-36" }: { sport: string; className?: string }) {
  const style = STYLE[sport] ?? STYLE.Futsal;
  return (
    <div className={`relative overflow-hidden bg-linear-to-br ${style.from} ${style.to} ${className}`} aria-hidden>
      <svg className="absolute inset-0 h-full w-full text-white/30" viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="14" y="12" width="292" height="116" rx="4" />
        {sport === "Cricket" ? (
          <>
            <ellipse cx="160" cy="70" rx="120" ry="52" />
            <rect x="138" y="30" width="44" height="80" />
          </>
        ) : sport === "Badminton" ? (
          <path d="M160 12V128M70 12V128M250 12V128M14 40H306M14 100H306" />
        ) : (
          <>
            <path d="M160 12V128" />
            <circle cx="160" cy="70" r="28" />
            <path d="M14 40h40v60H14M306 40h-40v60h40" />
          </>
        )}
      </svg>
      <span className="absolute right-4 bottom-2 text-5xl drop-shadow-lg">{style.icon}</span>
    </div>
  );
}
