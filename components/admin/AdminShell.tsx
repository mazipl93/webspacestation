"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, ExternalLink } from "lucide-react";
import Link from "next/link";
import WssLogoWordmark from "@/components/brand/WssLogoWordmark";
import "./newsroom.css";
import type { UserRole } from "@/lib/auth/permissions";
import AdminSidebar from "@/components/admin/AdminSidebar";
import ScheduledPublishPoller from "@/components/admin/ScheduledPublishPoller";
import {
  readSidebarCollapsed,
  writeSidebarCollapsed,
} from "@/lib/ui/admin-sidebar-storage";
import { cn } from "@/lib/cn";

export default function AdminShell({
  email,
  role,
  name,
  avatarUrl,
  children,
}: {
  email: string;
  role: UserRole;
  name: string;
  avatarUrl: string | null;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const pathname = usePathname();
  const sectionName = pathname?.startsWith("/admin/articles") ? "Artykuły" : pathname?.startsWith("/admin/atlas") ? "Atlas kosmosu" : pathname?.startsWith("/admin/categories") ? "Kategorie" : pathname?.startsWith("/admin/users") ? "Użytkownicy" : pathname?.startsWith("/admin/media") ? "Biblioteka mediów" : "Biurko redakcyjne";
  const isArticleEditor =
    pathname === "/admin/articles/new" ||
    /^\/admin\/articles\/[^/]+\/edit$/.test(pathname ?? "");


  useEffect(() => {
    setCollapsed(readSidebarCollapsed());
    setHydrated(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!hydrated) return;
    writeSidebarCollapsed(collapsed);
  }, [collapsed, hydrated]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((c) => !c);
  }, []);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <div className="cms-shell flex min-h-dvh bg-space-bg">
      <ScheduledPublishPoller />
      {mobileOpen ? (
        <button
          type="button"
          aria-label="Zamknij menu"
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[1px] lg:hidden"
          onClick={closeMobile}
        />
      ) : null}

      <AdminSidebar
        email={email}
        name={name}
        avatarUrl={avatarUrl}
        role={role}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapsed}
        mobileOpen={mobileOpen}
        onNavigate={closeMobile}
        onCloseMobile={closeMobile}
      />

      <main className="cms-workspace flex min-w-0 flex-1 flex-col">
        <div className="cms-mobile-topbar sticky top-0 z-30 flex items-center gap-3 border-b border-hairline bg-space-surface px-4 py-3 lg:px-8">
          <button
            type="button"
            aria-label="Otwórz menu"
            aria-expanded={mobileOpen}
            aria-controls="cms-sidebar"
            onClick={() => setMobileOpen(true)}
            className="grid h-11 w-11 place-items-center rounded-[0.55rem] border border-hairline text-text-secondary transition-colors hover:text-text-primary lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/admin/dashboard" aria-label="Web Space Station, biurko redakcyjne" className="cms-header-brand hidden min-[350px]:block lg:hidden">
            <WssLogoWordmark height={24} />
          </Link>
          <div className="min-w-0 flex-1"><span className="cms-top-kicker">Panel redakcyjny</span><strong className="block truncate text-sm font-semibold text-text-primary">{sectionName}</strong></div>
          <Link href="/" target="_blank" rel="noopener noreferrer" className="cms-portal-link" aria-label="Otwórz portal w nowej karcie"><ExternalLink size={16}/><span className="hidden sm:inline">Portal</span></Link>
        </div>

        <div
          className={cn(
            "cms-content mx-auto w-full min-w-0 flex-1",
            isArticleEditor
              ? "cms-editor-page cms-editor-palette max-w-none p-0"
              : "cms-page px-4 py-5 sm:px-6 lg:px-8 lg:py-9 max-w-[1680px]"
          )}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
