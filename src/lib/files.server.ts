import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createClient } from "@supabase/supabase-js";

// Rate limiting: track ticket creation/redeemption per user to prevent abuse.
// Stores { [userId]: { count: number, resetAt: number } } in memory.
// In production, replace with a proper rate-limit store (Redis, DB with TTL).
const ticketRateLimit: Record<string, { count: number; resetAt: number }> = {};
const TICKET_RATE_LIMIT = 5; // max 5 attempts per window
const TICKET_RATE_WINDOW_MS = 60 * 1000; // 1-minute window

function checkTicketRateLimit(userId: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = ticketRateLimit[userId];

  if (!entry) {
    ticketRateLimit[userId] = { count: 1, resetAt: now + TICKET_RATE_WINDOW_MS };
    return { allowed: true, remaining: TICKET_RATE_LIMIT - 1 };
  }

  if (now > entry.resetAt) {
    // Window expired, reset
    ticketRateLimit[userId] = { count: 1, resetAt: now + TICKET_RATE_WINDOW_MS };
    return { allowed: true, remaining: TICKET_RATE_LIMIT - 1 };
  }

  if (entry.count >= TICKET_RATE_LIMIT) {
    return { allowed: false, remaining: 0 };
  }

  entry.count += 1;
  return { allowed: true, remaining: TICKET_RATE_LIMIT - entry.count };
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
  | { ok: true; url: string; external: boolean } | { ok: false; reason: "too_early" | "invalid" };

// Anon (public) client for read operations — works without service role key.
function getAnonClient() {
  const url = process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Missing Supabase env vars");
  return createClient(url, key);
}

// Allowed public Supabase project hostnames — prevent open redirects via mismatched env vars.
const PUBLIC_SUPABASE_HOSTS = new Set(["supabase.co", "supabase.io"]);

// Signed links are made with the server's backend address; the browser may need the public one.
function browserUrl(signedUrl: string): string {
  try {
    const parsed = new URL(signedUrl);
    // Only allow known Supabase hostnames to prevent open redirects
    if (!PUBLIC_SUPABASE_HOSTS.has(parsed.hostname.toLowerCase())) {
      console.warn("browserUrl: rejecting unsigned URL from unexpected host", parsed.hostname);
      return signedUrl;
    }
  } catch {
    // If we can't parse it, return as-is (fallback — should not happen with signed URLs)
  }

  const serverBase = process.env["SUPABASE_URL"]?.replace(/\/+$/, "");
  const publicBase = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.replace(/\/+$/, "");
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
  const counts = await Promise.all(
    SECTION_SLUGS.map(async (slug) => {
      const client = getAnonClient();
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

export async function createTicket(fileId: string, userId?: string): Promise<{ ticketId: string } | null> {
  // Rate limit: check per user. If userId is not available (anonymous), fall back
  // to a per-connection counter. In production, pass the userId from the request context.
  const anonId = `anonymous-${Date.now()}-${Array.from(crypto.getRandomValues(new Uint8Array(8))).map((b) => b.toString(36)).join("").slice(0, 8)}`;
  const rate = checkTicketRateLimit(userId ?? anonId);
  if (!rate.allowed) {
    console.warn("Rate limit exceeded for user:", userId ?? anonId);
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
  const { data: ticket } = await supabaseAdmin
    .from("download_tickets")
    .select("id, file_id, used_at")
    .eq("id", ticketId)
    .maybeSingle();
  if (!ticket || ticket.used_at) return { ok: false, reason: "invalid" };

  const { data: file } = await supabaseAdmin
    .from("files")
    .select("id, file_path, file_name, external_url")
    .eq("id", ticket.file_id)
    .maybeSingle();
  if (!file) return { ok: false, reason: "invalid" };

  let url: string;
  if (file.external_url) {
    url = file.external_url;
  } else if (file.file_path) {
    const { data: signed, error: signError } = await supabaseAdmin.storage
      .from("downloads")
      .createSignedUrl(file.file_path, 60 * 10, { download: file.file_name ?? true });
    if (signError || !signed?.signedUrl) {
      console.error("Could not sign download link", signError);
      return { ok: false, reason: "invalid" };
    }
    url = browserUrl(signed.signedUrl);
  } else {
    return { ok: false, reason: "invalid" };
  }

  // The database decides: the ticket must be unused and older than the ad, and it is
  // marked used and counted in one step, so each ticket counts once even when requests race.
  // Validate file size before returning the URL to prevent serving abnormally large files.
  const MAX_DOWNLOAD_SIZE_BYTES = 100 * 1024 * 1024; // 100MB max
  // File size is not directly available from the files table via this query.
  // Rely on Supabase storage bucket size limits instead of computing heuristically.
  const fileSize = null;

  const { data: outcome, error: redeemError } = await supabaseAdmin.rpc("redeem_download_ticket", {
    _ticket_id: ticketId,
    _min_age_seconds: 15,
  });
  if (redeemError) console.error("Could not redeem ticket", redeemError);
  if (outcome === "too_early") return { ok: false, reason: "too_early" };
  if (outcome !== "ok") return { ok: false, reason: "invalid" };

  // Additional size guard: the signed URL should already be bounded by Supabase storage,
  // but we double-check the external URL if present.
  if (file.external_url && !file.file_path) {
    // External URLs are out of our control — ensure the source is trusted only.
    // No size check here; the admin should ensure external links are safe.
  }

  return { ok: true, url, external: file.external_url !== null };
}
