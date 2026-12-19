import { describe, expect, it } from "vitest";

import { isDownloadLink, mbToBytes } from "@/lib/download-link";

describe("download link", () => {
  it("accepts https links to another site", () => {
    expect(isDownloadLink("https://www.mediafire.com/file/abc/pack.zip")).toBe(true);
    expect(isDownloadLink("https://drive.google.com/file/d/abc/view")).toBe(true);
  });

  it("refuses anything that is not an https link", () => {
    expect(isDownloadLink("http://example.com/a.zip")).toBe(false);
    expect(isDownloadLink("javascript:alert(1)")).toBe(false);
    expect(isDownloadLink("mediafire.com/file")).toBe(false);
    expect(isDownloadLink("")).toBe(false);
  });

  it("turns megabytes into bytes", () => {
    expect(mbToBytes(111)).toBe(111 * 1024 * 1024);
    expect(mbToBytes(-3)).toBe(0);
  });
});
