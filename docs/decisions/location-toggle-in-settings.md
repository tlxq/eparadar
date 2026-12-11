# Sharing is one switch in Inställningar and a pill on the map

**Chosen:** "Dela min plats" is one switch under Inställningar > Plats, and the me pill on the map
still opens the same choice. Both places read and write the same state (`locations.sharing_enabled`
through `useSharingToggle`), so there is no second copy of the setting. Gömd is not a second switch:
it is what "Dela min plats" off means, and the hint under the switch says so.

This reverses #265, which kept Gömd only in the me sheet so each action had one home.

**Why:**

- The big friends-on-a-map apps offer the toggle on the map and in settings. People look in
  settings when they want to be sure nobody can see them, and a hint that sends you back to the map
  reads as a missing setting.
- Most users are minors. Finding the switch that hides you has to work from the first place they look.
- "Gömd" and "Dela min plats" are one boolean. Two switches that flip each other read as a bug, so
  settings shows one switch and names the hidden state in its hint.
- One home per action is about not keeping two copies of a setting. The state is still one; only the
  control is shown twice.

**Revisit:** if the switch and the map pill ever show different values, the bug is a second source of
state, not a reason to remove one of them.
