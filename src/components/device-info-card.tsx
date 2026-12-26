import { useQuery } from "@tanstack/react-query";
import { Globe, Laptop, Smartphone } from "lucide-react";

import { useDeviceInfo } from "@/hooks/use-device-info";
import { deviceLabel } from "@/lib/device-detect";
import { getVisitorIp } from "@/lib/files.functions";

export function DeviceInfoCard() {
  const device = useDeviceInfo();
  // The IP comes from the server; it is read once per visit.
  const ip = useQuery({
    queryKey: ["visitor-ip"],
    queryFn: () => getVisitorIp(),
    staleTime: Infinity,
    retry: 1,
  });

  const getIcon = () => {
    switch (device.type) {
      case "PC":
        return <Laptop className="size-6 text-primary" />;
      case "iOS":
      case "Android":
        return <Smartphone className="size-6 text-primary" />;
      default:
        return <Globe className="size-6 text-primary" />;
    }
  };

  const ipText = ip.isPending ? "…" : (ip.data ?? "غير متاح");

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-primary/10 p-2.5">{getIcon()}</div>
        <div>
          <h3 className="font-display text-lg font-extrabold">معلومات جهازك</h3>
          <p className="text-xs text-muted-foreground">نوع الجهاز وعنوان الشبكة</p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl border border-border/50 bg-muted/40 p-3">
          <dt className="text-xs text-muted-foreground">نوع الجهاز</dt>
          <dd className="mt-1 font-bold">{deviceLabel(device)}</dd>
        </div>
        <div className="rounded-xl border border-border/50 bg-muted/40 p-3">
          <dt className="text-xs text-muted-foreground">عنوان IP</dt>
          <dd className="mt-1 truncate font-bold" dir="ltr" title={ipText}>
            {ipText}
          </dd>
        </div>
      </dl>
    </div>
  );
}
