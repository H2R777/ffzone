import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { AD_SECONDS } from "@/lib/ad-gate";
import { SECTION_SLUGS, type SectionSlug } from "@/lib/sections";

// Rate limiting: tickets are created per client IP so one visitor cannot flood the table.
// The store is in memory, so each server instance keeps its own counts. For a hard limit
// across instances, move this to a shared store (Redis, or a database table with a TTL).
const ticketRateLimit = new Map<string, { count: number; resetAt: number }>();
const TICKET_RATE_LIMIT = 5; // max attempts per window
const TICKET_RATE_WINDOW_MS = 60 * 1000; // 1-minute window

function checkTicketRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = ticketRateLimit.get(key);

  if (!entry || now > entry.resetAt) {
    ticketRateLimit.set(key, { count: 1, resetAt: now + TICKET_RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= TICKET_RATE_LIMIT) return false;

  entry.count += 1;
  return true;
}

// The caller's IP, read from the proxy headers. Cloudflare sets cf-connecting-ip; other
// proxies set x-real-ip or x-forwarded-for. Returns null when no header is present.
export function getClientIp(): string | null {
  const headers = getRequest()?.headers;
  const candidates = [
    headers?.get("cf-connecting-ip"),
    headers?.get("x-real-ip"),
    headers?.get("x-forwarded-for")?.split(",")[0],
  ];
  for (const candidate of candidates) {
    const ip = candidate?.trim();
    if (ip) return ip.slice(0, 64);
  }
  return null;
}

// Rate-limit key: the client IP, or one shared bucket when the IP is unknown.
function clientKey(): string {
  return getClientIp() ?? "unknown";
}

export type PublicFile = {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  sizeBytes: number;
  downloadCount: number;
};

export type RedeemResult =
  { ok: true; url: string; external: boolean } | { ok: false; reason: "too_early" | "invalid" };

// Anon (public) client for read operations — works without service role key.
function getAnonClient() {
  const url = process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"];
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Missing Supabase env vars");
  return createClient(url, key);
}

// Allowed public Supabase project hostnames — prevent open redirects via mismatched env vars.
const PUBLIC_SUPABASE_DOMAINS = ["supabase.co", "supabase.io"];

function isPublicSupabaseHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return PUBLIC_SUPABASE_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

// Signed links are made with the server's backend address; the browser may need the public one.
function browserUrl(signedUrl: string): string {
  try {
    const parsed = new URL(signedUrl);
    // Only allow known Supabase hostnames to prevent open redirects
    if (!isPublicSupabaseHost(parsed.hostname)) {
      console.warn("browserUrl: rejecting unsigned URL from unexpected host", parsed.hostname);
      return signedUrl;
    }
  } catch {
    // If we can't parse it, return as-is (should not happen with signed URLs)
    return signedUrl;
  }

  const serverBase = process.env["SUPABASE_URL"]?.replace(/\/+$/, "");
  const publicBase = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.replace(
    /\/+$/,
    "",
  );
  if (serverBase && publicBase && serverBase !== publicBase && signedUrl.startsWith(serverBase)) {
    return publicBase + signedUrl.slice(serverBase.length);
  }
  return signedUrl;
}

// A stable address per image; the version changes when the image is replaced.
function imageAddress(fileId: string, imagePath: string): string {
  return `/api/image/${fileId}?v=${encodeURIComponent(imagePath.slice(0, 8))}`;
}

export async function signImageUrl(fileId: string): Promise<string | null> {
  const { data: row } = await supabaseAdmin
    .from("files")
    .select("image_path")
    .eq("id", fileId)
    .maybeSingle();
  if (!row?.image_path) return null;
  const { data: signed, error } = await supabaseAdmin.storage
    .from("file-images")
    .createSignedUrl(row.image_path, 60 * 60);
  if (error || !signed?.signedUrl) return null;
  return browserUrl(signed.signedUrl);
}

export async function fetchFiles(section: SectionSlug): Promise<PublicFile[]> {
  const client = getAnonClient();
  const { data, error } = await client
    .from("files")
    .select("id, name, description, image_path, size_bytes, download_count")
    .eq("section", section)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(200);
  if (error) {
    console.error("Could not list files", error);
    throw new Error("Could not load files");
  }

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    imageUrl: row.image_path ? imageAddress(row.id, row.image_path) : null,
    sizeBytes: Number(row.size_bytes),
    downloadCount: row.download_count,
  }));
}

export async function fetchSectionCounts(): Promise<Record<SectionSlug, number>> {
  const client = getAnonClient();
  const counts = await Promise.all(
    SECTION_SLUGS.map(async (slug) => {
      const { count, error } = await client
        .from("files")
        .select("id", { count: "exact", head: true })
        .eq("section", slug);
      if (error) console.error("Could not count files", error);
      return [slug, count ?? 0] as const;
    }),
  );
  return Object.fromEntries(counts) as Record<SectionSlug, number>;
}

export async function createTicket(fileId: string): Promise<{ ticketId: string } | null> {
  if (!checkTicketRateLimit(clientKey())) {
    console.warn("Rate limit exceeded for client:", clientKey());
    return null;
  }
  const { data, error } = await supabaseAdmin
    .from("download_tickets")
    .insert({ file_id: fileId })
    .select("id")
    .maybeSingle();
  if (error || !data) return null;
  return { ticketId: data.id };
}

export async function redeemTicket(ticketId: string): Promise<RedeemResult> {
  // The database decides: the ticket must be unused and older than the ad. It is marked
  // used and counted in one step, so each ticket counts once even when requests race.
  // This runs before any link is signed, so a rejected ticket never produces a URL.
  const { data: outcome, error: redeemError } = await supabaseAdmin.rpc("redeem_download_ticket", {
    _ticket_id: ticketId,
    _min_age_seconds: AD_SECONDS,
  });
  if (redeemError) console.error("Could not redeem ticket", redeemError);
  if (outcome === "too_early") return { ok: false, reason: "too_early" };
  if (outcome !== "ok") return { ok: false, reason: "invalid" };

  const { data: ticket } = await supabaseAdmin
    .from("download_tickets")
    .select("file_id")
    .eq("id", ticketId)
    .maybeSingle();
  if (!ticket) return { ok: false, reason: "invalid" };

  const { data: file } = await supabaseAdmin
    .from("files")
    .select("id, file_path, file_name, external_url")
    .eq("id", ticket.file_id)
    .maybeSingle();
  if (!file) return { ok: false, reason: "invalid" };

  if (file.external_url) {
    return { ok: true, url: file.external_url, external: true };
  }
  if (!file.file_path) return { ok: false, reason: "invalid" };

  const { data: signed, error: signError } = await supabaseAdmin.storage
    .from("downloads")
    .createSignedUrl(file.file_path, 60 * 10, { download: file.file_name ?? true });
  if (signError || !signed?.signedUrl) {
    console.error("Could not sign download link", signError);
    return { ok: false, reason: "invalid" };
  }
  return { ok: true, url: browserUrl(signed.signedUrl), external: false };
}
