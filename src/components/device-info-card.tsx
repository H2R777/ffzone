import { useDeviceInfo } from "@/hooks/use-device-info";
import { Laptop, Smartphone, Tablet, Globe } from "lucide-react";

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
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl border border-border/50 bg-muted/40 p-3">
          <p className="text-xs text-muted-foreground">نوع الجهاز</p>
          <p className="mt-1 font-bold">{device.type}</p>
        </div>
        <div className="rounded-xl border border-border/50 bg-muted/40 p-3">
          <p className="text-xs text-muted-foreground">نظام التشغيل</p>
          <p className="mt-1 font-bold truncate" title={device.os}>
            {device.os}
          </p>
        </div>
        <div className="rounded-xl border border-border/50 bg-muted/40 p-3 col-span-2">
          <p className="text-xs text-muted-foreground">طراز الجهاز</p>
          <p className="mt-1 font-bold truncate" title={device.model}>
            {device.model}
          </p>
        </div>
      </div>
    </div>
  );
}
