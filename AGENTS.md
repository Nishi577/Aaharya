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

- Frontend-only demo: all sample data lives in `src/data.ts`; all shared in-memory state lives in one React context, `src/store.tsx` (provider mounted in `__root.tsx`). Why: the user asked for no backend, one mock-data file and one store.
- Business rules are pure functions in `src/lib/*.ts` with tests in `src/test/`. Why: rules such as exactly-once redemption must be testable without rendering.
- Desktop-only layout (min width 1100px); do not add mobile layouts or mobile-style components. Why: explicit product requirement.
- `src/authService.ts` is the only auth integration point (a localStorage mock, to be replaced with AWS Cognito); pages reach it directly or through `src/store.tsx`, never through storage. Why: the user wants one file to swap for Cognito.
- Pages are protected by the `RequireRole` component, not `beforeLoad`. Why: the mock session lives in browser storage, which server rendering cannot read.