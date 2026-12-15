import { Rank } from "@/components/admin/Rank";
import { getPayments, received, statusOf, type Payment, type PaymentStatus } from "@/lib/admin/payments";
import { getSettings } from "@/lib/admin/settings";
import { dayKey, loadDays, sumRec } from "@/lib/admin/stats";

export const metadata = { title: "赞助收入" };
export const dynamic = "force-dynamic";

const money = (amount: number, currency: string) => new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount / 100);

const STATUS: Record<PaymentStatus, string> = {
  initiated: "已发起，未付款",
  failed: "失败",
  authorized: "已授权，未扣款",
  captured: "已付款",
  refunded: "已退款",
  disputed: "争议中",
};

/** Totals are kept apart per currency: adding rupees to dollars would mean nothing. */
function totals(list: Payment[]) {
  const by = new Map<string, number>();
  for (const p of list) by.set(p.currency, (by.get(p.currency) ?? 0) + received(p));
  return [...by].map(([c, v]) => money(v, c)).join(" + ") || "—";
}

export default async function Sponsorships() {
  const [days, payments, s] = await Promise.all([loadDays(30), getPayments(), getSettings()]);
  const list = days.map((x) => x.d);
  const views = list.reduce((n, d) => n + (d.pages["/sponsor"] ?? 0), 0);
  const clicks = sumRec(list, "sp");
  const clicked = clicks.reduce((n, [, v]) => n + v, 0);
  const recent = payments.filter((p) => p.at.slice(0, 10) >= dayKey(new Date(Date.now() - 29 * 86_400_000)));
  const paid = (l: Payment[]) => l.filter((p) => received(p) > 0).length;
  const statuses = (Object.keys(STATUS) as PaymentStatus[])
    .map((k): [string, number] => [STATUS[k], recent.filter((p) => statusOf(p) === k).length])
    .filter(([, n]) => n > 0);
  const latest = [...payments].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20);

  return (
    <>
      <h1 className="adm-h1">赞助收入 <span>最近 30 天</span></h1>
      {!s.track && <p className="adm-warn">内置统计已关闭（在「集成」中开启），访问和点击不会被统计。</p>}
      {!process.env.RAZORPAY_WEBHOOK_SECRET && <p className="adm-warn">付款未被记录。请设置 RAZORPAY_WEBHOOK_SECRET，并在 Razorpay 中添加 webhook <code>/api/sponsor/webhook</code>。</p>}
      <section className="card pad rep-total" aria-label="汇总">
        <div><span>赞助页浏览</span><b>{views.toLocaleString()}</b><small>/sponsor 的访问量。</small></div>
        <div><span>按钮点击</span><b>{clicked.toLocaleString()}</b><small>{views ? `每 100 次浏览 ${Math.round((clicked / views) * 100)} 次点击。` : "暂无浏览。"}</small></div>
        <div><span>近 30 天收入</span><b>{totals(recent)}</b><small>{paid(recent)} 笔付款。</small></div>
        <div><span>累计收入</span><b>{totals(payments)}</b><small>{paid(payments)} 笔付款。</small></div>
      </section>

      <section className="card pad">
        <h2 className="h2">各按钮点击</h2>
        <Rank rows={clicks} />
      </section>

      <section className="card pad">
        <h2 className="h2">按状态统计付款</h2>
        <Rank rows={statuses} />
      </section>

      <section className="card pad">
        <h2 className="h2">最近付款</h2>
        {latest.length === 0 && <p className="empty">暂无记录。</p>}
        <ul className="rep-rank rep-wrap">
          {latest.map((p) => (
            <li key={p.id}>
              <span>
                {p.at.slice(0, 10)} · {p.id} · {STATUS[statusOf(p)]}
                {p.method && ` · ${p.method}`}
                {p.refunded ? ` · 已退回 ${money(p.refunded, p.currency)}` : ""}
                {p.reason && ` · ${p.reason}`}
              </span>
              <b>{money(p.amount, p.currency)}</b>
            </li>
          ))}
        </ul>
      </section>
      <p className="adm-hint">汇总为 Razorpay 账户已扣款金额减去退款（扣手续费前），不含争议中的付款。如需记录扣款以外的事件，请在 Razorpay 的 webhook 中勾选：payment.authorized、payment.failed、payment.captured、order.paid、refund.created、refund.processed、refund.failed 和 payment.dispute.*。不含 Buy Me a Coffee 的付款：见<a href="https://studio.buymeacoffee.com/dashboard" target="_blank" rel="noreferrer">其后台</a>。已登录的管理员和开启 Do Not Track 的访客不计入。</p>
    </>
  );
}
