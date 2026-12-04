# Supabase ownership for Mobile AgriLink

The production Supabase project is owned by the **AgriLink web repository**:

- Canonical schema and migrations: `TheRuralTeam/agrilinks/supabase/migrations`
- Mobile client: consumes the shared database schema, RLS policies and RPC contracts.
- Do **not** run `supabase db push`, `supabase migration repair` or production DDL from this repository.

The migration files retained here are historical compatibility mirrors for local development. A schema change must be authored and reviewed in `agrilinks` first. If a mirror is required, copy the exact canonical migration content and version; do not independently redefine tables, triggers or RPCs.

Before a mobile release:
1. Verify the RPC name, parameter names/types, execute grants and RLS policy against the canonical web migration.
2. Run the web repository's clean migration replay and SQL contract tests.
3. Run mobile TypeScript, Expo compatibility, static bundle and physical-device tests.
4. Never enable a payment or logistics action solely because a UI call succeeds; enforce the commercial, financial and logistics state machine on the server.

This repository must not become a second source of truth for production database schema.
