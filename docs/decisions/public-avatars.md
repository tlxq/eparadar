# The avatars bucket is public

**Chosen:** the `avatars` storage bucket is public. Every other bucket, `car-photos` included, is
private and read through signed URLs (`apps/mobile/src/lib/storage.ts`).

**Why:** the profile picture is drawn in the map WebView and on every profile card. Signed URLs
there would expire mid-session and cost a request per face. The bucket holds only the card picture,
which a stranger may see anyway (a name and a picture, nothing else). Listing the bucket still
needs a login, and uploads are limited to 10 MB of JPEG, PNG or WebP.

**What would change it:** anything more personal than the card picture in that bucket.
