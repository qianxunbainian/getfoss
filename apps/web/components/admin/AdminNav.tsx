"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "概览" },
  { href: "/admin/analytics", label: "统计" },
  { href: "/admin/app-installs", label: "应用安装" },
  { href: "/admin/apps", label: "应用" },
  { href: "/admin/submissions", label: "提交审核" },
  { href: "/admin/add", label: "添加应用" },
  { href: "/admin/sponsors", label: "赞助位" },
  { href: "/admin/sponsorships", label: "赞助收入" },
  { href: "/admin/security", label: "安全" },
  { href: "/admin/blocklist", label: "黑名单" },
  { href: "/admin/integrations", label: "集成" },
  { href: "/admin/site", label: "站点设置" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="adm-nav" aria-label="管理后台">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} className={path === i.href || (i.href !== "/admin" && path.startsWith(i.href + "/")) ? "on" : ""}>{i.label}</Link>
      ))}
    </nav>
  );
}
