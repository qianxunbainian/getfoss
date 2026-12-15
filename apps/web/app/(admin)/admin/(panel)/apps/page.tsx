import Link from "next/link";
import { AppIcon } from "@/components/AppIcon";
import { saveDetails, toggleFeatured, toggleHidden } from "../../actions";
import { catalogEverything, categoriesOf, categoryOverride, isBlocked, isFeatured, isHidden } from "@/lib/catalog";
import { CATEGORIES, CATEGORY_ORDER, MAX_CATEGORIES, autoCategories, isCategory } from "@/lib/categories";
import { ensureRuntime, runtime } from "@/lib/admin/runtime";
import { appPlatform } from "@/lib/icon";
import { compact } from "@/lib/format";
import { PLATFORMS, PLATFORM_ORDER, isPlatform } from "@/lib/platforms";

export const metadata = { title: "应用" };
const PER = 40;

type Sp = { q?: string; platform?: string; category?: string; show?: string; page?: string };

export default async function AppsAdmin({ searchParams }: { searchParams: Promise<Sp> }) {
  await ensureRuntime();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase();
  const platform = sp.platform && isPlatform(sp.platform) ? sp.platform : undefined;
  const category = sp.category && isCategory(sp.category) ? sp.category : undefined;
  const show = ["featured", "hidden", "manual", "blocked"].includes(sp.show ?? "") ? sp.show! : "all";
  const extras = new Set(runtime().extras.map((a) => a.fullName));
  const { o } = runtime();

  const list = catalogEverything().filter((a) => {
    if (q && !`${a.fullName} ${a.description}`.toLowerCase().includes(q)) return false;
    if (platform && !a.downloads?.[platform]) return false;
    if (category && !categoriesOf(a).includes(category)) return false;
    if (show === "featured") return isFeatured(a.fullName);
    if (show === "hidden") return isHidden(a.fullName);
    if (show === "manual") return extras.has(a.fullName);
    if (show === "blocked") return isBlocked(a.fullName);
    return true;
  });
  const page = Math.max(1, Number(sp.page) || 1);
  const rows = list.slice((page - 1) * PER, page * PER);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const link = (p: number) => `/admin/apps?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(platform ? { platform } : {}), ...(category ? { category } : {}), ...(show !== "all" ? { show } : {}), page: String(p) })}`;

  return (
    <>
      <h1 className="adm-h1">应用 <span>{list.length}</span></h1>
      <form className="adm-filters" method="get">
        <input name="q" defaultValue={sp.q} placeholder="搜索名称或描述" aria-label="搜索应用" />
        <select name="platform" defaultValue={platform ?? ""} aria-label="平台">
          <option value="">全部平台</option>
          {PLATFORM_ORDER.map((id) => <option key={id} value={id}>{PLATFORMS[id].label}</option>)}
        </select>
        <select name="category" defaultValue={category ?? ""} aria-label="分类">
          <option value="">全部分类</option>
          {CATEGORY_ORDER.map((id) => <option key={id} value={id}>{CATEGORIES[id].label}</option>)}
        </select>
        <select name="show" defaultValue={show} aria-label="状态">
          <option value="all">全部</option><option value="featured">精选</option><option value="hidden">已隐藏</option><option value="manual">手动添加</option><option value="blocked">已拉黑</option>
        </select>
        <button type="submit" className="btn-2">筛选</button>
      </form>

      <div className="card adm-table">
        {rows.length === 0 && <p className="empty">没有符合条件的应用。</p>}
        {rows.map((a) => {
          const cats = categoriesOf(a), picked = categoryOverride(a.fullName);
          const featured = isFeatured(a.fullName), hidden = isHidden(a.fullName), blocked = isBlocked(a.fullName);
          return (
            <div className="adm-row" key={a.fullName}>
              <AppIcon icon={a.icon} name={a.name} platform={appPlatform(a)} className="adm-ic" />
              <div className="adm-main-cell">
                <Link href={`/app/${a.owner}/${a.name}`} target="_blank" className="adm-name">{a.fullName}</Link>
                <span className="adm-sub">★ {compact(a.stars)} · {Object.keys(a.downloads ?? {}).map((p) => PLATFORMS[p as keyof typeof PLATFORMS]?.label).filter(Boolean).join(", ") || "无安装包"}{a.license ? ` · ${a.license}` : " · 无许可证"} · {cats.map((c) => CATEGORIES[c].label).join(", ")}</span>
                <span className="adm-badges">
                  {featured && <i className="ok">精选</i>}
                  {hidden && <i className="warn">已隐藏</i>}
                  {blocked && <i className="bad">已拉黑</i>}
                  {extras.has(a.fullName) && <i>手动添加</i>}
                  {o.descriptions[a.fullName] && <i>已改文案</i>}
                  {o.notes[a.fullName] && <i>备注</i>}
                  {picked && <i>已定分类</i>}
                </span>
              </div>
              <div className="adm-acts">
                <form action={toggleFeatured}><input type="hidden" name="app" value={a.fullName} /><button className="btn-2" type="submit">{featured ? "取消精选" : "设为精选"}</button></form>
                <form action={toggleHidden}><input type="hidden" name="app" value={a.fullName} /><button className="btn-2" type="submit">{hidden ? "取消隐藏" : "隐藏"}</button></form>
              </div>
              <details className="adm-edit">
                <summary>编辑文案、分类和备注</summary>
                <form action={saveDetails}>
                  <input type="hidden" name="app" value={a.fullName} />
                  <label>替代描述（在站点上显示；留空 = 使用 GitHub 的描述）</label>
                  <textarea name="description" rows={3} defaultValue={o.descriptions[a.fullName] ?? ""} maxLength={400} />
                  <input type="hidden" name="categories-shown" value="1" />
                  <label>分类（最多选 {MAX_CATEGORIES} 个；不选 = 自动：{autoCategories(a).map((c) => CATEGORIES[c].label).join(", ")})</label>
                  <div className="adm-cats">
                    {CATEGORY_ORDER.map((id) => (
                      <label key={id}><input type="checkbox" name="category" value={id} defaultChecked={!!picked?.includes(id)} />{CATEGORIES[id].label}</label>
                    ))}
                  </div>
                  <label>私密备注（只有你能看到）</label>
                  <textarea name="note" rows={2} defaultValue={o.notes[a.fullName] ?? ""} maxLength={500} />
                  <button className="btn-dl" type="submit">保存</button>
                </form>
              </details>
            </div>
          );
        })}
      </div>

      {pages > 1 && (
        <nav className="adm-pager" aria-label="分页">
          {page > 1 && <Link className="btn-2" href={link(page - 1)}>← 上一页</Link>}
          <span>第 {page} / {pages} 页</span>
          {page < pages && <Link className="btn-2" href={link(page + 1)}>下一页 →</Link>}
        </nav>
      )}
    </>
  );
}
