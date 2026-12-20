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
