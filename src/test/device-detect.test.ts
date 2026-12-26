import { describe, expect, it } from "vitest";

import { deviceLabel, detectDevice, UNKNOWN_DEVICE } from "@/lib/device-detect";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1";
const IPAD_OLD =
  "Mozilla/5.0 (iPad; CPU OS 13_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1";
const IPAD_DESKTOP_MODE =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15";
const PIXEL_CHROME =
  "Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UQ1A.240205.004; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.6099.193 Mobile Safari/537.36";
const ANDROID_REDUCED =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";
const WINDOWS_CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const WINDOWS_EDGE = `${WINDOWS_CHROME} Edg/120.0.2210.91`;
const MAC_CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const LINUX_FIREFOX = "Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0";

describe("detectDevice", () => {
  it("detects an iPhone and its iOS version", () => {
    expect(detectDevice({ userAgent: IPHONE_SAFARI })).toEqual({
      type: "iOS",
      os: "iOS 17.2",
      model: "iPhone",
      browser: "Safari",
    });
  });

  it("reads the browser on iPhone from CriOS", () => {
    expect(detectDevice({ userAgent: IPHONE_CHROME }).browser).toBe("Chrome");
  });

  it("detects an older iPad from its UA", () => {
    expect(detectDevice({ userAgent: IPAD_OLD })).toMatchObject({
      type: "iOS",
      os: "iPadOS 13.2",
      model: "iPad",
    });
  });

  it("detects an iPad in desktop mode by its touch points", () => {
    expect(detectDevice({ userAgent: IPAD_DESKTOP_MODE, maxTouchPoints: 5 })).toMatchObject({
      type: "iOS",
      os: "iPadOS",
      model: "iPad",
    });
  });

  it("keeps a real Mac as a PC when it has no touch points", () => {
    expect(detectDevice({ userAgent: MAC_CHROME, maxTouchPoints: 0 })).toEqual({
      type: "PC",
      os: "macOS 10.15.7",
      model: "Mac",
      browser: "Chrome",
    });
  });

  it("reads the Android model from the UA", () => {
    expect(detectDevice({ userAgent: PIXEL_CHROME })).toEqual({
      type: "Android",
      os: "Android 14",
      model: "Pixel 7",
      browser: "Chrome",
    });
  });

  it("uses Client Hints for the Android model when the UA hides it", () => {
    const result = detectDevice(
      { userAgent: ANDROID_REDUCED },
      { model: "SM-S901B", platformVersion: "14.0.0" },
    );
    expect(result).toMatchObject({ type: "Android", model: "SM-S901B", os: "Android 14.0.0" });
  });

  it("does not invent a model for reduced Android UAs", () => {
    expect(detectDevice({ userAgent: ANDROID_REDUCED })).toMatchObject({
      type: "Android",
      os: "Android 10",
      model: "Android device",
    });
  });

  it("reports Windows 10 from the UA", () => {
    expect(detectDevice({ userAgent: WINDOWS_CHROME })).toEqual({
      type: "PC",
      os: "Windows",
      model: "PC",
      browser: "Chrome",
    });
  });

  it("reports Windows 11 when Client Hints give platform version 13 or higher", () => {
    expect(detectDevice({ userAgent: WINDOWS_CHROME }, { platformVersion: "15.0.0" }).os).toBe(
      "Windows 11",
    );
    expect(detectDevice({ userAgent: WINDOWS_CHROME }, { platformVersion: "10.0.0" }).os).toBe(
      "Windows 10",
    );
  });

  it("detects Edge before Chrome", () => {
    expect(detectDevice({ userAgent: WINDOWS_EDGE }).browser).toBe("Edge");
  });

  it("detects Linux and Firefox", () => {
    expect(detectDevice({ userAgent: LINUX_FIREFOX })).toEqual({
      type: "PC",
      os: "Linux",
      model: "PC",
      browser: "Firefox",
    });
  });

  it("returns Unknown for an empty or unrecognised UA", () => {
    expect(detectDevice({ userAgent: "" })).toEqual(UNKNOWN_DEVICE);
    expect(detectDevice({ userAgent: "SomeBot/1.0" })).toMatchObject({ type: "Unknown" });
  });

  it("never reports iOS for a non-Apple device", () => {
    expect(detectDevice({ userAgent: PIXEL_CHROME }).type).not.toBe("iOS");
    expect(detectDevice({ userAgent: WINDOWS_CHROME }).type).not.toBe("iOS");
  });
});

describe("deviceLabel", () => {
  it("names the general device type", () => {
    expect(deviceLabel(detectDevice({ userAgent: IPHONE_SAFARI }))).toBe("iPhone");
    expect(deviceLabel(detectDevice({ userAgent: IPAD_DESKTOP_MODE, maxTouchPoints: 5 }))).toBe(
      "iPad",
    );
    expect(deviceLabel(detectDevice({ userAgent: PIXEL_CHROME }))).toBe("Android");
    expect(deviceLabel(detectDevice({ userAgent: WINDOWS_CHROME }))).toBe("PC");
    expect(deviceLabel(detectDevice({ userAgent: "" }))).toBe("Unknown");
  });
});
