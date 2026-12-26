import * as React from "react";

export type DeviceInfo = {
  type: "PC" | "iOS" | "Android" | "Unknown";
  os: string;
  model: string;
  browser: string;
};

export function useDeviceInfo(): DeviceInfo {
  const [info, setInfo] = React.useState<DeviceInfo>({
    type: "Unknown",
    os: "Unknown",
    model: "Unknown",
    browser: "Unknown",
  });

  React.useEffect(() => {
    const ua = navigator.userAgent;

    // Detect OS and device type
    let type: DeviceInfo["type"] = "Unknown";
    let os = "Unknown";
    let model = "Unknown";
    let browser = "Unknown";

    // iOS detection
    if (/iPad|iPhone|iPod/.test(ua)) {
      type = "iOS";
      const match = ua.match(/OS (\d+[_\.]\d+[_\.]?\d*)/);
      os = match ? `iOS ${match[1].replace(/_/g, ".")}` : "iOS";
      const modelMatch = ua.match(/\((iPhone|iPad|iPod)[^)]*\)/);
      model = modelMatch ? modelMatch[1] : "iOS Device";
    }
    // Android detection
    else if (/Android/.test(ua)) {
      type = "Android";
      const match = ua.match(/Android (\d+\.?\d*\.?\d*)/);
      os = match ? `Android ${match[1]}` : "Android";
      const modelMatch = ua.match(/; ([^)]+)\)/);
      model = modelMatch ? modelMatch[1].trim() : "Android Device";
    }
    // Windows/Mac/Linux detection
    else if (/Windows/.test(ua)) {
      type = "PC";
      const match = ua.match(/Windows NT (\d+\.\d+)/);
      os = match ? `Windows NT ${match[1]}` : "Windows";
      model = "PC";
    } else if (/Macintosh/.test(ua)) {
      type = "PC";
      const match = ua.match(/Mac OS X (\d+[_\.]\d+[_\.]?\d*)/);
      os = match ? `macOS ${match[1].replace(/_/g, ".")}` : "macOS";
      model = "Mac";
    } else if (/Linux/.test(ua)) {
      type = "PC";
      os = "Linux";
      model = "PC";
    }

    // Browser detection
    if (/Chrome/.test(ua) && !/Edg/.test(ua)) browser = "Chrome";
    else if (/Safari/.test(ua) && !/Chrome/.test(ua)) browser = "Safari";
    else if (/Firefox/.test(ua)) browser = "Firefox";
    else if (/Edg/.test(ua)) browser = "Edge";
    else browser = "Unknown";

    setInfo({ type, os, model, browser });
  }, []);

  return info;
}
