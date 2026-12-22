# Updates over the air are not code-signed

**Chosen:** EAS updates go out unsigned. Builds from the next store build on carry no signing certificate; 0.7.1 and
older do, so they take no update and wait for that build.

**Why:** EAS signs updates only on its paid Production plan, and the account is on the free plan. The first update
after signing was added (#647) failed at publish with that message, so signing never protected a phone. What
guards an update instead: only the EAS account can publish to the project, it travels over HTTPS, and
`release:update` sends only a commit that a green e2e covers (`tools/e2e-green`).

**The price:** whoever controls the EAS account can push JS to every phone, so that sign-in needs two-factor.

**What would change it:** a paid EAS plan for other reasons, or our own update server (then we sign with our own key).
