"use client";
// Shared: a dialog window (the browser's <dialog> handles focus and the Esc key)
import { useEffect, useRef } from "react";

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} className="pop m-auto w-[min(92vw,26rem)] rounded-2xl p-6 shadow-2xl backdrop:bg-slate-900/50">
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {children}
    </dialog>
  );
}
