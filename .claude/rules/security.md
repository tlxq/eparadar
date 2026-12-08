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
    using (auth.uid() = user_id or is_friend(auth.uid(), user_id));
  ```

- Before adding a table to the `supabase_realtime` publication, check its select
  policy. Realtime delivers every row that policy allows.
- Anything tied to a place or a moment gets an `expires_at` column, and the select
  policy filters on it. Add a scheduled cleanup so rows are deleted, not only hidden.

## Functions

- `security definer` functions set `search_path = public`, read the caller from
  `auth.uid()` and raise when it is null. Never take the acting user id as a parameter.
- New functions in `public` are no longer executable by `anon` by default
  (`20261110120000_baseline.sql`), but still state the grants explicitly:

  ```sql
  revoke execute on function public.my_fn(uuid) from public, anon;
  grant execute on function public.my_fn(uuid) to authenticated;
  ```

- Trigger functions are revoked from `authenticated` as well. Triggers still fire.
- Helpers called from policies (such as `is_friend`) must stay executable by
  `authenticated`, or the policies fail. A new helper reads the caller from
  `auth.uid()` instead of taking both ids, so it cannot be used to look up others.

## Storage

- New buckets are private, with `file_size_limit` and `allowed_mime_types` set.
- The first folder in the object path is the id the policy checks (user id,
  conversation id or spot id).
- Every bucket, `avatars` included, is private and read through signed URLs
  (`hooks/use-signed-url.ts`). Logged-in users read only the avatar a profile currently
  shows; car photos are readable by the owner and kompisar only. A new column that points at a
  file holds its storage path, never a URL.
- Every bucket is limited to 10 MB and `image/jpeg`, `image/png`, `image/webp`.

## Tests

Each migration adds pgTAP cases in `supabase/tests/database` for four callers:
logged out (`set local role anon`), a stranger, a friend and the owner
(`set local role authenticated` plus `request.jwt.claim.sub`). The logged-out and
stranger cases must return zero rows.

## Edge functions

- User-facing functions use `withSupabase({ auth: 'user' })` and take the user id
  from `ctx.userClaims`. Webhook functions use `{ auth: ['secret'] }`. Open functions
  (`{ auth: 'none' }`, like `join-waitlist`) validate and rate limit their input in the
  database. The service-role key is read from server environment variables only.

## Client

- Every `EXPO_PUBLIC_*` value is bundled into the app. Only the Supabase URL, the
  anon key and the Turnstile site key belong there.
- Do not log positions, tokens or message text.

## Live project

After a schema change is applied to the live project, run the Supabase security
advisors and fix new warnings before moving on.

Expected advisor results, not new warnings:

- RLS enabled, no policy (`admins`, `age_refusals`, `friend_code_attempts`, `heat_points`,
  `nearby_presence`, `report_mails`, `storage_cleanup`, `waitlist`, `waitlist_attempts`): server-only
  tables, reached only through `security definer` functions or the service role.
- Signed-in users can execute `security definer` functions: these are the app's RPCs. Each one checks
  `auth.uid()`, and `function_access.test.sql` proves a stranger learns nothing from the helpers.
- Leaked password protection off: Pro plan only; the project is on the free plan.
