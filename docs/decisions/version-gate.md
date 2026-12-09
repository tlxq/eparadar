# Old store builds are stopped by a file on the website

**Chosen:** `apps/web/public/app/version.json` names the lowest build number that still works, per
platform, and the store page to update from. A store build (`com.tlxq.eparadar`) fetches it when it
starts and each time it comes back to the front. A build below the number shows only "Uppdatera
appen" with a button to the store. Dev builds skip the check. When the file can't be fetched or
read, the app opens as normal.

**Why:** updates over the air reach only builds with the same native fingerprint, so a build from
before a native change keeps its old code until the person updates in the store. When the database
changes in a way old code can't handle, those phones need a way to be stopped. Snapchat and Life360
do the same with a forced update screen. A static file on the website costs nothing, needs no
table or Edge Function, and goes live with the website deploy on master. Play's in-app updates API
covers Android only and needs its own native module.

**What would change it:** a need to stop builds for only some people, or an App Store build that
should update inside the app.
