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
      <label className="adm-check"><input type="checkbox" name="announcementOn" defaultChecked={s.announcementOn} /> 在所有前台页面顶部显示公告条</label>
      <Field id="announcement" label="公告" value={s.announcement} placeholder="例如：每天都有新应用上架" hint="一句话，开关打开时显示在站点顶部。" />
      <Field id="announcementUrl" label="公告链接" value={s.announcementUrl} placeholder="https://…" hint="可选。填写后整个公告条可点击。" />
      <Field id="siteName" label="站点名" value={s.siteName} placeholder="GetFoss" hint="显示在页脚和管理后台。留空使用内置名称。" />
      <Field id="tagline" label="标语" value={s.tagline} placeholder="免费开源应用，每日更新" hint="页脚站点名下的一句话。留空则隐藏。" />
      <Field id="contactEmail" label="联系邮箱" value={s.contactEmail} placeholder="you@example.com" hint="显示在联系页面。留空使用内置地址。" />
      {state?.error && <p className="check-msg bad" role="alert">{state.error}</p>}
      {state?.ok && <p className="check-msg ok" role="status">{state.ok}</p>}
      <button type="submit" className="btn-dl" disabled={pending}>{pending ? "保存中…" : "保存"}</button>
    </form>
  );
}
