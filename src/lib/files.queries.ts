import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { PublicFile } from "@/lib/files.server";
import type { SectionSlug } from "./sections";

export const filesQuery = (section: SectionSlug) =>
  queryOptions({
    queryKey: ["files", "section", section],
    queryFn: async (): Promise<PublicFile[]> => {
      const { data, error } = await supabase
        .from("files")
        .select("id, name, description, image_path, size_bytes, download_count")
        .eq("section", section)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(200);
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        imageUrl: row.image_path
          ? `/api/image/${row.id}?v=${encodeURIComponent(row.image_path.slice(0, 8))}`
          : null,
        sizeBytes: Number(row.size_bytes),
        downloadCount: row.download_count,
      }));
    },
    staleTime: 60_000,
  });

export const sectionCountsQuery = queryOptions({
  queryKey: ["files", "counts"],
  queryFn: async (): Promise<Record<SectionSlug, number>> => {
    const counts: Record<string, number> = {};
    for (const slug of ["3d", "aim-drag", "obb", "more"]) {
      const { count, error } = await supabase
        .from("files")
        .select("id", { count: "exact", head: true })
        .eq("section", slug);
      if (error) throw new Error(error.message);
      counts[slug] = count ?? 0;
    }
    return counts as Record<SectionSlug, number>;
  },
  staleTime: 60_000,
});
