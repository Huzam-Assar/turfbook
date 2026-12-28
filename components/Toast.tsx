"use client";
// Shared: small pop-up messages
import { createContext, useCallback, useContext, useState } from "react";

type Show = (message: string, kind?: "ok" | "error") => void;
const ToastContext = createContext<Show>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<{ id: number; message: string; kind: "ok" | "error" }[]>([]);
  const show = useCallback<Show>((message, kind = "ok") => {
    const id = Date.now() + Math.random();
    setItems((list) => [...list, { id, message, kind }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="fixed right-4 bottom-4 left-4 z-50 flex flex-col items-end gap-2" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`pop rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${t.kind === "ok" ? "bg-slate-900" : "bg-red-600"}`}>
            {t.kind === "ok" ? "✅ " : "⚠️ "}{t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
