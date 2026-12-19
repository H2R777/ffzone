import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Loader2, Lock } from "lucide-react";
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

// Mount one per download attempt (key it on the file) so each attempt gets its own ad.
export function DownloadDialog({ file, onClose }: Props) {
  const queryClient = useQueryClient();
  const start = useServerFn(startDownload);
  const finish = useServerFn(finishDownload);
  const [readyAt, setReadyAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(AD_SECONDS);
  const started = useRef(false);

  // Kept in state: the effect below starts the request, and its result must survive a remount.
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
      setReadyAt(Date.now() + AD_SECONDS * 1000);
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
        // The file lives on another site: send the visitor there.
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
  const progress = readyAt === null ? 0 : ((AD_SECONDS - remaining) / AD_SECONDS) * 100;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader className="text-start">
          <DialogTitle className="font-display text-xl">{file.name}</DialogTitle>
          <DialogDescription>شاهد الإعلان حتى النهاية ليُفتح زر التحميل.</DialogDescription>
        </DialogHeader>

        <div
          id="ad-slot"
          className="ad-stripes relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg border border-border bg-muted"
        >
          <span className="absolute start-2 top-2 rounded-sm bg-background/80 px-1.5 py-0.5 text-[11px] text-muted-foreground">
            إعلان
          </span>
          <p className="px-6 text-center text-sm text-muted-foreground">مساحة الإعلان</p>
        </div>

        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          aria-label="تقدّم الإعلان"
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
                {readyAt === null ? "جارٍ تحميل الإعلان…" : `انتظر ${remaining} ثانية`}
              </>
            )}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
