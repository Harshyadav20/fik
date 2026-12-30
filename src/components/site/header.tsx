"use client";

import clsx from "clsx";
import { CalendarDays, ChevronDown, Images, Menu, PackageOpen, Search, Trophy, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo, buttonClass } from "@/components/ui";

const DISCOVER: [href: string, label: string, text: string, icon: LucideIcon][] = [
  ["/campaigns", "Campaigns", "Run by partner NGOs near you", Search],
  ["/events", "Events", "Organised by EcoCare Mission", CalendarDays],
  ["/competitions", "Competitions", "Challenges and contests to enter", Trophy],
  ["/donation-drives", "Donation drives", "Give goods that are needed now", PackageOpen],
  ["/gallery", "Gallery", "Photos and videos from the field", Images],
];
const MAIN = [["/activities", "Initiatives"], ["/ngos", "NGOs"], ["/impact", "Our Impact"]] as const;
const MORE = [["/about", "About us"], ["/mission-vision", "Mission and vision"], ["/contact", "Contact"]] as const;

export function Header({ home }: { home: string | null }) {
  const pathname = usePathname();
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const [discoverAt, setDiscoverAt] = useState<string | null>(null);
  const menu = menuAt === pathname, discover = discoverAt === pathname;
  const discoverRef = useRef<HTMLLIElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const discoverButton = useRef<HTMLButtonElement>(null);
  const close = () => { setMenuAt(null); setDiscoverAt(null); };

  useEffect(() => {
    if (!menu && !discover) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuAt(null); setDiscoverAt(null);
      (menu ? menuButton : discoverButton).current?.focus();
    };
    const outside = (e: PointerEvent) => {
      if (discover && !discoverRef.current?.contains(e.target as Node)) setDiscoverAt(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", outside);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", outside); };
  }, [menu, discover]);

  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);
  const inDiscover = DISCOVER.some(([href]) => current(href));
  const item = "flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 font-semibold transition-colors hover:bg-ink/[.06] aria-[current=page]:text-brand";

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-canvas">
      <div className="wrap flex min-h-[4.75rem] items-center gap-3 sm:gap-6 xl:gap-10">
        <Link href="/" aria-label="EcoCare Mission home"><Logo /></Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            <li ref={discoverRef} className="relative">
              <button ref={discoverButton} type="button" aria-expanded={discover} aria-controls="discover-menu" onClick={() => setDiscoverAt(discover ? null : pathname)} className={clsx(item, inDiscover && "text-brand", discover && "bg-ink/[.06]")}>
                Discover <ChevronDown className={clsx("size-4 transition-transform", discover && "rotate-180")} aria-hidden="true" />
              </button>
              <ul id="discover-menu" className={clsx("absolute left-0 top-full z-10 mt-2.5 w-[21rem] rounded-2xl border border-line bg-white p-2 shadow-lift", !discover && "hidden")}>
                {DISCOVER.map(([href, label, text, Icon]) => (
                  <li key={href}>
                    <Link href={href} onClick={close} aria-current={current(href)} className="group flex items-center gap-3.5 rounded-lg p-2.5 transition-colors hover:bg-canvas aria-[current=page]:bg-tint">
                      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-tint text-brand"><Icon className="size-5" aria-hidden="true" /></span>
                      <span className="leading-snug"><b className="block font-semibold">{label}</b><span className="text-sm text-muted">{text}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
            {MAIN.map(([href, label]) => <li key={href}><Link href={href} aria-current={current(href)} className={item}>{label}</Link></li>)}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-0.5 sm:gap-2">
          <Link href={home ?? "/login"} className={clsx(item, "max-sm:px-2.5")}>{home ? "Dashboard" : "Sign in"}</Link>
          <Link href={home ? "/events" : "/volunteer"} className={buttonClass("primary", "md", "max-md:hidden")}>{home ? "Find an event" : "Join as a volunteer"}</Link>
          <button ref={menuButton} type="button" aria-expanded={menu} aria-controls="mobile-menu" aria-label={menu ? "Close menu" : "Open menu"}
            className="-mr-2 grid size-12 place-items-center rounded-lg hover:bg-ink/[.06] lg:hidden" onClick={() => setMenuAt(menu ? null : pathname)}>
            {menu ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>
      <nav id="mobile-menu" aria-label="Mobile" className={clsx("border-t border-line bg-canvas lg:hidden", !menu && "hidden")}>
        <div className="wrap max-h-[calc(100dvh-4.8rem)] overflow-y-auto pb-7 pt-4">
          <ul className="card divide-y divide-line px-4">
            {[...DISCOVER.map(([href, label, , Icon]) => [href, label, Icon] as const), ...MAIN.map(([href, label]) => [href, label, null] as const)].map(([href, label, Icon]) => (
              <li key={href}>
                <Link href={href} onClick={close} aria-current={current(href)} className="flex min-h-13 items-center gap-3 text-lg font-semibold aria-[current=page]:text-brand">
                  {Icon && <Icon className="size-5 text-brand" aria-hidden="true" />}{label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-3 grid grid-cols-2 gap-x-6 px-1">
            {MORE.map(([href, label]) => <li key={href}><Link href={href} onClick={close} aria-current={current(href)} className="flex min-h-11 items-center font-medium text-muted aria-[current=page]:text-brand">{label}</Link></li>)}
          </ul>
          <Link href="/volunteer" onClick={close} className={buttonClass("primary", "lg", "mt-4 w-full md:hidden")}>Join as a volunteer</Link>
        </div>
      </nav>
    </header>
  );
}
