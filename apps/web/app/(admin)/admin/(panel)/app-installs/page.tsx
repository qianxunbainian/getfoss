import { Rank } from "@/components/admin/Rank";
import { DailyChart, Metrics, pickRange, ReportHead, type Metric } from "@/components/admin/Report";
import { TabCard } from "@/components/admin/TabCard";
import { getSettings } from "@/lib/admin/settings";
import { loadDays, sumRec, totalInstalls, type Day } from "@/lib/admin/stats";
import { getApkDownloads } from "@/lib/github";
import { SITE } from "@/lib/site";

export const metadata = { title: "应用安装" };
export const dynamic = "force-dynamic";

const BASE = "/admin/app-installs";
const SERIES: [id: string, label: string, pick: (d: Day) => number][] = [
  ["installs", "新增安装", (d) => d.ai],
  ["opened", "打开应用的手机", (d) => d.ao],
  ["downloads", "应用内下载", (d) => d.ad],
];

export default async function AppInstalls({ searchParams }: { searchParams: Promise<{ days?: string; m?: string }> }) {
  const sp = await searchParams;
  const days = pickRange(sp.days);
  const compare = days <= 30;
  const [owner, repo] = new URL(SITE.repo).pathname.slice(1).split("/");
  // loadDays first: it writes anything still waiting, which the total includes
  const all = await loadDays(compare ? days * 2 : days);
  const [total, s, releases] = await Promise.all([totalInstalls(), getSettings(), getApkDownloads(owner, repo).catch(() => null)]);
  const data = all.slice(-days);
  const list = data.map((x) => x.d);
  const earlier = compare ? all.slice(0, days).map((x) => x.d) : undefined;
  const add = (ds: Day[], pick: (d: Day) => number) => ds.reduce((n, d) => n + pick(d), 0);
  const metrics: Metric[] = SERIES.map(([id, label, pick]) => ({ id, label, values: list.map(pick), total: add(list, pick), before: earlier && add(earlier, pick) }));
  const metric = metrics.find((m) => m.id === sp.m) ?? metrics[0];
  const apk = releases?.reduce((n, r) => n + r.count, 0);

  return (
    <>
      <ReportHead title="应用安装" sub="GetFoss 安卓应用" base={BASE} days={days} metric={metric.id} />
      {!s.track && <p className="adm-warn">内置统计已关闭（在「集成」中开启），应用的计数将被忽略。</p>}
      <section className="card pad rep-total" aria-label="全部时间">
        <div>
          <span>应用下载总数</span>
          <b>{apk === undefined ? "—" : apk.toLocaleString()}</b>
          <small>{apk === undefined ? "GitHub 无响应，刷新重试。" : "全部版本，由 GitHub 统计，含更新。"}</small>
        </div>
        <div>
          <span>安装总数</span>
          <b>{total.toLocaleString()}</b>
          <small>自 v1.0.2 起由应用计数。</small>
        </div>
      </section>
      <Metrics metrics={metrics} on={metric.id} base={BASE} days={days} />
      <DailyChart metrics={metrics} on={metric.id} dates={data.map((x) => x.day)} empty="暂无计数。手机运行会发送计数的 GetFoss 版本且未关闭计数后，这里会出现数据。" />

      <div className="adm-cols">
        <TabCard title="下载" tabs={[
          { label: "GetFoss 内的应用", body: <Rank rows={sumRec(list, "adl")} link={(k) => `/app/${k}`} /> },
          { label: "GetFoss 版本", body: <Rank rows={(releases ?? []).map((r) => [r.tag, r.count] as [string, number])} /> },
        ]} />
        <TabCard title="手机" tabs={[
          { label: "版本", body: <Rank rows={sumRec(list, "av")} /> },
          { label: "系统", body: <Rank rows={sumRec(list, "aos")} /> },
          { label: "国家", body: <Rank rows={sumRec(list, "ag")} /> },
        ]} />
      </div>
      <p className="adm-hint">应用发送计数时不带任何标识，所以这些是估算值：重装会重复计数，用户也可以关闭计数。安装数从第一个会发送计数的版本起算。GitHub 的数字包含更新。</p>
    </>
  );
}
