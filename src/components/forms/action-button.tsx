"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "@/components/toaster";
import { buttonClass } from "@/components/ui";
import { CopyLink } from "./api-form";
import { request } from "./request";

type Props = {
  url: string;
  method?: "POST" | "PATCH" | "PUT" | "DELETE";
  body?: object;
  children: ReactNode;
  /** Asks first. Use it for anything that is hard to undo. */
  confirm?: { title: string; text: string; label: string };
  variant?: Parameters<typeof buttonClass>[0];
  size?: Parameters<typeof buttonClass>[1];
  redirectTo?: string;
  hard?: boolean;
  className?: string;
};

export function ActionButton({ url, method = "PATCH", body, children, confirm, variant = "secondary", size = "sm", redirectTo, hard, className }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<{ link: string; message?: string }>();

  async function run() {
    setBusy(true);
    const { ok, data } = await request(url, method, body);
    if (ok && hard && redirectTo) return window.location.assign(redirectTo);
    setBusy(false);
    if (ok && data.link) {
      setLink({ link: data.link, message: data.message });
      if (!dialog.current?.open) dialog.current?.showModal();
      return;
    }
    dialog.current?.close();
    if (!ok) return toast(data.error ?? "Something went wrong.", true);
    if (data.message) toast(data.message);
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }

  const spinner = busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />;
  return (
    <>
      <button
        type="button"
        disabled={busy}
        className={className ?? buttonClass(variant, size)}
        onClick={() => (confirm ? dialog.current?.showModal() : run())}
      >
        {!confirm && spinner}
        {children}
      </button>
      <dialog ref={dialog} onClose={() => setLink(undefined)} className="w-[min(30rem,calc(100vw-2rem))] rounded-2xl p-6 text-left text-ink shadow-xl">
        {link ? (
          <>
            <CopyLink {...link} />
            <button type="button" className={buttonClass("primary", "md", "mt-4")} onClick={() => dialog.current?.close()}>Done</button>
          </>
        ) : confirm ? (
          <>
            <h2 className="text-lg">{confirm.title}</h2>
            <p className="mt-2 whitespace-normal text-muted">{confirm.text}</p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button type="button" className={buttonClass("ghost")} onClick={() => dialog.current?.close()}>Go back</button>
              <button type="button" className={buttonClass(variant === "danger" ? "danger" : "primary")} disabled={busy} onClick={run}>
                {spinner} {confirm.label}
              </button>
            </div>
          </>
        ) : null}
      </dialog>
    </>
  );
}
