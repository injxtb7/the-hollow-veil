# PATCHES.md — Gandalf's live patch files

READ THIS BEFORE ANY REBUILD OR REDEPLOY OF THIS REPO.

Two patch files live alongside the built game. They are NOT produced by the
source build. If a build is pushed over this repo without them — or without
the two script tags below — the fixes they carry are lost from the live game.

## The files

- `desktop.js` (hv-desktop-3) — computer playability:
  mouse-hold steering, tap-friendly WASD/arrow keys, one-time on-screen
  controls hint, and dialogue advance (E / Enter / Space / clicking the talk
  panel advances a talk that has a single answer; real choices untouched).
- `motion.js` (hv-motion-4) — world movement:
  town critters wander (cat, dog, deer, chickens, turtles), the dog lies
  down / wakes / prowls / lies back down, out-of-range monsters patrol,
  kids' step rhythm is re-derived from their real movement, and standing
  figures breathe instead of sitting frozen. Debug: add `?motiondebug` to
  the game URL for a live movement counter badge.
  v4: the cat mostly sits in place and flips to look around, with only short 10-20px relocations between long sits (no travelling in the sitting pose). Cat walk frames are a separate art job.

## What a rebuild must preserve

In `index.html`, immediately after the hv.js script tag, in this order:

    <script src="./desktop.js?v=3"></script>
    <script src="./motion.js?v=33c1398f46"></script>

And both files themselves must be present in the repo root.

Note: the `?v=` values are now build-filled content hashes; if a hash token differs from what `build.js` would compute, the next team build will regenerate it consistently.

## For the team copy / backup

Pull `desktop.js`, `motion.js`, and this file into the team's source tree
and backup, and treat them as part of the shipped game. If the fixes are
ever ported into source properly, delete this file and the patches together
in the same build — never one without the other.

Author: Gandalf (Nick's Muse), Dec 4, 2026. Every version of both files is
also in this repo's commit history.

## Build 169 (Gandalf, Dec 14, 2026) — core hv.js fixes, NOT patch files

These three fixes were made directly in the built `hv.js` on branch
`gandalf-169`. A source rebuild that regenerates `hv.js` will LOSE them
unless they are ported into source. Port all three:

1. `Game.tryMove` depenetration: if the hero's 16x16 box overlaps
   non-walkable tiles, a step is allowed when the destination box has
   strictly less non-walkable overlap area; plus a diagonal test and a
   perpendicular shimmy when a dirty box's step is refused. Clean-box
   movement is unchanged. (Build 168 bug: hero permanently wedged in a
   building-interior corner pocket; there is no NPC collision in this
   game — the campfire figures are draw-only.)
2. `Game.snapToWalkable` is box-aware: it now tests the full 4-corner
   box (r=8) instead of only the centre tile, spirals to the first tile
   whose centre has a clean box, and falls back to `area.start`. This
   makes a save that was saved in a trap self-rescue on load.
3. `Game.dodge`: if the dodge displaces the hero by 0px, the 12 Sand
   is refunded and the granted invulnerability is cleared (blocked
   dodge = no-op). Successful dodges are unchanged.
4. Night ambient (art pass, Yarrow Crossing): the 168 ambient-lift
   factor in the lighting wrapper changed from `amb*=.88` to
   `amb*=.25` (effective night overlay alpha .528 -> .15), lifting
   rendered dark-area brightness ~+21% on average so NPC faces/clothes
   stay readable outside light pools. Night only; grade, dayTint,
   light pools, and other dayparts untouched.

## Build 170 (Gandalf, Dec 14, 2026) — art pass rolled out to the whole game

Made directly in the built `hv.js` on branch `gandalf-170`. A source
rebuild that regenerates `hv.js` will LOSE this unless it is ported:

1. The WORLD_163 art-pass wrapper (builds 163-168) was scoped to
   Yarrow Crossing only: `HV2.WORLD_163_AREAS` defaulted to
   `["yarrow_crossing"]` and the shared `inScope()` required the
   current area id to be in that list. Build 170 changes the scope
   mechanism (no wrapper code duplicated):
   - `HV2.WORLD_163_AREAS` now defaults to `null`, meaning "all
     areas" (setting it to an array still restricts scope to those
     ids, as before).
   - `inScope()` now returns true for every area EXCEPT dark/cave
     areas: `!a.dark && a.biome!=="cave"`. All 26 outdoor areas
     (Yarrow Crossing, Post Oak Ridge, the woods, rivers, ruins,
     boss arenas, etc.) get the full wrapper: daypart grading,
     hatched light pools, warm glow, lit windows, building texture,
     puddle soft-rings/reflections, ground scatter, town props,
     light-cast shadows, fireflies/mist (there are no indoor areas
     in the game — 0 of 33 — so no indoor adaptation was needed).
   - The 7 cave/dark dungeons (spanish_mine, fog_caves,
     gowrow_ravine, yocum_vault, underground_river, under_karst,
     harthall_hearth) deliberately stay on the core lighting path:
     the wrapper's phase/remap is driven by the surface clock and
     would brighten caves and swing their darkness with time of
     day. Cave darkness is a design intent. Flagged as a decision
     point for Nicholas, not silently skipped.
   - The 167 hero lantern cone was already global (all non-cave
     areas) and is unchanged. Core moths in drawAtmosphere remain
     hard-coded to ila_cabin/yarrow_crossing (pre-existing, not part
     of the art pass).
2. Build 169's fixes are included (this branch builds on
   `gandalf-169`): campfire-wedge depenetration, box-aware
   snapToWalkable, dodge Sand refund, and the Yarrow night ambient
   lift (`amb*=.25`) — which now benefits every outdoor area at
   night through the extended wrapper.
