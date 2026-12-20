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

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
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

export function formatCount(count: number): string {
  return count.toLocaleString("en-US");
}
