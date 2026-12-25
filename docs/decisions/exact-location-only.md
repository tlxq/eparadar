# Location sharing is always exact

**Chosen:** the "Exakt plats / Ungefärlig plats" choice is gone. When you share, your friends see
where you are. Ghost mode (off, nobody sees you) and friends-only stay the privacy controls.

**Why:** the reference apps have no precision choice; a person is either on the map or hidden. A
third state was one more thing to explain to a 15-year-old, and onboarding defaulted to the
vaguer one, so a new user's friends saw a blurred pin by accident.

**Existing approximate sharers:** a migration sets `approximate_enabled = false` and
`sharing_enabled = false` for them. They are switched off, not switched to exact: friends never
see more than the person chose. They turn sharing on again and it is exact.

**Old builds:** the column `locations.approximate_enabled` and its two server roundings were dropped
once the update screen stopped every build that sent it (#456).

**What would change it:** a need for a coarse mode again, for example a younger age group.
