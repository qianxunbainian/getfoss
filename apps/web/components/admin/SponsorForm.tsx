"use client";
import { useActionState } from "react";
import { addSponsor } from "@/app/(admin)/admin/actions";

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function SponsorForm() {
  const [state, action, pending] = useActionState(addSponsor, undefined);
  const today = new Date();
  const month = new Date(today.getTime() + 30 * 86_400_000);
  return (
    <form action={action} className="adm-spon-form">
      <div><label htmlFor="sp-repo">应用（owner/name）</label><input id="sp-repo" name="repo" placeholder="Setups-Works/Naazhi" autoComplete="off" spellCheck={false} required /></div>
      <div><label htmlFor="sp-name">赞助方（付费方）</label><input id="sp-name" name="sponsor" placeholder="某某公司" maxLength={80} required /></div>
      <div><label htmlFor="sp-start">开始日期</label><input id="sp-start" name="start" type="date" defaultValue={iso(today)} required /></div>
      <div><label htmlFor="sp-end">结束日期</label><input id="sp-end" name="end" type="date" defaultValue={iso(month)} required /></div>
      <div><label htmlFor="sp-amt">价格（不公开）</label><input id="sp-amt" name="amount" placeholder="$49 / 月" maxLength={60} /></div>
      <div><label htmlFor="sp-note">备注（不公开）</label><input id="sp-note" name="note" placeholder="发票号、联系人…" maxLength={300} /></div>
      {state?.error && <p className="check-msg bad" role="alert" style={{ gridColumn: "1/-1" }}>{state.error}</p>}
      {state?.ok && <p className="check-msg ok" role="status" style={{ gridColumn: "1/-1" }}>{state.ok}</p>}
      <button type="submit" className="btn-dl" disabled={pending}>{pending ? "添加中…" : "添加赞助位"}</button>
    </form>
  );
}
