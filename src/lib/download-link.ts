// A file can live on another site (MediaFire, Google Drive) instead of being uploaded here.
// Allowlisted download domains prevent open redirect / SSRF via malicious URLs.
// A hostname matches a domain when it is the domain itself or one of its subdomains.
const DOWNLOAD_DOMAIN_ALLOWLIST = [
  "mediafire.com",
  "drive.google.com",
  "dropbox.com",
  "mega.nz",
  "transfer.sh",
];

function isAllowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return DOWNLOAD_DOMAIN_ALLOWLIST.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

export function isDownloadLink(value: string): boolean {
  try {
    const url = new URL(value);
    // Must use HTTPS and have an allowlisted hostname
    return url.protocol === "https:" && isAllowedHost(url.hostname);
  } catch {
    return false;
  }
}

export function mbToBytes(mb: number): number {
  if (!Number.isFinite(mb) || mb <= 0) return 0;
  return Math.round(mb * 1024 * 1024);
}
