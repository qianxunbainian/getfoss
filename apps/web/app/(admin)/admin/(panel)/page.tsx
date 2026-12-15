import Link from "next/link";
import { IngestButton } from "@/components/admin/IngestButton";
import { catalogDate, catalogEverything, catalogReady } from "@/lib/catalog";
import { getAudit, getOverrides, getSubmissions } from "@/lib/admin/data";
import { ensureRuntime, runtime } from "@/lib/admin/runtime";
import { githubLimits } from "@/lib/admin/ops";
import { weakPassword } from "@/lib/admin/auth";
import { store } from "@/lib/admin/store";
import { PLATFORMS, PLATFORM_ORDER } from "@/lib/platforms";
import { ago } from "@/lib/format";

export const metadata = { title: "概览" };

export default async function Dashboard() {
  await ensureRuntime();
  const [limits, o, subs, log] = await Promise.all([githubLimits(), getOverrides(), getSubmissions(), getAudit()]);
  const all = catalogEverything();
  const pending = subs.filter((s) => s.status === "pending").length;
  const extras = runtime().extras.length;
  const warnings: string[] = [];
  if (weakPassword()) warnings.push("ADMIN_PASSWORD 少于 12 位。请使用长随机密码（例如 openssl rand -base64 24）。");
  if (!process.env.ADMIN_SESSION_SECRET) warnings.push("未设置 ADMIN_SESSION_SECRET：会话将用由密码派生的密钥签名。生产环境请设置一个长随机值。");
  if (store.kind === "file" && process.env.NODE_ENV === "production") warnings.push("后台数据存在本地文件中。在无服务器托管（Vercel、Cloudflare）上不会持久保存：请设置 SUPABASE_URL 和 SUPABASE_SECRET_KEY。");
  if (!catalogReady) warnings.push("目录为空，请运行抓取任务。");
  // Storage self-check: write and read back a probe key so a broken Supabase setup shows its real error here.
  try {
    await store.set("health-probe", { at: new Date().toISOString() });
    if (!(await store.get("health-probe"))) warnings.push("后台存储自检失败：写入后读不回来，请检查 SUPABASE_URL 和 SUPABASE_SECRET_KEY。");
  } catch (e) {
    warnings.push(`后台存储自检失败：${e instanceof Error ? e.message : String(e)}`);
  }

  return (
    <>
      <h1 className="adm-h1">概览</h1>
      {warnings.map((w) => <p key={w} className="adm-warn">{w}</p>)}

      <section className="adm-stats">
        <div className="card adm-stat"><b>{all.length}</b><span>应用总数</span></div>
        {PLATFORM_ORDER.map((id) => (
          <div key={id} className="card adm-stat"><b>{all.filter((a) => a.downloads?.[id]).length}</b><span>{PLATFORMS[id].label}</span></div>
        ))}
        <div className="card adm-stat"><b>{o.featured.length}</b><span>精选</span></div>
        <div className="card adm-stat"><b>{o.hidden.length}</b><span>已隐藏</span></div>
        <div className="card adm-stat"><b>{extras}</b><span>手动添加</span></div>
        <div className="card adm-stat"><b>{o.blockedRepos.length + o.blockedOwners.length}</b><span>已拉黑</span></div>
        <Link href="/admin/submissions" className="card adm-stat link-card"><b>{pending}</b><span>待审提交</span></Link>
      </section>

      <div className="adm-cols">
        <section className="card pad">
          <h2 className="h2">目录</h2>
          <dl className="spec">
            <dt>上次抓取</dt><dd>{catalogDate ? `${new Date(catalogDate).toUTCString()} (${ago(catalogDate)})` : "从未"}</dd>
            <dt>后台存储</dt><dd>{store.kind === "d1" ? "Cloudflare D1" : store.kind === "supabase" ? "Supabase" : "本地文件 (.data/admin.json)"}</dd>
          </dl>
          <IngestButton />
        </section>

        <section className="card pad">
          <h2 className="h2">GitHub API 配额</h2>
          {limits ? (
            limits.map((l) => (
              <div key={l.name} className="adm-limit">
                <div><b>{l.name}</b><span>{l.remaining.toLocaleString()} / {l.limit.toLocaleString()} 剩余 · 重置于 {ago(l.reset).includes("ago") ? "现在" : new Date(l.reset).toLocaleTimeString()}</span></div>
                <div className="adm-bar"><i style={{ width: `${Math.max(2, (l.remaining / l.limit) * 100)}%` }} /></div>
              </div>
            ))
          ) : <p className="empty">无法读取 GitHub 配额。</p>}
        </section>
      </div>

      <section className="card pad">
        <h2 className="h2">最近活动</h2>
        {log.length ? (
          <ul className="adm-log">
            {log.slice(0, 15).map((e, i) => <li key={i}><b>{e.action}</b>{e.target && <span>{e.target}</span>}{e.by && <span>操作人 {e.by}</span>}<time>{ago(e.at)}</time></li>)}
          </ul>
        ) : <p className="empty">暂无记录。</p>}
      </section>
    </>
  );
}
