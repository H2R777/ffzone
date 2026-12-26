import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Cpu, Download, Loader2, Lock } from "lucide-react";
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
import { AD_SECONDS } from "@/lib/ad-gate";
import { finishDownload, startDownload } from "@/lib/files.functions";
import type { PublicFile } from "@/lib/files.server";

type Props = {
  file: PublicFile;
  onClose: () => void;
};

// Required wait before the download unlocks. Same value the server enforces.
const SECONDS = AD_SECONDS;

export function DownloadDialog({ file, onClose }: Props) {
  const queryClient = useQueryClient();
  const start = useServerFn(startDownload);
  const finish = useServerFn(finishDownload);
  const [readyAt, setReadyAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(SECONDS);
  const started = useRef(false);

  const [ticketId, setTicketId] = useState<string | null>(null);
  const [startFailed, setStartFailed] = useState(false);

  // دالة النطق الصوتي
  const speak = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel(); // إيقاف أي نطق سابق
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
    }
  };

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
    const tick = () => setRemaining(Math.max(0, Math.ceil((readyAt - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [readyAt]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const unlocked = readyAt !== null && remaining === 0;
  const progress = readyAt === null ? 0 : ((SECONDS - remaining) / SECONDS) * 100;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md overflow-hidden border-border/60 bg-slate-950/95 text-slate-100">
        <DialogHeader className="text-start">
          <DialogTitle className="font-display text-xl font-extrabold uppercase tracking-widest text-orange-500 drop-shadow-[0_0_15px_#f97316]">
            {file.name}
          </DialogTitle>
          <DialogDescription className="text-slate-400">
            اكتمال العداد سيقوم بفك تشفير رابط التحميل مباشرة.
          </DialogDescription>
        </DialogHeader>

        {/* Cinematic Animated Slot */}
        <div className="relative my-4 flex h-44 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-orange-500/20 bg-gradient-to-b from-slate-900/80 via-slate-950 to-orange-950/10 p-5 shadow-2xl">
          {/* Animated Scanning Line */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-full w-full bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:16px_16px] opacity-20" />
            <div className="animate-scanner absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-orange-500 to-transparent shadow-[0_0_15px_#f97316]" />
          </div>

          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-500/30 bg-orange-500/10 shadow-[0_0_20px_-5px_#f97316]">
              {unlocked ? (
                <Download className="h-7 w-7 animate-bounce text-orange-400" />
              ) : (
                <Cpu
                  className="h-7 w-7 animate-spin text-orange-500"
                  style={{ animationDuration: "6s" }}
                />
              )}
            </div>

            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-orange-400">
              {unlocked ? "DECRYPTION COMPLETE" : "DECRYPTING PAYLOAD..."}
            </span>

            <p className="mt-2 text-xs text-slate-300 max-w-xs">
              {unlocked
                ? "النظام جاهز. اضغط على الزر أدناه للحصول على الملف."
                : "جاري تحليل الملف وربطه بسيرفر التحميل الآمن..."}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div
          className="h-2 w-full overflow-hidden rounded-full border border-orange-500/30 bg-slate-900"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          aria-label="تقدّم التجهيز"
        >
          <div
            className="h-full bg-gradient-to-r from-orange-600 via-orange-500 to-amber-400 transition-[width] duration-300 ease-linear shadow-[0_0_10px_#f97316]"
            style={{ width: `${progress}%` }}
          />
        </div>

        {startFailed ? (
          <p role="alert" className="text-sm font-semibold text-rose-500">
            تعذّر تحضير التحميل. أغلق النافذة وحاول مرة أخرى.
          </p>
        ) : (
          <Button
            size="lg"
            className="mt-2 h-12 w-full bg-gradient-to-r from-orange-600 to-orange-500 font-display text-base font-bold text-white shadow-lg shadow-orange-500/20 transition-all hover:brightness-110 active:scale-95"
            disabled={!unlocked || finishMutation.isPending || !ticketId}
            onClick={() => {
              speak(`Thank you for your patience, please wait ${SECONDS} seconds`);
              if (ticketId) finishMutation.mutate({ data: { ticketId } });
            }}
          >
            {finishMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                يتم التوجيه…
              </>
            ) : unlocked ? (
              <>
                <Download className="mr-2 h-5 w-5" />
                تحميل الملف الآن
              </>
            ) : (
              <>
                <Lock className="mr-2 h-5 w-5" />
                {readyAt === null ? "جارٍ بدء النظام…" : `انتظر ${remaining} ثانية`}
              </>
            )}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
