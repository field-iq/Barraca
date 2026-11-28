import Image from "next/image";
import Link from "next/link";
import { BookOpen, ExternalLink, LogOut, Megaphone, Package, Ruler, Store, Video } from "lucide-react";
import { cn } from "@/lib/cn";

export interface AdminShellProps {
  title: string;
  active: "catalogo" | "precios" | "video" | "local" | "about" | "promos";
  externalHref: string;
  externalLabel: string;
  children: React.ReactNode;
}

// Same idea as the public site's `max-w-site`, but never narrower than the admin's old 80rem (1280px),
// so laptops keep the room they had and wide monitors use 90% of the screen (up to 1920px).
const ADMIN_WIDTH = "mx-auto max-w-[clamp(80rem,90vw,120rem)] px-4 sm:px-6 lg:px-8";

/** Shared sticky header + section nav for every /admin/* page. */
export function AdminShell({ title, active, externalHref, externalLabel, children }: AdminShellProps) {
  return (
    <div className="min-h-screen bg-nm-bg text-nm-text">
      <header className="sticky top-0 z-20 bg-nm-surface shadow-soft-sm">
        <div className={cn(ADMIN_WIDTH, "flex items-center justify-between gap-4 py-3")}>
          <div className="flex min-w-0 items-center gap-3">
            <span className="relative hidden h-10 w-10 shrink-0 overflow-hidden rounded-full shadow-soft-inset-sm sm:block">
              <Image src="/logo.jpg" alt="Logo de La Barraca de Juan" fill sizes="40px" className="object-cover" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-heading text-xl text-nm-text">{title}</h1>
              <p className="text-xs text-nm-muted">La Barraca De Juan</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={externalHref}
              target="_blank"
              className="nm-transition inline-flex h-10 items-center gap-2 rounded-pill bg-nm-surface px-3 text-sm text-nm-text shadow-soft-sm hover:shadow-soft"
            >
              <ExternalLink size={16} aria-hidden="true" />
              <span className="hidden sm:inline">{externalLabel}</span>
            </Link>
            <a
              href="/api/admin/logout"
              className="nm-transition inline-flex h-10 items-center gap-2 rounded-pill bg-nm-surface px-3 text-sm text-nm-text shadow-soft-sm hover:shadow-soft"
            >
              <LogOut size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Salir</span>
            </a>
          </div>
        </div>
      </header>

      <main className={cn(ADMIN_WIDTH, "py-5 sm:py-8")}>
        <nav className="mb-6 flex max-w-full gap-1 overflow-x-auto rounded-pill p-1.5 shadow-soft-inset sm:inline-flex" aria-label="Administración">
          <AdminTabLink href="/admin/catalogo" active={active === "catalogo"} icon={<Package size={16} />}>
            Catálogo
          </AdminTabLink>
          <AdminTabLink href="/admin/precios" active={active === "precios"} icon={<Ruler size={16} />}>
            A medida
          </AdminTabLink>
          <AdminTabLink href="/admin/video" active={active === "video"} icon={<Video size={16} />}>
            Video
          </AdminTabLink>
          <AdminTabLink href="/admin/local" active={active === "local"} icon={<Store size={16} />}>
            Local
          </AdminTabLink>
          <AdminTabLink href="/admin/quienes-somos" active={active === "about"} icon={<BookOpen size={16} />}>
            Quiénes somos
          </AdminTabLink>
          <AdminTabLink href="/admin/promociones" active={active === "promos"} icon={<Megaphone size={16} />}>
            Promociones
          </AdminTabLink>
        </nav>

        {children}
      </main>
    </div>
  );
}

function AdminTabLink({
  href,
  active,
  icon,
  children,
}: {
  href: string;
  active: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "nm-transition inline-flex h-10 items-center gap-2 rounded-pill px-4 text-sm font-semibold",
        active ? "bg-nm-surface text-nm-accent shadow-soft-sm" : "text-nm-muted hover:text-nm-text",
      )}
    >
      {icon} {children}
    </Link>
  );
}
