"use client";
import { useActionState } from "react";
import { saveSiteInfo } from "@/app/(admin)/admin/actions";
import type { Settings } from "@/lib/admin/settings";

function Field({ id, label, hint, value, placeholder }: { id: string; label: string; hint: string; value: string; placeholder: string }) {
  return (
    <div className="adm-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} defaultValue={value} placeholder={placeholder} autoComplete="off" spellCheck={false} />
      <small>{hint}</small>
    </div>
  );
}

export function SiteForm({ s }: { s: Settings }) {
  const [state, action, pending] = useActionState(saveSiteInfo, undefined);
  return (
    <form action={action} className="adm-form">
      <label className="adm-check"><input type="checkbox" name="announcementOn" defaultChecked={s.announcementOn} /> Show the announcement bar above every public page</label>
      <Field id="announcement" label="Announcement" value={s.announcement} placeholder="e.g. New apps are added every day" hint="One short line, shown at the top of the site while the switch above is on." />
      <Field id="announcementUrl" label="Announcement link" value={s.announcementUrl} placeholder="https://…" hint="Optional. Makes the whole announcement bar clickable." />
      <Field id="siteName" label="Site name" value={s.siteName} placeholder="GetFoss" hint="Shown in the footer and the admin panel. Empty keeps the built-in name." />
      <Field id="tagline" label="Tagline" value={s.tagline} placeholder="Free and open-source apps, updated daily" hint="Short line under the site name in the footer. Empty hides it." />
      <Field id="contactEmail" label="Contact email" value={s.contactEmail} placeholder="you@example.com" hint="Shown on the contact page. Empty keeps the built-in address." />
      {state?.error && <p className="check-msg bad" role="alert">{state.error}</p>}
      {state?.ok && <p className="check-msg ok" role="status">{state.ok}</p>}
      <button type="submit" className="btn-dl" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    </form>
  );
}
