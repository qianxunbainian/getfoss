"use client";
import { useActionState } from "react";
import { saveIntegrations } from "@/app/(admin)/admin/actions";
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

export function IntegrationsForm({ s }: { s: Settings }) {
  const [state, action, pending] = useActionState(saveIntegrations, undefined);
  return (
    <form action={action} className="adm-form">
      <label className="adm-check"><input type="checkbox" name="track" defaultChecked={s.track} /> 内置统计（页面浏览、来源、UTM、外链点击——无 Cookie）</label>
      <Field id="ga4" label="Google Analytics 4 衡量 ID" value={s.ga4} placeholder="G-XXXXXXXXXX" hint="Analytics → 管理 → 数据流 → 网站 → 衡量 ID。" />
      <Field id="clarity" label="Microsoft Clarity 项目 ID" value={s.clarity} placeholder="abc123xyz9" hint="Clarity → 设置 → 概览 → 项目 ID（热力图和会话录制）。" />
      <Field id="adsense" label="Google AdSense 发布商 ID" value={s.adsense} placeholder="ca-pub-1234567890123456" hint="AdSense → 账户 → 账户信息。开启后会启用 ads.txt、广告脚本和隐私页的广告说明。" />
      <Field id="adsenseSlot" label="AdSense 侧栏广告单元 ID" value={s.adsenseSlot} placeholder="1234567890" hint="AdSense → 广告 → 按广告单元 → 展示广告 → data-ad-slot 编号。显示在应用页「相似应用」下方。" />
      <Field id="googleVerify" label="Google Search Console 验证" value={s.googleVerify} placeholder="粘贴 meta 标记或只粘贴其 content 值" hint="Search Console → 添加资源 → 网址前缀 → HTML 标记。" />
      <Field id="bingVerify" label="Bing 网站管理员验证" value={s.bingVerify} placeholder="32 位代码" hint="Bing 网站管理员工具 → 添加站点 → HTML meta 标记（msvalidate.01）。" />
      {state?.error && <p className="check-msg bad" role="alert">{state.error}</p>}
      {state?.ok && <p className="check-msg ok" role="status">{state.ok}</p>}
      <button type="submit" className="btn-dl" disabled={pending}>{pending ? "保存中…" : "保存"}</button>
    </form>
  );
}
