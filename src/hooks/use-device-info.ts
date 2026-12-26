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
    // First capture group of the pattern, or undefined when there is no match.
    const capture = (pattern: RegExp): string | undefined => ua.match(pattern)?.[1];

    // Detect OS and device type
    let type: DeviceInfo["type"] = "Unknown";
    let os = "Unknown";
    let model = "Unknown";
    let browser = "Unknown";

    // iOS detection
    if (/iPad|iPhone|iPod/.test(ua)) {
      type = "iOS";
      const version = capture(/OS (\d+[_.]\d+[_.]?\d*)/);
      os = version ? `iOS ${version.replace(/_/g, ".")}` : "iOS";
      const device = capture(/\((iPhone|iPad|iPod)[^)]*\)/);
      model = device ?? "iOS Device";
    }
    // Android detection
    else if (/Android/.test(ua)) {
      type = "Android";
      const version = capture(/Android (\d+\.?\d*\.?\d*)/);
      os = version ? `Android ${version}` : "Android";
      const device = capture(/; ([^)]+)\)/);
      model = device ? device.trim() : "Android Device";
    }
    // Windows/Mac/Linux detection
    else if (/Windows/.test(ua)) {
      type = "PC";
      const version = capture(/Windows NT (\d+\.\d+)/);
      os = version ? `Windows NT ${version}` : "Windows";
      model = "PC";
    } else if (/Macintosh/.test(ua)) {
      type = "PC";
      const version = capture(/Mac OS X (\d+[_.]\d+[_.]?\d*)/);
      os = version ? `macOS ${version.replace(/_/g, ".")}` : "macOS";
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
