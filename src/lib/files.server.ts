import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { AD_SECONDS } from "./ad-gate";
import { SECTION_SLUGS, type SectionSlug } from "./sections";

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

// Signed links are made with the server's backend address; the browser may need the public one.
function browserUrl(signedUrl: string): string {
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
  const { data, error } = await supabaseAdmin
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
      const { count, error } = await supabaseAdmin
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
  const { data: outcome, error: redeemError } = await supabaseAdmin.rpc("redeem_download_ticket", {
    _ticket_id: ticketId,
    _min_age_seconds: AD_SECONDS,
  });
  if (redeemError) console.error("Could not redeem ticket", redeemError);
  if (outcome === "too_early") return { ok: false, reason: "too_early" };
  if (outcome !== "ok") return { ok: false, reason: "invalid" };

  return { ok: true, url, external: file.external_url !== null };
}
