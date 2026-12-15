import { SiteForm } from "@/components/admin/SiteForm";
import { getSettings } from "@/lib/admin/settings";

export const metadata = { title: "Site" };
export const dynamic = "force-dynamic";

export default async function Site() {
  const s = await getSettings();
  const st = (on: boolean) => <span className={`adm-pill ${on ? "on" : ""}`}>{on ? "On" : "Off"}</span>;
  return (
    <>
      <h1 className="adm-h1">Site</h1>
      <div className="adm-cols">
        <section className="card pad">
          <h2 className="h2">Announcement &amp; site info</h2>
          <SiteForm s={s} />
        </section>
        <section className="card pad">
          <h2 className="h2">Status</h2>
          <dl className="spec">
            <dt>Announcement bar</dt><dd>{st(s.announcementOn && !!s.announcement)}</dd>
            <dt>Site name</dt><dd>{s.siteName || "Built-in"}</dd>
            <dt>Tagline</dt><dd>{s.tagline || "Not set"}</dd>
            <dt>Contact email</dt><dd>{s.contactEmail || "Built-in"}</dd>
          </dl>
          <p className="adm-hint">Changes show on public pages within a minute, no redeploy needed.</p>
        </section>
      </div>
    </>
  );
}
