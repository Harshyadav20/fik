import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { ROLE_HOME } from "@/lib/constants";
import { getCurrentUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);
  return (
    <div className="flex min-h-dvh flex-col">
      {settings.announcement && (
        <p className="bg-ink px-4 py-2.5 text-center text-sm font-medium text-white">{settings.announcement}</p>
      )}
      <Header home={user ? ROLE_HOME[user.role] : null} />
      <main id="main" className="flex-1">{children}</main>
      <Footer settings={settings} />
    </div>
  );
}
