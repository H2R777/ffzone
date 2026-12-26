import { useDeviceInfo } from "@/hooks/use-device-info";
import { useState, useEffect } from "react";
import { useSession } from "@/integrations/auth/use-session";

export function SiteStatusBar() {
  const deviceType = useDeviceInfo();
  const { data: session } = useSession();
  const [isConnected, setIsConnected] = useState<boolean>(!!session);

  useEffect(() => {
    // Update connection status when session changes
    setIsConnected(!!session);
    return () => {};
  }, [session]);

  // Determine connection status indicator
  const indicatorClass = isConnected ? "bg-green-500" : "bg-red-500";
  const indicatorStatus = isConnected ? "متصل" : "غير متصل";

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-background/80 border-b border-border pt-2 pb-1">
      <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground font-display">
            {deviceType === "mobile" ? "جهاز محمول" : deviceType === "tablet" ? "جهاز لوحي" : "جهاز كمبيوتر"}
          </span>
          <span className="text-xs text-muted-foreground font-display" dir="ltr">
           connected via {" "}
          </span>
        </div>
        <div
          className={`w-3 h-3 rounded-full ${indicatorClass} shadow-md`}
          title={indicatorStatus}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}