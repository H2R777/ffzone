/**
 * Format bytes into human-readable string (e.g., "1.5 MB").
 * Used in file cards and admin panels.
 */
export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  const units = ["B", "KB", "MB", "GB"] as const;
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit <= 1 || value >= 100 ? 0 : 1;
  return `${value.toFixed(digits)} ${units[unit] ?? "B"}`;
}

/**
 * Format a count number with comma separators (e.g., "1,234").
 * Used in file cards to show download counts.
 */
export function formatCount(count: number): string {
  return count.toLocaleString("en-US");
}

/**
 * SSR-safe HTML escaping function.
 * Works in both browser (via document.createElement) and Node.js (via lexical escaping).
 * @param text The text to escape
 * @returns Escaped HTML string safe for use in dangerouslySetInnerHTML or innerHTML
 */
export function escapeHtml(text: string): string {
  if (typeof document !== "undefined") {
    // Browser environment: use DOM parsing for comprehensive escaping
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }
  // Node.js / SSR environment: basic HTML entity escaping
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
