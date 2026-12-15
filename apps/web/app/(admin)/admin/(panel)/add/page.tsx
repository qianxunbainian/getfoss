import Link from "next/link";
import { AddForm } from "@/components/admin/AddForm";
import { AppIcon } from "@/components/AppIcon";
import { removeExtra } from "../../actions";
import { getExtras } from "@/lib/admin/data";
import { appPlatform } from "@/lib/icon";

export const metadata = { title: "添加应用" };

export default async function Add() {
  const extras = await getExtras();
  return (
    <>
      <h1 className="adm-h1">手动添加应用</h1>
      <section className="card pad">
        <p className="adm-hint">收录任意公开的 GitHub 仓库，不要求许可证或星数达标。添加时即抓取最新版本文件、图标、安装命令和截图。</p>
        <AddForm />
      </section>
      <section className="card adm-table" style={{ marginTop: 16 }}>
        <h2 className="h2" style={{ padding: "20px 24px 0" }}>手动添加（{extras.length}）</h2>
        {extras.length === 0 && <p className="empty" style={{ margin: 16 }}>尚未添加任何应用。</p>}
        {extras.map((a) => (
          <div className="adm-row" key={a.fullName}>
            <AppIcon icon={a.icon} name={a.name} platform={appPlatform(a)} className="adm-ic" />
            <div className="adm-main-cell">
              <Link href={`/app/${a.owner}/${a.name}`} target="_blank" className="adm-name">{a.fullName}</Link>
              <span className="adm-sub">{a.version ?? "无版本"} · ★ {a.stars}</span>
            </div>
            <form action={removeExtra}><input type="hidden" name="app" value={a.fullName} /><button className="btn-2" type="submit">移除</button></form>
          </div>
        ))}
      </section>
    </>
  );
}
