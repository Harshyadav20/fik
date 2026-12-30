"use client";

import clsx from "clsx";
import { ImagePlus, LoaderCircle, Plus, Trash2, X } from "lucide-react";
import { useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { toast } from "@/components/toaster";
import { buttonClass } from "@/components/ui";
import type { Option } from "@/lib/options";
import { useFieldError } from "./api-form";
import { request } from "./request";

type Shell = { label: string; name: string; hint?: ReactNode; className?: string };

function useField(name: string, hint?: ReactNode) {
  const id = useId();
  const error = useFieldError(name);
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  return { id, error, props: { id, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy } as const };
}

function FieldShell({ id, label, required, hint, error, className, children }: {
  id: string; label: string; required?: boolean; hint?: ReactNode; error?: string; className?: string; children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-[.9375rem] font-semibold">
        {label} {!required && <span className="font-normal text-muted">(optional)</span>}
      </label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}

export function Field({ label, hint, className, name, ...input }: Shell & Omit<ComponentProps<"input">, "name">) {
  const { id, error, props } = useField(name, hint);
  return (
    <FieldShell {...{ id, label, hint, error, className }} required={input.required}>
      <input {...input} {...props} className="control" />
    </FieldShell>
  );
}

/** A password box that can show what was typed, which prevents most login mistakes on phones. */
export function PasswordField({ label, hint, className, name, ...input }: Shell & Omit<ComponentProps<"input">, "name" | "type">) {
  const { id, error, props } = useField(name, hint);
  const [visible, setVisible] = useState(false);
  return (
    <FieldShell {...{ id, label, hint, error, className }} required={input.required}>
      <div className="relative">
        <input {...input} {...props} type={visible ? "text" : "password"} autoCapitalize="none" spellCheck={false} className="control pr-20!" />
        <button type="button" onClick={() => setVisible(!visible)} className="absolute inset-y-1 right-1 rounded-lg px-3.5 text-sm font-semibold text-brand hover:bg-tint">
          {visible ? "Hide" : "Show"}<span className="sr-only"> password</span>
        </button>
      </div>
    </FieldShell>
  );
}

export function TextArea({ label, hint, className, name, ...input }: Shell & Omit<ComponentProps<"textarea">, "name">) {
  const { id, error, props } = useField(name, hint);
  return (
    <FieldShell {...{ id, label, hint, error, className }} required={input.required}>
      <textarea rows={4} {...input} {...props} className="control" />
    </FieldShell>
  );
}


export function Select({ label, hint, className, name, options, placeholder, ...input }: Shell & {
  options: Option[]; placeholder?: string;
} & Omit<ComponentProps<"select">, "name">) {
  const { id, error, props } = useField(name, hint);
  return (
    <FieldShell {...{ id, label, hint, error, className }} required={input.required}>
      <select {...input} {...props} className="control">
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </FieldShell>
  );
}

export function Checkbox({ label, name, defaultChecked, hint, required }: {
  label: ReactNode; name: string; defaultChecked?: boolean; hint?: string; required?: boolean;
}) {
  const { id, error, props } = useField(name, hint);
  return (
    <div>
      <label htmlFor={id} className="flex min-h-9 items-start gap-3 py-1">
        <input type="checkbox" {...props} required={required} defaultChecked={defaultChecked} className="mt-1 size-5 shrink-0 accent-brand" />
        <span>{label}</span>
      </label>
      {hint && <p id={`${id}-hint`} className="pl-8 text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="pl-8 text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}

export function CheckboxGroup({ legend, name, options, defaultValue = [], hint }: {
  legend: string; name: string; options: Option[]; defaultValue?: string[]; hint?: string;
}) {
  const error = useFieldError(name);
  return (
    <fieldset>
      <legend className="mb-1 text-[.9375rem] font-semibold">{legend}</legend>
      {hint && <p className="mb-2 text-sm text-muted">{hint}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label key={o.value} className="flex items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-3 transition has-checked:border-brand has-checked:bg-tint">
            <input type="checkbox" name={`${name}[]`} value={o.value} defaultChecked={defaultValue.includes(o.value)} className="size-5 accent-brand" />
            {o.label}
          </label>
        ))}
      </div>
      {error && <p className="mt-1 text-sm font-medium text-red-700">{error}</p>}
    </fieldset>
  );
}

export function RadioCards({ legend, name, options, defaultValue }: {
  legend: string; name: string; options: (Option & { hint?: string })[]; defaultValue: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[.9375rem] font-semibold">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label key={o.value} className="flex items-start gap-3 rounded-xl border border-line bg-white px-3.5 py-3 transition has-checked:border-brand has-checked:bg-tint">
            <input type="radio" name={name} value={o.value} defaultChecked={o.value === defaultValue} className="mt-0.5 size-5 accent-brand" />
            <span>
              <span className="block font-medium">{o.label}</span>
              {o.hint && <span className="block text-sm text-muted">{o.hint}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Shrinks a photo in the browser. This keeps uploads under the serverless limit and
 * drops EXIF data, including the GPS position phones embed.
 */
async function shrink(file: File, maxSide = 2000): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("Could not process the image");
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

/** File picker for multipart forms. Replaces the chosen file with a smaller copy. */
export function PhotoInput({ label, name, optional = false }: { label: string; name: string; optional?: boolean }) {
  const { id, error, props } = useField(name);
  const [preview, setPreview] = useState<string>();
  return (
    <FieldShell {...{ id, label, error }} required={!optional} hint="JPG, PNG or WebP. Large photos are resized before upload.">
      <input
        {...props}
        type="file"
        required={!optional}
        accept="image/jpeg,image/png,image/webp"
        className="control file:mr-3 file:rounded-md file:border-0 file:bg-tint file:px-3 file:py-1 file:font-semibold file:text-brand"
        onChange={async (e) => {
          const input = e.currentTarget;
          const file = input.files?.[0];
          setPreview(undefined);
          if (!file) return;
          try {
            const small = await shrink(file);
            const transfer = new DataTransfer();
            transfer.items.add(small);
            input.files = transfer.files;
            setPreview(URL.createObjectURL(small));
          } catch {
            input.value = "";
            toast("That file could not be read as an image.", true);
          }
        }}
      />
      {preview && <img src={preview} alt="Preview of the chosen photo" className="mt-2 max-h-48 rounded-xl" />}
    </FieldShell>
  );
}

/** Uploads straight away and submits the resulting address with the form. */
export function CoverImage({ label, name, defaultValue }: { label: string; name: string; defaultValue?: string | null }) {
  const { id, error, props } = useField(name);
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  return (
    <FieldShell {...{ id, label, error }} hint="Upload a photo or paste an https:// address.">
      <div className="flex gap-2">
        <input {...props} className="control" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
        <button type="button" className={buttonClass("secondary", "md", "shrink-0")} disabled={busy} onClick={() => picker.current?.click()}>
          {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-4" aria-hidden="true" />}
          Upload
        </button>
        {url && (
          <button type="button" aria-label="Remove image" className={buttonClass("ghost", "md", "shrink-0 px-3!")} onClick={() => setUrl("")}>
            <X className="size-4" />
          </button>
        )}
      </div>
      <input
        ref={picker}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            const form = new FormData();
            form.set("file", await shrink(file));
            const { ok, data } = await request("/api/uploads", "POST", form);
            if (ok && data.url) setUrl(data.url);
            else toast(data.error ?? "The upload failed.", true);
          } catch {
            toast("That file could not be read as an image.", true);
          }
          setBusy(false);
        }}
      />
      {/^(https:\/\/|\/)/.test(url) && <img src={url} alt="Current cover" className="mt-2 max-h-40 rounded-xl" />}
    </FieldShell>
  );
}

type Block = { title: string; body: string };

/** Edits a list of titled paragraphs. */
export function BlocksEditor({ label, name, defaultValue = [] }: { label: string; name: string; defaultValue?: Block[] }) {
  const [blocks, setBlocks] = useState(() => defaultValue.map((b, key) => ({ ...b, key })));
  const nextKey = useRef(defaultValue.length);
  const error = useFieldError(name);
  const update = (key: number, change: Partial<Block>) =>
    setBlocks((list) => list.map((b) => (b.key === key ? { ...b, ...change } : b)));
  return (
    <fieldset className="rounded-xl border border-line p-4">
      <legend className="px-1 font-medium">{label}</legend>
      <input type="hidden" name={`${name}|json`} value={JSON.stringify(blocks.map(({ title, body }) => ({ title, body })))} />
      <div className="space-y-3">
        {blocks.map((b, i) => (
          <div key={b.key} className="flex gap-2">
            <div className="flex-1 space-y-2">
              <input className="control" aria-label={`${label} ${i + 1} title`} placeholder="Title" required value={b.title} onChange={(e) => update(b.key, { title: e.target.value })} />
              <textarea className="control" aria-label={`${label} ${i + 1} text`} placeholder="Text" rows={2} required value={b.body} onChange={(e) => update(b.key, { body: e.target.value })} />
            </div>
            <button type="button" aria-label={`Remove ${b.title || `section ${i + 1}`}`} className={buttonClass("ghost", "md", "px-3!")} onClick={() => setBlocks((l) => l.filter((x) => x.key !== b.key))}>
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </div>
      {error && <p className="mt-2 text-sm font-medium text-red-700">{error}</p>}
      <button
        type="button"
        className={buttonClass("secondary", "sm", clsx(blocks.length > 0 && "mt-3"))}
        onClick={() => setBlocks((l) => [...l, { title: "", body: "", key: nextKey.current++ }])}
      >
        <Plus className="size-4" /> Add section
      </button>
    </fieldset>
  );
}
