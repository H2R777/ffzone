import { Download, HardDrive } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import type { PublicFile } from "@/lib/files.server";
import { formatBytes, formatCount } from "@/lib/format";
import type { SectionSlug } from "@/lib/sections";

import { SectionIcon } from "./section-icon";

type Props = {
  file: PublicFile;
  section: SectionSlug;
  eager: boolean;
  onDownload: () => void;
};

export function FileCard({ file, section, eager, onDownload }: Props) {
  // دالة النطق الصوتي
  const speak = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return (
    <article
      onClick={() => speak(`Selected ${file.name}`)}
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-glow cursor-pointer"
    >
      <div className="relative aspect-video bg-muted">
        {file.imageUrl ? (
          <img
            src={file.imageUrl}
            alt={file.name}
            loading={eager ? "eager" : "lazy"}
            {...(eager ? { fetchPriority: "high" as const } : {})}
            className="size-full object-cover"
          />
        ) : (
          <div className="ad-stripes flex size-full items-center justify-center">
            <SectionIcon slug={section} className="size-10 text-muted-foreground" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold">{file.name}</h2>
          {file.description && (
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{file.description}</p>
          )}
        </div>
        <dl className="mt-auto flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <HardDrive className="size-4" aria-hidden="true" />
            <dt className="sr-only">الحجم</dt>
            <dd dir="ltr">{formatBytes(file.sizeBytes)}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Download className="size-4" aria-hidden="true" />
            <dt className="sr-only">عدد التحميلات</dt>
            <dd>{formatCount(file.downloadCount)} تحميل</dd>
          </div>
        </dl>
        <Button
          className="h-11 w-full text-base font-semibold"
          onClick={(e) => {
            e.stopPropagation();
            speak("Thank you for your patience, please wait 15 seconds");
            onDownload();
          }}
        >
          <Download />
          تحميل
        </Button>
      </div>
    </article>
  );
}
