import { Rank } from "@/components/admin/Rank";
import { DailyChart, Metrics, pickRange, ReportHead, type Metric } from "@/components/admin/Report";
import { TabCard } from "@/components/admin/TabCard";
import { UtmBuilder } from "@/components/admin/UtmBuilder";
import { getSettings } from "@/lib/admin/settings";
import { loadDays, sumRec, type Day } from "@/lib/admin/stats";
import { SITE } from "@/lib/site";
import { PLATFORMS, isPlatform } from "@/lib/platforms";

export const metadata = { title: "统计" };
export const dynamic = "force-dynamic";

const BASE = "/admin/analytics";
const SERIES: [id: string, label: string, pick: (d: Day) => number][] = [
  ["views", "页面浏览", (d) => d.v],
  ["visitors", "访客", (d) => d.u.length], // daily uniques, summed
  ["downloads", "下载", (d) => d.d],
  ["outbound", "外链点击", (d) => Object.values(d.out).reduce((n, v) => n + v, 0)],
];

export default async function Analytics({ searchParams }: { searchParams: Promise<{ days?: string; m?: string }> }) {
  const sp = await searchParams;
  const days = pickRange(sp.days);
  // the period before is only read for the shorter ranges, to keep storage reads low
  const compare = days <= 30;
  const [all, s] = await Promise.all([loadDays(compare ? days * 2 : days), getSettings()]);
  const data = all.slice(-days);
  const list = data.map((x) => x.d);
  const earlier = compare ? all.slice(0, days).map((x) => x.d) : undefined;
  const add = (ds: Day[], pick: (d: Day) => number) => ds.reduce((n, d) => n + pick(d), 0);

  const metrics: Metric[] = SERIES.map(([id, label, pick]) => ({ id, label, values: list.map(pick), total: add(list, pick), before: earlier && add(earlier, pick) }));
  const metric = metrics.find((m) => m.id === sp.m) ?? metrics[0];
  const [views, , downloads] = metrics.map((m) => m.total);

  const refs = sumRec(list, "refs");
  const search = refs.filter(([k]) => /google|bing|duckduckgo|yahoo|baidu|yandex|ecosia|brave/i.test(k)).reduce((n, [, v]) => n + v, 0);
  const byPlatform = sumRec(list, "dlp").map(([k, v]) => [isPlatform(k) ? PLATFORMS[k].label : "其他", v] as [string, number]);
  const share = (n: number) => (views ? `${((n / views) * 100).toFixed(1)}%` : "—");

  return (
    <>
      <ReportHead title="统计" sub={`每次浏览带来 ${share(downloads)} 次下载 · ${share(search)} 的浏览来自搜索引擎`} base={BASE} days={days} metric={metric.id} />
      {!s.track && <p className="adm-warn">内置统计已关闭（在「集成」中开启）。</p>}
      <Metrics metrics={metrics} on={metric.id} base={BASE} days={days} />
      <DailyChart metrics={metrics} on={metric.id} dates={data.map((x) => x.day)} />

      <div className="adm-cols">
        <TabCard title="内容" tabs={[
          { label: "页面", body: <Rank rows={sumRec(list, "pages")} link={(k) => k} /> },
          { label: "应用", body: <Rank rows={sumRec(list, "apps")} link={(k) => `/app/${k}`} /> },
          { label: "搜索词", body: <Rank rows={sumRec(list, "q")} /> },
        ]} />
        <TabCard title="下载" tabs={[
          { label: "应用", body: <Rank rows={sumRec(list, "dl")} link={(k) => (k.includes("/") ? `/app/${k}` : `https://${k}`)} /> },
          { label: "平台", body: <Rank rows={byPlatform} /> },
          { label: "文件", body: <Rank rows={sumRec(list, "dlf")} /> },
          { label: "国家", body: <Rank rows={sumRec(list, "dlg")} /> },
        ]} />
        <TabCard title="流量" tabs={[
          { label: "来源", body: <Rank rows={refs} /> },
          { label: "活动", body: <Rank rows={sumRec(list, "utm")} /> },
          { label: "外链", body: <Rank rows={sumRec(list, "out")} /> },
        ]} />
        <TabCard title="受众" tabs={[
          { label: "国家", body: <Rank rows={sumRec(list, "geo")} /> },
          { label: "设备", body: <Rank rows={sumRec(list, "dev")} /> },
        ]} />
      </div>

      <section className="card pad">
        <h2 className="h2">活动链接生成器</h2>
        <p className="adm-hint">给分享的链接加上 UTM 参数，通过该链接的访问会统计到上面的「活动」里。</p>
        <UtmBuilder base={SITE.url} />
      </section>
      <p className="adm-hint">无 Cookie、匿名统计：不存储 IP 地址，机器人、开启 Do-Not-Track 的访客和管理员不计入。国家信息需要 CDN 请求头（CloudFront / Cloudflare / Vercel）。</p>
    </>
  );
}
