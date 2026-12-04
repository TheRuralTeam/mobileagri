# Mobile repository audit — 2026-12-04

## Scope and evidence

This audit is limited to `TheRuralTeam/mobileagri` and its integration contract with `TheRuralTeam/agrilinks`. The repository tree contains 191 tracked files. Validation is being performed on branch `fix/freight-state-machine-parity-20261204`; no production build, Supabase migration or deployment has been executed.

## Changes in this branch

- Removed the tracked `.env` file. Inspection found only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`; no service-role, private-key, password or token variable was present. This was configuration hygiene, not evidence of a privileged credential leak.
- Removed machine-specific `supabase/.temp/` CLI metadata from version control.
- Added `.env.example` and ignore rules for local environment files and Supabase CLI metadata.
- Updated the client initializer to prefer `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, retaining the legacy public anon key as a compatibility fallback.
- Added a mobile CI path for TypeScript, targeted ESLint, Expo SDK compatibility and Android static bundle export.
- Added a dependency remediation workflow that applies only non-breaking updates, aligns native packages with the installed Expo SDK, and refuses to use `npm audit fix --force`.

## Dependency security

The first `npm ci` / `npm audit` baseline reported 22 vulnerabilities: 14 moderate, 7 high and 1 critical. Compatible remediation reduced this to 6: 3 moderate, 3 high and 0 critical. The critical finding was in `cross-spawn` 7.0.0–7.0.6 and was removed by the compatible lockfile update.

The remaining findings are transitive through the Expo SDK dependency tree:
- `decode-uri-component` / `query-string` through `expo-router` require `expo-router@58.0.34` for the suggested fix.
- `minimatch` through `@expo/fingerprint` reports a suggested `expo@52.0.49` downgrade.
- Do not apply `--force`: either recommendation would break the current SDK 57 dependency line. Track these for a planned, tested SDK 58 upgrade.

The SDK 57 patch alignment was applied by `npx expo install --fix`; `expo install --check` then reported dependencies up to date. The lockfile and package manifest were copied from the validated hygiene candidate commit `2acac0d4715fe806167056ce4b43c1e7bcbc528c`. Its remediation run `47327141630` passed with 6 remaining advisories (3 moderate, 3 high, 0 critical); the combined freight-state-machine branch must rerun CI before approval.

## Functional integration gaps

### Payments — release blocker

Mobile checkout still calls `create-order-payment` and sends `multicaixa_reference`. The web repository has no matching Edge Function and the current web financial workflow uses a different order/recipient/payment-intent/reconciliation contract. Do not enable mobile checkout until both clients use one shared, versioned contract and the same server-side authorization/idempotency rules. A screenshot or buyer proof must never mark bank credit as confirmed.

### Freight GPS — release blocker for offline guarantee

`src/lib/freightLocationTask.ts` queries assigned `in_transit` loads and sends latitude/longitude to `update_freight_tracking_location`. On RPC/network failure it logs the error; it has no durable offline queue, retry policy, original device timestamp or stale-location state. Therefore GPS samples can be lost during no-coverage periods, and the UI must not claim continuous/live tracking when the last point is stale.

Next implementation must persist a bounded, expiring, privacy-minimized queue; retain device timestamp and accuracy; retry idempotently when connectivity returns; reject points outside the active delivery window; and visibly show last update time / stale / offline states. Test Android background, app force-stop, reboot, permission denial, battery saver and no-network scenarios on physical devices.

Expo's SDK 57 Location documentation states that background updates stop when the user terminates the app; Android may also treat removal from recents as termination depending on device vendor. Continuous tracking cannot be guaranteed after force-stop.

### Migration ownership

The mobile repository contains its own Supabase migration `20261012150000_freight_tracking_settlement.sql`, which is not present in the web migration chain and defines a separate `freight_tracking_locations` / `update_freight_tracking_location` contract. This creates schema drift risk. The web repository must be the single source of truth for production Supabase migrations; mobile should consume generated types/RPC contracts and must not independently push a competing schema history. The tracking table/RPC is being consolidated into the web migration chain as `20261012150000_freight_tracking_locations_and_rpc.sql`; the remaining mobile-only migrations still require object-by-object reconciliation before they can be retired.

## Code quality and validation debt

The existing full-repository ESLint baseline reported 153 errors and 41 warnings. The current workflow treats this as advisory debt (`continue-on-error`); it must be reduced by domain and changed to a release gate once the baseline is remediated.

The following are separate validation levels and must not be conflated:
1. TypeScript + targeted lint — passed in run `47327151266`.
2. Expo dependency compatibility — passed in run `47327151266`.
3. Android JS bundle export — passed in run `47327151266` (static bundle, not a signed APK/AAB).
4. EAS development/preview build and physical-device verification — not yet run.
5. Authenticated integration tests against a non-production Supabase project — not yet run.
6. End-to-end delivery, offline GPS and financial reconciliation tests — not yet run.

The same run reports the existing full-repository ESLint baseline as failed (153 errors and 41 warnings). This is currently advisory/continue-on-error and remains a release-quality debt item.

A passing typecheck does not certify payment, GPS, authorization or production readiness.

## External engineering references

- Supabase Expo React Native quickstart: `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and client initialization — https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native
- Supabase React Native auth/session storage guidance, including optional encrypted session storage — https://supabase.com/docs/guides/getting-started/tutorials/with-expo-react-native
- Expo SDK 57 Location: permissions, TaskManager and termination limits — https://docs.expo.dev/versions/v57.0.0/sdk/location/
- OWASP MASVS Storage — https://mas.owasp.org/MASVS/05-MASVS-STORAGE/

## Release decision

**Not certified for production release yet.** Payment contract parity, offline GPS durability, schema/migration ownership, full lint debt, remaining transitive advisories and physical-device verification remain open. This branch is a candidate for review; it is not merged into `main`.


## Additional privacy and integration corrections

- The production `user_connections` RLS policy is currently owner-only. The unregistered mobile migration `20261012145000_public_user_connection_summaries.sql` would have replaced it with `USING (true)`, exposing every raw connection edge to every authenticated user. That policy was not present in production, so this was a potential regression, not a confirmed production exposure.
- Replaced the broad policy with owner-only row access and added `get_public_user_connection_summary(uuid)`, which exposes only a total count and at most five profile IDs. `UserConnectionsSummary` now calls that RPC; the web migration is canonical and the mobile copy is kept aligned.
- The mobile main branch called `advance_freight_load`, a server-only function not executable by `authenticated`. The integration branch calls `advance_freight_load_status` with explicit state transitions and keeps delivery evidence as a separate step.

## Combined branch CI

Combined freight + security branch run `47330466644` passed:
- TypeScript typecheck
- Expo SDK dependency compatibility
- Android static JS bundle export
- Targeted ESLint on freight workflow, tracking, evidence and connection summary components

The full-repository ESLint advisory job still reports 153 errors and 41 warnings. It does not block this CI run, but remains release debt. No signed EAS build or physical-device test has been run.
