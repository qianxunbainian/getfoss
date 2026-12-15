import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { abs, breadcrumbSchema } from "@/lib/seo";
import Link from "@/components/Link";
import { SITE } from "@/lib/site";
import { getSettings } from "@/lib/admin/settings";

export const metadata: Metadata = { alternates: { canonical: "/contact" }, description: "Report a wrong download, a missing app or ask for removal.", title: "Contact" };

export default async function Contact() {
  const email = (await getSettings()).contactEmail || SITE.email;
  return (
    <article className="prose">
      <JsonLd data={[{ "@context": "https://schema.org", "@type": "ContactPage", name: "Contact", url: abs("/contact") }, breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }])]} />
      <h1>Contact</h1>
      <p className="lead">Found a wrong download, a missing app, or want an app removed? Tell us.</p>

      <div className="contact-grid">
        {SITE.repo && (
          <a className="card pad" href={`${SITE.repo}/issues/new`} target="_blank" rel="noreferrer">
            <b>Open an issue</b><span>Best for bugs, wrong listings and feature ideas.</span>
          </a>
        )}
        {email && (
          <a className="card pad" href={`mailto:${email}`}>
            <b>Email</b><span>{email}</span>
          </a>
        )}
        <Link className="card pad" href="/submit">
          <b>Add or check an app</b><span>See if your repo qualifies, and why not if it doesn’t.</span>
        </Link>
      </div>

      {!SITE.repo && !email && (
        <p className="note-box">Contact details haven’t been configured yet. Set <code>repo</code> and <code>email</code> in <code>lib/site.ts</code>.</p>
      )}

      <h2>Removal requests</h2>
      <p>GetFoss only links to public GitHub releases. To stop an app being listed, make the repository private, archive it, or remove the release files, and the next daily refresh drops it. For anything else, get in touch.</p>
    </article>
  );
}
