import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { RefreshCw } from "lucide-react";

import { DownloadDialog } from "@/components/download-dialog";
import { FileCard } from "@/components/file-card";
import { SectionIcon } from "@/components/section-icon";
import { filesQuery } from "@/lib/files.queries";
import type { PublicFile } from "@/lib/files.server";
import { getSection, isSectionSlug } from "@/lib/sections";

export const Route = createFileRoute("/section/$slug")({
  // Only the slug is checked here. The files load in the browser after mount, so a database
  // outage cannot stop the section page from rendering.
  loader: ({ params }) => {
    if (!isSectionSlug(params.slug)) throw notFound();
  },
  head: ({ params }) => {
    const section = getSection(params.slug);
    const title = section ? `${section.label} — ملفات فري فاير | FF Zone` : "FF Zone";
    const description = section
      ? `${section.tagline}. حمّل ملفات ${section.label} لفري فاير من FF Zone بدون حساب.`
      : "ملفات فري فاير جاهزة للتحميل.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(section ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: SectionPage,
  notFoundComponent: () => (
    <div className="px-4 py-20 text-center">
      <p className="text-muted-foreground">هذا القسم غير موجود.</p>
      <Link to="/" className="mt-4 inline-block text-primary hover:underline">
        الرجوع إلى الرئيسية
      </Link>
    </div>
  ),
});

function SectionPage() {
  const { slug } = Route.useParams();
  if (!isSectionSlug(slug)) return null;
  return <SectionFiles slug={slug} />;
}

function SectionFiles({ slug }: { slug: Parameters<typeof filesQuery>[0] }) {
  // Section header comes from the bundled list, so it shows even if the files cannot load.
  // The files come from the database after mount, with one quick retry.
  const {
    data: files,
    isPending,
    isError,
    refetch,
    isRefetching,
  } = useQuery({
    ...filesQuery(slug),
    retry: 1,
    retryDelay: 1000,
  });
  const [active, setActive] = useState<{ file: PublicFile; attempt: number } | null>(null);
  const section = getSection(slug);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" />
        كل الأقسام
      </Link>
      <div className="mt-4 flex items-center gap-3">
        <SectionIcon slug={slug} className="size-9 shrink-0 text-primary" />
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold sm:text-4xl" dir="ltr">
            {section?.label}
          </h1>
          <p className="text-sm text-muted-foreground">{section?.tagline}</p>
        </div>
      </div>

      {isPending ? (
        <div className="mt-8 rounded-2xl border border-border px-6 py-16 text-center">
          <p className="text-sm text-muted-foreground">جارٍ تحميل الملفات…</p>
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="ad-stripes mt-8 rounded-2xl border border-dashed border-border px-6 py-16 text-center"
        >
          <p className="font-display text-xl font-bold">الملفات غير متاحة حالياً</p>
          <p className="mt-2 text-sm text-muted-foreground">
            تعذّر الوصول إلى قاعدة البيانات. الأقسام ما زالت تعمل، وستظهر الملفات عند عودة الاتصال.
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isRefetching}
            className="mt-6 inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-60"
          >
            <RefreshCw className={`size-4 ${isRefetching ? "animate-spin" : ""}`} />
            أعد المحاولة
          </button>
        </div>
      ) : (files ?? []).length === 0 ? (
        <div className="ad-stripes mt-8 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <p className="font-display text-xl font-bold">لا توجد ملفات هنا بعد</p>
          <p className="mt-2 text-sm text-muted-foreground">ارجع قريباً، سنضيف ملفات جديدة.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(files ?? []).map((file, index) => (
            <FileCard
              key={file.id}
              file={file}
              section={slug}
              eager={index === 0}
              onDownload={() => setActive((prev) => ({ file, attempt: (prev?.attempt ?? 0) + 1 }))}
            />
          ))}
        </div>
      )}

      {active && (
        <DownloadDialog
          key={`${active.file.id}-${active.attempt}`}
          file={active.file}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  );
}
