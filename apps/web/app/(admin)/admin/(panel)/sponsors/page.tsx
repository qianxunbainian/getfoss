import Link from "next/link";
import { SponsorForm } from "@/components/admin/SponsorForm";
import { removeSponsor } from "../../actions";
import { getOverrides } from "@/lib/admin/data";

export const metadata = { title: "赞助位" };
export const dynamic = "force-dynamic";

export default async function Sponsors() {
  const o = await getOverrides();
  const t = new Date().toISOString().slice(0, 10);
  const status = (s: { start: string; end: string }) => (s.end < t ? "expired" : s.start > t ? "scheduled" : "live");
  const list = [...o.sponsors].sort((a, b) => (status(a) === "expired" ? 1 : 0) - (status(b) === "expired" ? 1 : 0) || a.end.localeCompare(b.end));
  const live = list.filter((s) => status(s) === "live").length;
  return (
    <>
      <h1 className="adm-h1">赞助位 <span>{live} 个进行中</span></h1>
      <p className="adm-hint">开发者付费推广其应用。赞助进行期间，该应用会在其平台页排第一，并出现在首页的「赞助」行中，始终带可见的 <b>Sponsored</b> 标签。只有目录中（或手动添加）的开源应用可以上赞助位。</p>

      <section className="card pad">
        <h2 className="h2">新建赞助位</h2>
        <SponsorForm />
      </section>

      <div className="card adm-table">
        {list.length === 0 && <p className="empty">暂无赞助位。</p>}
        {list.map((s) => {
          const st = status(s);
          return (
            <div key={s.id} className="adm-row">
              <div className="adm-main-cell">
                <Link href={`/app/${s.repo}`} target="_blank" className="adm-name">{s.repo}</Link>
                <span className="adm-sub">{s.sponsor} · {s.start} → {s.end}{s.amount ? ` · ${s.amount}` : ""}</span>
                {s.note && <span className="adm-sub">{s.note}</span>}
                <span className="adm-badges"><i className={st === "live" ? "live" : st === "scheduled" ? "ok" : "warn"}>{st === "live" ? "进行中" : st === "scheduled" ? "已排期" : "已过期"}</i></span>
              </div>
              <div className="adm-acts">
                <form action={removeSponsor}><input type="hidden" name="id" value={s.id} /><button className="btn-2" type="submit">{st === "expired" ? "删除" : "立即结束"}</button></form>
              </div>
            </div>
          );
        })}
      </div>
      <p className="adm-hint">修改后约一分钟内在前台生效。</p>
    </>
  );
}
