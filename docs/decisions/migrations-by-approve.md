# Migrations reach the live project by GitHub Approve

**Chosen:** a merge to master that changes `supabase/migrations/**` starts the `migrations` workflow.
Its job uses the GitHub environment `production`, whose required reviewer is Tom, and runs
`supabase db push` only after he clicks Approve. The access token and database password exist only in
that environment.

**Why:** the live project has real users, and a migration cannot be taken back. The old
typed-ref command on one machine was the only brake. The Approve gives the same
deliberate step from either PC or the phone, shows the exact list (`db push --dry-run`) before the
push, leaves a record of who approved what and when, and keeps the database password off every
machine. Every migration has already passed the pgTAP tests in `check` before it can merge.

**What would change it:** a staging project (see [no-staging.md](no-staging.md)), where migrations
could go first without an Approve.
