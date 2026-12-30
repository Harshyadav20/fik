"use client";

import clsx from "clsx";
import {
  Award, Bell, Building2, CalendarCheck, CalendarDays, ChartColumn, ChevronRight, ClipboardList, ExternalLink, FileBadge, HandHeart, History, Images, LayoutDashboard,
  LogOut, Mail, MapPinned, Menu, PackageOpen, ScrollText, Settings, Sprout, UserCog, UserRound, Users, X, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { Logo, buttonClass } from "@/components/ui";
import type { Role } from "@/db/schema";
import { ROLE_HOME, ROLE_LABELS } from "@/lib/constants";

type NavItem = [href: string, label: string, icon: LucideIcon];
type NavGroup = { title?: string; items: NavItem[] };

const PERSONAL: NavItem[] = [
  ["/dashboard/events", "My events", CalendarCheck],
  ["/dashboard/history", "History", History],
  ["/dashboard/certificates", "Certificates", Award],
  ["/dashboard/ngo-certificates", "NGO certificates", FileBadge],
];
const ACCOUNT: NavItem[] = [
  ["/dashboard/notifications", "Notifications", Bell],
  ["/dashboard/profile", "Profile and security", UserRound],
];
const WORKSPACE: NavItem = ["/ngo", "NGO workspace", Building2];

const NAV: Record<Role, NavGroup[]> = {
  volunteer: [{ items: [["/dashboard", "Overview", LayoutDashboard]] }, { title: "My volunteering", items: PERSONAL }, { title: "Account", items: ACCOUNT }],
  coordinator: [
    {
      items: [
        ["/coordinator", "Overview", LayoutDashboard],
        ["/coordinator/events", "Assigned events", CalendarDays],
        ["/coordinator/registrations", "Registrations", ClipboardList],
        ["/coordinator/gallery", "Photos and videos", Images],
      ],
    },
    { title: "My volunteering", items: PERSONAL },
    { title: "Account", items: ACCOUNT },
  ],
  super_admin: [
    { items: [["/admin", "Overview", LayoutDashboard], ["/admin/reports", "Reports", ChartColumn]] },
    {
      title: "People",
      items: [
        ["/admin/users", "Users", Users],
        ["/admin/volunteers", "Volunteers", HandHeart],
        ["/admin/coordinators", "Coordinators", UserCog],
        ["/admin/ngos", "NGO partners", Building2],
      ],
    },
    {
      title: "Operations",
      items: [
        ["/admin/activities", "Initiatives", Sprout],
        ["/admin/events", "Events", CalendarDays],
        ["/admin/registrations", "Registrations", ClipboardList],
        ["/admin/donations", "Donations", PackageOpen],
        ["/admin/centres", "Collection centres", MapPinned],
        ["/admin/certificates", "Certificates", Award],
        ["/admin/ngo-certificates", "NGO certificates", FileBadge],
      ],
    },
    {
      title: "Website",
      items: [
        ["/admin/gallery", "Gallery", Images],
        ["/admin/messages", "Messages", Mail],
        ["/admin/settings", "Settings", Settings],
        ["/admin/audit", "Audit log", ScrollText],
      ],
    },
    { title: "Account", items: ACCOUNT },
  ],
};

/** The four places each role goes most, kept within thumb reach on phones. */
const TABS: Record<Role, NavItem[]> = {
  volunteer: [
    ["/dashboard", "Home", LayoutDashboard],
    ["/dashboard/events", "My events", CalendarCheck],
    ["/dashboard/certificates", "Certificates", Award],
    ["/dashboard/notifications", "Alerts", Bell],
  ],
  coordinator: [
    ["/coordinator", "Home", LayoutDashboard],
    ["/coordinator/events", "Events", CalendarDays],
    ["/coordinator/registrations", "Requests", ClipboardList],
    ["/dashboard/notifications", "Alerts", Bell],
  ],
  super_admin: [
    ["/admin", "Home", LayoutDashboard],
    ["/admin/events", "Events", CalendarDays],
    ["/admin/registrations", "Requests", ClipboardList],
    ["/admin/messages", "Messages", Mail],
  ],
};

const TAB = "relative flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-center text-[.8125rem] leading-tight font-medium text-muted aria-[current=page]:font-bold aria-[current=page]:text-brand aria-expanded:font-bold aria-expanded:text-brand";

export function Shell({ user, unread, managesNgo, children }: { user: { name: string; role: Role }; unread: number; managesNgo: boolean; children: ReactNode }) {
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const isCurrent = (href: string) =>
    pathname === href || (!["/dashboard", "/coordinator", "/admin"].includes(href) && pathname.startsWith(`${href}/`));
  const unreadDot = unread > 0 && <span className="absolute left-1/2 top-2.5 ml-1.5 size-2.5 rounded-full bg-marigold ring-2 ring-white" />;

  // People who run an NGO come here for its workspace, so it sits next to their overview.
  const groups = NAV[user.role].map((group, i) => (managesNgo && i === 0 ? { ...group, items: [...group.items, WORKSPACE] } : group));
  const tabs = managesNgo && user.role === "volunteer" ? TABS.volunteer.map((tab) => (tab[0] === "/dashboard/certificates" ? (["/ngo", "NGO", Building2] as NavItem) : tab)) : TABS[user.role];
  const roleLabel = managesNgo && user.role === "volunteer" ? "NGO manager" : ROLE_LABELS[user.role];
  const items = groups.flatMap((g) => g.items);
  const current = items.find(([href]) => isCurrent(href));
  const deeper = current && pathname !== current[0] ? (pathname.endsWith("/new") ? "New" : pathname.endsWith("/edit") ? "Edit" : "Details") : null;
  const initials = user.name.split(/\s+/).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase();

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <div className="flex h-16 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
        <Link href="/" aria-label="EcoCare Mission website"><Logo /></Link>
        <Link href="/dashboard/notifications" className={buttonClass("ghost", "sm", "relative px-2.5!")} aria-label={`Notifications, ${unread} unread`}>
          <Bell className="size-5" aria-hidden="true" />{unreadDot}
        </Link>
      </div>

      <aside id="sidebar" className={clsx("border-line bg-white max-lg:fixed max-lg:inset-x-0 max-lg:bottom-16 max-lg:top-0 max-lg:z-30 max-lg:overflow-y-auto lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r", !open && "max-lg:hidden")}>
        <div className="flex h-16 shrink-0 items-center px-4 lg:border-b lg:border-line"><Link href="/" aria-label="EcoCare Mission website"><Logo /></Link></div>
        <nav aria-label="Dashboard" className="flex-1 space-y-4 overflow-y-auto px-2.5 py-4">
          {groups.map((group, i) => (
            <div key={group.title ?? i}>
              {group.title && <h2 className="px-3 pb-1 text-xs font-semibold tracking-normal text-muted">{group.title}</h2>}
              <ul>
                {group.items.map(([href, label, Icon]) => (
                  <li key={href}>
                    <Link href={href} aria-current={isCurrent(href) ? "page" : undefined} className="flex min-h-11 items-center gap-3 rounded-md px-3 text-[.9375rem] font-medium text-ink-soft transition-colors hover:bg-canvas aria-[current=page]:bg-tint aria-[current=page]:font-bold aria-[current=page]:text-brand-dark lg:min-h-9">
                      <Icon className="size-[1.1rem] shrink-0" aria-hidden="true" />
                      {label}
                      {href.endsWith("/notifications") && unread > 0 && <span className="ml-auto rounded bg-marigold px-1.5 text-xs font-bold text-ink">{unread}<span className="sr-only"> unread</span></span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-line p-2.5">
          <div className="flex items-center gap-3 px-2 py-1.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-ink text-sm font-bold text-white" aria-hidden="true">{initials}</span>
          <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-[.9375rem] font-semibold">{user.name}</p><p className="mt-0.5 text-sm text-muted">{roleLabel}</p></div>
          </div>
          <ActionButton url="/api/auth/logout" method="POST" hard redirectTo="/" className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-[.9375rem] font-medium text-ink-soft transition-colors hover:bg-canvas lg:min-h-9"><LogOut className="size-[1.1rem]" aria-hidden="true" />Sign out</ActionButton>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="flex min-h-12 items-center justify-between gap-4 px-4 max-lg:pt-3 sm:px-7 lg:sticky lg:top-0 lg:z-20 lg:h-16 lg:border-b lg:border-line lg:bg-canvas">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-x-1.5 text-[.9375rem] text-muted">
              {current && current[0] !== ROLE_HOME[user.role] ? (
                <>
                  <li><Link href={ROLE_HOME[user.role]} className="py-1 hover:text-ink hover:underline">Overview</Link></li>
                  <li className="flex items-center gap-1.5"><ChevronRight className="size-4" aria-hidden="true" />{deeper ? <Link href={current[0]} className="py-1 hover:text-ink hover:underline">{current[1]}</Link> : <span className="font-semibold text-ink" aria-current="page">{current[1]}</span>}</li>
                  {deeper && <li className="flex items-center gap-1.5"><ChevronRight className="size-4" aria-hidden="true" /><span className="font-semibold text-ink" aria-current="page">{deeper}</span></li>}
                </>
              ) : <li className="font-semibold text-ink" aria-current="page">Overview</li>}
            </ol>
          </nav>
          <div className="flex items-center gap-1 max-lg:hidden">
            <Link href="/" className={buttonClass("ghost", "sm")}>View website <ExternalLink className="size-4" aria-hidden="true" /></Link>
            <Link href="/dashboard/notifications" className={buttonClass("ghost", "sm", "relative px-2.5!")} aria-label={`Notifications, ${unread} unread`}><Bell className="size-5" aria-hidden="true" />{unreadDot}</Link>
          </div>
        </div>
        <main id="main" className="px-4 pb-28 pt-5 sm:px-7 lg:pb-16 lg:pt-8">
          <div className="mx-auto max-w-[78rem]">{children}</div>
        </main>
      </div>

      <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map(([href, label, Icon]) => (
          <Link key={href} href={href} aria-current={isCurrent(href) && !open ? "page" : undefined} className={TAB}>
            <Icon className="size-5" aria-hidden="true" />
            {label}
            {href.endsWith("/notifications") && unread > 0 && <>{unreadDot}<span className="sr-only">{unread} unread</span></>}
          </Link>
        ))}
        <button type="button" aria-expanded={open} aria-controls="sidebar" className={TAB} onClick={() => setOpenAt(open ? null : pathname)}>
          {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          {open ? "Close" : "Menu"}
        </button>
      </nav>
    </div>
  );
}
