import { createFileRoute } from "@tanstack/react-router";

// Public: sends the browser to a short-lived link for a file's cover image.
// Images live in a private bucket, so pages use this stable address instead.
export const Route = createFileRoute("/api/image/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!/^[0-9a-f-]{36}$/i.test(params.id)) return new Response("Not found", { status: 404 });
        const { signImageUrl } = await import("@/lib/files.server");
        const url = await signImageUrl(params.id);
        if (!url) return new Response("Not found", { status: 404 });
        return new Response(null, {
          status: 302,
          headers: { Location: url, "Cache-Control": "public, max-age=1800" },
        });
      },
    },
  },
});
