<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Visitor reads and the download flow go through server functions in `src/lib/files.functions.ts`; storage buckets are private, so images and downloads are served as signed links made on the server. Why: the workspace blocks public buckets.
- The ad-before-download rule is enforced on the server with a one-use ticket (`download_tickets`), not only by the countdown in the browser. Why: the download link must not be obtainable without waiting.
- Admin file management runs in the browser against the database and storage rules gated by `has_role(..., 'admin')`. Why: large uploads go straight to storage, not through the server.
- A file is either uploaded (`file_path`) or a link to another site (`external_url`); both go through the same ticket flow and count downloads the same way. Why: downloads of linked files cost the owner nothing.
