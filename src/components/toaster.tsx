"use client";

import clsx from "clsx";
import { useEffect, useState } from "react";

type Toast = { id: number; text: string; error?: boolean };
let nextId = 1;

export function toast(text: string, error = false) {
  window.dispatchEvent(new CustomEvent<Toast>("app:toast", { detail: { id: nextId++, text, error } }));
}

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    const add = (e: Event) => {
      const item = (e as CustomEvent<Toast>).detail;
      setItems((list) => [...list.slice(-2), item]);
      setTimeout(() => setItems((list) => list.filter((t) => t.id !== item.id)), item.error ? 8000 : 5000);
    };
    window.addEventListener("app:toast", add);
    return () => window.removeEventListener("app:toast", add);
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 lg:bottom-4 z-[90] flex flex-col items-center gap-2 sm:items-end">
      {items.map((t) => (
        <p key={t.id} className={clsx("toast max-w-md rounded-xl px-4 py-3 font-medium text-white shadow-lg", t.error ? "bg-red-800" : "bg-ink")}>
          {t.text}
        </p>
      ))}
    </div>
  );
}
