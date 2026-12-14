# The Figma file mirrors the code

**Chosen:** the code is the source of the design and the Figma file is a copy of it. Each page is
made from something in the repo, so a rerun brings it up to date:

- Foundations: the variables (Dark and Light modes) and text styles are exported from
  `packages/theme`. Each variable has its code name and a description with the code path, so a
  search in Figma finds what to type in the code.
- Components: the shared parts in `apps/mobile/src/components`, built on those variables.
- Screens, flows and the prototype: the pictures from a green e2e run, at phone size, with arrows
  and tap areas on top.

Nothing is drawn by hand twice. A design change is made in the code, checked by the picture check,
and the file is refreshed afterwards. The file leaves out redlines, spec pages and Code Connect:
developers read the code, and Code Connect needs a paid plan.

**Why:** with one developer, a Figma file kept as the source would fall behind the app within a
week, and nobody would notice until a screen in Figma no longer matched the phone. The big apps
keep tokens in one package that every platform builds from (see
[shared-design.md](shared-design.md)); a team of two to five does the same and uses Figma to show,
discuss and test the design, not to hand it over. The file is still worth having: the thesis shows
the flows, and the user tests run on the clickable prototype.

**What would change it:** a designer joining who works in Figma first. Then new screens start in
Figma, and the tokens still come from `packages/theme`, so the two meet in one place.
