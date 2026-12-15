import { IntegrationsForm } from "@/components/admin/IntegrationsForm";
import { getSettings } from "@/lib/admin/settings";
import { SITE } from "@/lib/site";

export const metadata = { title: "集成" };
export const dynamic = "force-dynamic";

const ext = (href: string, label: string) => <a href={href} target="_blank" rel="noopener noreferrer">{label} ↗</a>;

export default async function Integrations() {
  const s = await getSettings();
  const local = /localhost|127\.0\.0\.1/.test(SITE.url);
  const st = (on: boolean) => <span className={`adm-pill ${on ? "on" : ""}`}>{on ? "已连接" : "未设置"}</span>;
  return (
    <>
      <h1 className="adm-h1">集成</h1>
      {local && <p className="adm-warn">NEXT_PUBLIC_SITE_URL 当前是 {SITE.url}。请改成你的真实域名，让站点地图、规范链接和 Search Console 使用正确地址。</p>}
      <div className="adm-cols">
        <section className="card pad">
          <h2 className="h2">统计与验证</h2>
          <IntegrationsForm s={s} />
        </section>
        <section className="card pad">
          <h2 className="h2">状态</h2>
          <dl className="spec">
            <dt>内置统计</dt><dd>{st(s.track)}</dd>
            <dt>Google Analytics</dt><dd>{st(!!s.ga4)}</dd>
            <dt>Microsoft Clarity</dt><dd>{st(!!s.clarity)}</dd>
            <dt>Google AdSense</dt><dd>{st(!!s.adsense)}</dd>
            <dt>Search Console</dt><dd>{st(!!s.googleVerify)}</dd>
            <dt>Bing Webmaster</dt><dd>{st(!!s.bingVerify)}</dd>
          </dl>
          <h2 className="h2" style={{ marginTop: 20 }}>Search Console 清单</h2>
          <ol className="adm-steps">
            <li>把站点添加为 <b>网址前缀</b>资源，选择 <b>HTML 标记</b>；把标记粘贴到左侧并保存。</li>
            <li>在 Search Console 中点击验证。</li>
            <li>在<b>站点地图</b>中提交 <code>{SITE.url}/sitemap.xml</code>。</li>
            <li>用<b>网址检查</b>为新页面请求编入索引。</li>
          </ol>
          <h2 className="h2" style={{ marginTop: 20 }}>AdSense 清单</h2>
          <ol className="adm-steps">
            <li>把发布商 ID 粘贴到左侧并保存，然后检查 {ext(`${SITE.url}/ads.txt`, "ads.txt")}。</li>
            <li>在 AdSense 中添加站点并申请审核。</li>
            <li>在<b>隐私权和消息</b>中发布欧洲（GDPR）和美国各州的消息。</li>
            <li>开启<b>自动广告</b>，并排除下载按钮周围的区域，避免广告被误认为下载按钮。</li>
          </ol>
          <p className="adm-hint">快捷链接：{ext("https://search.google.com/search-console", "Search Console")} · {ext("https://www.bing.com/webmasters", "Bing Webmaster")} · {ext("https://analytics.google.com", "Google Analytics")} · {ext("https://clarity.microsoft.com", "Clarity")}</p>
          <p className="adm-hint">同时发布：{ext(`${SITE.url}/sitemap.xml`, "sitemap.xml")} · {ext(`${SITE.url}/robots.txt`, "robots.txt")} · {ext(`${SITE.url}/llms.txt`, "llms.txt")}</p>
          <p className="adm-hint">开启 Do Not Track 的访客不会加载 Google Analytics 和 Clarity。如果有欧盟/英国访客，启用前请先加同意横幅。</p>
        </section>
      </div>
    </>
  );
}
