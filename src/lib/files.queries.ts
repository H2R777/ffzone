import { queryOptions } from "@tanstack/react-query";

import { getSectionCounts, listFiles } from "./files.functions";
import type { SectionSlug } from "./sections";

export const filesQuery = (section: SectionSlug) =>
  queryOptions({
    queryKey: ["files", "section", section],
    queryFn: () => listFiles({ data: { section } }),
    staleTime: 60_000,
  });

export const sectionCountsQuery = queryOptions({
  queryKey: ["files", "counts"],
  queryFn: () => getSectionCounts(),
  staleTime: 60_000,
});
