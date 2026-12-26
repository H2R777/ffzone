import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { SectionIcon } from "@/components/section-icon";
import { sectionCountsQuery } from "@/lib/files.queries";
import { SECTIONS } from "@/lib/sections";
import { DeviceInfoCard } from "@/components/device-info-card";

const TITLE = "FF Zone — ملفات فري فاير جاهزة للتحميل";
const DESCRIPTION =
  "حمّل ملفات فري فاير من صنعنا: 3D، Aim Drag، OBB والمزيد. بدون حساب وبدون تسجيل.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: `https://fonts.googleapis.com/css2?family=Changa:wght@500;700;800&family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap`,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(sectionCountsQuery),
  component: Index,
  errorComponent: () => (
    <p className="px-4 py-20 text-center text-muted-foreground">
      تعذّر تحميل الأقسام. أعد المحاولة.
    </p>
  ),
  notFoundComponent: () => (
    <p className="px-4 py-20 text-center text-muted-foreground">الصفحة غير موجودة.</p>
  ),
});

function Index() {
  const { data: counts } = useSuspenseQuery(sectionCountsQuery);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:py-16">
      <section className="max-w-2xl">
        <p className="font-display text-sm font-medium tracking-[0.3em] text-primary" dir="ltr">
          FREE FIRE FILES
        </p>
        <h1 className="mt-3 text-4xl leading-tight font-extrabold sm:text-6xl">
          ملفات فري فاير، <span className="text-flame">جاهزة للتحميل</span>
        </h1>
        <p className="mt-4 text-base text-muted-foreground sm:text-lg">
          كل الملفات هنا من صنعنا. اختر القسم، وحمّل مباشرة — بدون حساب.
        </p>
      </section>

      <section
        aria-label="الأقسام"
        className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
      >
        {SECTIONS.map((section, index) => (
          <Link
            key={section.slug}
            to="/section/$slug"
            params={{ slug: section.slug }}
            className="group relative flex min-h-44 flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-1 hover:shadow-glow sm:min-h-60 sm:p-6"
          >
            <span
              className="bg-flame absolute -end-10 -top-10 size-28 rotate-12 opacity-20 blur-2xl transition-opacity group-hover:opacity-50"
              aria-hidden="true"
            />
            <div className="flex items-start justify-between">
              <SectionIcon slug={section.slug} className="size-8 text-primary sm:size-10" />
              <span className="font-display text-sm text-muted-foreground" dir="ltr">
                0{index + 1}
              </span>
            </div>
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl" dir="ltr">
                {section.label}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{section.tagline}</p>
              <p className="mt-3 flex items-center justify-between text-sm">
                <span className="text-ember">{counts?.[section.slug] ?? 0} ملف</span>
                <ArrowLeft className="size-4 text-muted-foreground transition-transform group-hover:-translate-x-1 group-hover:text-primary" />
              </p>
            </div>
          </Link>
        ))}
      </section>

      {/* Device info card - its own separate box like the categories */}
      <DeviceInfoCard />

      {/* Secondary sections grid - same structure as above */}
      <section
        aria-label="الأقسام"
        className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
      >
        {SECTIONS.map((section, index) => (
          <Link
            key={section.slug}
            to="/section/$slug"
            params={{ slug: section.slug }}
            className="group relative flex min-h-44 flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-1 hover:shadow-glow sm:min-h-60 sm:p-6"
          >
            <span
              className="bg-flame absolute -end-10 -top-10 size-28 rotate-12 opacity-20 blur-2xl transition-opacity group-hover:opacity-50"
              aria-hidden="true"
            />
            <div className="flex items-start justify-between">
              <SectionIcon slug={section.slug} className="size-8 text-primary sm:size-10" />
              <span className="font-display text-sm text-muted-foreground" dir="ltr">
                0{index + 1}
              </span>
            </div>
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl" dir="ltr">
                {section.label}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{section.tagline}</p>
              <p className="mt-3 flex items-center justify-between text-sm">
                <span className="text-ember">{counts?.[section.slug]} ملف</span>
                <ArrowLeft className="size-4 text-muted-foreground transition-transform group-hover:-translate-x-1 group-hover:text-primary" />
              </p>
            </div>
          </Link>
        ))}
      </section>

      <DeviceInfoCard />
    </div>
  );
}
