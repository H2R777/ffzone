import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Code2, Download, Loader2, Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AD_SECONDS, secondsLeft } from "@/lib/ad-gate";
import { finishDownload, startDownload } from "@/lib/files.functions";
import type { PublicFile } from "@/lib/files.server";

type Props = {
  file: PublicFile;
  onClose: () => void;
};

// 15 seconds required delay
const SECONDS = 15;

export function DownloadDialog({ file, onClose }: Props) {
  const queryClient = useQueryClient();
  const start = useServerFn(startDownload);
  const finish = useServerFn(finishDownload);
  const [readyAt, setReadyAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(SECONDS);
  const started = useRef(false);

  const [ticketId, setTicketId] = useState<string | null>(null);
  const [startFailed, setStartFailed] = useState(false);

  const startMutation = useMutation({
    mutationFn: start,
    onSuccess: (ticket) => {
      if (!ticket) {
        setStartFailed(true);
        return;
      }
      setTicketId(ticket.ticketId);
      setReadyAt(Date.now() + SECONDS * 1000);
    },
    onError: () => setStartFailed(true),
  });

  const finishMutation = useMutation({
    mutationFn: finish,
    onSuccess: (result) => {
      if (!result.ok) {
        toast.error(
          result.reason === "too_early"
            ? "الإعلان لم ينتهِ بعد، انتظر قليلاً."
            : "تعذّر بدء التحميل، حاول مرة أخرى.",
        );
        return;
      }
      if (result.external) {
        window.location.assign(result.url);
        return;
      }
      const link = document.createElement("a");
      link.href = result.url;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("بدأ التحميل");
      void queryClient.invalidateQueries({ queryKey: ["files"] });
      onClose();
    },
    onError: () => toast.error("تعذّر بدء التحميل، حاول مرة أخرى."),
  });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    startMutation.mutate({ data: { fileId: file.id } });
  }, [file.id, startMutation]);

  useEffect(() => {
    if (readyAt === null) return;
    const tick = () => setRemaining(secondsLeft(readyAt, Date.now()));
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [readyAt]);

  const unlocked = readyAt !== null && remaining === 0;
  const progress = readyAt === null ? 0 : ((SECONDS - remaining) / SECONDS) * 100;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader className="text-start">
          <DialogTitle className="font-display text-xl">{file.name}</DialogTitle>
          <DialogDescription>انتظر حتى اكتمال العداد ليفتح زر التحميل.</DialogDescription>
        </DialogHeader>

        {/* Custom Visual Placeholder instead of empty ad box */}
        <div className="relative flex min-h-[140px] flex-col items-center justify-center rounded-xl border border-border/80 bg-gradient-to-b from-muted/50 to-muted/20 p-6 text-center">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Code2 className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-foreground">تجهيز حزمة الملفات</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {unlocked ? "تم التحقق، الرابط جاهز للتحميل" : "يرجى الانتظار حتى اكتمال المعالجة"}
          </p>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-background px-3 py-1 font-mono text-xs font-semibold text-primary shadow-sm border border-border">
            <Download className="h-3 w-3" />
            <span>FILE PAYLOAD READY</span>
          </div>
        </div>

        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          aria-label="تقدّم التجهيز"
        >
          <div
            className="bg-flame h-full transition-[width] duration-300 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>

        {startFailed ? (
          <p role="alert" className="text-sm text-destructive">
            تعذّر تحضير التحميل. أغلق النافذة وحاول مرة أخرى.
          </p>
        ) : (
          <Button
            size="lg"
            className="h-12 w-full text-base font-semibold"
            disabled={!unlocked || finishMutation.isPending || !ticketId}
            onClick={() => {
              if (ticketId) finishMutation.mutate({ data: { ticketId } });
            }}
          >
            {finishMutation.isPending ? (
              <>
                <Loader2 className="animate-spin" />
                جارٍ التحضير…
              </>
            ) : unlocked ? (
              <>
                <Download />
                ابدأ التحميل
              </>
            ) : (
              <>
                <Lock />
                {readyAt === null ? "جارٍ التحقق…" : `انتظر ${remaining} ثانية`}
              </>
            )}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
