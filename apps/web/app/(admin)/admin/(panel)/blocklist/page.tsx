import { addBlock, removeBlock } from "../../actions";
import { getOverrides } from "@/lib/admin/data";

export const metadata = { title: "黑名单" };

function Block({ kind, title, hint, items }: { kind: "repo" | "owner"; title: string; hint: string; items: string[] }) {
  return (
    <section className="card pad">
      <h2 className="h2">{title}</h2>
      <p className="adm-hint">{hint}</p>
      <form action={addBlock} className="check-form">
        <input type="hidden" name="kind" value={kind} />
        <input name="value" placeholder={kind === "repo" ? "owner/repository" : "github-username"} aria-label={title} autoComplete="off" spellCheck={false} required />
        <button type="submit">拉黑</button>
      </form>
      {items.length === 0 ? <p className="empty" style={{ marginTop: 12 }}>黑名单为空。</p> : (
        <ul className="adm-chips">
          {items.map((v) => (
            <li key={v}>
              <span>{v}</span>
              <form action={removeBlock}><input type="hidden" name="kind" value={kind} /><input type="hidden" name="value" value={v} /><button type="submit" aria-label={`取消拉黑 ${v}`}>✕</button></form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function Blocklist() {
  const o = await getOverrides();
  return (
    <>
      <h1 className="adm-h1">黑名单</h1>
      <p className="adm-hint">被拉黑的仓库和开发者会在所有地方消失：列表、搜索、推荐、站点地图，其页面返回「未找到」。</p>
      <div className="adm-cols">
        <Block kind="repo" title="已拉黑的仓库" hint="一次添加一个仓库。" items={o.blockedRepos} />
        <Block kind="owner" title="已拉黑的开发者" hint="拉黑该用户或组织的全部仓库。" items={o.blockedOwners} />
      </div>
    </>
  );
}
