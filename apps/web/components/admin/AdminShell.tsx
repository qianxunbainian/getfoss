"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/** Desktop: fixed sidebar. Phone: top bar + slide-in drawer sidebar. */
export function AdminShell({ side, title, children }: { side: React.ReactNode; title: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open]);
  return (
    <div className={`adm-shell${open ? " open" : ""}`}>
      <header className="adm-top">
        <button type="button" className="adm-burger" aria-label={open ? "关闭菜单" : "打开菜单"} aria-expanded={open} aria-controls="adm-side" onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
        </button>
        {title}
      </header>
      <aside className="adm-side" id="adm-side">{side}</aside>
      <div className="adm-scrim" onClick={() => setOpen(false)} />
      <main className="adm-main">{children}</main>
    </div>
  );
}
