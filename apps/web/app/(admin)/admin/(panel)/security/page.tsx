import Link from "next/link";
import { addBlock, reviewFlag } from "../../actions";
import { getOverrides } from "@/lib/admin/data";
import { getDone, getFlagged, getQueue, scannerConfigured } from "@/lib/scans";
import { ago } from "@/lib/format";

export const metadata = { title: "安全" };

export default async function SecurityReview() {
  const [o, flagged, queue, done] = await Promise.all([getOverrides(), getFlagged(), getQueue(), getDone()]);
  const blocked = new Set(o.blockedRepos.map((r) => r.toLowerCase()));
  const rows = Object.values(flagged)
    .map((f) => ({ ...f, held: f.files.some((x) => !o.allowedFiles.includes(x.sha256)), blocked: blocked.has(f.repo.toLowerCase()) }))
    .sort((a, b) => Number(b.held && !b.blocked) - Number(a.held && !a.blocked));
  const scans = Object.values(done).map(([, at]) => at).sort((a, b) => a - b);
  const last = scans.length ? new Date(scans[scans.length - 1] * 1000).toISOString() : "";
  return (
    <>
      <h1 className="adm-h1">安全 <span>{rows.filter((r) => r.held && !r.blocked).length} 个待审核</span></h1>
      {!scannerConfigured() && <p className="adm-warn">扫描未开启。请在此设置 ADMIN_SCAN_SECRET（32 位以上），并在 GitHub Actions 中设置相同值的 SCAN_SECRET。</p>}
      <p className="adm-hint">已扫描 {scans.length} 个应用{last ? `，上次 ${ago(last).toLowerCase()}` : ""} · {queue.length} 个等待中。被标记的应用仍会列出，但下载会被扣留，直到你做出决定。</p>
      <section className="card adm-table">
        {rows.length === 0 && <p className="empty" style={{ margin: 16 }}>没有被标记的应用。</p>}
        {rows.map((r) => (
          <div className="adm-row" key={r.repo}>
            <div className="adm-main-cell">
              <Link href={`/app/${r.repo}`} target="_blank" className="adm-name">{r.repo}</Link>
              <span className="adm-sub">{r.blocked ? "已拉黑" : r.held ? "下载已扣留" : "已按误报放行"}</span>
              {r.files.map((f) => (
                <span className="adm-sub scan-file" key={f.sha256}>
                  <b>{f.threat}</b> 位于 {f.name}（{f.tag}）· <a className="link" href={`https://www.virustotal.com/gui/file/${f.sha256}`} target="_blank" rel="noreferrer">第三方复核 ↗</a>
                </span>
              ))}
            </div>
            <div className="adm-acts">
              <form action={reviewFlag}>
                <input type="hidden" name="app" value={r.repo} />
                <button className="btn-2" name="decision" value={r.held ? "release" : "hold"} type="submit">{r.held ? "误报放行" : "重新扣留"}</button>
              </form>
              {!r.blocked && (
                <form action={addBlock}>
                  <input type="hidden" name="kind" value="repo" />
                  <input type="hidden" name="value" value={r.repo} />
                  <button className="btn-dl" type="submit">拉黑应用</button>
                </form>
              )}
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
