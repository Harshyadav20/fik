import Link from "next/link";
import { Logo } from "@/components/ui";
import { SITE_SUBTITLE, TAGLINE } from "@/lib/constants";
import type { Settings } from "@/lib/setting-keys";

const GROUPS = [
  { title: "Discover", links: [["/campaigns", "Campaigns"], ["/events", "Events"], ["/competitions", "Competitions"], ["/donation-drives", "Donation drives"], ["/activities", "Initiatives"]] },
  { title: "Organisation", links: [["/about", "About us"], ["/mission-vision", "Mission and vision"], ["/impact", "Our impact"], ["/gallery", "Gallery"], ["/contact", "Contact"]] },
  { title: "For NGOs", links: [["/ngos", "Partner directory"], ["/contact", "Become a partner"]] },
  { title: "Your account", links: [["/volunteer", "Join as a volunteer"], ["/login", "Sign in"], ["/register", "Create an account"]] },
] as const;

export function Footer({ settings }: { settings: Settings }) {
  const socials = [
    [settings.facebookUrl, "Facebook"], [settings.instagramUrl, "Instagram"], [settings.youtubeUrl, "YouTube"],
  ].filter(([url]) => url);
  return (
    <footer className="on-dark bg-ink text-white">
      <div className="wrap grid gap-x-16 gap-y-12 pb-12 pt-16 lg:grid-cols-[1fr_2.3fr]">
        <div>
          <Logo dark />
          <p className="mt-5 max-w-xs text-white/75">Volunteering, campaigns and community organisations, all in one place.</p>
          <address className="mt-5 space-y-1 not-italic text-white/75">
            {settings.contactEmail && <p><a className="hover:text-white hover:underline" href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></p>}
            {settings.contactPhone && <p><a className="hover:text-white hover:underline" href={`tel:${settings.contactPhone.replace(/[^+\d]/g, "")}`}>{settings.contactPhone}</a></p>}
            {settings.contactAddress && <p className="max-w-xs whitespace-pre-line">{settings.contactAddress}</p>}
          </address>
          {socials.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-4">
              {socials.map(([url, label]) => <li key={label}><a className="font-semibold hover:underline" href={url} rel="noopener noreferrer" target="_blank">{label}</a></li>)}
            </ul>
          )}
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <h2 className="text-base">{group.title}</h2>
              <ul className="mt-3 space-y-0.5">
                {group.links.map(([href, label]) => <li key={label}><Link href={href} className="inline-block py-1.5 text-white/75 hover:text-white hover:underline">{label}</Link></li>)}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="wrap">
        <div className="flex flex-wrap justify-between gap-x-10 gap-y-3 border-t border-white/15 py-7 text-sm text-white/75">
          <p>© {new Date().getFullYear()} EcoCare Mission. {SITE_SUBTITLE}.<br />{TAGLINE}</p>
          <p className="lg:text-right">
            <Link href="/privacy" className="hover:text-white hover:underline">Privacy policy</Link> <span aria-hidden="true" className="px-1.5">|</span> <Link href="/terms" className="hover:text-white hover:underline">Terms and conditions</Link>
            <br />Images are illustrative unless posted with an event or campaign.
          </p>
        </div>
      </div>
    </footer>
  );
}
