import { Link } from "@tanstack/react-router";

import { useSession } from "@/integrations/auth/use-session";
import { SECTIONS } from "@/lib/sections";
import { SiteStatusBar } from "@/components/site-status-bar";

export function SiteHeader() {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" className="font-display text-xl font-extrabold tracking-wide" dir="ltr">
          <span className="text-flame">FF</span> ZONE
        </Link>
        <nav className="hidden items-center gap-1 sm:flex" dir="ltr" aria-label="الأقسام">
          {SECTIONS.map((section) => (
            <Link
              key={section.slug}
              to="/section/$slug"
              params={{ slug: section.slug }}
              className="rounded-md px-3 py-1.5 font-display text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "bg-accent text-foreground" }}
            >
              {section.label}
            </Link>
          ))}
        </nav>
        <SiteStatusBar />
        {session ? (
          <Link
            to="/admin"
            className="rounded-md border border-primary/50 px-3 py-1.5 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            لوحة التحكم
          </Link>
        ) : (
          <span className="hidden sm:block" />
        )}
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground">
        <p>
          <span dir="ltr">FF Zone</span> — ملفات من صنعنا، مجاناً.
        </p>
        <Link to="/admin" className="hover:text-foreground">
          دخول المدير
        </Link>
      </div>
    </footer>
  );
}
