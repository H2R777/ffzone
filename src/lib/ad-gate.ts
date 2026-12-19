// How long a visitor must watch the ad before the download unlocks.
export const AD_SECONDS = 15;

export function isAdComplete(startedAtMs: number, nowMs: number): boolean {
  return nowMs - startedAtMs >= AD_SECONDS * 1000;
}

export function secondsLeft(readyAtMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil((readyAtMs - nowMs) / 1000));
}
