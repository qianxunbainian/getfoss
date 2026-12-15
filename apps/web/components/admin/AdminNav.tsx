"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/app-installs", label: "App installs" },
  { href: "/admin/apps", label: "Apps" },
  { href: "/admin/submissions", label: "Submissions" },
  { href: "/admin/add", label: "Add app" },
  { href: "/admin/sponsors", label: "Sponsors" },
  { href: "/admin/sponsorships", label: "Sponsorships" },
  { href: "/admin/security", label: "Security" },
  { href: "/admin/blocklist", label: "Blocklist" },
  { href: "/admin/integrations", label: "Integrations" },
  { href: "/admin/site", label: "Site" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="adm-nav" aria-label="Admin">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} className={path === i.href || (i.href !== "/admin" && path.startsWith(i.href + "/")) ? "on" : ""}>{i.label}</Link>
      ))}
    </nav>
  );
}
