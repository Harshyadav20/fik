"use client";

import { Check, CircleCheck, CircleAlert, Copy, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useContext, useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "@/components/toaster";
import { buttonClass } from "@/components/ui";
import { request } from "./request";
import { portalForPath, portalLoginPath } from "@/lib/login-portal";
import { OpenInTab, sessionKept, sessionLostMessage } from "./session-check";

const ErrorsContext = createContext<Record<string, string>>({});
export const useFieldError = (name: string) => useContext(ErrorsContext)[name.replace(/(\[\]|\|json)$/, "")];

/**
 * Field naming: `name[]` collects several values, `name|json` holds JSON, and plain
 * checkboxes are always sent as true or false.
 */
export function formToObject(form: HTMLFormElement): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const box of form.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name]')) {
    if (box.name.endsWith("[]")) out[box.name.slice(0, -2)] ??= [];
    else out[box.name] = box.checked;
  }
  for (const [name, value] of new FormData(form)) {
    if (typeof value !== "string") continue;
    if (name.endsWith("[]")) ((out[name.slice(0, -2)] ??= []) as string[]).push(value);
    else if (name.endsWith("|json")) out[name.slice(0, -5)] = JSON.parse(value);
    else if (typeof out[name] !== "boolean") out[name] = value;
  }
  return out;
}

export function CopyLink({ link, message }: { link: string; message?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border border-tint-deep bg-tint p-4">
      {message && <p className="mb-2 text-sm">{message}</p>}
      <div className="flex gap-2">
        <input readOnly value={link} aria-label="One-time link" className="control text-sm" onFocus={(e) => e.target.select()} />
        <button
          type="button"
          className={buttonClass("secondary", "md", "shrink-0")}
          onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true), () => toast("Select the link and copy it.", true))}
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

type Props = {
  action: string;
  method?: "POST" | "PATCH" | "PUT";
  submitLabel: string;
  children: ReactNode;
  /** Values sent with every submission, such as a record id. */
  extra?: Record<string, unknown>;
  /** Send files as multipart form data instead of JSON. */
  multipart?: boolean;
  reset?: boolean;
  /** Where to go afterwards. `hard` reloads, which is needed when the session changes. */
  redirectTo?: string;
  hard?: boolean;
  /** The request signs someone in, so make sure the browser kept the session before moving on. */
  startsSession?: boolean;
  /** Replaces the form with its success message. */
  finish?: boolean;
  className?: string;
  footer?: ReactNode;
};

export function ApiForm({
  action, method = "POST", submitLabel, children, extra, multipart, reset, redirectTo, hard, startsSession, finish, className = "space-y-4", footer,
}: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  /** Where to sign in again when the browser dropped the new session. */
  const [signInAt, setSignInAt] = useState<string>();
  const [done, setDone] = useState<{ message?: string; link?: string }>();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    setBusy(true);
    setError(undefined);
    setSignInAt(undefined);
    setErrors({});
    const body = multipart ? new FormData(form) : { ...formToObject(form), ...extra };
    const { ok, data } = await request(action, method, body);

    if (!ok) {
      setBusy(false);
      setError(data.error ?? "Something went wrong. Please try again.");
      setErrors(data.fields ?? {});
      const first = Object.keys(data.fields ?? {}).find((f) => form.querySelector(`[name="${f}"]`));
      requestAnimationFrame(() => form.querySelector<HTMLElement>(first ? `[name="${first}"]` : '[role="alert"]')?.focus());
      return;
    }

    if (startsSession && !(await sessionKept())) {
      setBusy(false);
      // A sign-in page reopens itself. Anything else, such as a used invitation, goes to the right sign-in page.
      setSignInAt(action.endsWith("/login") ? window.location.href : portalLoginPath(portalForPath(data.redirectTo)));
      setError(sessionLostMessage());
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[role="alert"]')?.focus());
      return;
    }

    const target = redirectTo ?? (hard ? data.redirectTo : undefined);
    if (hard && target) return window.location.assign(target);
    setBusy(false);
    if (data.link || finish) setDone(data);
    else {
      if (data.message) toast(data.message);
      form.closest("dialog")?.close();
    }
    if (reset) form.reset();
    if (target) router.push(target);
    router.refresh();
  }

  if (done?.link) return <CopyLink link={done.link} message={done.message} />;
  if (done) {
    return (
      <div role="status" className="rounded-2xl border border-tint-deep bg-tint p-6">
        <CircleCheck className="mb-3 size-8 text-brand" aria-hidden="true" />
        <p className="text-lg font-medium text-ink">{done.message}</p>
      </div>
    );
  }

  return (
    <ErrorsContext.Provider value={errors}>
      <form ref={formRef} onSubmit={submit} className={className} aria-busy={busy}>
        {error && (
          <p role="alert" tabIndex={-1} className="flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800">
            <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <span>{error}{signInAt && <span className="mt-2 block"><OpenInTab href={signInAt} /></span>}</span>
          </p>
        )}
        {children}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button className={buttonClass("primary")} disabled={busy}>
            {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
            {submitLabel}
          </button>
          {footer}
        </div>
      </form>
    </ErrorsContext.Provider>
  );
}
