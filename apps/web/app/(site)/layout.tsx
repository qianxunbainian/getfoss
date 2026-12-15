import Link from "@/components/Link";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { ToTop } from "@/components/ToTop";
import { MobileNav } from "@/components/MobileNav";
import { JsonLd } from "@/components/JsonLd";
import { siteSchema } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { Analytics } from "@/components/Analytics";
import { StarPrompt } from "@/components/StarPrompt";
import { Translator } from "@/components/Translator";
import { SponsorBar } from "@/components/SponsorBar";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { getSettings } from "@/lib/admin/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <>
      <JsonLd data={siteSchema()} />
      <Sidebar />
      <main className="wrap">
        <AnnouncementBar />
        <SponsorBar />
        <Header repo={SITE.repo || undefined} />
        {children}
        <footer className="site-foot">
          {(s.siteName || s.tagline) && (
            <p className="site-foot-brand">
              {s.siteName && <b>{s.siteName}</b>}
              {s.tagline && <span>{s.tagline}</span>}
            </p>
          )}
          <Link href="/categories">Categories</Link><Link href="/get-app?download=1">Get the app</Link><Link href="/submit">Submit an app</Link><Link href="/sponsor">Sponsor</Link><Link href="/about">About</Link><Link href="/privacy">Privacy policy</Link><Link href="/terms">Terms</Link><Link href="/refund">Refund policy</Link><Link href="/contact">Contact</Link>
        </footer>
      </main>
      <MobileNav />
      <ToTop />
      <Translator />
      <Analytics />
      {SITE.repo && <StarPrompt repo={SITE.repo} />}
    </>
  );
}
