// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// On Vercel, the Supabase integration provides NEXT_PUBLIC_* / SUPABASE_* names, not VITE_*.
// Without this, Vite bakes the committed .env (Lovable Cloud backend) into the browser bundle.
// Vite gives process.env priority over .env files, so setting these here wins at build time.
if (process.env["VERCEL"]) {
  const env = process.env;
  const supabaseUrl = env["NEXT_PUBLIC_SUPABASE_URL"] || env["SUPABASE_URL"];
  const supabaseKey =
    env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
    env["SUPABASE_PUBLISHABLE_KEY"] ||
    env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ||
    env["SUPABASE_ANON_KEY"];
  const anonKey = env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] || env["SUPABASE_ANON_KEY"] || supabaseKey;
  const projectRef = env["SUPABASE_PROJECT_REF"];

  if (supabaseUrl) env["VITE_SUPABASE_URL"] = supabaseUrl;
  if (supabaseKey) env["VITE_SUPABASE_PUBLISHABLE_KEY"] = supabaseKey;
  if (anonKey) env["VITE_SUPABASE_ANON_KEY"] = anonKey;
  if (projectRef) env["VITE_SUPABASE_PROJECT_ID"] = projectRef;
}

export default defineConfig({
  vite: {
    // The live preview is served from *.e2b.app; Vite blocks unknown hosts by default.
    server: { allowedHosts: [".e2b.app"] },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  // @see: Vite warning about sonner externalization — rolldown handles this.
  // The tanstack-start config already manages plugin loading; adding manual
  // external config may conflict with the Lovable preset.
});
