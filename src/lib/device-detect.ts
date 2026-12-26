// Works out the visitor's device from what the browser reports. Nothing here is hardcoded:
// every value comes from the navigator passed in.

export type DeviceType = "PC" | "iOS" | "Android" | "Unknown";

export type DeviceInfo = {
  type: DeviceType;
  os: string;
  model: string;
  browser: string;
};

export const UNKNOWN_DEVICE: DeviceInfo = {
  type: "Unknown",
  os: "Unknown",
  model: "Unknown",
  browser: "Unknown",
};

// Client Hints values, present only in Chromium-based browsers.
export type HighEntropyValues = {
  model?: string;
  platform?: string;
  platformVersion?: string;
};

export type NavigatorSnapshot = {
  userAgent: string;
  maxTouchPoints?: number;
  // navigator.userAgentData, when the browser has it
  userAgentData?: {
    platform?: string;
    mobile?: boolean;
    getHighEntropyValues?: (hints: string[]) => Promise<HighEntropyValues>;
  };
};

function detectBrowser(ua: string): string {
  if (/SamsungBrowser\//.test(ua)) return "Samsung Internet";
  if (/Edg(e|A|iOS)?\//.test(ua)) return "Edge";
  if (/OPR\/|Opera/.test(ua)) return "Opera";
  if (/Firefox\/|FxiOS\//.test(ua)) return "Firefox";
  if (/CriOS\/|Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Unknown";
}

// Real iPads (iPadOS 13+) ask for the desktop site, so they report "Macintosh" with touch.
function isIpad(nav: NavigatorSnapshot): boolean {
  return (
    /iPad/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && (nav.maxTouchPoints ?? 0) > 1)
  );
}

// Windows 11 still reports "Windows NT 10.0" in the UA. Client Hints say which one it is.
function windowsName(platformVersion: string | undefined): string {
  const major = Number(platformVersion?.split(".")[0]);
  if (Number.isFinite(major) && major > 0) return major >= 13 ? "Windows 11" : "Windows 10";
  return "Windows";
}

export function detectDevice(nav: NavigatorSnapshot, hints: HighEntropyValues = {}): DeviceInfo {
  const ua = nav.userAgent;
  if (!ua) return UNKNOWN_DEVICE;
  const browser = detectBrowser(ua);
  const capture = (pattern: RegExp): string | undefined => ua.match(pattern)?.[1];

  // iPhone, iPad, iPod
  if (/iPhone|iPod/.test(ua) || isIpad(nav)) {
    const iPad = isIpad(nav);
    const version = capture(/OS (\d+[_.]\d+(?:[_.]\d+)?) like Mac OS X/);
    const versionLabel = version ? version.replace(/_/g, ".") : undefined;
    return {
      type: "iOS",
      os: iPad
        ? versionLabel
          ? `iPadOS ${versionLabel}`
          : "iPadOS"
        : versionLabel
          ? `iOS ${versionLabel}`
          : "iOS",
      model: /iPhone/.test(ua) ? "iPhone" : iPad ? "iPad" : "iPod touch",
      browser,
    };
  }

  // Android phones and tablets
  if (/Android/.test(ua)) {
    const version = hints.platformVersion?.split(".")[0]
      ? hints.platformVersion
      : capture(/Android (\d+(?:\.\d+)*)/);
    // Chromium's reduced UA hides the model, so use the Client Hint value when there is one.
    // Otherwise read the "; <model> Build/" part of the UA.
    const rawModel = hints.model || capture(/;\s*([^;()]+?)\s*(?:Build\/|\))/);
    const model = rawModel && rawModel !== "K" ? rawModel : "Android device";
    return {
      type: "Android",
      os: version ? `Android ${version}` : "Android",
      model,
      browser,
    };
  }

  // Desktops and laptops
  if (/Windows/.test(ua)) {
    const name = windowsName(hints.platformVersion);
    return { type: "PC", os: name, model: "PC", browser };
  }
  if (/Macintosh/.test(ua)) {
    const version = capture(/Mac OS X (\d+[_.]\d+(?:[_.]\d+)?)/);
    return {
      type: "PC",
      os: version ? `macOS ${version.replace(/_/g, ".")}` : "macOS",
      model: "Mac",
      browser,
    };
  }
  if (/CrOS/.test(ua)) return { type: "PC", os: "ChromeOS", model: "PC", browser };
  if (/Linux/.test(ua)) return { type: "PC", os: "Linux", model: "PC", browser };

  return { ...UNKNOWN_DEVICE, browser };
}

// The general device name shown to visitors: iPhone, iPad, Android, PC, and so on.
export function deviceLabel(device: DeviceInfo): string {
  switch (device.type) {
    case "iOS":
      return device.model; // "iPhone", "iPad" or "iPod touch"
    case "Android":
      return "Android";
    case "PC":
      return "PC";
    default:
      return "Unknown";
  }
}
