import Link from "next/link";

/** A ranked list with a share bar behind each row. */
export function Rank({ rows, n = 8, link }: { rows: [string, number][]; n?: number; link?: (k: string) => string }) {
  if (!rows.length) return <p className="rep-none">暂无数据。</p>;
  const sum = rows.reduce((s, [, v]) => s + v, 0) || 1;
  const max = Math.max(1, ...rows.map(([, v]) => v)); // rows are not always biggest first (releases are newest first)
  return (
    <ul className="rep-rank">
      {rows.slice(0, n).map(([k, v]) => (
        <li key={k}>
          <i style={{ width: `${(v / max) * 100}%` }} />
          <span title={k}>{link ? <Link href={link(k)} target="_blank">{k}</Link> : k}</span>
          <b>{v.toLocaleString()}</b>
          <small>{Math.round((v / sum) * 100)}%</small>
        </li>
      ))}
    </ul>
  );
}
