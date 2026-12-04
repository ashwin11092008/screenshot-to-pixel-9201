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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## LexForge architecture
- Keep private workspace reads in authenticated browser queries and writes/AI in authenticated server functions so the public dashboard never leaks corpus data.
- Run analysis agents as sequential persisted steps with a compare-and-set lock; a failed or ambiguous inference is never automatically replayed.
- Separate exact citation matching from legal interpretation; only a matching document, section, jurisdiction, and literal quote can receive a citation-verified badge.
- Extract PDFs in the browser with PDF.js and store original extracted text plus deterministic sections, avoiding native server dependencies.
- Represent injected amendments as separate simulated corpus records and re-evaluate affected projects without replacing original statutory evidence.
- Ship official statutory text as immutable asset snapshots with original-source links, version caveats, and text hashes; never label incomplete or unverified editions current.
- Retrieve provisions semantically with native-size gateway embeddings for both corpus chunks and project queries, and persist the selected exact text on the project for subsequent agents.
