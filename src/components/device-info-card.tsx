import { Globe, Laptop, Smartphone } from "lucide-react";

import { useDeviceInfo } from "@/hooks/use-device-info";

export function DeviceInfoCard() {
  const device = useDeviceInfo();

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

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-primary/10 p-2.5">{getIcon()}</div>
        <div>
          <h3 className="font-display text-lg font-extrabold">معلومات جهازك</h3>
          <p className="text-xs text-muted-foreground">الكشف التلقائي عن النظام والنوع</p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl border border-border/50 bg-muted/40 p-3">
          <dt className="text-xs text-muted-foreground">نوع الجهاز</dt>
          <dd className="mt-1 font-bold">{device.type}</dd>
        </div>
        <div className="rounded-xl border border-border/50 bg-muted/40 p-3">
          <dt className="text-xs text-muted-foreground">نظام التشغيل</dt>
          <dd className="mt-1 truncate font-bold" title={device.os}>
            {device.os}
          </dd>
        </div>
        <div className="col-span-2 rounded-xl border border-border/50 bg-muted/40 p-3">
          <dt className="text-xs text-muted-foreground">طراز الجهاز</dt>
          <dd className="mt-1 truncate font-bold" title={device.model}>
            {device.model}
          </dd>
        </div>
        <div className="col-span-2 rounded-xl border border-border/50 bg-muted/40 p-3">
          <dt className="text-xs text-muted-foreground">المتصفح</dt>
          <dd className="mt-1 truncate font-bold" title={device.browser}>
            {device.browser}
          </dd>
        </div>
      </dl>
    </div>
  );
}
