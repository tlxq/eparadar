---
paths:
  - 'supabase/**'
  - 'apps/mobile/src/lib/**'
---

# Security rules

How to apply the privacy rules in `CLAUDE.md` when touching the database, the
Supabase client code or the web API.

## Tables and policies

- Enable RLS in the same migration that creates the table.
- Scope every policy to a role, and default to owner and friends:

  ```sql
  create policy "owner and friends read things"
    on things for select to authenticated
    using (public.can_see_owner(user_id));
  ```

  `can_see_owner(owner)` is true for the owner and their kompisar. A policy with an extra
  condition (fresh, sharing on) adds it next to the helper.

- A `security definer` helper that only policies and other functions call (`is_friend`,
  `is_conversation_member`, …) goes in the `private` schema, which the API does not serve. Functions that
  call it unqualified add `private` to their `search_path`. Only functions the app calls as RPCs stay in `public`.

- Before adding a table to the `supabase_realtime` publication, check its select
  policy. Realtime delivers every row that policy allows.
- Table listeners go through `useRealtimeTable`: it joins a private `db:` channel that only a signed-in
  user may join. Any other channel is private with its own `realtime.messages` policy (see typing).
- Anything tied to a place or a moment gets an `expires_at` column, and the select
  policy filters on it. Add a scheduled cleanup so rows are deleted, not only hidden.

## Functions

- `security definer` functions set `search_path = public`, read the caller from
  `auth.uid()` and raise when it is null. Never take the acting user id as a parameter.
- State the grants explicitly:

  ```sql
  revoke execute on function public.my_fn(uuid) from public, anon;
  grant execute on function public.my_fn(uuid) to authenticated;
  ```

- Trigger functions are revoked from `authenticated` as well. Triggers still fire.
- Helpers called from policies (such as `is_friend`) must stay executable by
  `authenticated`, or the policies fail. A new helper reads the caller from
  `auth.uid()` instead of taking both ids, so it cannot be used to look up others.

## Storage

- The first folder in the object path is the id the policy checks (user id,
  conversation id or spot id).
- Every bucket, `avatars` included, is private and read through signed URLs
  (`hooks/use-signed-url.ts`). Logged-in users read only the avatar of a profile they can
  see (`can_see_profile`), and only the one it currently shows; car photos are readable by the owner and kompisar only. A new column that points at a
  file holds its storage path, never a URL.
- Every storage path column is checked against its owner's folder with a check constraint (posts: the
  author's id as first folder; spot photos: the spot as folder and the uploader's id as file name prefix),
  so a row cannot point at another user's file and borrow the read policy that follows the row.
  `supabase/tests/database/storage_path_guard.test.sql` enforces it: it fails for any `public` column named
  `path`, `*_path` or `*_url` with no `split_part` check on it (or `<table>_<column>_folder` trigger) that is not on
  the test's short allow list; a new column either gets the check or an allow-list entry with its reason.
- Every bucket sets `file_size_limit` (10 MB) and `allowed_mime_types` (`image/jpeg`,
  `image/png`, `image/webp`).

## Tests

Each migration adds pgTAP cases in `supabase/tests/database` for four callers:
logged out (`tests.login_anon()`), a stranger, a friend and the owner
(`tests.login_as(id)`). The logged-out and stranger cases must return zero rows.
The helpers are in `supabase/tests/README.md`.

## Edge functions

- User-facing functions use `withSupabase({ auth: 'user' })` and take the user id
  from `ctx.userClaims`. Webhook functions use `{ auth: ['secret'] }`. Open functions
  (`{ auth: 'none' }`, like `check-sign-up-age`) validate and rate limit their input in the
  database. The service-role key is read from server environment variables only.

## Client

- Every `EXPO_PUBLIC_*` value is bundled into the app. Only the Supabase URL and the
  publishable key (`sb_publishable_…`) belong there.
- Do not log positions, tokens or message text.

## Live project

After a schema change is applied to the live project, run the Supabase security
advisors and fix new warnings before moving on.

Expected advisor results, not new warnings:

- RLS enabled, no policy: expected on server-only tables, reached only through `security definer`
  functions or the service role. A table the app reads directly always has a policy.
- Signed-in users can execute `security definer` functions: these are the app's RPCs. Each one checks
  `auth.uid()`, and `function_access.test.sql` proves a stranger learns nothing from the helpers.
- Leaked password protection off: Pro plan only; the project is on the free plan.
