# The avatars bucket is private

**Chosen:** the `avatars` bucket is private like every other bucket. The app shows avatars through
signed URLs (`apps/mobile/src/hooks/use-signed-url.ts`). `profiles.avatar_url` holds the storage path
(`<user id>/avatar-<time>.<ext>`), never a URL.

**Who can read a file:** a logged-in user can read the file a profile currently points at, if they can see
the profile (`can_see_profile`: polare, chat mates, a username search hit and the like). Old and unused files are visible
only to their owner, and nothing is visible to the logged-out `anon` role. A check constraint keeps
a profile from pointing at a file in someone else's folder.

**Why:** a public bucket served every picture to anyone with the link, logged in or not, forever,
including pictures that had since been replaced. Most users are minors. The cost is a sign request,
which the app batches: avatars asked for in the same tick are signed with one call, and React Query
reuses a signed URL for an hour.

**Ships together:** the migration turns the stored public URLs into paths. An app older than this
change shows no avatars, and its avatar upload fails the check constraint, until it updates. So the
migration goes live once the new build is in the stores.
