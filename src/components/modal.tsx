"use client";

import { X } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import { buttonClass } from "./ui";

/** Children mount on open, so each opening starts from fresh values. */
export function Modal({ trigger, title, children, variant = "secondary", size = "sm" }: {
  trigger: ReactNode; title: string; children: ReactNode;
  variant?: Parameters<typeof buttonClass>[0]; size?: Parameters<typeof buttonClass>[1];
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={buttonClass(variant, size)} onClick={() => { setOpen(true); ref.current?.showModal(); }}>
        {trigger}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClose={(e) => e.target === ref.current && setOpen(false)}
        className="max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl p-0 text-left text-ink shadow-xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white px-6 py-4">
          <h2 id={titleId} className="text-lg">{title}</h2>
          <button type="button" aria-label="Close" className={buttonClass("ghost", "sm", "px-2!")} onClick={() => ref.current?.close()}>
            <X className="size-5" />
          </button>
        </div>
        <div className="p-6">{open && children}</div>
      </dialog>
    </>
  );
}
