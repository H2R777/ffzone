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

export const startDownload = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ fileId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    // Try to get userId from session/context; fall back to anonymous
    let userId: string | undefined;
    try {
      const session = context?.session;
      if (session?.user?.id) userId = session.user.id;
    } catch {}
    return createTicket(data.fileId, userId);
  });

export const finishDownload = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ ticketId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => redeemTicket(data.ticketId));
