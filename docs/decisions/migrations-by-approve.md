# Migrations reach the live project by GitHub Approve

**Chosen:** every merge to master starts the `deploy` workflow. When the merge brings migrations, its
job uses the GitHub environment `production`, whose required reviewer is Tom, and runs
`supabase db push` only after he clicks Approve. The access token and database password exist only in
that environment.

**Why:** the live project has real users, and a migration cannot be taken back. The old
typed-ref command on one machine was the only brake. The Approve gives the same
deliberate step from either PC or the phone, shows the exact list (`db push --dry-run`) before the
push, leaves a record of who approved what and when, and keeps the database password off every
machine. Every migration has already passed the pgTAP tests in `check` before it can merge.

**The website waits for the database (Tom 12-07):** #58 changed the waitlist function and the
website that calls it in one merge. Vercel deployed the website at once, and the waitlist answered 502
for the ~20 minutes until the Approve. Now `apps/web/vercel.json` turns off Vercel's own deploy of
master, and the same workflow starts the production deploy through a Vercel deploy hook after the
migration job, or at once when there is none. A failed or unapproved migration means no new website.
The hook URL lives in the GitHub environment `website` (master only, no reviewer, so a website-only
merge doesn't wait for Tom). A hook can only start a deploy of this one project's master, where a
Vercel token for the CLI could reach the whole account.

**Approve from the chat (Tom 12-07):** Tom can say yes in Claude Code and let Claude approve with
`mise run db:approve`. The brake is then Claude Code's permission prompt (an `ask` rule in the project
settings, enforced by the harness, not by Claude), and GitHub still records Tom as the approver.

**Edge Functions too (Tom 12-09):** a changed function folder rides the same Approve and deploys
right after the migrations, so a function never runs ahead of the schema it needs and no step is left
to a typed command in Tom's terminal. `fn:deploy` stays as the fallback by hand.

**What would change it:** a staging project (see [no-staging.md](no-staging.md)), where migrations
could go first without an Approve.
