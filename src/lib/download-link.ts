// A file can live on another site (MediaFire, Google Drive) instead of being uploaded here.
// Allowlisted download hostnames to prevent open redirect / SSRF via malicious URLs.
const DOWNLOAD_HOST_ALLOWLIST = new Set([
  "mediafire.com",
  "drive.google.com",
  "dropbox.com",
  "mega.nz",
  "transfer.sh",
]);

export function isDownloadLink(value: string): boolean {
  try {
    const url = new URL(value);
    // Must use HTTPS and have an allowlisted hostname
    return (
      url.protocol === "https:" &&
      DOWNLOAD_HOST_ALLOWLIST.has(url.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

export function mbToBytes(mb: number): number {
  if (!Number.isFinite(mb) || mb <= 0) return 0;
  return Math.round(mb * 1024 * 1024);
}
