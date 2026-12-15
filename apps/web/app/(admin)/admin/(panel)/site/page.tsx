import { SiteForm } from "@/components/admin/SiteForm";
import { getSettings } from "@/lib/admin/settings";

export const metadata = { title: "站点设置" };
export const dynamic = "force-dynamic";

export default async function Site() {
  const s = await getSettings();
  const st = (on: boolean) => <span className={`adm-pill ${on ? "on" : ""}`}>{on ? "开" : "关"}</span>;
  return (
    <>
      <h1 className="adm-h1">站点设置</h1>
      <div className="adm-cols">
        <section className="card pad">
          <h2 className="h2">公告与站点信息</h2>
          <SiteForm s={s} />
        </section>
        <section className="card pad">
          <h2 className="h2">状态</h2>
          <dl className="spec">
            <dt>公告条</dt><dd>{st(s.announcementOn && !!s.announcement)}</dd>
            <dt>站点名</dt><dd>{s.siteName || "内置"}</dd>
            <dt>标语</dt><dd>{s.tagline || "未设置"}</dd>
            <dt>联系邮箱</dt><dd>{s.contactEmail || "内置"}</dd>
          </dl>
          <p className="adm-hint">修改后一分钟内在前台生效，无需重新部署。</p>
        </section>
      </div>
    </>
  );
}
