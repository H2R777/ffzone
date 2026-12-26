import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { createTicket, fetchFiles, fetchSectionCounts, redeemTicket } from "./files.server";
import { SECTION_SLUGS } from "./sections";

export const listFiles = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ section: z.enum(SECTION_SLUGS) }).parse(d))
  .handler(async ({ data }) => fetchFiles(data.section));

export const getSectionCounts = createServerFn({ method: "GET" }).handler(async () =>
  fetchSectionCounts(),
);

// Tickets are rate limited per client IP inside createTicket.
export const startDownload = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ fileId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => createTicket(data.fileId));

export const finishDownload = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ ticketId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => redeemTicket(data.ticketId));
