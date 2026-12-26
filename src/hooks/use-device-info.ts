import * as React from "react";

import {
  detectDevice,
  UNKNOWN_DEVICE,
  type DeviceInfo,
  type HighEntropyValues,
  type NavigatorSnapshot,
} from "@/lib/device-detect";

export type { DeviceInfo } from "@/lib/device-detect";

// Reads the device from the real browser. Server rendering and the first client render show
// "Unknown"; the values appear right after mount, so the markup never shows a guess.
export function useDeviceInfo(): DeviceInfo {
  const [info, setInfo] = React.useState<DeviceInfo>(UNKNOWN_DEVICE);

  React.useEffect(() => {
    let cancelled = false;
    const nav = navigator as unknown as NavigatorSnapshot;

    // Sync pass from the UA string, which every browser has.
    setInfo(detectDevice(nav));

    // Async pass with Client Hints (Chromium only): exact model, Windows 11, Android version.
    const getHints = nav.userAgentData?.getHighEntropyValues;
    if (getHints) {
      getHints
        .call(nav.userAgentData, ["model", "platformVersion"])
        .then((hints: HighEntropyValues) => {
          if (!cancelled) setInfo(detectDevice(nav, hints));
        })
        .catch(() => {
          // The browser refused the hints. The UA-based result stays.
        });
    }

    return () => {
      cancelled = true;
    };
  }, []);

  return info;
}
