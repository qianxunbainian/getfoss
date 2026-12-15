import Link from "next/link";

/** The pieces of an admin report: header with range, metric tiles, one daily chart. */
export const RANGES = [7, 30, 90];
export const pickRange = (v?: string) => (RANGES.includes(Number(v)) ? Number(v) : 30);

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function ReportHead({ title, sub, base, days, metric }: { title: string; sub: string; base: string; days: number; metric: string }) {
  return (
    <header className="rep-head">
      <div>
        <h1 className="adm-h1">{title}</h1>
        <p>{sub}</p>
      </div>
      <nav className="rep-seg" aria-label="时间范围">
        {RANGES.map((r) => <Link key={r} href={`${base}?days=${r}&m=${metric}`} scroll={false} aria-current={r === days ? "page" : undefined}>{r} 天</Link>)}
      </nav>
    </header>
  );
}

export interface Metric {
  id: string;
  label: string;
  values: number[]; // one per day, oldest first
  total: number;
  /** the same total for the period before, when it was loaded */
  before?: number;
}

function Change({ now, before }: { now: number; before?: number }) {
  if (before === undefined) return null;
  if (!before) return <small>无前期数据</small>;
  const pct = Math.round(((now - before) / before) * 100);
  if (!pct) return <small>无变化</small>;
  return <small className={pct > 0 ? "up" : "down"}>{pct > 0 ? "▲" : "▼"} {Math.abs(pct)}% 较上一周期</small>;
}

/** Tiles that choose what the chart shows. */
export function Metrics({ metrics, on, base, days }: { metrics: Metric[]; on: string; base: string; days: number }) {
  return (
    <nav className="rep-metrics" aria-label="图表指标">
      {metrics.map((m) => (
        <Link key={m.id} href={`${base}?days=${days}&m=${m.id}`} scroll={false} className="card" aria-current={m.id === on ? "true" : undefined}>
          <span>{m.label}</span>
          <b>{m.total.toLocaleString()}</b>
          <Change now={m.total} before={m.before} />
        </Link>
      ))}
    </nav>
  );
}

/** A round number at or above the largest value, divisible by 2 for the middle gridline. */
function ceiling(max: number) {
  if (max <= 4) return 4;
  const unit = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map((k) => k * unit).find((v) => v >= max)!;
}

export function DailyChart({ metrics, on, dates: range, empty = "此期间无统计数据。" }: { metrics: Metric[]; on: string; dates: string[]; empty?: string }) {
  // the chart starts at the first day anything was counted, not at the start of the range
  const first = range.findIndex((_, i) => metrics.some((m) => m.values[i] > 0));
  const from = first < 0 ? range.length - 1 : first;
  const chosen = metrics.find((m) => m.id === on)!;
  const metric = { ...chosen, values: chosen.values.slice(from) };
  const dates = range.slice(from);
  const peak = Math.max(0, ...metric.values);
  const top = ceiling(peak);
  const n = metric.values.length;
  // a grid with no bars reads as a broken chart
  if (!peak)
    return (
      <section className="card pad">
        <h2 className="h2">每日{metric.label}</h2>
        <p className="rep-none">{empty}</p>
      </section>
    );
  return (
    <section className="card pad">
      <div className="rep-title">
        <h2 className="h2">每日{metric.label}</h2>
        <span>峰值 {peak.toLocaleString()} · 平均 {(metric.total / n).toLocaleString(undefined, { maximumFractionDigits: 1 })}</span>
      </div>
      <div className="rep-plot">
        <div className="rep-y" aria-hidden="true"><span>{top.toLocaleString()}</span><span>{(top / 2).toLocaleString()}</span><span>0</span></div>
        <div className="rep-bars">
          {metric.values.map((v, i) => (
            <div key={dates[i]} tabIndex={0} aria-label={`${day(dates[i])}: ${v}`} className={i < n / 4 ? "first" : i >= (n * 3) / 4 ? "last" : undefined}>
              {v > 0 && <i style={{ height: `${(v / top) * 100}%` }} />}
              <span role="tooltip"><b>{v.toLocaleString()}</b> {day(dates[i])}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rep-x" aria-hidden="true"><span>{day(dates[0])}</span>{n > 2 && <span>{day(dates[Math.floor((n - 1) / 2)])}</span>}{n > 1 && <span>{day(dates[n - 1])}</span>}</div>
      <details className="rep-table">
        <summary>以表格显示</summary>
        <table>
          <thead><tr><th>日期</th><th>{metric.label}</th></tr></thead>
          <tbody>{dates.map((d, i) => <tr key={d}><td>{day(d)}</td><td>{metric.values[i].toLocaleString()}</td></tr>).reverse()}</tbody>
        </table>
      </details>
    </section>
  );
}
