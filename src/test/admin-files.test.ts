import { describe, expect, it } from "vitest";

import { fileExtension } from "@/lib/admin-files";

describe("upload file extension", () => {
  it("returns the lowercase extension with its dot", () => {
    expect(fileExtension("pack.ZIP")).toBe(".zip");
    expect(fileExtension("main.obb")).toBe(".obb");
    expect(fileExtension("My.Game.apk")).toBe(".apk");
  });

  it("returns an empty string when the name has no extension", () => {
    expect(fileExtension("readme")).toBe("");
    expect(fileExtension("")).toBe("");
  });
});
