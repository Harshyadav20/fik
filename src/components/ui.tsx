import clsx from "clsx";
import { ArrowUpRight, Inbox, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "light" | "marigold" | "outline-light";

export function buttonClass(variant: Variant = "primary", size: "sm" | "md" | "lg" = "md", extra?: string) {
  return clsx(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition duration-200 active:translate-y-px disabled:opacity-60",
    size === "sm" && "min-h-10 rounded-md px-3.5 text-[.9375rem]",
    size === "md" && "min-h-12 rounded-lg px-5",
    size === "lg" && "min-h-14 rounded-xl px-6 text-[1.0625rem]",
    variant === "primary" && "bg-brand text-white hover:bg-brand-dark",
    variant === "secondary" && "border border-ink/25 bg-white text-ink hover:border-ink",
    variant === "ghost" && "text-ink hover:bg-ink/[.06]",
    variant === "danger" && "border border-red-300 bg-white text-red-700 hover:bg-red-50",
    variant === "light" && "bg-white text-ink hover:bg-sand",
    variant === "marigold" && "bg-marigold text-ink hover:bg-marigold-deep",
    variant === "outline-light" && "border border-white/40 text-white hover:border-white hover:bg-white/10",
    extra,
  );
}

/** An "e" whose crossbar is a leaf. */
export function LogoMark({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={clsx("shrink-0", className)} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#0c655b" />
      <path d="M30 22.6A10.4 10.4 0 1 0 27 27.6" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M11.5 21.2c4.6-6 12.6-6.6 18.6-1-5.6 5.4-13.4 6-18.6 1Z" fill="#f6b74b" />
    </svg>
  );
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className="flex items-center gap-2.5 whitespace-nowrap">
      <LogoMark />
      <span className={clsx("text-[1.2rem] leading-none tracking-[-.035em]", dark ? "text-white" : "text-ink")}>
        <b className="font-extrabold">EcoCare</b> <span className="font-medium">Mission</span>
      </span>
    </span>
  );
}

const TONES = {
  green: "bg-tint text-brand-dark",
  amber: "bg-marigold-tint text-[#7a4a00]",
  red: "bg-red-50 text-red-800",
  blue: "bg-sky-50 text-sky-900",
  grey: "bg-sand text-ink-soft",
};
const STATUS: Record<string, { label: string; tone: keyof typeof TONES }> = {
  pending: { label: "Pending", tone: "amber" },
  approved: { label: "Approved", tone: "green" },
  rejected: { label: "Declined", tone: "red" },
  cancelled: { label: "Cancelled", tone: "red" },
  draft: { label: "Draft", tone: "grey" },
  published: { label: "Published", tone: "green" },
  completed: { label: "Completed", tone: "blue" },
  pledged: { label: "Awaiting drop-off", tone: "amber" },
  received: { label: "Received", tone: "green" },
  revoked: { label: "Revoked", tone: "red" },
  active: { label: "Active", tone: "green" },
  inactive: { label: "Deactivated", tone: "grey" },
  hidden: { label: "Hidden", tone: "grey" },
  present: { label: "Present", tone: "green" },
  absent: { label: "Absent", tone: "grey" },
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const item = STATUS[status] ?? { label: status, tone: "grey" as const };
  return (
    <span className={clsx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-semibold", TONES[item.tone])}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />{label ?? item.label}
    </span>
  );
}

/** Says what belongs here and what to do next. */
export function EmptyState({ title, children, action, icon: Icon = Inbox }: { title: string; children?: ReactNode; action?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:p-6">
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-tint text-brand"><Icon className="size-5" aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">{title}</p>
        {children && <p className="mt-0.5 max-w-2xl text-muted">{children}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="min-w-0 max-w-3xl">
        <h1 className="break-words text-[1.75rem] tracking-[-.03em] sm:text-[2rem]">{title}</h1>
        {description && <div className="mt-1.5 text-muted">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Section({ title, description, actions, children, id }: {
  title: string; description?: string; actions?: ReactNode; children: ReactNode; id?: string;
}) {
  return (
    <section id={id} className="mb-9">
      <div className="mb-3.5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg">{title}</h2>
          {description && <p className="mt-0.5 max-w-2xl text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

type Stat = { label: string; value: ReactNode; href?: string };

/** Key figures in one divided panel. A linked figure opens the list it counts. */
export function StatGrid({ title, items }: { title?: string; items: Stat[] }) {
  return (
    <div>
      {title && <h3 className="mb-3 text-lg">{title}</h3>}
      <dl className="card flex flex-wrap gap-px overflow-hidden bg-line!">
        {items.map((item) => (
          <div key={item.label} className="group relative flex flex-[1_1_8.75rem] flex-col bg-white p-4 transition-colors has-[a:hover]:bg-tint/50 sm:p-5">
            <dt className="flex items-start justify-between gap-2 text-sm font-medium text-muted">
              {item.href ? <><Link href={item.href} className="after:absolute after:inset-0">{item.label}</Link><ArrowUpRight className="mt-0.5 size-4 shrink-0" aria-hidden="true" /></> : item.label}
            </dt>
            <dd className={clsx("mt-auto pt-2 text-[1.75rem] font-bold leading-none tracking-[-.03em] tabular-nums", String(item.value) === "0" && "text-muted")}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export type Column<T> = { header: string; cell: (row: T) => ReactNode; className?: string };

/** A table on wide screens; each row becomes a labelled card on phones. */
export function DataTable<T extends { id: string }>({ caption, columns, rows, empty }: {
  caption: string; columns: Column<T>[]; rows: T[]; empty: ReactNode;
}) {
  if (rows.length === 0) return <>{empty}</>;
  return (
    <div className="card overflow-hidden md:overflow-x-auto">
      <table className="w-full text-left text-[.9375rem] max-md:block">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-line bg-canvas max-md:sr-only">
          <tr>
            {columns.map((c) => (
              <th key={c.header} scope="col" className="whitespace-nowrap px-4 py-2.5 text-sm font-semibold text-muted first:pl-5 last:pr-5">
                {c.header === "Actions" ? <span className="sr-only">Actions</span> : c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line max-md:block">
          {rows.map((row) => (
            <tr key={row.id} className="align-top transition-colors hover:bg-canvas/70 max-md:block max-md:p-4">
              {columns.map((c) => (
                <td key={c.header} className={clsx("px-4 py-3.5 max-md:flex max-md:gap-4 max-md:px-0 max-md:py-1.5 md:first:pl-5 md:last:pr-5", c.className)}>
                  {c.header !== "Actions" && <span className="w-28 shrink-0 text-muted md:hidden" aria-hidden="true">{c.header}</span>}
                  <div className="min-w-0 max-md:flex-1">{c.cell(row)}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const withQuery = (path: string, params: Record<string, string | undefined>) => {
  const query = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
  return query.size ? `${path}?${query}` : path;
};

export function Pagination({ page, total, pageSize, params, path }: {
  page: number; total: number; pageSize: number; params: Record<string, string | undefined>; path: string;
}) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const href = (p: number) => withQuery(path, { ...params, page: String(p) });
  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-4">
      <span className="text-muted">Page {page} of {pages}, {total} in total</span>
      <span className="flex gap-2">
        {page > 1 && <Link className={buttonClass("secondary", "sm")} href={href(page - 1)}>Previous</Link>}
        {page < pages && <Link className={buttonClass("secondary", "sm")} href={href(page + 1)}>Next</Link>}
      </span>
    </nav>
  );
}

/** One-tap filter for a short list of states. Plain links, so the choice can be bookmarked. */
export function FilterTabs({ label, name, value, options, path, params = {}, all = "All" }: {
  label: string; name: string; value?: string; options: readonly (readonly [string, string])[]; path: string; params?: Record<string, string | undefined>; all?: string | null;
}) {
  const tabs = all === null ? options : [["", all] as const, ...options];
  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 rounded-lg bg-sand p-1">
        {tabs.map(([v, l]) => (
          <li key={v}>
            <Link href={withQuery(path, { ...params, [name]: v || undefined })} aria-current={(value ?? "") === v ? "true" : undefined}
              className="flex min-h-10 items-center whitespace-nowrap rounded-md px-3.5 text-[.9375rem] font-semibold text-muted transition-colors hover:text-ink aria-[current=true]:bg-white aria-[current=true]:text-ink aria-[current=true]:shadow-card">{l}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A plain GET form, so filters work without JavaScript and can be bookmarked. */
export function Filters({ children, action }: { children: ReactNode; action: string }) {
  return (
    <form action={action} className="mb-4 flex flex-wrap items-end gap-3">
      {children}
      <button className={buttonClass("secondary", "md")}>Apply</button>
    </form>
  );
}

export function FilterSelect({ label, name, value, options }: {
  label: string; name: string; value?: string; options: [string, string][];
}) {
  return (
    <label className="text-sm font-semibold">
      {label}
      <select name={name} defaultValue={value ?? ""} className="control mt-1 min-w-40 font-normal">
        <option value="">All</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export function FilterSearch({ value, placeholder }: { value?: string; placeholder: string }) {
  return (
    <label className="min-w-56 flex-1 text-sm font-semibold sm:max-w-xs">
      Search
      <input type="search" name="q" defaultValue={value} placeholder={placeholder} className="control mt-1 font-normal" />
    </label>
  );
}

export function Paragraphs({ text, className }: { text: string; className?: string }) {
  return (
    <div className={clsx("space-y-4", className)}>
      {text.split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
    </div>
  );
}
