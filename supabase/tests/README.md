# Database tests

pgTAP tests, one file per area in `database/`. Every migration comes with a test for four
callers: logged out, a stranger, a friend and the owner. The logged-out and stranger cases see no
rows.

The helpers in `database/000_helpers.test.sql`:

- `tests.create_user(id, username, display_name, age)`: a user with a profile. `age` is 25 when left
  out; `null` means no age is stored.
- `tests.login_as(id)`: that user, signed in. `tests.login_anon()`: logged out.
- `tests.login_service()`: the service role, as an Edge Function calls. `tests.logout()`: back to
  the test's own superuser, to set up rows the policies would refuse.

`mise run check` runs them through `tools/db-test` (starts the local stack when it is down, applies
new migrations, then runs the tests), and skips them when nothing under `supabase/` changed. GitHub
runs the same. To run them alone:

```sh
mise exec -- tools/db-test
```

## Things that bite

- **Reset first.** `supabase start` can bring back an older snapshot of the local database, and the
  tests then fail with `relation ... does not exist` for a table whose migration is on disk.
  `supabase db reset --local` replays every migration and takes a few seconds: run it whenever a
  migration was added since the local stack started.
- **Fixture users need different first 8 characters in their UUID.** The sign-up trigger makes the
  username `user_` plus those 8 characters, so `f1000000-…01` and `f1000000-…02` collide on
  `profiles_username_key` before the test's own profile row is written. Use `aaaaaaaa-…`,
  `bbbbbbbb-…` and so on, with `tests.create_user` from `database/000_helpers.test.sql`.
- **An update or delete inside a CTE must be the top level of its statement.** As an argument to
  `is(...)` it raises `WITH clause containing a data-modifying statement must be at the top level`.
  This is how to assert that a policy filtered the rows to none (`throws_ok` covers the inserts that
  raise). `database/meetups.test.sql` has the pattern:

  ```sql
  with upd as (
    update public.meetups set title = 'x' where id = '...' returning 1
  )
  select is((select count(*)::int from upd), 0, 'a non-creator update affects zero rows');
  ```
