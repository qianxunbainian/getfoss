import Link from "next/link";
import { logout } from "../actions";
import { requireAdmin } from "@/lib/admin/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminShell } from "@/components/admin/AdminShell";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Panel({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <AdminShell
      title={<Link href="/admin" className="adm-brand">{SITE.name}<span>管理后台</span></Link>}
      side={
        <>
          <Link href="/admin" className="adm-brand">{SITE.name}<span>管理后台</span></Link>
          <AdminNav />
          <div className="adm-foot">
            <Link href="/" target="_blank" className="link">查看站点 ↗</Link>
            <form action={logout}><button type="submit" className="btn-2">退出登录</button></form>
          </div>
        </>
      }
    >
      {children}
    </AdminShell>
  );
}
