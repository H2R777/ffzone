import { describe, expect, it } from "vitest";

import { AD_SECONDS, isAdComplete, secondsLeft } from "@/lib/ad-gate";

describe("ad before download", () => {
  const start = 1_700_000_000_000;

  it("keeps the download locked until the ad has finished", () => {
    expect(isAdComplete(start, start)).toBe(false);
    expect(isAdComplete(start, start + (AD_SECONDS - 1) * 1000)).toBe(false);
  });

  it("unlocks the download once the ad has finished", () => {
    expect(isAdComplete(start, start + AD_SECONDS * 1000)).toBe(true);
  });

  it("counts down to zero and never below", () => {
    expect(secondsLeft(start + 15_000, start)).toBe(15);
    expect(secondsLeft(start + 15_000, start + 14_200)).toBe(1);
    expect(secondsLeft(start + 15_000, start + 20_000)).toBe(0);
  });
});
