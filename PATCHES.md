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

## Build 171 (Gandalf, Dec 14, 2026) — stuck toast, critters in buildings, bird landing glitch

Made directly in the built `hv.js` (plus one edit in `motion.js`) on
branch `gandalf-171`. A source rebuild that regenerates these files
will LOSE this unless it is ported:

1. **Stuck toast (hv.js, UI toast layer only; banner code untouched).**
   The objective scroll (hv162 "strip stays" wrapper renews
   `_scrollUntil` every frame while a hint exists) keeps
   `yieldForScroll(true)` latched, which pauses the toast clock
   (`_pauseToastClock`) with no wall-clock deadline — a toast fired
   on a quest advance (e.g. killing `promenade_light`: "A piece of
   the walking light sits in the lantern now.") stayed on screen
   forever, even through death/wake (which never touch toast state).
   Fix: `_pumpToast` now arms a 9-second wall-clock watchdog
   (`_ttWall`/`_toastWallAt`) every time a toast is shown and clears
   it on the next pump; when it fires it force-advances the queue.
   `_resumeToastClock` clamps its remaining time to the wall
   deadline. Max legitimate hold is 4s (`toastHold` cap), so normal
   toasts, queue order, durations and tap-away are unchanged; the
   banner's stay/tap-to-close/NPC-move-aside behaviour is unchanged.
   `dismissToast`/`dropToasts` needed no change (they call
   `_pumpToast`, which re-arms the watchdog).
2. **Critters inside buildings (hv.js Life/Ambient module + motion.js).**
   Cabin interior floor `f` and door `+` are walkable (the hero is
   meant to enter), so interior tiles entered the ambient-critter
   `grass` site pool and critters were placed — and wandered —
   inside building footprints, drawing over walls. Fix uses the
   existing `area.buildings` rect idiom (same as Amanitas/Breakables):
   new `inBuilding(area,tx,ty)` helper beside `walkableLand`;
   `gatherSites` skips footprint tiles; `placeKind` jitter snaps back
   to the site point if it would land inside a building the site
   itself is not in (roof/tree/fence perch sites unaffected);
   `offPathSite` never returns a footprint tile; `keepClear` evicts
   (via `unstick`) any ground critter found inside a footprint, which
   also covers flee/bolt/deClump/deer-shove landings within a tick.
   Three more vectors found in testing: critters CARRIED over from
   the previous area kept their old-area coordinates (Yarrow's hound
   and cat landed on Ila's cabin wall row) — `rebuild()` now
   re-places a carried ground critter whose spot is inside the new
   area's building footprint instead of keeping it; `nudgeOffPath`
   (which shoves off-path kinds off path tiles — Ila's porch site IS
   a path tile) accepted interior floor via `walkableLand` and
   shoved the hound/cat through the door — it now requires
   `groundOK`; and `offPathSite`'s near-spot exclusion could reject
   the one good porch site when evicting from inside, ping-ponging
   the critter between wall tiles via its pathNormal fallback — the
   exclusion no longer applies when the critter is inside a
   building, and the fallback steps outward until it leaves the
   footprint. In `motion.js`, `tileBlocked` now also blocks building-footprint
   tiles, closing the porch→door→interior wander corridor for
   hound/cat/chicken/deer/turtles (its walk-off rule lets anything
   already inside walk out). Pop-in: fresh critters placed by
   `rebuild()` now start at `alpha=0` and fade in, same as the
   existing daypart-add path. No species removed; draw order
   untouched (occlusion was correct once critters are outside).
3. **Bird wing-flap glitch (hv.js, `tickReact` return branch + one
   draw constant).** There is no frame animation for birds: the fly
   pose is a single wings-spread sprite with a whole-sprite squash.
   The real glitch was in landing: the return branch first lerped
   `c.z` UP toward cruise 18, then (when `len<8`) 20% toward 0 — a
   fixed point of z≈2.36 at 60fps (4.11 at 30fps), always above the
   `z<2` landing threshold, so at ≤60fps a returning bird NEVER
   landed: it hovered in the fly pose at its perch, mirror-flipping
   facing up to once per tick, until the anti-stuck watchdog
   teleported it away, then re-flushed near the hero. Fix: when
   `len<8` the descent lerp replaces the cruise lerp
   (`c.z=len<8?lerp(c.z,0,.2):lerp(c.z,18,…)`), so z reaches <2 in
   ~10 ticks at any frame rate, and `c.facing` is no longer
   recomputed while `len<8`. Applies to crow, cardinal, jay,
   sparrow and whip (shared return cycle). Also softened the fly
   squash in `drawArt129` from `.82+.18·|sin|` to `.90+.10·|sin|`
   to reduce shimmer for all `flut` kinds. A true two-frame flap
   still needs new art (wings-down frame) — not in this build.

## Build 172 (Gandalf, Dec 14, 2026) — cave lighting variant + dungeon floor pass

Two parts, both in core `hv.js` (a rebuild must port them or they are
lost). Surface areas are untouched; the surface night ambient is NOT
changed.

1. **Cave lighting variant (WORLD_163 block).** The 7 dungeons
   (spanish_mine, fog_caves, gowrow_ravine, yocum_vault,
   underground_river, under_karst, harthall_hearth — all `dark` /
   biome "cave") were excluded from the art-pass wrapper because its
   phase follows the surface clock. Build 172 adds a parallel
   predicate `inCave()` next to `inScope()` (deliberately NOT a wider
   `inScope()` — windows, building texture, puddles, shadows, ground
   decals and town props stay surface-only) gated by the new flag
   `HV2.WORLD_163_CAVES` (default on; set it `false` to revert caves
   to the Build 171 core path exactly). Inside the wrapper's
   `drawLighting`, a cave frame: pins `ph="night"`, forces `amb=.26`
   AFTER the surface remap chain (so cave darkness equals the old
   core level and never swings with time of day), skips the multiply
   grade canvas (no blue day-cast underground; the fixed cave
   `dayTint` gradient already supplies the teal cast), and skips the
   tail ambient-life block (mist blobs, campfire embers, fireflies).
   What caves gain: the wrapper's high-quality light mask (hatched
   pool edges), warm glow pass + hot cores, flicker, and the night
   vignette — all on the caller's existing cave light list (hero
   lantern, chests, exits, tile glows). One tuning adjustment: the
   wrapper's night vignette is softened for cave frames
   (`rgba(3,5,14,0.38)` instead of 0.72 at the far corners) because
   caves already carry the caller's 0.32 vignette — the unsoftened
   stack darkened whole cave frames ~30% in testing, while the
   softened stack keeps pools identical and overall darkness within
   ~10-20% of Build 171. The 167 lantern cone keeps
   its own `biome!=="cave"` gate: no cone and no double-lighting in
   caves. Lit windows / morning washes / sun shafts are unreachable
   in caves by construction (no buildings; phase pinned).
2. **Dungeon floor pass (`Render.drawGroundDecals` cave block).** A
   procedural hatched-slab floor layer already existed in the code
   but was dead: its guard `!(HV2.CAVE_SLABS_OFF_128!==!1)` could
   never pass because the flag is never set. Build 172 enables it
   for exactly the four flat-floored dungeons via
   `SLAB172={gowrow_ravine,underground_river,yocum_vault,under_karst}`
   OR-ed into the gate (so those four stay on regardless of the
   `_OFF_128` flag — intended; do not "clean up"), with per-dungeon
   slab tints in `SLAB_TINT172` (gowrow warm brown-grey, river cool
   blue-teal, yocum warm umber, under_karst darkest blue-grey;
   default triple preserved for any other area if the global flag is
   ever set false). Fog Caves, Spanish Mine and Harthall Hearth are
   NOT in the set: their floors (incl. the hv124 painted patterns)
   are byte-for-byte the Build 171 rendering. Placement/colour derive
   only from `HV2.hash(area.id+":slab:"+tx+":"+ty)` — deterministic,
   (one perf dial: under_karst, the largest floor at 777 `g` tiles,
   uses slab density h%7 instead of h%5),
   no `Math.random()` (decals redraw every frame). Render-only: no
   generation, tile-char, save or minimap changes.
3. **Gowrow Ravine crack softened (`_lmRavine`).** The stark black V
   is a landmark prop sprite (intended ravine-crack geometry at tile
   (26,18)), not a rendering artifact. It now fills with a vertical
   gradient (#151B21 → #04070A) under a thinner 1.1px outline, its
   hatch pass is CLIPPED to the V path (previously the hatch rect
   floated unclipped behind the crack — the most placeholder-looking
   element), the arm curves gained intermediate points so the edges
   read less perfectly smooth, and six small rim stones sit along
   the edges. Position, size and identity unchanged.

## Build 173 (Gandalf, Dec 14, 2026) — night pull-back −10% + gradual daypart transitions

Both parts are in the WORLD_163 wrapper's `drawLighting` in core
`hv.js` (a rebuild must port them or they are lost). Caves are NOT
touched: the Build 172 cave path (pinned `ph="night"`, `amb=.26`,
softened vignette 0.38, no grade) runs exactly as before — every
173 change is gated on `!cave`.

1. **Night pull-back (Part 1).** Nick's direction: keep the moody
   deep-blue night, pull the darkening back 10%, staged (a second
   10% may follow on his judgement). One named tunable:
   `HV2.NIGHT_PULLBACK_173` (default `.9`) — the multiplier applied
   to BOTH night darkening terms in the wrapper: the night dark
   overlay alpha and the night multiply-grade alpha. Colours/hues
   are unchanged. Effective night values (surface, deep night, core
   amb .46): overlay alpha .60 (clamp) × .25 (169 lift) × .9 =
   **.135** (was .15); grade multiply alpha .75 × .9 = **.675**
   (was .75). A second step is a one-line change: set
   `HV2.NIGHT_PULLBACK_173=.81` (0.9²) — or `.8` for a flat second
   10 points; Nick decides after seeing this step on his iPhone.
   Light pools/glow are untouched by construction (pools are mask
   cut-outs of the overlay/grade; the glow pass is additive and
   never referenced the pulled-back terms).

2. **Gradual daypart transitions (Part 2).** The wrapper's `phase()`
   buckets (night t>.84||t<.2, dusk t>=.66, morning t<.34, else day)
   swapped grade/overlay/vignette parameters in a single frame —
   Nick saw dusk arrive "like a light switch". Build 173 adds
   `phaseW173(t)`: smoothstep weights over the four phases, blending
   in a window around each boundary (.20 night→morning, .34
   morning→day, .66 day→dusk, .84 dusk→night). Window half-width is
   the tunable `HV2.PHASE_BLEND_173` (default `.04` of the cycle,
   i.e. a ~58 s cross-fade at the game's 720 s day length — gradual
   against dusk's own 130 s span, not sluggish; set `0` to restore
   the old discrete switching exactly). Per-phase keyframes live in
   `PHK173` (grade stops/alpha, dark-overlay stops, vignette,
   puddle-sky and mist colours — the pre-173 values verbatim), and
   `mix173`/`css173`/`rgb173` blend them in RGB. Blended every
   frame: dark-overlay stops + alpha (the per-phase amb remaps are
   themselves blended: night remap ×169-lift ×pull-back, dusk
   remap, raw core amb for morning/day), grade stops + multiply
   alpha, vignette end colour/alpha, morning soft-light wash and
   the WORLD_166 morning shafts/dust (faded by the morning weight),
   window-pane light alpha (night+dusk weight), the glow pass's
   day dimming (1−.5·dayWeight) and hot cores (fade out with the
   day weight), mist colour/alpha, campfire embers and fireflies
   (fade out with the morning weight; firefly strength also blends
   .6→.95 with the night weight), and the Weather puddle sky tint.
   At phase centres the weights are 1/0, so every approved look
   (170/172 surface, dusk rose-violet, morning gold, night subject
   to the pull-back) is reproduced exactly — only the boundaries
   changed, from a step to a ramp. Side benefit: the old dawn snap
   (overlay alpha jumping .15→.46 at t=.20 as the night remap
   handed off to the raw morning amb) is now cross-faded too.
   The discrete `phase()` is still used for logic that is not a
   graded visual (and by the 167 lantern cone block, untouched).
   `drawFrame` (WORLD_166_FRAME, disabled by default) still reads
   the discrete phase — it is off in the shipped defaults.
   Addendum (same build): the first transition pass smoothed the
   wrapper but two residual steps remained, both traced to the
   CORE `Render.dayTint` gradient, which swaps its stop set
   discretely at its own regime joins (dawn at t=.20, nightfall at
   t=.82 — the nightfall step was as large after the wrapper fix
   as before it). `HV2.tintStops173(tm)` (defined with the other
   173 helpers) now supplies dayTint's three stops cross-faded
   across all four of its joins (.20 night→dawn, .32 dawn→day,
   .68 day→dusk, .82 dusk→night) over the same
   `HV2.PHASE_BLEND_173` window, with each regime's original stop
   colours/alphas and ramp formulas preserved verbatim (k clamped
   outside a regime's home range, which yields exactly its
   at-the-join values). Core `dayTint` uses these stops when the
   helper exists and falls back to its original chain otherwise;
   the cave branch and the biome extra overlays (drowned_shore,
   bottoms, bluff) are untouched. One fidelity note: the blended
   stops sit at a unified middle position .38 (the originals used
   .35 night / .4 dawn / .38 dusk for the middle stop) — a 0.03
   shift in a soft gradient stop, imperceptible, and the price of
   a mixable stop set. With this, all four boundaries (wrapper +
   tint) cross-fade; measured max single-step (0.01 of cycle)
   mean-luminance change fell from 90%→22% of range (day→dusk),
   49%→18% (dusk→night), 75%→19% (night→dawn), 100%→19%
   (morning→day) in Yarrow time-series captures.

## Build 174 (Gandalf, Dec 14, 2026) — Dec 4 leftover list: wing flap, kid legs, roof dog

The last three items from the Dec 4, 2026 source list. All changes
are in core `hv.js` (a rebuild must port them or they are lost).
Per-item status is stated honestly: one approximation, one fix,
one already-fixed-by-171 verification.

1. **Bird wing flap — APPROXIMATED (painted frames remain an art
   task).** Diagnosis: the `flut` birds (crow, cardinal, jay,
   sparrow — the `FLY130` set — plus heron) fly on ONE static
   wings-spread raster (`art/c129_<kind>_fly.webp`) with a
   whole-sprite squash (`.9+.1|sin|`, softened in 171). No flap
   frames exist. Two attempts to derive a wings-down frame from
   the existing art programmatically (wing-region rotation about
   the shoulder; mirroring the wing across the body line) were
   made and REJECTED on sight: the profile sprites carry both
   wings above one body line, so segmentation mangles the bird.
   A painted second frame cannot be produced from these assets
   without new art. What 174 ships instead, in `drawArt129`,
   gated on `HV2.FLAP_174!==!1` and only for the five fly keys
   (`crow_fly`, `cardinal_fly`, `jay_fly`, `sparrow_fly`,
   `heron_fly`): a TWO-POSE draw-time flap. The continuous squash
   is replaced by two held poses driven by the existing flap
   phase (`sin(phase*flut)`, steepened ×3 and clamped so each
   pose holds, with a short blend between): wings-up pose
   (scaleY .97, pitch −.07 rad, bob −1.1 px) and downstroke pose
   (scaleY .82, pitch +.10 rad, bob +1.1 px), recorded per-frame
   as `c._flapSY`. It reads as flap beats rather than a jelly
   wobble; poses alternate at the existing ~2.9 beats/s. Insects
   (bat/butterfly/dragonfly/moth) keep the continuous flutter —
   correct for them. The whip has no fly raster; its procedural
   `drawBird` wing already rotates a real wing, unchanged.
   171's landing fix is untouched (draw-only change): verified
   post-174, a flushed Bald Knob crow returned and landed with
   0 facing flips and 0 teleport jumps, and the flap resolves
   into the perched sprite the moment the fly key stops being
   selected. STILL AN ART TASK: a true painted two-frame flap
   (wings-up / wings-down rasters per bird) — when those exist,
   register them as `c129_<kind>_fly_b` and alternate in
   `art129Key` by flap phase; the draw-time poses then retire.

2. **Kid leg frames — FIXED (procedural).** Diagnosis: there
   were no leg frames to fix. `RichKit.person()` drew both legs
   as two static trouser/boot quads with no phase input, while
   `drawKid` swung the arms (`hands` offset by `sin(gait*6.28)`)
   and bounced the body — so running kids translated with frozen
   legs (the glide Nick saw). Fix: `person()` now reads
   `opts.legSwing` (default 0 = every existing caller unchanged).
   Non-robe legs scissor: each trouser/boot quad's foot points
   shift by ±legSwing with a slight lift on the forward foot.
   Robe wearers (the bonnet girl) previously showed no feet at
   all; they now get two small boots below the hem that peek out
   alternately by ±legSwing. `drawKid` passes
   `legSwing = -sin(gait*6.28) * 3` (3.6 for skip), counter-phase
   to the arms, only in run/chase/dart/skip states — standing
   kids are pixel-identical to before. Verified by deterministic
   renders of the game's own `person()` at both gait extremes
   (boy: legs together-step vs full stride; girl: boot peeking
   left vs right from under the hem) and by in-game captures of
   Yarrow kids running their loop. Adults use the same renderer
   but no adult caller passes legSwing — town NPCs are
   stationary; if walking townsfolk are ever added, pass the
   same opt from their gait.

3. **Roof-ridge dog spawn — ALREADY FIXED BY BUILD 171;
   verified, no code change.** Diagnosis: the dog is the hound
   critter. Pre-171, ground-critter placement could put a hound
   on building footprints (the carried-coords and interior-floor
   vectors fixed in 171), and a sleeping hound (spawn pose
   `sleep`) on a roof row read as "dog on the roof ridge".
   Post-171, every hound vector is footprint-safe: `gatherSites`
   skips `inBuilding` tiles for grass/path, `placeKind` picks
   porches/grass and snaps jitter out of footprints, `offPathSite`
   rejects footprint tiles, `keepClear` evicts within a tick,
   and `motion.js tileBlocked` blocks footprint wander. (Only
   crows and vultures ever pick `sites.roofs`, by design.)
   174 verification sweep: all 5 building areas
   (yarrow_crossing, pine_churchyard, ila_cabin, burned_mill,
   harthall_ruins) × 3 times of day × repeated enters, 570
   critter samples total including 168+ hound samples —
   **0 hounds on any building tile, 0 hound homes inside a
   footprint**. The only footprint occupants in the sweep were
   crows on roof/perch tiles (330 samples), which is the
   by-design roof-perch system (see the Dec 14 sweep note: crow
   home tiles sit on roofs with the `perched` flag unset — a
   standing design judgement for Nick, not the dog bug).

## Build 177 (Gandalf, Dec 17, 2026) — Visible scarred marks, LIVE on the 174 base

Build 177 is the visible-scarred-marks build ONLY, based directly on
Build 174. Builds 175 and 176 (the Howler art rework) are NOT in this
build: they remain local (branches `gandalf-175` / `gandalf-176`),
pending Nick's decision on the Howler's direction and the Working
Copy push window, because their binary art cannot ride the text-only
push channel. An earlier stacked version of this patch (on 176,
branch `gandalf-177`) was the local pilot; this is the same patch
re-based onto 174 for live. Approved by Nick Dec 17, 2026 ("make them
moodier first, then push").

The three scarred marks (Widow's Bluff, Devil's Promenade, Pine
Churchyard) were invisible walk-over zones; a player (Lara) got stuck
because there was nothing drawn to find.

- **Three ground decals**, one per mark, drawn at the canonical mark
  centres already used by the hv136 mark-glow (MARK_GLOW): Widow's
  Bluff (28,26), Devil's Promenade (30,17), Pine Churchyard (26,26) —
  all inside their existing trigger zones. The same glyph (broken
  spiral ring crossed by three claw scores, bar beneath) is scored
  into each surface: bluff rock, road gravel, mossy churchyard
  flagstone. Woodcut-hatching painterly style matching the world art;
  no sparkle, no icon, no quest marker. Generated on magenta,
  chroma-keyed, despilled, 1px alpha-eroded and feather-edged.
- **Moodier pass (Nick's call):** the decal masters are darkened ~15%
  versus the pilot and the draw alpha is .85 (pilot: .94), so the
  marks sit scored INTO the ground instead of reading pale-tan
  against the dark palette. Masters:
  `~/workspace/hollow-veil-art-rework/build177-live/`
  (`process_decals_moody.py`, DARKEN = 0.85).
- **Rendering hook:** a patch IIFE at the end of hv.js wraps
  `HV2.Render.drawGroundDecals` (the same wrap pattern as the earlier
  oilmap decal patch): it calls the original, then draws the area's
  decal at 112×112 px (3.5 tiles) centred on the mark tile, alpha
  .85, under props/entities. Trigger zones, MARK_SPOTS and all flag
  logic (`bluff_seen`/`bluff_traced`, `promenade_seen`/
  `promenade_light_watched`, `church_seen`/`church_mark_traced`) are
  untouched. Kill switch: `HV2.VISIBLE_MARKS_177 = false`.
- **EMBEDDED ART:** the decals are NOT files in `art/`. Their WebP
  bytes (256×256; 22,418 / 21,132 / 21,588 B = 65,138 B total) ride
  inside hv.js itself as base64 data URIs (86,852 chars), decoded at
  runtime into `Image` objects (`HV2.MARK_DECALS_177`) — new art
  shipped through the text-only push channel. Total hv.js growth vs
  174: 2,063,910 → 2,151,776 bytes (+87,866 B, incl. ~1 KB of patch
  code). The pre-read invisibility problem is the bug this fixes; the
  hv144 post-read haint-blue glow still layers on top as before.
- Bookkeeping: `HV_BUILD_162` "174"→"177"; sw.js cache
  `hv-final4-177`; hv.js `?v=` hash recomputed (SHA-1 first-10) in
  index.html + sw.js.

## Build 178 (Gandalf, Dec 19, 2026) — The Howler rebuilt on the locked 1998-canon master

Branched from `gandalf-177-live` (the live 177 state). This build REPLACES
the whole 175/176 Howler line: Nick decided Dec 19, 2026 (after the lore
deep dive found no pre-internet Howler and the horned form traced to a
confessed 1998 internet hoax) to align the beast to the 1998 canon —
shaggy black fur, large horns seated on a cat's skull, dark goat-like
beard, blazing red eyes. The ram-horn / cream-mane / amber-eye design of
175/176 is superseded and never ships. Art staged at
`~/workspace/hollow-veil-art-rework/build178-canon/` (WIRING-MANIFEST.md
there); every piece was generated from the one locked master painting.

- **Faces replaced** (same filenames, new art): in-world sprite
  `spr122_ridge_howler` (380×360, 24,880 B), defeated pose
  `spr122_ridge_howler_down` (527×197, 19,626 B — a true generated lying
  pose, legs folded, eyes closed, NOT a darkened copy), boss chapter card
  `boss_ridge_howler_108` (1024×1024, 391,084 B — the lantern-on-the-ridge
  scene the journal leaf and boss encounter display), journal/fallback
  scene `boss_ridge_howler` (768×1024, 304,970 B), dialogue portrait
  `portrait_howler` → `art/portrait_howler-2.webp` (384×480, 70,688 B,
  parchment bust convention), title splash `splash_howler` (720×720,
  202,274 B), app icon `icon_howler` (512×512, 75,534 B — canon head
  medallion on dark green).
- **Icon cascade** regenerated from the new 512 master: apple-touch-icon.png
  (180), icon-180.png (180), icon-192.png (192), icon-512.png (512),
  art/ART_FAVICON.png (32), and the embedded favicon + apple-touch-icon
  data-URIs in index.html refreshed to match.
- **Meta updates in hv.js:** HV122_SPRITE_META spr122_ridge_howler
  bytes 21738→24880, w 431→380 (h stays 360); down entry bytes 9394→19626,
  w 509→527 (h stays 197). ART_META: boss_ridge_howler bytes
  241114→304970; HV108_ART_META boss_ridge_howler_108 bytes
  226938→391084; splash_howler bytes 139046→202274; portrait_howler bytes
  38204→70688; icon_howler bytes 66478→75534. art-inline.js base64 entries
  regenerated for all seven keys. SPRITE_RIM_LIGHT_122 already had
  ridge_howler enabled; display-height tuning unchanged — the new sprite
  keeps the full-height/feet-at-bottom framing.
- **Tweak (authorized by Nick, "do any tweaks you think need done"):**
  the sprite's red eyes read dim at sprite scale, so a subtle red glow
  was painted into the eye positions of the standing sprite only
  (screen-blend radial falloff, alpha-gated to the silhouette; verified
  on a dark-ground composite — no key or silhouette damage; this is why
  the installed sprite is 24,880 B vs the staged 25,236 B). The down
  pose's eyes are closed by design, so no glow there.
- **Lore text re-corrected to canon** (minimal edits; the 177-live base
  still carried the original Grok-era "steer horns" wording):
  - "A hulking, shaggy, bear-like beast with steer horns and red eyes."
    → "...with great horns and red eyes." (×5: splash bestiary line,
    enemy desc, journal/quest bestiary line, boss-card line,
    OPAL_WRAY_108 line)
  - "Big and shaggy as a bear, steer horns black against the moon, and
    red eyes that never once blink." → "great horns black against the
    moon" (defeat-choice dialogue intro)
  - "The Ozark Howler is a black-furred, bear-like beast with horns
    like a steer and eyes like a banked fire." → "with great horns and
    eyes like a banked fire." (lore_howler_tale)
  "Red eyes" was already canon and is untouched. No other Howler trait
  lines contradict the canon design (no amber/cream/mane text exists in
  this base).
- **Deliberately NOT in this build:** `title_keyart.webp` /
  `title_keyart_portrait.webp` backgrounds still carry the old-design
  Howler silhouette (flagged for Nick's call); `spr122_howler_whelp`
  stays old design (later creatures batch); `monster_ridge_howler_121` /
  `haint_ridge_howler` not regenerated (the journal chain never displays
  them for the Howler).
- Bookkeeping: `HV_BUILD_162` "177"→"178"; sw.js cache
  `hv-final4-178`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  a78ae2d8fb) in index.html + sw.js. Local commit only — NOT pushed,
  NOT deployed.
- **LIVE variant addendum (Dec 19, 2026, branch `gandalf-178-live`):**
  Nick approved pushing 178 live via the embedded-art route (the GitHub
  push channel carries text only, so the live server's external art
  files stay at their pre-178 versions). The seven canon Howler images
  (spr122_ridge_howler, spr122_ridge_howler_down, boss_ridge_howler,
  boss_ridge_howler_108, splash_howler, portrait_howler, icon_howler —
  1,089,056 B raw) are embedded in hv.js as base64 data URIs
  (`HV2.EMBED_ART_178`, kill switch: set it to `false` before load).
  At parse end the block overwrites those keys in `HV2.ART`,
  `HV2.HV122_SPRITES` and `HV2.HV108_ART`, so every loader resolves the
  embedded canon art first and never requests the stale external files
  or the art-inline fallback for these keys. hv.js 2,151,770 →
  3,604,564 B; `?v=` hash recomputed (SHA-1 first-10: c94f6dec81) in
  index.html + sw.js; cache name unchanged (`hv-final4-178`). Only the
  four text files (hv.js, index.html, sw.js, PATCHES.md) were pushed.
  Icon note: index.html's favicon + apple-touch-icon are data URIs and
  carry the new canon icon in this push; the PWA manifest's external
  icon-192.png / icon-512.png files still serve the previous icon on
  the live server until the Working Copy window ships the binaries.

## Build 179 (Gandalf, Dec 19, 2026) — Game icon swapped to the full-bleed Howler face, LIVE

Branched from `gandalf-178-live` (the live 178 embedded-art variant).
Nick's call Dec 19, 2026: the 178 medallion icon (canon head in a ring on
dark green) reads muddy at home-screen size — a coin inside a square — so
the game icon becomes the full-bleed face instead: the same canon Howler
head (shaggy black, close-set ridged horns, dark goat beard, blazing red
eyes) filling the whole frame edge to edge, no ring, no margin. New
master in `~/workspace/hollow-veil-art-rework/howler-rework/`
(`media-generation-turn-the-first-image-into-a-fu-...webp`, 1600×1600).

- **Icon art replaced:** `art/icon_howler.webp` (512×512, 75,534 →
  112,698 B) regenerated from the full-bleed master (WebP q90, same
  format as the 178 staged icon). The full icon cascade was regenerated
  with it: apple-touch-icon.png (180, 68,882 B), icon-180.png (180),
  icon-192.png (192, 78,999 B), icon-512.png (512, 592,905 B),
  art/ART_FAVICON.png (32, 2,104 B) — the binary files are correct in
  the tree for the Working Copy window; only text ships today.
- **Live-variant surfaces swapped:** the `HV2.EMBED_ART_178` embedded
  data URI for `icon_howler` now carries the new full-bleed bytes (the
  embed block keeps its name and kill switch — only the icon payload
  changed); ART_META icon_howler bytes 75534→112698; the art-inline.js
  `icon_howler` entry regenerated to match; index.html's embedded
  favicon + apple-touch-icon data-URIs refreshed from the new files
  (verified byte-identical to the tree's PNGs).
- **Nothing else changed:** the other six embedded canon images, all
  gameplay, and all 178 art/text are untouched.
- Bookkeeping: `HV_BUILD_162` "178"→"179"; sw.js cache
  `hv-final4-179`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  1ce1bd0c58) in index.html + sw.js. Only the four text files (hv.js,
  index.html, sw.js, PATCHES.md) were pushed.
- Icon note (unchanged from 178): index.html's favicon + apple-touch-icon
  are data URIs and carry the new full-bleed face in this push; the PWA
  manifest's external icon-192.png / icon-512.png files still serve the
  previous (medallion) icon on the live server until the Working Copy
  window ships the binaries. An already-added home-screen shortcut
  keeps its snapshot icon until it is re-added.

## Build 180 (Gandalf, Dec 19, 2026) — Canon Howler in both title keyarts, LIVE via the embedded route

The title screens were the last surfaces still showing the old-design
beast (the howling bull-horn silhouette on the rock). Nick locked the
new portrait keyart sample by 👍 on Dec 19, 2026 after two directed
fixes (posture/horns, then shrink the beast ~8%); this build installs
that locked sample and a landscape keyart made to match, and ships
both through the build-178 embedded-art route (the live server's
external keyart files stay old, so the embed serves the new art).

- **Portrait keyart** `title_keyart_portrait` — the locked sample
  installed as-is (no regeneration): the canon Howler on the rock —
  low-slung shaggy cat body, head low and forward, horns thick at the
  base sweeping up and back, one red eye — with Lara, the cabin and
  the moon untouched. Resized 1040×2256 → 1179×2556 (same dimensions
  as the file it replaces), WebP q80: 325,108 → 353,302 bytes.
  ART_META bytes updated to exact (its field was stale at 513,344).
- **Landscape keyart** `title_keyart` — an edit of the existing
  painting, not a new scene: same composition (Lara with staff and
  lantern, cabin, moon), only the beast on the rock swapped to the
  canon Howler matching the locked portrait sample (watching posture,
  head low, ~8% smaller than the beast it replaces). Same dimensions
  1280×720, WebP q80: 176,446 → 253,092 bytes, ART_META updated.
  Both art channels carry the new art (art/*.webp + art-inline.js,
  regenerated and verified byte-identical per key).
- **TitleEye anchors re-measured** on the final files (red-cluster
  centroid, cross-checked): landscape eye (865, 144) vs the old
  overlay (944.5, 93.5) — outside tolerance, `EYE.title_keyart`
  updated [944.5, 93.5] → [865, 144]. Portrait eye (791, 648) vs
  (869.5, 610) — outside tolerance, `EYE.title_keyart_portrait`
  updated [869.5, 610] → [791, 648], and the matching CSS fallback
  defaults in index.html's `.is-portrait-art` rules (box + wrap) went
  with it: --eye-x 73.75% → 67.10%, --eye-y 23.87% → 25.35%.
  CABIN anchors verified unchanged: landscape warm-glow centroid
  (1006.4, 437.1) vs the old art's (1006.7, 437.5) — the cabin did
  not move; portrait centroid (905.2, 934.3) sits ~5 px from the
  existing anchor (902.5, 929.5) — no coordinate change.
- **Embedded route extended:** the `HV2.EMBED_ART_178` block in hv.js
  gains `title_keyart` and `title_keyart_portrait` entries carrying
  the new bytes (9 keys total; mechanism and kill switch unchanged —
  setting `HV2.EMBED_ART_178` to `false` before load still disables
  the whole block). The apply loop overwrites `HV2.ART` for both
  keys at parse end, so the title screens resolve to the embedded
  art ahead of the stale external files and the art-inline fallback.
  hv.js 3,654,117 → 4,462,731 bytes.
- Bookkeeping: `HV_BUILD_162` "179"→"180"; sw.js cache
  `hv-final4-180`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  18c7fb6c8b) in index.html + sw.js. Only the four text files (hv.js,
  index.html, sw.js, PATCHES.md) were pushed. No gameplay, tuning,
  or world changes.

## Build 181 (Gandalf, Dec 19, 2026) — Portrait title keyart redone single-pass (wash fix), LIVE via the embedded route

Build 180's portrait keyart reached the title screen through three
generative edit rounds plus an upscale, and on Nick's phone it read
grainy and washed-out next to the old art: its blacks were measurably
lifted (darkest-decile mean luminance 0.66 and p10 1.79, vs the
original painting's 0.60 / 1.65). Nick approved a redo made from the
ORIGINAL 176 painting in effectively one beast-swap pass (plus one
horns-only correction pass) — "We'll see. Put it live," Dec 19, 2026.

- **Portrait keyart** `title_keyart_portrait` — the approved redo
  installed at 1179×2556, WebP q80: 353,302 → 413,960 bytes. Same
  scene, same canon Howler (low-slung, head low, horns sweeping
  up/back, red eye, corrected scale); deep blacks restored —
  darkest-decile mean 0.54 and p10 1.65 on the installed file, sitting
  with the original (0.60 / 1.65), not with build 180 (0.66 / 1.79).
  ART_META bytes updated to exact (413,960). Both art channels carry
  the new art (art/*.webp + art-inline.js, verified byte-identical),
  and the `HV2.EMBED_ART_178` payload for this key was replaced with
  the new bytes (mechanism and kill switch unchanged; 9 keys).
- **Landscape keyart audited, left untouched:** the 180 landscape was
  a single edit at native 1280×720, and the numbers say it never
  caught the wash — darkest-decile mean 2.24 vs the original's 2.57
  (its blacks are slightly deeper, not lifted), p10 4.72 vs 5.01,
  p25 10.65 vs 10.94, mean luminance 34.64 vs 34.61, share of pixels
  under luminance 32 identical at 54.8%. No redo, no anchor change:
  EYE.title_keyart stays [865, 144].
- **TitleEye portrait re-measured** on the installed file: the
  painted eye moved (red-cluster centroid (787.2, 669.2) from a tight
  6-pixel saturated-red cluster; visual-grounding fix (787.6, 674.8)
  agrees; marked crop on file) vs the 180 anchor (791, 648) —
  `EYE.title_keyart_portrait` updated [791, 648] → [787, 669], and
  the index.html `.is-portrait-art` CSS fallbacks (box + wrap) went
  with it: --eye-x 67.10% → 66.75%, --eye-y 25.35% → 26.17%.
  CABIN anchor verified unchanged (warm-glow centroid within method
  noise of (902.5, 929.5), same as the 180 file under identical
  measurement).
- Bookkeeping: `HV_BUILD_162` "180"→"181"; sw.js cache
  `hv-final4-181`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  27e99c2f6e) in index.html + sw.js. hv.js 4,462,731 → 4,543,607
  bytes. Only the four text files (hv.js, index.html, sw.js,
  PATCHES.md) were pushed. No gameplay, tuning, or world changes.

## Build 182 (Gandalf, Dec 21, 2026) — Batch 21 Named Townsfolk in the locked woodcut style, LIVE via the embedded route

First batch of Nick's finish campaign (people first, his order). The
style was locked Dec 21, 2026 on the Lara sample — dark woodcut
engraving, heavy hatching, deep blacks, muted earth — with the
director's rule that faces stay visible: the face-in-shadow look is
Lara's alone. Batch 21 redraws all 16 named townsfolk (38 pieces:
front + side per person, Josie's six front poses incl. both fiddle
frames, Sheriff Wren's two walk frames) from each person's dialogue
portrait as design truth, in the pose/outfit layout of the sprite it
replaces. Where a portrait contradicted its old sprite, the portrait
won (Ila, Len, Mara, Otto, Sexton; Wren's hat follows the sprite).

- **Director's change — Ila wears the green robe.** The batch's first
  Ila followed her portrait (bun, shawl, corncob pipe). Nick's call
  Dec 21, 2026: "she looks better in the green robe." The two Ila
  pieces were regenerated in the green hooded robe (front + side,
  face visible, pipe and herb satchel kept) and those are what ship;
  the shawl/bun pieces never left staging.
- **Alpha + install:** the staged pieces arrive on near-black
  backgrounds; at wiring they were keyed by border flood-fill with an
  enclosed-pocket pass and a soft ~1px edge, then tight-cropped
  (installed files 3,966–21,376 B; 543,820 B total). All three
  channels carry the new art: `art/*.webp` replaced, `art-inline.js`
  payloads replaced (verified byte-identical to the installed files),
  and `HV2.EMBED_ART_178` extended 9 → 47 keys with the 38
  `spr122_npc_*` data URIs (mechanism and kill switch unchanged;
  payloads verified byte-identical in-file). ART_META bytes/w/h set
  exact per installed file; kind/flipped preserved. NPC figures draw
  at the shared HUMAN height with the renderer's ink outline — the
  hv122 HEIGHT/FLOAT/RIM_LIGHT tables are monster-only by design, so
  no per-ID retune applies; the NPC id map already covers all 16.
  (Wiring note: an early pass briefly inserted the 38 entries into
  the build-177 marks DATA object instead of the embed object; caught
  by verification and moved before any test or push — final state
  verified, marks keys exactly {bluff, road, church}.)
- Bookkeeping: `HV_BUILD_162` "181"→"182"; sw.js cache
  `hv-final4-182`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  6dc6b0e3fd) in index.html + sw.js. hv.js 4,543,607 → 5,270,618
  bytes. Only the four text files (hv.js, index.html, sw.js,
  PATCHES.md) were pushed. No gameplay, tuning, or world changes.

## Build 184 (Gandalf, Dec 21, 2026) — Batch 26 Lara sprite sets + Batch 24 companion strips, LOCAL ONLY (not pushed)

Second and third batches of Nick's finish campaign, wired on top of
build 182 (townsfolk). Nick approved both batches Dec 21, 2026
("Ship her — wire in with the companions and go live") and then ruled
the shipping route the same day: HOLD — everything builds locally and
one Working Copy window pushes the finished game. So this build is a
local commit only; live remains build 181 until the window. (Build 183
is the journal/story-moments build, in flight on its own branch; it
stacks under or over this one when it lands.)

- **Batch 26 — Lara, all three gear tiers (18 pieces).** Nick's call:
  keep all three tiers, redrawn — t1 (rust), B (olive, crossed straps),
  t3 (plum/white) — 6 poses each (idle, walk1–4, attack) in the locked
  woodcut style, face shadowed under the hood in every pose (the
  shadowed face is Lara's alone). The staged pieces arrive as finished
  RGBA WebP at the exact canvas sizes of the files they replace, so no
  keying was needed at wiring. walk4 stays what the game has always
  defined it as — walk2: no separate tree file, the art-inline entry
  remains an alias of walk2, and the meta + embed entries for walk4
  carry walk2's payload.
- **Batch 24 — companion strips (4).** Cole (3 frames), Ila (1),
  Josie (3), Wren (3), redrawn in the locked style from each
  companion's portrait. The staged masters are full-resolution on pure
  black; at wiring they were keyed by texture-guided border flood-fill
  (local-max mask, so the dark woodcut figures survive) with a
  deep-uniform enclosed-pocket pass and a soft ~1px edge, cut by
  figure, and fitted into the HV102 cell geometry exactly as the
  originals sit: figure height matched per frame, bottom edge at
  footY 193, centred per cell. The two wide action frames (Cole
  poling, Wren aiming) are wider than their cells at full height, so
  they fit inside the cell at 167/171 px tall rather than leak into
  the neighbouring frame. Installed: cole 30,596 B, ila 9,562 B,
  josie 29,300 B, wren 27,556 B. Ila's strip is the green hooded robe,
  matching build 182's director's change. HV102_SPRITE_META is
  unchanged — geometry did not move.
- **Hero tuning re-check (batch-plan rule 5).** HEIGHT/FLOAT/RIM_LIGHT
  hold no hero entries (the hero draws at the shared human height via
  hv124LaraB: B_H 63, FOOT-anchored). The anchors that matter are
  B_CX, the per-frame centre fractions hv124LaraB draws by. Measured
  on the new art (opaque centroid per frame, all three tiers):
  idle .481–.486, walk1 .487–.495, walk2 .475–.494, walk3 .489–.495,
  attack .535–.561, against B_CX [.473,.488,.476,.487,.476,.544] and
  the old art's centroids (.485/.510/.492/.507/—/.566). Worst
  deviation ≈0.03 of frame width ≈ ~1 px at the 63 px draw height —
  B_CX and B_H carry over unchanged, verified in-world in the 184
  tests (Lara centred on her shadow in every tier, attack arm
  extending the correct way under the fi=5 flip).
- **Channels:** `art/*.webp` replaced (15 Lara files + 4 strips);
  `art-inline.js` payloads replaced for those 19 keys (verified
  byte-identical to the installed files; the three walk4 alias lines
  untouched); `HV2.EMBED_ART_178` extended 47 → 69 keys with the 18
  hero + 4 strip data URIs (mechanism and kill switch unchanged;
  payloads verified byte-identical in-file). HV122_SPRITE_META
  bytes/w/h set exact per installed file for all 18 hero keys
  (kind/flipped preserved). Note the companion strips load through
  HV102's lazyImg (URL first, ART_INLINE fallback on error), so for
  those four the art-inline payload is the decisive fallback channel
  and the embed entry is the HV2.ART copy, same as every other key.
- Bookkeeping: `HV_BUILD_162` "182"→"184"; sw.js cache
  `hv-final4-184`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  82cc9f470c) in index.html + sw.js. hv.js 5,270,618 → 5,825,232
  bytes. NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay, tuning, or world changes.

## Build 185 (Gandalf, Dec 21, 2026) — Batch 22 Folk & Kids + Batch 23 Dialogue Portraits, LOCAL ONLY (not pushed)

Fourth and fifth batches of Nick's finish campaign, wired on top of
build 184 (Lara + companions). Nick approved both batches Dec 21, 2026
("Both batches pass — wire them into the stack"). LOCAL ONLY under
Nick's hold ruling — everything builds locally and one Working Copy
window pushes the finished game; live remains build 181 until then.

- **Batch 22 — generic folk & kids (18 sprites).** Seven folk (camp
  hood, camp kepi, church, green hood, inn, rust, shop) in front +
  side, and the four kids (Bess, Hattie, Jed, Tom), redrawn in the
  locked woodcut style from the current sprites as design truth —
  outfits and props carried over (kepi's tin cup, church's hymnal,
  green hood's herb basket, inn's broom, shop's apron). Kids drawn
  with realistic child proportions; build 174's legibility fix kept —
  both girls' boots peek below the hem (verified in the renderer's
  own draw at full size). Faces visible on every figure, front and
  profile; the shadowed face stays Lara's alone. One regeneration
  during staging (Jed's first pass drifted cartoon).
- **Alpha + install (sprites):** the staged pieces arrive on
  near-black backgrounds. A plain colour-distance key sieves these
  figures — their dark hatch sits within ~20 RGB units of the
  background — so the key is texture-guided, as with the build-184
  companion strips: a pixel counts as background only where it is
  BOTH bg-coloured (distance ≤24) AND locally flat (5×5 range ≤12);
  true background measures perfectly flat, figure hatch measures
  textured (range p50 ≈44). Outer flood + enclosed pockets from that
  mask, one 3×3 box feather (~1px edge), tight-crop. Installed:
  7,512–13,594 B per piece, 199,208 B total. QA via grey/white
  contact sheets + eroded-interior solidity (figures solid; compare
  build 182's Ila check) + the game's own hv122Draw renders.
- **Batch 23 — dialogue portraits (15).** All fifteen in the
  build-178 portrait format (woodcut engraving on aged parchment,
  thin border frame), 384×480 except `portrait_hollow_light` at
  384×384 (a person-less lantern scene, kept as designed — likewise
  under_stone's rock face, Jonas Peck's mask, the Fiddler's amber
  eyes). Faces match the batch-21 sprite faces. **Ila's portrait
  follows Nick's Dec 21 green-robe ruling:** green hooded robe, white
  hair out of the hood, lined face visible, corncob pipe, herb
  satchel — superseding the old bun-and-shawl portrait and matching
  her batch-21/24 sprites. Portraits install as finished frames (no
  keying): 909,126 B total.
- **Channels:** `art/*.webp` replaced (33 files); `art-inline.js`
  payloads replaced for all 33 keys (verified byte-identical to the
  installed files); `HV2.EMBED_ART_178` extended 69 → 102 keys
  (mechanism and kill switch unchanged; all 33 payloads verified
  byte-identical in-file and again at runtime). HV122_SPRITE_META
  bytes/w/h set exact per installed file for all 18 sprite keys
  (kind/flipped preserved). HV2.ART_META portrait assignments set
  exact (w/h/bytes) for all 15 keys; the older ART_META literal's
  bytes updated for the 7 portrait keys it carries, per the build-178
  precedent (its w/h there stays the legacy 384×384).
- Bookkeeping: `HV_BUILD_162` "184"→"185"; sw.js cache
  `hv-final4-185`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  9ac11cf9d3) in index.html + sw.js. hv.js 5,825,232 → 7,304,703
  bytes. NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay, tuning, or world changes.

## Build 187 (Gandalf, Dec 21, 2026) — Scarred-mark glow toned down to the faint haint-blue catch, LOCAL ONLY (not pushed)

Nick found this playing build 181 on Hardscrabble: reading a scarred
mark lit an "insane light thing" that blew out the screen at both
marks he read. Diagnosis (harness-verified on 181, frames in
`~/workspace/hollow-veil-181-test/diag/`): not a flash — hv144's
`drawMarkGlow` is a standing additive ("lighter") radial glow that
switches on when a mark is read and stays on, pulsing. Radius 64
view-px, core stop alpha 0.70·pulse, ring to 0.90, sparkles at 0.85,
drawn after the night darkness and stacked on the hero's lantern
hole, so it clips to white — ~43% of the phone screen width. Measured
at Widow's Bluff (night) in a 64-view-px disc around the mark: mean
luminance 25.3 before read → 167.2 just read (core saturated at
248.9) → 82.9 lingering after stepping away. Build 177's intent was
a faint haint-blue catch; Nick's ruling Dec 21, 2026: "Tone it down
to the faint catch it was meant to be."

- **The fix (hv144 `drawMarkGlow` only, diagnosis option 1):**
  radius 64 → 28 (gradient + fill rect); core stop 0.70·pulse →
  0.16·pulse (pulse kept); mid stop 0.32·pulse → 0.07·pulse; ring
  alpha (0.55 + 0.35·pulse) → 0.25 flat; sparkle motes 0.85 → 0.30.
  Exact old→new pairs for consolidation:
  `~/workspace/hollow-veil-finish-prep/glow-fix-patch-spec.md`.
- **Untouched:** the kill switch `HV2.MARK_GLOW_144`, the hv136
  MARK_GLOW spot table, the read-gating (`markGlowFor136` /
  `markSpot144`), draw order, and the build-177 scar decals — the
  decals were never the problem.
- Bookkeeping: `HV_BUILD_162` "185"→"187"; sw.js cache
  `hv-final4-187`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  d28f58a211) in index.html + sw.js. NOT pushed — local commit
  only, per Nick's hold ruling. No other gameplay, tuning, or
  world changes.

## Build 189 (Gandalf, Dec 21, 2026) — Batch 25 Lara Gear Strips (19), LOCAL ONLY (not pushed)

The last people batch of Nick's finish campaign, wired on top of
build 187 (glow fix). Nick approved the batch Dec 21, 2026 ("Gear
passes — wire it into the stack") under the same day's HOLD ruling:
local commit only, live remains build 181 until the Working Copy
window. (Builds 186/188 are sibling code patches with specs in
`~/workspace/hollow-veil-finish-prep/`; consolidation sequences them
later.)

- **Batch 25 — Lara gear strips (19 pieces).** The three base strips
  (hero_t1/t2/t3) and all 16 coat strips, redrawn in the locked
  woodcut style from the Batch 26 Lara (t1 rust ragged, t2 olive +
  crossed straps/diamond buckle, t3 plum cloak + white ivory coat and
  boots — superseding the original strip colours), face shadowed in
  every frame. Staged as finished 936×208 RGBA WebP (6 frames of
  156×208: idle, walk1–4, attack), installed as-is — no keying, no
  resampling, no frame shifted by the wiring. No staff in any hand:
  the game draws it from the ANCHORS table (base strips carry their
  own anchor sets; coats inherit hero_t1's).
- **Channels:** `art/*.webp` replaced (19); `art-inline.js` payloads
  replaced for those 19 keys (byte-identical verified in-file and at
  runtime); `HV2.EMBED_ART_178` extended 102 → 121 keys with the 19
  strip data URIs (mechanism and kill switch unchanged; payloads
  byte-identical). ART_META w/h/bytes set exact per installed file
  for all 19 keys. Note: the legacy META bytes were not exact for 7
  keys (hero_t3 was stale at 137,596 vs the 86,920 B file; six coats
  — gowrow, knobber, both preachers, raiders, storm — carried their
  `.full.webp` sizes); all 19 now describe the installed strips. The
  `.full.webp` files are untouched and are not part of this batch.
- **Anchor verification (the critical check).** The wiring moved no
  frame: installed strips are byte-identical to the staged batch, so
  frame geometry is exactly what the batch measured (head/feet Δ
  0 px). Grip-point audit: the ANCHORS hand point of every frame was
  converted to strip coordinates and its distance to the drawn fist
  measured on old vs new art (all 114 frames,
  `~/workspace/hollow-veil-189-test/anchor-distances.json`), and the
  composites were rendered through GearLook.tryDraw itself (the
  production hero draw path) at 3×. Verdict: the staff sits in
  Lara's fist in idle, walk, and attack for all three base tiers and
  for the Wampus Pelt, Mayapple Crown, and Oilskin coats. Finding
  against the batch art itself (not the wiring): in a handful of
  coat frames the drawn fist sits well off the grip point the old
  art was anchored on — Raiders Greatcoat idle/attack, Preacher
  Oilcloth attack, Drowned Bell walk4 (grip 24–37 strip-px from the
  fist; the staff reads as floating beside her in the forced
  strip-path renders, `strip-outliers-189.png`). Most frames sit
  0–13 strip-px off (≈0–3.5 screen px, reads as in-hand). The old
  art's fists sat on the anchors because they were drawn around the
  baked-in anchor bars; the batch preserved figure boxes, not fist
  points. No anchor or art change made here — flagged for Nick at
  consolidation (accept, per-coat anchor nudges, or fist-fix
  redraws). In normal play this is the fallback layer anyway: with
  `LARA_TIERS_125` on, hv124LaraB's Batch 26 sprites are the primary
  in-world hero render and the strips draw when sprites are not yet
  loaded — unchanged production behaviour since build 125.
- Bookkeeping: `HV_BUILD_162` "187"→"189"; sw.js cache
  `hv-final4-189`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  2549a9da7f) in index.html + sw.js. hv.js 7,304,703 → 8,455,107
  bytes. NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay, tuning, or world changes.

## Build 190 (Gandalf, Dec 21, 2026) — Gear fist-fix redraws (2 of 4 frames), LOCAL ONLY (not pushed)

Nick's decision on build 189's anchor-audit finding (Dec 21, 2026):
"Redraw the 4 frames — fist on the grip point." Local commit only,
per Nick's hold ruling; live remains build 181 until the Working
Copy window.

- **Redrawn frames** (one clean generation per attempt, no chained
  edits; figure pose/box preserved, only the arm/fist moved onto the
  ANCHORS grip point; no staff in hand — the game draws it). Grip
  distance = ANCHORS hand point → nearest opaque pixel, the 189
  audit's method (passing band ≤13 strip-px, target ≤6):
  - Raiders Greatcoat f0 (idle): **31.61 → 7.89**. Attempt 1 put the
    fist at chin height (22.58); attempt 2 lowered it to
    solar-plexus height.
  - Raiders Greatcoat f5 (attack): **32.03 → 8.58**. Attempt 1's deep
    lunge raised the fist and broke the height fit (23.14); attempt 2
    is an upright thrust with the arm angled down.
  - Drowned Bell Coat f4 (walk4): **24.02 → 4.37**, first attempt —
    fist forward at belt height in the original frame's pose
    language, hem bell kept.
  - **Preacher Oilcloth f5 (attack): NOT FIXED.** Two attempts under
    the two-miss rule: 42.55 (extended arm rode at shoulder height),
    then 18.37 (correct pose and fist height, figure too narrow —
    fist ~16 px short). The staged strip is unchanged (still 37.02)
    and this build does not touch it. Attempts are kept in the batch
    folder (`work/redraw190/`). Open for Nick: authorise a third
    attempt, a per-coat anchor nudge, or accept.
- **Channels:** only the 2 rebuilt strips changed — `art/*.webp`
  replaced (2); `art-inline.js` payloads replaced for those 2 keys;
  the `HV2.EMBED_ART_178` DATA payloads replaced for those 2 keys
  (121 keys total, kill switch intact); ART_META bytes updated for
  the 2 keys (109,322 / 121,558). All other 119 embed payloads and
  all other art files are byte-identical to build 189 (verified by
  extraction). The rebuilt strips were re-saved LOSSLESS when their
  cells were swapped, so every untouched frame is pixel-identical
  (visible-pixel drift 0); their byte growth (+68,056 / +77,020) is
  the lossless re-encode, nothing else. The other 111 grip distances
  re-audit within 0.8 strip-px of build 189 (replication noise).
  Note: the 189 audit's numeric table also shows a few non-flagged
  frames above 13 (e.g. Raiders f3 at 20.65) — the 189 FAIL line
  covered only the 4 frames where the staff visibly floated in the
  forced renders; those frames are byte-identical here, unchanged.
- Bookkeeping: `HV_BUILD_162` "189"→"190"; sw.js cache
  `hv-final4-190`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  b72f8e8257) in index.html + sw.js. hv.js 8,455,107 → 8,648,545
  bytes. NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay, tuning, or world changes.


## Build 191 (Gandalf, Dec 21, 2026) — Batch 1: The Snawfus (5 pcs), LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Snawfus passes — wire her
into the stack"). Local commit only, per Nick's hold ruling; live
remains build 181 until the Working Copy window.

- **Pieces (5):** `spr122_snawfus` (261×360, 31,794 B),
  `spr122_snawfus_kneel` (300×315, 34,532 B), `spr122_snawfus_slain`
  (365×180, 23,054 B), `boss_snawfus` (768×1024, 398,828 B),
  `boss_snawfus_108` (1024×1024, 473,492 B). Total 961,700 B.
  Staged batch: `~/workspace/hollow-veil-art-rework/creatures/batch01-snawfus/`
  (MANIFEST carries the plate/lore trait + anatomy checks).
- **Channels:** tree files replaced — the three sprites and
  `art/boss_snawfus_108.webp` (NEW file) under their own names; the
  boss-card master lands in `art/boss_snawfus-2.webp`, the filename
  `HV2.ART.boss_snawfus` already points at, so tree and inline now
  agree (batch-plan note: the card previously existed in `art/` only
  as the `-2` file while the inline key carried a different 720×720
  version — both channels now carry the new master).
  `art-inline.js` payloads replaced for the 4 existing keys +
  `boss_snawfus_108` added (582 → 583 keys). `HV2.EMBED_ART_178`
  extended 121 → 126 keys with all 5 (kill switch intact).
  Static audit vs build 190: only the intended keys differ anywhere
  (embed: exactly the 5 added, no old payload touched; inline:
  exactly the 4 replaced + 1 added); all 5 payloads byte-identical
  to the staged batch files in every channel.
- **Meta exact:** `HV122_SPRITE_META` bytes updated for the 3
  sprites (w/h unchanged — the batch was framed to the outgoing
  canvases, so hv122 HEIGHT/FLOAT/RIM_LIGHT and the ART129 scale
  for snawfus carry over; verified in-world, below).
  `HV2.ART_META.boss_snawfus` bytes 302,208 → 398,828. New
  `HV108_ART.boss_snawfus_108` + `ART`/`ART_META` mirrors +
  `HV108_ART_META` {1024, 1024, 473,492}, inserted after the
  ridge_howler entry in the HV108 chain. sw.js precache gains
  `./art/boss_snawfus_108.webp`.
- **Finding (pre-existing, not a wiring defect):** the hv108
  `LINES` table has no `snawfus` entry, so `HillBook.haintArt('snawfus')`
  falls back to `boss_snawfus` instead of the _108 key (control:
  `haintArt('ridge_howler')` → `boss_ridge_howler_108`). The _108
  art itself is fully wired and opens through the game's card path;
  engaging it as the journal thumb would need a LINES entry — a
  content call for Nick, left untouched here.
- **Bookkeeping:** `HV_BUILD_162` "190"→"191"; sw cache
  `hv-final4-191`; hv.js `?v=85531249c8` (SHA-1 first-10) in
  index.html + sw.js. hv.js 8,648,545 → 9,931,290 bytes.
  `node --check` clean on hv.js / art-inline.js / sw.js.
  NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay, tuning, or world changes.


## Build 192 (Gandalf, Dec 21, 2026) — Batch 2: The Gowrow (Plate III) wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Gowrow passes — wire it into
the stack"). Local commit only, per Nick's hold ruling; live remains
build 181 until the Working Copy window. Sibling of build 191
(Snawfus) off build 190 — consolidation sequences them.

- **Pieces (4):** `spr122_gowrow` (440×360, 36,884 B),
  `spr122_gowrow_down` (487×233, 21,406 B), `boss_gowrow`
  (768×1024, 269,262 B), `boss_gowrow_108` (1024×1024, 358,820 B).
  The new art restores the plate/LORE anatomy the outgoing game art
  missed: two curved horns alongside the two great tusks, scale-mail
  hide, dorsal spines, spade tail tip.
- **Channels:** tree files replaced (the boss card's tree file is
  `art/boss_gowrow-2.webp`); `art-inline.js` payloads replaced for
  the 4 keys; `HV2.EMBED_ART_178` DATA extended 121 → 125 keys with
  the 4 keys appended (kill switch intact). All three channels carry
  the exact staged master bytes — verified byte-identical by
  extraction, and no other inline/embed payload changed vs build
  190. Both boss-card channels were regenerated from the new master,
  per the batch plan (the operative per-key `HV2.ART_META.boss_gowrow`
  now reads {768,1024,269262}; the stale 720×720 entry in the core
  ART_META literal is left as-is, same as every prior boss wiring —
  the per-key assignments override it). META updated:
  ART_META.boss_gowrow bytes 236,094 → 269,262;
  HV108_ART_META.boss_gowrow_108 bytes 309,938 → 358,820;
  HV122_SPRITE_META spr122_gowrow bytes 43,936 → 36,884 and
  spr122_gowrow_down bytes 20,222 → 21,406 (w/h/flipped/kind
  unchanged — same canvases).
- **Tuning re-check (batch manifest flag): NO change.** The new
  sprite is more upright/long-necked in the same canvas (figure
  rows 60–359 vs the old art's full-frame figure). Measured through
  the production `hv122Draw` path at the unchanged HEIGHT
  gowrow:56, old (190) vs new (192): standing figure 75×63 → 75×54
  game px, down figure 83×43 → 83×27, and the figure's bottom lands
  at footY+3 (standing) / footY+2 (down) in BOTH builds — feet
  planted exactly as before, nothing clipped, and the footprint
  width tied to BODY_R (34) is identical. The height deltas are the
  approved pose redesign (upright figure with canvas headroom; a
  flatter, ground-hugging corpse), not a mis-sit; raising HEIGHT to
  chase the old height would widen the footprint ~16% past the
  outgoing. FLOAT has no gowrow entry (grounded) and ART129 is the
  critter table (no gowrow) — neither applies. RIM_LIGHT gowrow:1
  already set.
- Bookkeeping: `HV_BUILD_162` "190"→"192"; sw.js cache
  `hv-final4-192`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  af5cf0b39e) in index.html + sw.js. hv.js 8,648,545 → 9,563,886
  bytes. NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay or world changes.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-192-test/`): title + pause show
  "Build 192" and `window.HV_BUILD_162 === "192"`; runtime
  byte-identity 4/4 across ART/embed/ART_INLINE with exact decoded
  dims and META; Gowrow present and rendering in Gowrow Ravine
  (rim-lit, at the hero's scale); boss card opens via
  `Game.showArtCard` and the _108 opens both via showArtCard and
  organically as the ravine encounter card; decisive embed proof —
  all 4 tree paths 404-armed, zero requests even attempted (embed
  resolves at parse), ART === EMBED data URIs and the encounter
  card still renders the new art; regressions — Lara spot matrix
  (B walk2/walk4 opaque 40,513 = 40,513, as builds 189/190),
  green-robe Ila pixel-exact (opaque 23,521), Cole strip 435×194,
  Den entry + canon Howler boss card (1024×1024), Widow's Bluff
  mark read via the real interact path (count 0→1) with the
  build-187 toned glow (after-state mean 56.7, 0% hot); zero page
  errors in every run. NOT REACHED: the down pose through the
  genuine kill path — a scripted hp=0 write does not trigger the
  game's death processing (entity stays alive), so the corpse is
  proven through the production hv122Draw entry instead (loaded,
  planted at footY+2, figure 83×27).


## Build 193 (Gandalf, Dec 21, 2026) — Batch 3: Wampus Cat (4 pcs), LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Wampus passes — wire it
into the stack"). Local commit only, per Nick's hold ruling; live
remains build 181 until the Working Copy window. Sibling line off
build 190 (191 Snawfus / 192 Gowrow are parallel siblings;
consolidation sequences them).

- **Pieces (4):** `spr122_wampus_cat` (433×360, 24,820 B),
  `spr122_wampus_cat_down` (461×191, 16,264 B),
  `monster_wampus_cat_121` (576×768, 173,050 B),
  `haint_wampus_cat` (384×480, 29,546 B). Total 243,680 B.
  Staged batch: `~/workspace/hollow-veil-art-rework/creatures/batch03-wampus/`
  (MANIFEST carries the plate/lore trait + anatomy checks: body too
  long for any panther, pale yellow-green eyes per the plate — the
  outgoing monster card's red eyes were NOT carried over).
- **Channels:** tree files replaced under their own names AND the
  two `-2` sprite files (`spr122_wampus_cat-2.webp`,
  `spr122_wampus_cat_down-2.webp`) that hv160's `WAMPUS_ART_160`
  paths point at, so every path channel carries the new master.
  `art-inline.js` payloads replaced for the 4 keys (582 keys,
  unchanged count). `HV2.EMBED_ART_178` extended 121 → 125 keys
  with all 4 (kill switch intact). Static audit vs build 190:
  inline changed = exactly the 4 keys; embed added = exactly the
  4 keys, none modified; all 4 payloads byte-identical to the
  staged batch files in every channel (tree ×6 files, inline,
  embed). Masked whole-file diff of hv.js shows only the 7
  intended regions (build string, 2 card ART_METAs, 2 sprite
  base METAs, 2 hv160 overrides, embed append).
- **Meta exact:** `ART_META.haint_wampus_cat` bytes
  17,402 → 29,546; `HV121_ART_META.monster_wampus_cat_121` bytes
  109,326 → 173,050; `HV122_SPRITE_META.spr122_wampus_cat` bytes
  21,490 → 24,820 and `spr122_wampus_cat_down` bytes
  7,868 → 16,264 (w/h already matched the batch canvases); the
  hv160 runtime overrides updated to match the new art —
  sprite {w:423,h:360,bytes:92,764} → {w:433,h:360,bytes:24,820},
  down {w:429,h:206,bytes:67,398} → {w:461,h:191,bytes:16,264} —
  so the runtime-effective meta is exact, not just the base table.
- **Tuning re-check (manifest flag — new sprite longer and
  lower-slung in the same canvas): NO change.** Production
  hv122Draw measurements, build 190 vs 193 at the height-table
  height (32): standing figure width identical (45 px), bottom
  anchor identical (+2 vs footY in both — planted, not floating
  or sunk); figure height 38 → 25 px, which is the new art's
  longer, lower body inside its canvas, not a mis-sit. Down pose:
  width 64 → 68, bottom +2 in both. In-world at High Ledge the
  new sprite reads as a long black cat on its ground line where
  the old art read as a stocky blob. HV122_HEIGHT (32),
  HV159_DOWN_SCALE (wampus_cat 1.5) and the rim-light flag
  carry over untouched.
- **Wiring note (process):** the first wiring pass appended the
  embed keys to a look-alike `DATA` object belonging to the
  module that precedes the embed IIFE (its tail shares the
  `,IMG={};for(const k in DATA)` shape). Caught by the static
  audit (embed census unchanged), removed byte-exact, and
  re-appended at the true EMBED_ART_178 DATA end (anchor:
  `"};for(const k in DATA){const u=DATA[k]`). Final audit clean.
- **Bookkeeping:** `HV_BUILD_162` "190"→"193"; sw cache
  `hv-final4-193`; hv.js `?v=ca19abbd88` (SHA-1 first-10) in
  index.html + sw.js. hv.js 8,648,545 → 8,973,655 bytes.
  `node --check` clean on hv.js / art-inline.js / sw.js.
  NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay, tuning, or world changes.
- **Tests:** `~/workspace/hollow-veil-193-test/TEST-REPORT.md` —
  all PASS, zero page errors: build string (title + pause),
  embed census 125, runtime byte-identity 4/4 across ART/HV122 +
  EMBED + ART_INLINE, runtime meta exact for all 4 keys,
  in-world High Ledge render + production draw measurements,
  monster + haint cards via showArtCard, decisive embed proof
  (all wampus tree paths + art-inline.js 404-blocked: zero
  network requests for the 4 keys, sprites load + draw, both
  cards render), regressions (Lara spot matrix, green-robe Ila
  pixel-exact, Cole strip, Howler Den + boss card, Widow's Bluff
  mark read, toned-glow after-state in the 187 regime).


## Build 195 (Gandalf, Dec 21, 2026) — Batch 4: The Spook Light (4 pcs), LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Spook Light passes — wire it
into the stack"). Local commit only, per Nick's hold ruling; live
remains build 181 until the Working Copy window. Sibling line off
build 190 (191 Snawfus / 192 Gowrow / 193 Wampus / 194 Snawfus thumb
are parallel siblings; consolidation sequences them).

- **Pieces (4):** `spr122_promenade_light` (288×360, 55,630 B),
  `spr122_promenade_light_down` (107×35, 1,324 B),
  `monster_promenade_light_121` (576×768, 161,282 B),
  `haint_promenade_light` (384×480, 41,262 B). Total 259,498 B.
  Staged batch: `~/workspace/hollow-veil-art-rework/creatures/batch04-spooklight/`
  (MANIFEST carries the plate/lore checks: a sphere of light with no
  visible source, no lantern, no hand beneath it — the outgoing
  haint card's lantern was NOT carried over; warm gold per the plate
  study + the game's own tint/glow, not the plate card's green-white
  grade).
- **Channels:** tree files replaced under their own names (no `-2`
  twins exist for this creature). Sprites installed AS-IS — their
  alpha is luminance-derived (a glow, never solid) and was not
  re-keyed or thresholded. `art-inline.js` payloads replaced for
  the 4 keys (582 keys, unchanged count). `HV2.EMBED_ART_178`
  extended 121 → 125 keys with all 4 (kill switch intact). Static
  audit vs build 190: inline changed = exactly the 4 keys; embed
  added = exactly the 4 keys, none modified; all 4 payloads
  byte-identical to the staged batch files in every channel.
  Masked whole-file diff of hv.js shows only the intended regions
  (build string, 2 card ART_METAs, 2 sprite base METAs, embed
  append), each changed line reconstructible from the intended
  substitutions alone.
- **Meta exact:** `ART_META.haint_promenade_light` bytes
  24,858 → 41,262; `HV121_ART_META.monster_promenade_light_121`
  bytes 107,076 → 161,282; `HV122_SPRITE_META.spr122_promenade_light`
  bytes 29,550 → 55,630 and `spr122_promenade_light_down` bytes
  1,576 → 1,324 (w/h already matched the batch canvases). No
  hv160-style runtime overrides exist for this creature.
- **Tuning re-check (manifest flag): NO change.** Production
  hv122Draw at the unchanged height-table height
  (HV122_HEIGHT.promenade_light = 30, FLOAT = 1): standing glow
  bottom −3 → −9 vs footY — a hover offset in both builds (the
  creature flies; FLOAT unchanged), the delta being the new art's
  centred orb + margin inside the identical 288×360 canvas, not a
  mis-sit; the perceptible core sits at the same hover height in
  the draw sheets (draw-sheet-190.png vs draw-sheet-195.png).
  Down pose: bottom +2 vs footY in both builds (planted), figure a
  low wide mound in both; alpha mass 42,255 → 13,687 — the new
  fallen light is a dying ember pool, never a solid object, where
  the outgoing art read as a dark coal rock.
- **Wiring note (process):** the build-193 script's embed anchor
  (`"},IMG={};for(const k in DATA)`) belongs to the MARK_DECALS_177
  look-alike DATA in THIS branch too — the true EMBED_ART_178
  terminator is `"};for(const k in DATA){const u=DATA[k]`, used
  here. Audit confirmed the append landed at the true end (census
  121 → 125, new keys last, in sprite/down/monster/haint order).
- **Bookkeeping:** `HV_BUILD_162` "190"→"195"; sw cache
  `hv-final4-195`; hv.js `?v=3dcdb5d2c7` (SHA-1 first-10) in
  index.html + sw.js. hv.js 8,648,545 → 8,994,762 bytes.
  `node --check` clean on hv.js / art-inline.js / sw.js.
  NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay, tuning, or world changes.
- **Tests:** `~/workspace/hollow-veil-195-test/TEST-REPORT.md` —
  all PASS, zero page errors: build string (title + pause),
  embed census 125, runtime byte-identity 4/4 across ART/HV122 +
  EMBED + ART_INLINE, runtime meta exact for all 4 keys,
  Devil's Promenade day (no spawn, as designed) + night (entity
  spawns at its tile, alive), `promenade_light_watched` flow via
  the real interact path at the mark spot (seen + watched set),
  down pose as the fallen ember pool via the production draw,
  monster + haint cards via showArtCard, decisive embed proof
  (all promenade tree paths + art-inline.js 404-blocked: zero
  network requests for the 4 keys, sprites load + draw with
  unblocked numbers, both cards render), regressions (Lara spot
  matrix, green-robe Ila pixel-exact, Cole strip, Howler Den +
  boss card, Widow's Bluff mark read, toned-glow after-state in
  the 187 regime).


## Build 196 (Gandalf, Dec 21, 2026) — Batch 5: The Crossroads Fiddler (Plate VI) wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Fiddler passes — wire it into
the stack"). Local commit only, per Nick's hold ruling; live remains
build 181 until the Working Copy window. Sibling of builds 191–195
off build 190 — consolidation sequences them.

- **Pieces (4):** `spr122_crossroads_fiddler` (208×360, 25,862 B),
  `spr122_crossroads_fiddler_down` (363×292, 40,520 B),
  `boss_crossroads_fiddler` (768×1024, 315,344 B),
  `boss_crossroads_fiddler_108` (1024×1024, 410,396 B). The new art
  carries the game's locked design: top hat (the plate card's hat is
  deep-shadowed and ambiguous; the approved portrait, the outgoing
  card, and the figure def all fix the top hat), amber eyes under
  the brim (the sanctioned exception), gaunt frock coat, fiddle
  under the chin at a true playing angle. The boss card restages
  the plate card's composition (signpost, crescent moon, split-rail
  fences, one far lantern) full-bleed in the build-178 format; the
  _108 keeps the full-moon halo and ember-lit ruts.
- **Channels:** tree files replaced under their own names (this
  boss card's tree file already carries its own name — no `-2`
  drift); `art-inline.js` payloads replaced for the 4 keys (582
  keys, only these 4 changed vs build 190); `HV2.EMBED_ART_178`
  DATA extended 121 → 125 keys with the 4 keys appended (kill
  switch intact). All three channels carry the exact staged master
  bytes — verified byte-identical by extraction; no other
  inline/embed payload changed vs build 190. META updated:
  ART_META.boss_crossroads_fiddler bytes 213,664 → 315,344;
  HV108_ART_META.boss_crossroads_fiddler_108 bytes 268,576 →
  410,396; HV122_SPRITE_META spr122_crossroads_fiddler bytes
  13,954 → 25,862 and spr122_crossroads_fiddler_down bytes
  11,470 → 40,520 (w/h/flipped/kind unchanged — same canvases).
- **Tuning re-check (batch manifest flag): NO change.** Measured
  through the production `hv122Draw` path at the unchanged HEIGHT
  crossroads_fiddler:58, old (190) vs new (196): standing figure
  41×65 → 35×65 game px, down figure 65×54 → 65×53, and the
  figure's bottom lands at footY+3 in BOTH builds and both poses —
  feet planted exactly as before, nothing clipped. The standing
  width delta is the leaner figure inside the same canvas (the
  approved pose family), not a mis-sit. The figure def (scale
  1.22, gold glow rgba(232,197,71,0.55)) is untouched; RIM_LIGHT
  crossroads_fiddler:1 already set; FLOAT has no fiddler entry
  (grounded) — none apply.
- **Down-pose components:** the staged file was installed as-is,
  NOT re-keyed. All four objects (body, hat, fiddle, bow) are
  present in the installed file: at alpha>128 the fiddle (3,166 px)
  and the bow (664 px) are fully detached components, while the
  hat lies against the head/hair and so shares one component with
  the body (36,727 px) — the batch's own composition, carried
  byte-identical.
- Bookkeeping: `HV_BUILD_162` "190"→"196"; sw.js cache
  `hv-final4-196`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  ba9ff52c3d) in index.html + sw.js. hv.js 8,648,545 → 9,704,934
  bytes. NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay or world changes.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-196-test/`): title + pause show
  "Build 196" and `window.HV_BUILD_162 === "196"`; runtime
  byte-identity 4/4 across ART/embed/ART_INLINE with exact decoded
  dims and META; embed census 125; Fiddler renders in-world at The
  Crossroads at night (spawned via the game's own `HV2.spawnEnemy`,
  rim-lit with the gold glow, at hero scale); boss card and _108
  open via `Game.showArtCard` with the new art; decisive embed
  proof — all 4 tree paths 404-armed, zero requests even attempted
  (embed resolves at parse), ART === EMBED data URIs and the boss
  still spawns/renders with the tree dead; regressions — Lara spot
  matrix (B walk2/walk4 opaque 40,513 = 40,513, as builds
  189/190/192), green-robe Ila pixel-exact (opaque 23,521), Cole
  strip 435×194, Den entry + canon Howler boss card (1024×1024,
  fully opaque), Widow's Bluff mark read via the real interact
  path (count 0→1) with the build-187 toned glow (after-state
  mean 66.8, 0% hot); zero page errors in every run. NOT REACHED:
  the down pose through the genuine kill path — same limitation
  as build 192 (a scripted hp=0 write does not trigger the game's
  death processing), so the corpse is proven through the
  production hv122Draw entry instead (loaded, planted at
  footY+3, figure 65×53, all four components present per above).


## Build 197 (Gandalf, Dec 21, 2026) — Batch 6: Hoop Snake (4 pcs), LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Hoop Snake passes — wire it
into the stack"). Local commit only, per Nick's hold ruling; live
remains build 181 until the Working Copy window. Sibling line off
build 190 (191 Snawfus / 192 Gowrow / 193 Wampus / 194 thumb /
195 Spook Light / 196 Fiddler are parallel siblings; consolidation
sequences them).

- **Pieces (4):** `spr122_hoop_snake` (333×360, 35,970 B),
  `spr122_hoop_snake_down` (358×147, 13,426 B),
  `monster_hoop_snake_121` (576×768, 167,574 B),
  `haint_hoop_snake` (384×480, 26,424 B). Total 243,394 B.
  Staged batch: `~/workspace/hollow-veil-art-rework/creatures/batch06-hoopsnake/`
  (MANIFEST carries the anatomy law checks: closed ring, skull
  biting the stinger tail, NO HORNS / NO TUSKS / NO LIMBS on all
  four pieces — the outgoing art's pale jaw crescent, the Etsy
  error's shape, is gone; eye follows the plate's dark amber,
  not the outgoing sprite's red).
- **Channels:** tree files replaced under their own names (this
  batch has no `-2` twins — manifest confirms no -2 drift).
  `art-inline.js` payloads replaced for the 4 keys (588 keys,
  unchanged count). `HV2.EMBED_ART_178` extended 121 → 125 keys
  with all 4 (kill switch intact; appended at the true
  EMBED_ART_178 terminator, unique anchor). Static audit is a
  byte-exact reconstruction: build 190 + only these substitutions
  reproduces hv.js / art-inline.js / index.html / sw.js exactly.
- **Meta exact:** `ART_META.haint_hoop_snake` bytes
  19,496 → 26,424; `HV121_ART_META.monster_hoop_snake_121` bytes
  120,436 → 167,574; `HV122_SPRITE_META.spr122_hoop_snake` bytes
  31,390 → 35,970 and `spr122_hoop_snake_down` bytes
  12,822 → 13,426 (w/h already matched the batch canvases).
  No hv160-style runtime overrides exist for this creature.
- **Facing check (manifest flag — new head upper LEFT, outgoing
  upper RIGHT): NO flip change, and the new art is the correct
  one.** The renderer decides flip in `hv122CreatureHook` as
  `flip = facing > 0` — base art is the facing-LEFT pose, mirrored
  for rightward travel; the sprite meta's `flipped` field is not
  read by the draw path. Production `hv122Draw` captures at large
  height (evidence `facing-left-197.png` / `facing-right-197.png`):
  facing-left pose shows the head at the upper left, tongue out to
  the left — head LEADING; facing-right pose mirrors it, head
  leading right. The outgoing art under the same renderer
  (`facing-left-190.png`) puts the head at the upper right in the
  left-travel pose — the old sprite rolled head-trailing in both
  directions; the new one rolls head-first in both. In-world the
  natural Post Oak Ridge spawn turned from facing 1 to facing -1
  toward the hero on its left, as expected.
- **Tuning re-check: NO change.** Production hv122Draw at the
  height-table height (38), build 190 vs 197: standing figure
  39×42 → 39×41 game px, bottom anchor footY+2 in both — planted
  exactly as before. Down pose: width 42 in both, bottom +2 in
  both; figure height 20 → 12 px is the new art's flatter
  unrolled corpse lying on the ground line, not a mis-sit.
  HV122_HEIGHT (hoop_snake 38) carries over untouched.
- **Bookkeeping:** `HV_BUILD_162` "190"→"197"; sw cache
  `hv-final4-197`; hv.js `?v=2b006d63fa` (SHA-1 first-10) in
  index.html + sw.js. hv.js 8,648,545 → 8,973,266 bytes.
  `node --check` clean on hv.js / art-inline.js / sw.js.
  NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay, tuning, or world changes.
- **Tests:** `~/workspace/hollow-veil-197-test/TEST-REPORT.md` —
  all PASS, zero page errors in every run: build string (title +
  pause + `window.HV_BUILD_162`), embed census 125, runtime
  byte-identity 4/4 across ART + EMBED + ART_INLINE, runtime meta
  exact for all 4 keys, in-world Post Oak Ridge render + the
  facing evidence above, down pose via the production draw path,
  monster + haint cards via showArtCard, decisive embed proof
  (all 4 tree paths + art-inline.js 404-armed: zero network
  requests even attempted for the 4 keys, ART === EMBED data
  URIs, `hv122Loaded` true and the hoop rendered in-world under
  blockade), regressions (Lara spot matrix B walk2/walk4 opaque
  40,513 = 40,513, green-robe Ila pixel-exact 23,521, Cole strip
  435×194, Howler Den entry + boss card 1024×1024 fully opaque,
  Widow's Bluff mark read via the real interact path 0→1, toned
  glow after-state mean 66.1 / 0% hot — the 187 regime).
  NOT REACHED (one scoped item): the down pose through the
  genuine kill path and a live mid-charge roll capture — a
  scripted hp=0 write doesn't trigger death processing (same
  limit as builds 192/196), and the held spawn turned to face
  the hero but did not translate inside the 1.1 s sample window;
  the corpse and the roll facing are proven through the
  production draw path instead.


## Build 198 (Gandalf, Dec 21, 2026) — Batch 7: Whitey of the River (Plate IX, White River Monster) wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Whitey passes — wire him
into the stack"), after confirming the same day that Whitey IS the
White River Monster, drawn from Plate IX. Local commit only, per
Nick's hold ruling; live remains build 181 until the Working Copy
window. Sibling of builds 191–197 off build 190 — consolidation
sequences them.

- **Pieces (4):** `spr122_whitey` (708×360, 64,448 B),
  `spr122_whitey_down` (721×337, 67,648 B), `boss_whitey`
  (768×1024, 305,434 B), `boss_whitey_108` (1024×1024, 417,634 B).
  The plate's true fish: one tall forehead horn, fanged jaws, a row
  of chin barbels, full fin set, forked tail, moon-white flesh. The
  outgoing art's inventions (crown of horns, back-spikes, plating,
  rhino-bodied sprite) are gone. The boss card restages the plate
  card's composition (stone arch bridge, full moon, wooded hills)
  with the fish breaching at full presence; the _108 keeps the
  outgoing composition (moon, willows, far empty boat) with the
  true fish in it. Sprites installed as-is — NOT re-keyed (the
  sprite's water patch is part of the composition).
- **Channels:** tree files replaced — the card under its tree name
  `art/boss_whitey-2.webp` (HV2.ART.boss_whitey points there) AND
  the inline/embed key `boss_whitey` both regenerated from the
  staged master, per standing rule 4, so tree and inline agree;
  `art-inline.js` payloads replaced for the 4 keys (582 keys, only
  these 4 changed vs build 190); `HV2.EMBED_ART_178` DATA extended
  121 → 125 keys with the 4 keys appended (kill switch intact).
  All three channels carry the exact staged master bytes —
  verified byte-identical by extraction; no other inline/embed
  payload changed vs build 190. META updated:
  ART_META.boss_whitey bytes 271,270 → 305,434;
  HV108_ART_META.boss_whitey_108 bytes 254,078 → 417,634;
  HV122_SPRITE_META spr122_whitey bytes 46,400 → 64,448 and
  spr122_whitey_down bytes 43,842 → 67,648 (w/h/flipped/kind
  unchanged — same canvases; the down meta's legacy draft `src`
  left as-is). The stale core-literal entry
  boss_whitey:{w:720,h:720,bytes:156044} was left alone, per the
  build-192 precedent (the per-key ART_META assignment overrides
  it).
- **Tuning re-check (batch manifest flag): NO change.** Measured
  through the production `hv122Draw` path at the unchanged HEIGHT
  whitey:44, build 190 (old art) vs build 198 (new art): standing
  figure 93×50 → 62×50 game px, down figure 94×48 → 64×48, and
  the figure's bottom lands at footY+2 in BOTH builds and both
  poses — the waterline sit is identical, nothing clipped
  (topGap 713/715 in both). The width delta is the approved
  redesign (sleek plate fish in place of the bulky rhino-bodied
  sprite) inside the same 708×360 canvas, not a mis-sit; the new
  fish's mass rides at the surface with its water patch below,
  exactly as staged. FLOAT whitey:1 and RIM_LIGHT whitey:1 were
  already set; BODY_R whitey:14 and the enemy def (tint #8A97A3,
  glow #7EC8C0, surge special) are untouched.
- **Text: NONE changed.** The boss line still reads "spined and
  plated" — those words describe the old art, and any wording fix
  is Nick's call, flagged in the batch manifest and left untouched
  here.
- Bookkeeping: `HV_BUILD_162` "190"→"198"; sw.js cache
  `hv-final4-198`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  4ef30d7240) in index.html + sw.js. hv.js 8,648,545 → 9,788,946
  bytes. NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay or world changes.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-198-test/`): title + pause show
  "Build 198" and `window.HV_BUILD_162 === "198"`; runtime
  byte-identity 4/4 across ART/embed/ART_INLINE (decoded payloads
  compared against the tree files in Node) with exact decoded
  dims and META; embed census 125; Whitey renders in-world in
  the Underground River (spawned via the game's own
  `HV2.spawnEnemy`, hp 220, boss, rim-lit with the teal glow);
  boss card and _108 open via `Game.showArtCard` with the new
  art; decisive embed proof — all 4 tree paths 404-armed, zero
  requests even attempted (embed resolves at parse), ART ===
  EMBED data URIs, and Whitey still spawns/renders in the river
  with the tree dead; regressions — Lara spot matrix (B
  walk2/walk4 opaque 40,513 = 40,513, as builds 189/190/192/196),
  green-robe Ila pixel-exact (opaque 23,521), Cole strip
  435×194, Den entry + canon Howler boss card (1024×1024,
  fully opaque), Widow's Bluff mark read via the real interact
  path (count 0→1) with the build-187 toned glow (after-state
  mean 60.4, 0% hot); zero page errors in every run. NOT
  REACHED: the down pose through the genuine kill path — same
  limitation as builds 192/196 (a scripted hp=0 write does not
  trigger the game's death processing), so the corpse is proven
  through the production hv122Draw entry instead (loaded,
  planted at footY+2, figure 64×48).


## Build 199 (Gandalf, Dec 21, 2026) — Batch 8 (PLATE version): Momo, the Bottoms Walker wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Plate Momo passes — wire
him into the stack"), after ruling the same evening that the Momo
art follows the PLATE ("Based off the Momo Plate"), superseding
the first Batch 8 set, which had followed the game's text and
drawn a pumpkin-headed figure. That pumpkin set
(`creatures/batch08-momo/`) stays staged, unwired, as an
alternate. Local commit only, per Nick's hold ruling; live
remains build 181 until the Working Copy window. Sibling of
builds 191–198 off build 190 — consolidation sequences them.

- **Pieces (4):** `spr122_momo` (246×360, 36,070 B),
  `spr122_momo_down` (391×164, 25,724 B), `boss_momo`
  (768×1024, 288,868 B), `boss_momo_108` (1024×1024,
  329,646 B) — from `creatures/batch08-momo-plate/`. The plate's
  classic folklore Momo: a huge squat man-shaped haystack of
  long black hair head to foot, face completely hidden behind
  the hair veil with exactly two glowing orange eyes showing
  through it, huge clawed hands, three toes per foot. No
  pumpkin anywhere. The boss card restages the plate's own
  composition (figure standing in swamp water, great hand
  resting on a cypress knee, willows, mist, amber moon)
  full-bleed in the build-178 format; the down pose's eyes are
  dark and unlit, as a slain thing's should be. Sprites
  installed as-is — NOT re-keyed.
- **Channels:** tree files replaced under their own names —
  this batch has NO `-2` drift (`HV2.ART.boss_momo` points at
  `art/boss_momo.webp` directly); `art-inline.js` payloads
  replaced for the 4 keys (582 keys, only these 4 changed vs
  build 190); `HV2.EMBED_ART_178` DATA extended 121 → 125 keys
  with the 4 keys appended (kill switch intact). All three
  channels carry the exact staged master bytes — verified
  byte-identical by extraction, and the static audit is a
  byte-exact reconstruction: build 199 minus the intended
  substitutions reproduces build 190's hv.js exactly. META
  updated: ART_META.boss_momo bytes 235,758 → 288,868;
  HV108_ART_META.boss_momo_108 bytes 291,216 → 329,646;
  HV122_SPRITE_META spr122_momo bytes 21,358 → 36,070 and
  spr122_momo_down bytes 9,832 → 25,724 (w/h/flipped/kind
  unchanged — same canvases; the down meta's legacy draft
  `src` left as-is). `item_momo_stone` untouched.
- **Tuning re-check (batch manifest flag): NO change.** Measured
  through the production `hv122Draw` path at the unchanged
  HEIGHT momo:74, build 190 (old art) vs build 199 (new art):
  standing figure 58×83 → 48×84 game px with the bottom at
  footY+5 in BOTH builds (topGap 683 → 682 — nothing clipped);
  down figure 87×41 → 87×38, bottom at footY+3 in both. The
  sit, height, and ground line are identical; the width delta
  is the approved redesign (the stooped engraved haystack is
  narrower in the same 246×360 canvas than the outgoing
  vector figure), not a mis-sit. RIM_LIGHT momo:1 was already
  set; the enemy def (hp 160, tint #4A3728, surge/stomp
  specials) is untouched.
- **Text: NONE changed.** The game's "pumpkin-headed" wording
  (BESTIARY_LORE, enemy desc, boss card line) no longer matches
  the art — any wording fix is Nick's call, flagged in the
  batch manifest and left untouched here.
- Bookkeeping: `HV_BUILD_162` "190"→"199"; sw.js cache
  `hv-final4-199`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  2771b60f5d) in index.html + sw.js. hv.js 8,648,545 →
  9,555,795 bytes. NOT pushed — local commit only, per Nick's
  hold ruling. No gameplay or world changes.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-199-test/`): title + pause show
  "Build 199" and `window.HV_BUILD_162 === "199"`; runtime
  byte-identity 4/4 across ART/embed/ART_INLINE (decoded
  payloads compared against the tree files in Node) with exact
  decoded dims and META; embed census 125; Momo renders
  in-world in the river bottoms (`wisp_bottoms`, spawned via
  the game's own `HV2.spawnEnemy`, hp 160, boss, alive) at the
  same anchor/scale as build 190; entering the bottoms fires
  the boss intro card organically with the new _108; boss card
  and _108 open via `Game.showArtCard` with the new art; down
  pose renders via the production `hv122Draw` entry (loaded,
  planted at footY+3, figure 87×38); decisive embed proof —
  all 4 tree paths 404-armed, zero requests even attempted
  (embed resolves at parse), ART === EMBED data URIs, and
  Momo still spawns in the bottoms with the tree dead (the
  _108 intro card renders from the embed channel under
  blockade); regressions — Lara spot matrix (B walk2/walk4
  opaque 40,513 = 40,513, as builds 189/190/192/196/198),
  green-robe Ila pixel-exact (opaque 23,521), Cole strip
  435×194, Den entry + canon Howler boss card (1024×1024,
  fully opaque), Widow's Bluff mark read via the real interact
  path (count 0→1) with the build-187 toned glow (after-state
  mean 59.4, 0% hot); zero page errors in every run. NOT
  REACHED (one scoped item): the two orange eyes as distinct
  points in the at-scale sprite render — they are present in
  the art (two amber pixel clusters at native resolution,
  plainly visible in the batch's 3× head zoom and in both
  boss cards in-game), but the eyes are ~3 source px of dim
  amber and downscale-blend into the black hair at the
  production draw size (48×84 game px): targeted sampling at
  the exact eye locations on the hv122Draw canvas returns
  plain dark-hair values, indistinguishable from a hair
  reference point. The old vector sprite's larger, brighter
  eyes did read at scale (visible in the build-190 A/B shot).
  This is a property of the approved plate art, not a wiring
  defect — all channels are byte-identical and the draw path
  is the production one — and no tuning value can change it
  without changing the approved scale, so it is recorded here
  for Nick rather than adjusted. Also NOT REACHED, as in
  builds 192/196/198: the down pose through the genuine kill
  path (a scripted hp=0 write does not trigger the game's
  death processing); the corpse is proven through hv122Draw
  instead.


## Build 203 (Gandalf, Dec 21, 2026) — Momo sprite eyes brightened to read at game scale, LOCAL ONLY (not pushed)

Nick's decision, Dec 21, 2026, on build 199's NOT REACHED eye
note: "Brighten the sprite's eyes a touch so they read in-world."
Child of build 199 (the plate-Momo build) — consolidation
sequences it with the 200–202 siblings. Local commit only, per
Nick's hold ruling; live remains build 181.

- **Change (one sprite, nothing else):** `spr122_momo` — the two
  amber eye clusters (native centres ~(158,56) and ~(173,58) in
  the 246×360 sprite) brightened by a deterministic pixel
  touch-up ONLY: no generative pass, no re-keying. Core cluster
  pixels (24) received an HSV gain (value ×1.7, saturation ×1.8,
  hue kept); the 1-px ring around each cluster (40 px) a gentler
  gain (×1.35 / ×1.4) as a soft halo. Alpha untouched everywhere.
  Decoded diff vs the pre-brighten master: **64 changed pixels**,
  extent x 155–175, y 53–61 — the two eye neighbourhoods and
  nothing else, verified again after saving. Re-encoded lossless
  WebP (`exact=True`) so the decoded pixels are exactly the
  transform: 36,070 → **87,616 B** (lossless costs more than the
  original lossy encode on this engraved texture). The
  pre-brighten master is preserved at
  `creatures/batch08-momo-plate/raw/spr122_momo_prebrighten.webp`;
  the batch MANIFEST carries the addendum. Script + evidence:
  `~/workspace/hollow-veil-203-test/brighten_eyes.py`.
- **Channels:** ONLY the `spr122_momo` payload replaced — tree
  file, `art-inline.js`, and the `HV2.EMBED_ART_178` DATA entry
  (in place; census unchanged at 125) — all byte-identical to the
  brightened staged master. `HV122_SPRITE_META` spr122_momo bytes
  36,070 → 87,616 (w/h/flipped/kind unchanged). Static audit:
  build 199 + only these substitutions reconstructs all five
  touched files (hv.js, art-inline.js, index.html, sw.js,
  art/spr122_momo.webp) **byte-exactly**. No other key, text, or
  tuning value changed; the down pose (whose eyes are dark and
  unlit, as a slain thing's should be) is untouched.
- Bookkeeping: `HV_BUILD_162` "199"→"203"; sw.js cache
  `hv-final4-203`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  e608601333) in index.html + sw.js. hv.js 9,555,795 →
  9,624,523 bytes. NOT pushed — local commit only.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-203-test/`): title + pause show
  "Build 203" and `window.HV_BUILD_162 === "203"`; runtime
  byte-identity 4/4 across ART/embed/ART_INLINE for the Momo
  keys with exact dims and META (sprite meta 87,616 confirmed at
  runtime); Momo spawns in the river bottoms via the game's own
  `HV2.spawnEnemy` (hp 160, boss, alive) with the sit identical
  to build 199 (standing 48×84, bottom at footY+5; down 87×38,
  footY+3); boss card and _108 open via `Game.showArtCard` with
  the plate art; regressions — Lara spot matrix (B walk2/walk4
  opaque 40,513 = 40,513, as builds 189–199), green-robe Ila
  pixel-exact (opaque 23,521), Cole strip 435×194, Den entry +
  canon Howler boss card (1024×1024, fully opaque), Widow's
  Bluff mark read via the real interact path (count 0→1) with
  the build-187 toned glow (after-state mean 60.6, ~0% hot);
  zero page errors in every run.
- **The eye test, stated precisely (both samplings):** with the
  build-199 method's exact fractions — (0.68, 0.156) /
  (0.756, 0.162) of the drawn alpha bbox, hair reference
  (0.5, 0.16) — the sampled centres are UNCHANGED: (13,9,6) /
  (7,6,4) vs hair (9,10,6), because those fractions, derived
  from the source alpha bbox (full 360-px height, faint edge
  alpha included), land ~3 canvas px above the eye centres in
  the drawn bbox, whose top is set by the rim-canvas outline
  rather than the image top — the point samples hair in both
  builds (one halo-edge pixel in its 3×3 did move: max R−B
  8 → 15). At the geometrically true eye positions in the same
  production `hv122Draw`, the warmest eye pixel goes
  **(26,15,9), R−B 17 → (40,16,4), R−B 36**, the right-eye
  centre (19,12,8) → (27,13,6), against the unchanged hair
  reference (9,10,6), R−B 3: the eyes now read as a distinct
  amber glint in the hair veil (before/after head crops in the
  evidence folder show the glint present in 203, absent in
  199). The world script's strict orange scan (r>140, tuned
  for the old vector art) still counts 0 — the glint is
  deliberately dim, two points in the hair, not headlights.


## Build 200 (Gandalf, Dec 21, 2026) — Batch 9: Jonas Peck wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Jonas Peck passes — wire him
into the stack"). Local commit only, per Nick's hold ruling; live
remains build 181 until the Working Copy window. Sibling of builds
191–199 off build 190 — consolidation sequences them.

- **Pieces (5):** `spr122_jonas_peck` (152×360, 19,876 B),
  `spr122_jonas_peck_down` (355×213, 28,508 B), `boss_jonas_peck`
  (768×1024, 256,460 B), `boss_jonas_peck_108` (1024×1024,
  364,590 B), `portrait_jonas_peck` (384×480, 48,270 B). The
  plate's man, the same across all five: black cloth hood-mask with
  two upright black horns, a vertical stitched seam down the face,
  stitched oval eye-holes with glowing orange eyes, brown duster,
  neckerchief, the hangman's rope coil over one shoulder, revolver
  with wooden grip, and the carbine worn bright where a thumb
  worried the brass (in the portrait his thumb rests on it). The
  outgoing art's curved red horns and plain mouth-hole mask are
  corrected to the plate. Sprites installed as-is — NOT re-keyed
  (the down pose's carbine lies apart at his feet as its own object
  on the shared leaf-litter patch, by design).
- **Channels:** tree files replaced — the portrait under its tree
  name `art/portrait_jonas_peck-2.webp` (HV2.ART.portrait_jonas_peck
  points there) AND the inline/embed key `portrait_jonas_peck` both
  regenerated from the staged master, per standing rule 4;
  `art-inline.js` payloads replaced for the 5 keys (582 keys, only
  these 5 changed vs build 190); `HV2.EMBED_ART_178` DATA — the 4
  creature keys appended at the terminator and the portrait payload
  REPLACED IN PLACE (the key was already embedded in build 185),
  census 121 → 125, kill switch intact. All three channels carry
  the exact staged master bytes — verified byte-identical by
  extraction; no other inline/embed payload changed vs build 190.
  META updated: ART_META.boss_jonas_peck bytes 221,424 → 256,460;
  HV108_ART_META.boss_jonas_peck_108 bytes 158,474 → 364,590;
  ART_META.portrait_jonas_peck bytes 59,714 → 48,270 (the per-key
  assignment's w/h were already the tree file's 384×480);
  HV122_SPRITE_META spr122_jonas_peck bytes 13,068 → 19,876 and
  spr122_jonas_peck_down bytes 8,584 → 28,508 (w/h/flipped/kind
  unchanged — same canvases; the down meta's legacy draft `src`
  left as-is). The stale core-literal entry
  portrait_jonas_peck:{w:384,h:384,bytes:59714} was left alone,
  per the build-192/198 precedent (the per-key ART_META assignment
  overrides it).
- **Tuning re-check (batch manifest flag): NO change.** Measured
  through the production `hv122Draw` path at the unchanged HEIGHT
  jonas_peck:56, build 190 (old art) vs build 200 (new art):
  standing figure 31×63 → 27×63 game px with the figure's bottom
  at footY+3 and topGap 701 in BOTH builds; down figure 62×40 →
  58×40, bottom at footY+2 and topGap 723 in both. The width
  deltas are the leaner fully-engraved figure inside the same
  canvases, not a mis-sit; RIM_LIGHT jonas_peck:1 was already set
  and the figure def (scale 1.22, hornhood) is untouched.
- **Text: NONE changed.**
- Bookkeeping: `HV_BUILD_162` "190"→"200"; sw.js cache
  `hv-final4-200`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  4c53564fcf) in index.html + sw.js. hv.js 8,648,545 → 9,526,059
  bytes. NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay or world changes.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-200-test/`): title + pause show
  "Build 200" and `window.HV_BUILD_162 === "200"`; embed census
  125; runtime byte-identity 5/5 across ART/embed/ART_INLINE with
  exact decoded dims and META; Peck renders in-world at Bald Knob
  (spawned via the game's own `HV2.spawnEnemy`, hp 320, boss,
  rim-lit beside the hero); boss card and _108 open via
  `Game.showArtCard` with the new art; the dialogue portrait
  displays in a real dialogue with the NPC Peck at Bald Knob
  (natural 384×480, his opening line typed out); decisive embed
  proof — all 5 tree paths 404-armed, zero requests even attempted
  (embed resolves at parse), ART === EMBED data URIs, and both
  sprites still load and draw under blockade with measurements
  identical to the unblocked run (stand 27×63 @ footY+3, down
  58×40 @ footY+2), Peck still spawning in the knob; regressions
  identical to builds 190/198 — Lara spot matrix (B walk2/walk4
  opaque 40,513 = 40,513), green-robe Ila pixel-exact (opaque
  23,521), Cole strip 435×194, Den entry + canon Howler boss card
  (1024×1024, fully opaque), Widow's Bluff mark read via the real
  interact path (count 0→1) with the build-187 toned glow
  (after-state mean 58.8, 0% hot); zero page errors in every run.
  NOT REACHED: the down pose through the genuine kill path — same
  limitation as builds 192/196/198 (a scripted hp=0 write does not
  trigger the game's death processing), so the corpse is proven
  through the production hv122Draw entry instead (loaded, planted
  at footY+2, figure 58×40; the carbine reads as a distinct object
  lying apart at his feet — alpha-connectivity runs only through
  the shared leaf-litter ground patch, which is part of the staged
  composition).


## Build 201 (Gandalf, Dec 21, 2026) — Batch 10: The Bolin Shade (Haints plate) wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Bolin Shade passes — wire
him into the stack"). Local commit only, per Nick's hold ruling;
live remains build 181 until the Working Copy window. Sibling of
builds 191–200 off build 190 — consolidation sequences them.

- **Pieces (4):** `spr122_bolin_shade` (249×360, 25,094 B),
  `spr122_bolin_shade_down` (355×198, 17,786 B), `boss_bolin_shade`
  (768×1024, 280,532 B), `boss_bolin_shade_108` (1024×1024,
  420,828 B). The plate's solution to the headless silhouette: the
  neck ends at the open collar of the buttoned frock coat and one
  slender tongue of pale blue-white spectral flame rises from it —
  no head, no carried head, no face in the flame, in any piece;
  in the down pose the flame is extinguished (empty collar, a thin
  dying smoke thread). Pale grey-white horse, curved cavalry saber,
  reins in the left hand, cape clasped at the throat. The outgoing
  art's deviations (black horse, raised carbine, white smoke-blob
  head-substitute, tan sprite horse) are gone. Sprites installed
  as-is — NOT re-keyed (the down pose's saber is a separate
  component by design; the sprite's flame/smoke alpha is
  deliberate).
- **Channels:** tree files replaced under their own names (no `-2`
  drift on this batch); `art-inline.js` payloads replaced for the
  4 keys (582 keys, only these 4 changed vs build 190);
  `HV2.EMBED_ART_178` DATA extended 121 → 125 keys with the 4 keys
  appended at the true terminator (kill switch intact). All three
  channels carry the exact staged master bytes — verified
  byte-identical by extraction; no other inline/embed payload
  changed vs build 190. META updated: ART_META.boss_bolin_shade
  bytes 238,326 → 280,532; HV108_ART_META.boss_bolin_shade_108
  bytes 281,528 → 420,828; HV122_SPRITE_META spr122_bolin_shade
  bytes 20,486 → 25,094 and spr122_bolin_shade_down bytes
  10,844 → 17,786 (w/h/flipped/kind unchanged — same canvases; the
  down meta's legacy draft `src` left as-is, per the build-198
  precedent).
- **Tuning re-check (batch manifest flag): NO change.** Measured
  through the production `hv122Draw` path at the unchanged HEIGHT
  bolin_shade:70 (def scale 1.25 / tall 1.08 untouched), build 190
  (old art) vs build 201 (new art): standing figure 51×76 →
  51×66 game px, down figure 72×43 → 73×31, and the figure's
  bottom lands at footY+4 (standing) / footY+2 (down) in BOTH
  builds and both poses — feet planted exactly as before, width
  (what the footprint is tuned to) identical. The height deltas
  are the in-canvas framing of the approved engraved art (the
  batch staged the figure fit-inside, bottom-aligned, in the same
  canvases — the build-192 signature), not a mis-sit; raising
  HEIGHT to chase the old height would widen the figure past the
  outgoing. The standing draw carries the flame at the collar
  (pale blue-white pixels present in the figure's top region,
  2 px at the 70-px game draw, plainly visible in the large
  production draw); the down draw carries none — extinguished, as
  staged.
- Bookkeeping: `HV_BUILD_162` "190"→"201"; sw.js cache
  `hv-final4-201`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  e6a9515696) in index.html + sw.js. hv.js 8,648,545 → 9,641,062
  bytes. NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay, tuning, text, or world changes.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-201-test/`): title + pause show
  "Build 201" and `window.HV_BUILD_162 === "201"`; runtime embed
  census 125; runtime byte-identity 4/4 across ART/embed/ART_INLINE
  (decoded payloads compared against the tree files in Node) with
  exact decoded dims and META; the Shade renders in-world at The
  Gallows (spawned via the game's own `HV2.spawnEnemy`, hp 210,
  boss, nameplate "The Headless Raider") and through the
  production `hv122Draw` path at large height — flame tongue
  visible at the collar, saber raised, pale horse; the down pose
  renders through the same path with its components (dead horse,
  rider sprawled on his cape, saber apart on the ground) and no
  flame; boss card and _108 open via `Game.showArtCard` with the
  new art; decisive embed proof — all 4 tree paths 404-armed,
  zero requests even attempted (embed resolves at parse),
  ART === EMBED data URIs, both sprites loaded, and the Shade
  still spawns/renders at the Gallows with the tree dead;
  regressions identical to builds 190–198 — Lara spot matrix (B
  walk2/walk4 opaque 40,513 = 40,513), green-robe Ila pixel-exact
  (opaque 23,521), Cole strip 435×194, Den entry + canon Howler
  boss card (1024×1024, fully opaque 1,048,576), Widow's Bluff
  mark read via the real interact path (count 0→1) with the
  build-187 toned glow (after-state mean 58.3, 0% hot); zero page
  errors in every run. NOT REACHED: the down pose through the
  genuine kill path — same limitation as builds 192/196/198 (a
  scripted hp=0 write does not trigger the game's death
  processing), so the corpse is proven through the production
  hv122Draw entry instead (loaded, planted at footY+2, figure
  73×31, components verified in the large draw).


## Build 202 (Gandalf, Dec 21, 2026) — Batch 11: The Under-Stone wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Under-Stone passes — wire
it into the stack"). Local commit only, per Nick's hold ruling;
live remains build 181 until the Working Copy window. Sibling of
builds 191–201 off build 190 — consolidation sequences them.

- **Pieces (4):** `spr122_under_stone` (382×360, 59,802 B),
  `spr122_under_stone_down` (393×247, 33,044 B),
  `boss_under_stone` (768×1024, 278,352 B),
  `portrait_under_stone` (384×480, 63,562 B) — from
  `creatures/batch11-under-stone/`. The plate's solution, per
  the lore's restraint ("It is not a person, and it is not a
  cave"): a colossal visage formed entirely of gnarled roots,
  vines and limestone filling a cave mouth — two main eyes
  heavy-lidded and nearly shut, dozens of small glowing teal
  eyes studded through the roots (the game's own `#7EC8C0`
  glow for this boss), a great beard of hanging roots; no body,
  no limbs, no hands anywhere. The outgoing boss card and
  portrait drew a smooth stone head with exactly two big teal
  eyes — corrected to the plate's root language. The down
  pose's small eyes are dark sockets, glow gone. Sprites
  installed as-is — NOT re-keyed (the fine tendrils and small
  teal eyes are deliberate). **No `_108` exists for this
  creature and none was created** (verified at runtime:
  `HV108_ART`/`HV108_ART_META` hold no `boss_under_stone_108`).
- **Channels:** tree files replaced under their own names —
  the boss card under its `-2` tree name
  (`art/boss_under_stone-2.webp`, the name
  `HV2.ART.boss_under_stone` points at), so tree and inline
  agree; `art-inline.js` payloads replaced for the 4 keys;
  `HV2.EMBED_ART_178` DATA extended 121 → 124 keys
  (`portrait_under_stone` was already a DATA key — its payload
  was replaced in place; the other 3 keys appended; kill
  switch intact). All three channels carry the exact staged
  master bytes — verified byte-identical by extraction, and
  the static audit is a byte-exact reconstruction: build 202
  minus the intended substitutions reproduces build 190's
  hv.js and art-inline.js exactly. META updated:
  ART_META.boss_under_stone bytes 239,504 → 278,352 and
  ART_META.portrait_under_stone bytes 62,320 → 63,562 (w/h
  unchanged — same canvases); HV122_SPRITE_META
  spr122_under_stone bytes 30,736 → 59,802 and
  spr122_under_stone_down bytes 13,904 → 33,044 (w/h/flipped/
  kind unchanged; the down meta's legacy draft `src` left
  as-is). The stale core ART_META literal
  `boss_under_stone:{w:720,h:720,bytes:159272}` was left
  alone, per the build-192/198 precedent (the per-key
  assignment overrides it).
- **Tuning re-check (batch manifest flag): NO change.**
  Measured through the production `hv122Draw` path at the
  unchanged HEIGHT under_stone:66, build 190 (old art) vs
  build 202 (new art): standing figure 73×73 → 61×73 game px
  with the bottom at footY+4 in BOTH builds and the top gap
  identical (692 in both — nothing clipped); down figure
  75×51 → 75×46, bottom at footY+3 in both. The sit, height,
  and ground line are identical; the width delta is the
  approved redesign (the new root mass's opaque core is
  narrower in the same 382×360 canvas than the outgoing
  figure), not a mis-sit. The enemy def (hp 380, tint
  #1C242C, glow #7EC8C0), BODY_R under_stone:4, and the
  FINAL_BOSS entry are untouched.
- Bookkeeping: `HV_BUILD_162` "190"→"202"; sw.js cache
  `hv-final4-202`; hv.js `?v=` hash recomputed (SHA-1
  first-10: 6e30c65ec3) in index.html + sw.js. hv.js
  8,648,545 → 9,145,277 bytes. NOT pushed — local commit
  only, per Nick's hold ruling. No gameplay or world changes.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-202-test/`): title + pause show
  "Build 202" and `window.HV_BUILD_162 === "202"`; runtime
  byte-identity 4/4 across ART/embed/ART_INLINE (decoded
  payloads compared against the tree files in Node) with
  exact decoded dims and META; embed census 124; the
  Under-Stone renders in-world in the Under-Karst (spawned
  via the game's own `HV2.spawnEnemy`, hp 380, boss, alive,
  nameplated beside the hero — `karst-world-202.png`), and
  the area's own 'under' NPC renders with the new sprite;
  boss card opens via `Game.showArtCard` with the new art
  (the root visage, teal eyes plainly visible at card size);
  the dialogue portrait displays on its real surface — a
  real dialogue with the 'under' NPC ("The limestone knows
  you are here…", choice "1. I will face it.") shows the new
  384×480 portrait in the panel (`dialog-final-202.png`,
  `dialog-portrait-202.png`); decisive embed proof — all 4
  tree paths 404-armed, **zero requests even attempted**
  (blockedCount 0 across two runs; the embed resolves at
  parse), ART === EMBED data URIs, the boss still spawns in
  the karst under blockade, and the standing sprite loads
  and draws through the production `hv122Draw` path under
  blockade; regressions — Lara spot matrix (B walk2/walk4
  opaque 40,513 = 40,513, as builds 189/190/192–199),
  green-robe Ila pixel-exact (opaque 23,521), Cole strip
  435×194, Den entry + canon Howler boss card (1024×1024,
  fully opaque), Widow's Bluff mark read via the real
  interact path (count 0→1, seen + traced) with the
  build-187 toned glow (after-state mean 67.1, 0% hot, core
  max 157.5 — no saturation); zero page errors in every run.
  NOT REACHED (one scoped item, same phenomenon as build
  199's Momo eyes): the small teal eyes as distinct points
  in the at-scale standing-sprite draw — they are present
  in the art (265 teal-green px at native resolution in the
  sprite, zoom-verified in the batch's
  `check_zoom_eyes_sprite.png`, and plainly visible in-game
  on the boss card and in the dialogue portrait), but the
  eyes are ~2–3 source px of dim teal and downscale-blend
  into the dark root mass at the production draw height
  (66 game px from the 360-px canvas): targeted sampling of
  the hv122Draw canvas returns 0 strict-teal px (build 190's
  old art, with two oversized eyes, returned 1). This is a
  property of the approved plate art at the approved scale,
  not a wiring defect — all channels are byte-identical and
  the draw path is the production one — so it is recorded
  here for Nick rather than adjusted. Also NOT REACHED, as
  in builds 192/196/198: the down pose through the genuine
  kill path (a scripted hp=0 write does not trigger the
  game's death processing); the corpse is proven through
  hv122Draw instead (loaded, planted at footY+3, figure
  75×46).


## Build 205 (Gandalf, Dec 21, 2026) — Under-Stone small-eye brightening, LOCAL ONLY (not pushed)

Nick's decision after build 202's test report ("Brighten the
sprite's small eyes like Momo's" — the build-203 treatment).
Follow-on to build 202 on the 202 line; local commit only,
per Nick's hold ruling; live remains build 181.

- **Change (one piece):** `spr122_under_stone` only —
  deterministic pixel touch-up, NO generative pass, NO
  re-keying. The mask is the sprite's small-eye clusters:
  teal-family pixels (HSV hue 0.34–0.58, sat > 0.16,
  val > 0.09, alpha ≥ 30) plus each cluster's own pale
  core/fringe pixels (hue 0.28–0.60, g−r ≥ 6, b−r ≥ 0,
  val ≥ 0.10, 8-adjacent to a cluster pixel — the bright
  desaturated centres a saturation floor would hole out):
  **792 px in 101 clusters of 1–29 px**. Per mask pixel:
  hue pulled halfway toward the `#7EC8C0` family hue
  (0.47), saturation ×1.25 + 0.20 (cap 0.66), value
  ×1.3 + 0.32 (floor 0.88, cap 1.0). The two large
  heavy-lidded main eyes carry no mask pixels and are
  untouched. Decoded-pixel diff vs the build-202 master =
  exactly the 792 mask pixels; every other pixel
  byte-identical. Re-encoded **lossless** WebP (exact) so
  the guarantee survives the encode: 59,802 → 154,896 B.
  Pre-brighten master preserved in the batch
  (`raw/spr122_under_stone_prebrighten.webp`); the batch
  MANIFEST carries the note.
- **Channels:** tree file replaced; `art-inline.js` and
  `HV2.EMBED_ART_178` payloads replaced for the one key
  (in place in DATA — census unchanged at 124, kill
  switch intact). `HV122_SPRITE_META` spr122_under_stone
  bytes 59,802 → 154,896 (w/h/flipped/kind unchanged).
  Static audit is a byte-exact reconstruction: build 205
  minus the intended substitutions reproduces build 202's
  hv.js, art-inline.js, index.html and sw.js exactly; of
  the 582 inline keys and every embed key, only
  `spr122_under_stone` differs.
- Bookkeeping: `HV_BUILD_162` "202"→"205"; sw.js cache
  `hv-final4-205`; hv.js `?v=` hash recomputed (SHA-1
  first-10: 8867f01dc7) in index.html + sw.js. hv.js
  9,145,277 → 9,272,070 bytes. NOT pushed — local commit
  only. No gameplay or world changes.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-205-test/`): title + pause show
  "Build 205"; runtime byte-identity 4/4 across
  ART/embed/ART_INLINE for the Under-Stone keys with
  exact decoded dims and META (sprite meta bytes
  154,896); embed census 124; no `_108` (art/meta null);
  the Under-Stone spawns in the Under-Karst via the
  game's own `HV2.spawnEnemy` (hp 380, boss, alive), the
  boss card opens via `Game.showArtCard`, and the
  dialogue portrait displays in a real dialogue with the
  'under' NPC; down pose via `hv122Draw` planted at
  footY+3 (75×46), as in 202; regressions identical to
  build 202 — Lara spot matrix (B walk2/walk4 opaque
  40,513 = 40,513), green-robe Ila pixel-exact (opaque
  23,521), Cole strip 435×194, Den entry + canon Howler
  boss card (1024×1024, fully opaque), Widow's Bluff mark
  read via the real interact path (0→1, seen + traced)
  with the build-187 toned glow (after-state mean 60.1,
  0% hot, core max 147.6); zero page errors in every run.
- **The eye test (production `hv122Draw`, height 66, the
  199/202 method):** sampled points at the ten largest
  eye clusters flipped from root-like to distinctly
  teal. Best-in-3×3 at eye locations, build 202 → 205:
  (43,53,48)→(60,113,97), (34,44,34)→(52,109,80),
  (51,60,50)→(60,107,84), (48,58,49)→(77,143,110);
  centre-sample teal dominance (g−r)+(b−r) at eye
  locations rose from −30…+15 (root reference points
  −44/−45) to +18…+90, while the root reference points
  themselves are unchanged ((80,65,51), (83,69,52)) and
  the figure geometry is identical (opaque 3,111,
  61×73, bottom footY+4 in both builds). **Stated
  plainly:** the whole-canvas strict-teal count
  (g>150 ∧ b>120 ∧ |g−b|<70) is still **0 in both
  builds** — the brightest canvas pixel at an eye is
  (77,143,110), 7 points under the g threshold; that
  predicate's absolute floor sits just above what any
  2–3 px feature can reach through a 5.5× area
  downscale, even at maximum native brightness. The
  eyes register as distinct teal points by direct
  sampling at their locations — the measurement that
  describes what a player sees — and the strict count
  is recorded unspun alongside it.


## Build 204 (Gandalf, Dec 21, 2026) — Batch 12: Joint-Snake & Snake Joint wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Joint-Snake & Joint pass —
wire them into the stack"). Local commit only, per Nick's hold
ruling; live remains build 181 until the Working Copy window.
Sibling of builds 191–203 off build 190 — consolidation
sequences them.

- **Pieces (8):** Joint-Snake — `spr122_joint_snake` (276×360),
  `spr122_joint_snake_down` (221×324, 17,120 B),
  `monster_joint_snake_121` (576×768, 161,552 B),
  `haint_joint_snake` (384×480, 35,344 B); Snake Joint —
  `spr122_joint_bit` (411×360, 21,358 B),
  `spr122_joint_bit_down` (409×299, 22,112 B),
  `monster_joint_bit_121` (576×768, 195,914 B),
  `haint_joint_bit` (384×480, 30,562 B) — from
  `creatures/batch12-joint-snake/`. One animal in two creatures:
  log-round segments joined by pale tan bands, scaled head/neck
  and tail on the whole snake only, the Joint a headless,
  tailless mid-body length. The breaks follow the plate — clean
  pale woody discs like sawn log ends; the outgoing art's red
  flesh cross-sections are gone, no gore anywhere. The eye
  follows the plate (dark amber), not the outgoing sprite's red.
  Sprites installed as-is — NOT re-keyed — with ONE exception,
  the facing fix below. The `item_joint_snake_band`,
  `item_hoop_snake_ring`, and quest art are not part of this
  batch and are untouched.
- **⚖️ FACING FIX (batch manifest flag, resolved):** the new
  whole-snake sprite's head sits at the upper RIGHT of its
  canvas; the outgoing art's head was upper LEFT. Every hv122
  draw path in the game computes flip as `facing > 0` (base
  pose = facing LEFT), and the HV122 meta `flipped` field is
  never read anywhere — so installed unmirrored, the new snake
  would have travelled head-TRAILING in both directions (the
  build-197 failure mode, in reverse). The whole-snake standing
  sprite is therefore installed mirrored horizontally — a
  deterministic flop at the batch's own encode settings
  (q88/m6), alpha the exact flop of the source, 15,688 B
  installed; the staged batch master is untouched, and all
  three channels carry the mirrored bytes identically. The
  down pose needed no adjustment (head right in BOTH the old
  and new art — a corpse in lengths, drawn consistently), and
  the headless Joint has no facing to read. Verified through
  the production `hv122Draw` at large height: flip=false draw
  puts the head mass decisively LEFT (top-third alpha 5,889 L
  vs 551 R), flip=true mirrors it exactly (551 L / 5,889 R) —
  head-first in both travel directions.
- **Channels:** tree files replaced under their own names (no
  `-2` drift on this batch); `art-inline.js` payloads replaced
  for the 8 keys (582 keys, no others changed);
  `HV2.EMBED_ART_178` DATA extended 121 → 129 keys (none of
  the 8 was a DATA key before; kill switch intact). All three
  channels carry the exact installed bytes — verified
  byte-identical by extraction; the static audit shows zero
  pre-existing embed payloads changed and a masked hv.js diff
  confined to the intended lines. META exact: HV121_ART_META
  monster_joint_snake_121 bytes 124,944 → 161,552 and
  monster_joint_bit_121 103,188 → 195,914 (the monsters carry
  meta only in the HV121 table — no plain ART_META entries
  exist for them; the runtime ART_META resolves the same new
  values); ART_META.haint_joint_snake 16,490 → 35,344 and
  haint_joint_bit 23,680 → 30,562; HV122_SPRITE_META
  spr122_joint_snake bytes 25,028 → 15,688 (the mirrored
  install; w/h/flipped/kind unchanged), spr122_joint_bit
  34,914 → 21,358, spr122_joint_snake_down 16,210 → 17,120,
  spr122_joint_bit_down 17,452 → 22,112 (down metas' legacy
  draft `src` left as-is).
- **Tuning re-check (batch manifest flag): NO change.**
  Measured through the production `hv122Draw` path at the
  unchanged HEIGHT joint_snake:32 / joint_bit:40, build 190
  (old art) vs build 204 (new art): snake standing 29×36 →
  22×36 game px (topGap 727 in both — nothing clipped), snake
  down 23×33 → 23×26, bit standing 53×46 → 53×25, bit down
  49×38 → 49×32 — and the figure's bottom lands at footY+2
  in BOTH builds, all four figures. The ground line, height,
  and sit are identical; the deltas are the approved redesign
  inside the same canvases (the new S-curve narrower than the
  old three-length composition; the new Joint a low crawling
  arc, lower than the old flaming multi-piece sprite), not a
  mis-sit.
- **Split verified through the game's own damage path:** the
  natural cedar_glade spawn (fixed point 30,14) is live with
  the new art; `HV2.applyTrueDamage(snake, 22)` took it
  36 → 14 HP (38.9% ≤ the def's 45% threshold), alive, and
  `HV2.maybeEnemySplit` fired exactly once — `_splitDone` set,
  two live Snake Joints (hp 12) spawned beside it; a second
  hit spawned no more.
- Bookkeeping: `HV_BUILD_162` "190"→"204"; sw.js cache
  `hv-final4-204`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  1827dc5117) in index.html + sw.js. hv.js 8,648,545 →
  9,315,147 bytes. NOT pushed — local commit only, per Nick's
  hold ruling. No gameplay, tuning, or world changes.


## Build 206 (Gandalf, Dec 21, 2026) — Batch 13: The Whelp & the Dogs wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Whelp & dogs pass — wire
them into the stack"). Local commit only, per Nick's hold
ruling; live remains build 181 until the Working Copy window.
Sibling of builds 191–205 off build 190 — consolidation
sequences them.

- **Pieces (16):** four creatures × (sprite, down, monster
  card, haint card) — `howler_whelp` (327×360, 26,122 B;
  down 471×171, 23,608 B; monster 576×768, 182,132 B; haint
  384×480, 50,144 B), `feral_dog` (436×360, 32,878 B; down
  492×247, 27,406 B; monster 169,104 B; haint 38,524 B),
  `booger_dog` (367×360, 37,960 B; down 438×206, 24,980 B;
  monster 155,318 B; haint 43,250 B), `plat_eye` (374×360,
  38,078 B; down 419×218, 22,810 B; monster 171,552 B;
  haint 39,926 B) — from `creatures/batch13-whelp-dogs/`.
  NO PLATES exist for this batch; the design source is the
  game's own `BESTIARY_LORE` text. The whelp is unified on
  the locked build-178 canon young (the outgoing art
  disagreed with itself — near-adult with one full horn and
  a dog face in the sprite/monster, soft puppy with plain
  dark eyes in the haint): same shaggy black coat and
  cat-like skull as the parent, the great horns reduced to
  **buds**, the goat beard to a chin tuft, blazing red eyes,
  and the lore's one adult trait — already too broad in the
  shoulder. The Feral Dog is drawn literally "gone mean and
  hungry" (ribs showing, fencerow scene); the Booger Dog's
  eyes are wet coals (deep ember-orange, where the outgoing
  sprite's were flat red) with the def's `#7EC8C0` teal mist
  kept at the feet; the Plat-Eye carries exactly one
  enormous eye, its iris on the def's ember `#E07B39`.
  Sprites installed as-is — NOT re-keyed.
- **Channels:** tree files replaced under their own names
  (no `-2` drift on this batch); `art-inline.js` payloads
  replaced for the 16 keys (582 inline keys, count
  unchanged); `HV2.EMBED_ART_178` DATA extended 121 → 137
  keys (all 16 appended; kill switch intact). All three
  channels carry the exact staged master bytes — verified
  byte-identical by extraction, and the static audit is a
  byte-exact reconstruction: build 206 minus the intended
  substitutions reproduces build 190's hv.js and
  art-inline.js exactly (sha256-verified), and all 121
  pre-existing embed payloads are byte-identical. META
  updated (w/h/flipped/kind unchanged everywhere — same
  canvases): ART_META haint bytes 31,546 → 50,144 (whelp),
  30,092 → 38,524 (feral), 25,560 → 43,250 (booger),
  29,196 → 39,926 (plat-eye); HV121_ART_META monster bytes
  106,856 → 182,132, 142,486 → 169,104, 107,024 → 155,318,
  112,960 → 171,552; HV122_SPRITE_META standing bytes
  25,822 → 26,122, 32,440 → 32,878, 33,322 → 37,960,
  26,668 → 38,078 and down bytes 13,364 → 23,608,
  20,152 → 27,406, 13,992 → 24,980, 12,774 → 22,810 (the
  down metas' legacy draft `src` left as-is).
- **Tuning re-check (batch manifest flags): NO change.**
  Measured through the production `hv122Draw` path at the
  unchanged HEIGHT (whelp 38, feral 32, booger 36,
  plat-eye 36), build 190 vs 206: footprint widths are
  identical or narrower (stand 42→42, 43→43, 44→44,
  44→37; down 57→57, 48→47, 51→51, 48→48) and the figure's
  bottom lands at footY+2 (stand, all four) and footY+2/+3
  (down) in BOTH builds — the sit and ground line are
  identical. The figure-height deltas (e.g. whelp stand
  42×44 → 42×31) are the batch's fit-inside framing of the
  approved art in the same canvases — the build-192/198/201
  signature — not a mis-sit; raising HEIGHT to chase the
  old height would widen the footprint past the outgoing.
  Facing: the whelp's base pose faces LEFT like the
  outgoing (head left in the production draw, flip mirrors
  it head-first right), so no flip change; the booger's
  mist sits at the canvas bottom edge in both old and new
  art; the plat-eye's new figure is centred-front (the
  outgoing was side-profile) — against its `lurk` AI the
  frontal figure reads the same from every approach and
  the flip is symmetric on the head, so no adjustment.
  Enemy defs (hp, tints, glows, AIs) untouched.
- Bookkeeping: `HV_BUILD_162` "190"→"206"; sw.js cache
  `hv-final4-206`; hv.js `?v=` hash recomputed (SHA-1
  first-10: a120b2eba4) in index.html + sw.js. hv.js
  8,648,545 → 10,094,397 bytes. NOT pushed — local commit
  only, per Nick's hold ruling. No gameplay or world
  changes.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-206-test/`): title + pause show
  "Build 206" and `window.HV_BUILD_162 === "206"`; embed
  census 137; runtime byte-identity 16/16 across
  ART/EMBED/ART_INLINE with exact decoded dims and META;
  the family renders in-world — howler_den's natural
  spawns put the whelp (hp 55, alive) in the same frame as
  the canon ridge_howler (hp 270, boss, alive), the small
  dark cub against the towering parent
  (`family-den-clean-206.png`, `family-crop-206.png`);
  feral_dog (hp 28), booger_dog (hp 48) and plat_eye
  (hp 46) spawn and render in-world via the game's own
  `HV2.spawnEnemy`; production draw stills show the
  whelp's red eyes and buds, the booger's coal eye and
  teal mist, the feral's ribs, the plat-eye's single great
  eye; all 8 cards open via `Game.showArtCard` with the
  displayed image src-matched to the ART data URI at exact
  dims (monster 576×768, haint 384×480); decisive embed
  proof — all 16 tree paths 404-armed, **zero requests
  even attempted** (blockedCount 0; the embed resolves at
  parse), ART === EMBED data URIs, all 8 sprites loaded
  and drawing under blockade, the Den's Howler + Whelp
  spawning under blockade, the whelp monster card opening
  under blockade; regressions identical to prior builds —
  Lara spot matrix (B walk2/walk4 opaque 40,513 = 40,513),
  green-robe Ila pixel-exact (opaque 23,521), Cole strip
  435×194, Den entry + canon Howler boss card (1024×1024,
  fully opaque), Widow's Bluff mark read via the real
  interact path (0→1, seen + traced) with the build-187
  toned glow (after-state mean 64.9, 0% hot); zero page
  errors in every run. NOT REACHED (two scoped items):
  (1) the whelp's red eyes as distinct points in the
  at-scale standing-sprite draw — they are present in the
  art (batch zoom checks), blazing on the haint card, and
  plain in the large production draw still, but at the
  production draw height (38 game px) under the creature's
  own `#1C242C` tint the strict-red sample returns 0 px —
  the same phenomenon as build 199's Momo eyes and build
  202's teal eyes, a property of the approved art under
  its own tint at the approved scale (the canon parent
  carries the same tint), not a wiring defect; recorded
  for Nick rather than adjusted. (2) The down poses
  through the genuine kill path (a scripted hp=0 write
  does not trigger the game's death processing, as in
  builds 192/196/198/202); the corpses are proven through
  the production `hv122Draw` entry instead (loaded,
  planted at footY+2/+3, figures measured).


## Build 211 (Gandalf, Dec 21, 2026) — Howler Whelp sprite eyes brightened to read at game scale, LOCAL ONLY (not pushed)

Nick's decision, Dec 21, 2026, on build 206's NOT REACHED eye
note: "Brighten the whelp's sprite eyes like Momo's." Child of
build 206 (the Batch 13 build) — consolidation sequences it
with the 207–210 siblings. Local commit only, per Nick's hold
ruling; live remains build 181.

- **Change (one sprite, nothing else):** `spr122_howler_whelp` —
  the two red eye clusters (native extents x 3–13 / y 173–184
  and x 24–44 / y 172–191, centroids ~(8,178) and ~(31,179) in
  the 327×360 sprite) brightened by a deterministic pixel
  touch-up ONLY: no generative pass, no re-keying. Core cluster
  pixels (290) received the build-203 HSV recipe (value ×1.7,
  saturation ×1.8, hue kept); the 1-px ring around the core
  (149 px) a gentler gain (×1.35 / ×1.4) as a soft halo. Alpha
  untouched everywhere. Decoded diff vs the pre-brighten master:
  **439 changed pixels**, extent x 2–45, y 171–192 — the two
  eye neighbourhoods and nothing else, verified again after
  saving. Re-encoded lossless WebP (`exact=True`) so the
  decoded pixels are exactly the transform: 26,122 →
  **70,846 B** (lossless costs more than the original lossy
  encode on this engraved texture). The pre-brighten master is
  preserved at
  `creatures/batch13-whelp-dogs/raw/spr122_howler_whelp_prebrighten.webp`;
  the batch MANIFEST carries the addendum. Script + evidence:
  `~/workspace/hollow-veil-211-test/brighten_eyes.py`.
- **Channels:** ONLY the `spr122_howler_whelp` payload replaced
  — tree file, `art-inline.js`, and the `HV2.EMBED_ART_178`
  DATA entry (in place; census unchanged at 137) — all
  byte-identical to the brightened staged master.
  `HV122_SPRITE_META` spr122_howler_whelp bytes 26,122 →
  70,846 (w/h/flipped/kind unchanged). Static audit: build 206
  + only these substitutions reconstructs all five touched
  files (hv.js, art-inline.js, index.html, sw.js,
  art/spr122_howler_whelp.webp) **byte-exactly**. No other key,
  text, or tuning value changed; the down pose (a resting
  whelp, eyes shut) is untouched.
- Bookkeeping: `HV_BUILD_162` "206"→"211"; sw.js cache
  `hv-final4-211`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  9fe92f8d64) in index.html + sw.js. hv.js 10,094,397 →
  10,154,029 bytes. NOT pushed — local commit only.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-211-test/`): title + pause show
  "Build 211" and `window.HV_BUILD_162 === "211"`; runtime
  byte-identity for the sprite across ART/embed/ART_INLINE vs
  the tree file with exact dims (327×360) and META (bytes
  70,846 confirmed at runtime); the other three whelp keys
  (down / monster / haint) byte-identical to build 206 at
  runtime; the Den family in one frame — canon ridge_howler
  (hp 270, boss, alive) beside the whelp (hp 55, alive,
  nameplated); regressions — Lara spot matrix (B walk2/walk4
  opaque 40,513 = 40,513, as builds 189–206), green-robe Ila
  pixel-exact (opaque 23,521), Cole strip 435×194, canon
  Howler boss card (1024×1024, fully opaque), Widow's Bluff
  mark read via the real interact path (count 0→1) with the
  build-187 toned glow (after-state mean 58.8, 0% hot); zero
  page errors in every run.
- **The eye test (the build-203 lesson applied):** sampled at
  the GEOMETRICALLY TRUE eye positions in the production
  `hv122Draw` at game height 38 — the native eye centroids
  mapped through the draw geometry (image centred on the draw
  point, bottom at footY), not at fractions of the drawn alpha
  bbox. Before (build 206, re-run this session): warmest eye
  pixel **(73,32,29), R−B 44**; far-eye centre (37,18,19);
  distinct-red pixels (R−B ≥30, R ≥55, R−G ≥20) in the head
  region: 2. After (build 211): warmest eye pixel
  **(100,26,22), R−B 78**; near-eye centre (100,26,22);
  far-eye centre (50,16,14), R−B 36; distinct-red count 6,
  clustered at the eye point. Coat references are IDENTICAL
  in both builds — neck (11,15,18), R−B −7; shoulder
  (10,13,14), R−B −4 — so the separation is the touch-up and
  nothing else: the eye point now carries R 9× the coat
  reference and R−B 78 against the coat's −7. At 38 game px
  the two eyes sit ~2.4 canvas px apart and merge into the
  one red glint (before/after crops `eyevis-206before.png` /
  `eyevis-211.png` in the evidence folder show the glint
  plainly present in 211, a dim smudge in 206). Native
  centres: (8,179) (195,46,39) → (255,11,0); (32,180)
  (236,51,29) → (255,27,0).


## Build 207 (Gandalf, Dec 21, 2026) — Batch 14: River & Field Smalls wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("River & field smalls
pass — wire them into the stack"). Local commit only, per
Nick's hold ruling; live remains build 181 until the Working
Copy window. Sibling of builds 191–206 off build 190 —
consolidation sequences them.

- **Pieces (8):** `spr122_cottonmouth` (336×360, 44,850 B),
  `spr122_cottonmouth_down` (395×117, 13,040 B),
  `monster_cottonmouth_121` (576×768, 178,158 B),
  `haint_cottonmouth` (384×480, 67,776 B),
  `spr122_fiddleback` (403×360, 32,418 B),
  `spr122_fiddleback_down` (343×276, 35,558 B),
  `monster_fiddleback_121` (576×768, 169,242 B),
  `haint_fiddleback` (384×480, 35,482 B) — from
  `creatures/batch14-river-field/`. NO PLATES exist for this
  batch; the design source is `BESTIARY_LORE` text. Both
  creatures are marking creatures, and the batch verified
  each marking per piece: the cottonmouth's pale mouth flash
  (brilliant white gape in sprite, monster card and haint;
  correctly absent in the down pose, mouth shut) and the
  fiddleback's fiddle mark on the **cephalothorax** in all
  four pieces — the outgoing art had it on the abdomen in
  the sprite/card and the cephalothorax in the haint; the
  new set unifies it where a real recluse carries it. The
  outgoing fiddleback's large red eyes and oversized fangs
  are gone (small dark eyes, small mouthparts — the lore's
  "quiet meanness"); leg count 8 (4+4) in sprite, haint and
  monster card, all joined. Sprites installed as-is — NOT
  re-keyed, NOT mirrored (no facing flag in the batch
  manifest; no flip change authorized or made).
- **Channels:** tree files replaced under their own names
  (no `-2` drift in this batch); `art-inline.js` payloads
  replaced for the 8 keys; `HV2.EMBED_ART_178` DATA
  extended 121 → 129 keys (all 8 appended; kill switch
  intact). All three channels carry the exact staged master
  bytes — verified byte-identical by extraction, and the
  static audit is a byte-exact reconstruction: build 207
  minus the intended substitutions reproduces build 190's
  hv.js exactly, and the art-inline key→payload map differs
  from build 190 in exactly the 8 intended keys (582 keys
  in both). META updated: ART_META.haint_cottonmouth bytes
  28,056 → 67,776 and ART_META.haint_fiddleback bytes
  16,286 → 35,482 (w/h unchanged); HV121_ART_META
  monster_cottonmouth_121 bytes 126,582 → 178,158 and
  monster_fiddleback_121 bytes 108,418 → 169,242 (monsters
  carry meta only in the HV121 table); HV122_SPRITE_META
  spr122_cottonmouth bytes 27,004 → 44,850,
  spr122_cottonmouth_down bytes 9,084 → 13,040,
  spr122_fiddleback bytes 31,828 → 32,418,
  spr122_fiddleback_down bytes 19,858 → 35,558 (w/h/
  flipped/kind unchanged; the down metas' legacy draft
  `src` values left as-is, per precedent).
- **Tuning:** the batch carried no tuning flag and no
  values were changed. Measured through the production
  `hv122Draw` path at the unchanged HEIGHT values
  (cottonmouth:28, fiddleback:26): both standing figures
  and both down poses land at footY+2 — the established
  planted signature. Enemy defs (cottonmouth hp 22, tint
  #2F4F3E; fiddleback hp 14, tint #4A3728) untouched.
- Bookkeeping: `HV_BUILD_162` "190"→"207"; sw.js cache
  `hv-final4-207`; hv.js `?v=` hash recomputed (SHA-1
  first-10: a4f6beb103) in index.html + sw.js. hv.js
  8,648,545 → 9,417,640 bytes. NOT pushed — local commit
  only, per Nick's hold ruling. No gameplay or world
  changes.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-207-test/`): title + pause show
  "Build 207" and `window.HV_BUILD_162 === "207"`; runtime
  byte-identity 8/8 across ART/embed/ART_INLINE (decoded
  payloads compared against the tree files in Node) with
  exact decoded dims and META; embed census 129; both
  creatures render in-world in Gowrow Ravine (spawned via
  the game's own `HV2.spawnEnemy` beside the hero —
  `gowrow-cottonmouth-207.png` shows the nameplated
  Fiddleback and both creatures in the lantern light; the
  area entry fires the Gowrow boss intro card first, which
  the test dismisses through the game's own overlay path);
  down poses render through the production draw path,
  planted at footY+2; the cottonmouth's gape measured
  through the production draw: 69 near-white pixels inside
  the figure at the 130-px check height (the flash reads
  plainly), and the figure's single brightest point at the
  28-px game height, where the whole figure is 30×32 game
  px; all 4 cards (monster + haint for both) open via
  `Game.showArtCard` with the displayed image byte-exact
  the ART channel URI at exact natural dims; decisive
  embed proof — all 8 tree paths + art-inline.js 404-armed,
  **zero requests even attempted** for the 8 keys, ART ===
  EMBED data URIs, and both sprites still load and draw
  under blockade; regressions identical to builds
  190–202 — Lara spot matrix (B walk2/walk4 opaque
  40,513 = 40,513), green-robe Ila pixel-exact (opaque
  23,521), Cole strip 435×194, Den entry + canon Howler
  boss card (1024×1024, fully opaque), Widow's Bluff mark
  read via the real interact path (count 0→1, seen +
  traced) with the build-187 toned glow (after-state mean
  58.7, 0% hot, core max 156.5 — no saturation); zero page
  errors in every run. NOT REACHED (scoped, stated
  plainly): (1) the area's data-file spawn entries for
  these creatures did not surface as pre-placed entities
  on entry (the ravine's live cast was its own 7 entities),
  so the in-world render is proven via the game's own
  spawner in the creatures' home area rather than a
  natural-spawn encounter; (2) the fiddleback's fiddle
  mark at the 72-px sprite scale reads as a dark mark with
  the fiddle shape implied rather than drawn — the batch's
  own game-scale honesty note, a property of the approved
  art at the approved scale (same class as builds 199/202),
  recorded here rather than adjusted; (3) the down poses
  through the genuine kill path (a scripted hp=0 write does
  not trigger the game's death processing; the corpses are
  proven through the production `hv122Draw` entry instead,
  as in builds 192/196/198).


## Build 208 (Gandalf, Dec 21, 2026) — Batch 15: Hog, Hag & the Still-Hand wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Hog, Hag & Still-Hand pass —
wire them into the stack"). Local commit only, per Nick's hold
ruling; live remains build 181 until the Working Copy window.
Sibling of builds 191–207 off build 190 — consolidation sequences
them.

- **Pieces (12):** feral_hog — `spr122_feral_hog` (379×360,
  45,868 B), `spr122_feral_hog_down` (446×206, 39,254 B),
  `monster_feral_hog_121` (576×768, 195,092 B), `haint_feral_hog`
  (384×480, 53,952 B); hag — `spr122_hag` (372×360, 29,896 B),
  `spr122_hag_down` (442×186, 35,786 B), `monster_hag_121`
  (576×768, 167,778 B), `haint_hag` (384×480, 45,080 B);
  moonshiner — `spr122_moonshiner` (203×360, 25,262 B),
  `spr122_moonshiner_down` (357×242, 24,790 B),
  `monster_moonshiner_121` (576×768, 175,000 B),
  `haint_moonshiner` (384×480, 45,000 B). NO PLATES for this batch —
  the design source is the game's own BESTIARY_LORE + def text
  (batch manifest carries the full reasoning). The Hag is unified on
  the hooded old woman of the outgoing haint card across all four
  pieces: face fully visible and lit (face-in-shadow stays Lara's
  alone), pale eyes with a faint teal glint from her own def glow,
  chest-sitting staged in the monster card with the witch ball on
  the mantel. The Hog's tusks are YELLOW per the lore (outgoing art
  drew them cream-white) and his eyes small and dark (were red).
  Sprites installed as-is — NOT re-keyed (the moonshiner down pose
  is a 4-component composition — body, fallen hat, tipped jug, axe
  apart — by design). **No AI or text changed:** the moonshiner's
  def AI is *ranged* while the lore names no weapon and the art arms
  him with an axe; that disagreement is recorded in the batch
  manifest only, per Nick's instruction.
- **Channels:** tree files replaced under their canonical names;
  `art-inline.js` payloads replaced for the 12 keys (588 keys, only
  these 12 changed vs build 190); `HV2.EMBED_ART_178` DATA extended
  121 → 133 keys with the 12 appended at the true terminator (none
  of the 12 were DATA keys in build 190; kill switch intact). All
  three channels carry the exact staged master bytes — verified
  byte-identical by extraction; no other inline/embed payload
  changed vs build 190. META updated: HV121_ART_META
  monster_feral_hog_121 bytes 115,234 → 195,092, monster_hag_121
  99,542 → 167,778, monster_moonshiner_121 114,118 → 175,000
  (ART_META.monster_* aliases follow); ART_META haint_feral_hog
  29,756 → 53,952, haint_hag 21,308 → 45,080, haint_moonshiner
  27,238 → 45,000; HV122_SPRITE_META spr122_feral_hog bytes
  26,506 → 45,868, spr122_feral_hog_down 15,094 → 39,254,
  spr122_hag 27,648 → 29,896, spr122_hag_down 13,774 → 35,786,
  spr122_moonshiner 16,354 → 25,262, spr122_moonshiner_down
  11,202 → 24,790 (w/h/flipped/kind unchanged — same canvases; the
  down metas' legacy draft `src` left as-is, per the build-198/202
  precedent).
- **Tuning re-check: NO change.** Measured through the production
  `hv122Draw` path at the unchanged HEIGHTs (feral_hog:32, hag:44,
  moonshiner:52), build 190 (old art) vs build 208 (new art): the
  figure's bottom lands at footY+2 in BOTH builds in five of six
  poses and footY+3 in both for the moonshiner standing — the
  ground line is identical everywhere. Hog standing 41×38 → 41×33
  and down 44×23 → 44×23 (width identical); hag standing 49×48 →
  34×48 (same height; the narrower figure is the approved redesign
  — a standing woman in place of the old crouched creature) and
  down 56×27 → 56×25; moonshiner standing 33×57 → 30×57 and down
  55×39 → 55×29. The deltas are the in-canvas framing of the
  approved engraved art in the same canvases, not a mis-sit;
  rescaling HEIGHT to chase the old extents would distort the
  figures past their footprints.
- Bookkeeping: `HV_BUILD_162` "190"→"208"; sw.js cache
  `hv-final4-208`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  aaff4b3a08) in index.html + sw.js. hv.js 8,648,545 → 9,826,121
  bytes. NOT pushed — local commit only, per Nick's hold ruling.
  No gameplay, tuning, AI, text, or world changes.
- Tests (local headless Chromium, evidence
  `~/workspace/hollow-veil-208-test/`): title + pause show
  "Build 208" and `window.HV_BUILD_162 === "208"`; runtime embed
  census 133; runtime byte-identity 12/12 across ART/embed/
  ART_INLINE (decoded payloads compared against the tree files in
  Node) with exact decoded dims and META; all three creatures
  render in-world at game scale in Yarrow Crossing (spawned via the
  game's own `HV2.spawnEnemy` — Woods Hog hp 70, Hag-Rider hp 78,
  Still-Hand hp 42, all alive and nameplated; `world-*-208.png`);
  down poses render through the production `hv122Draw` path,
  planted on the same ground line as build 190; monster + haint
  cards open for all three via `Game.showArtCard` at full native
  dims (576×768 / 384×480); decisive embed proof — all 12 tree
  paths + art-inline.js 404-armed, **zero requests even attempted**
  (blockedCount 0), ART === EMBED data URIs for all 12 keys, all
  three standing sprites load and draw under blockade with opaque
  counts identical to the unblocked draws (1,029 / 1,044 / 1,134),
  and the Hag spawns in-world under blockade; regressions identical
  to build 190 — Lara B walk2/walk4 opaque 40,513 = 40,513,
  green-robe Ila pixel-exact (23,521), Cole strip 435×194, Howler
  Den entry + canon Howler boss card (1024×1024, fully opaque),
  Widow's Bluff mark read via the real interact path (0→1, seen +
  traced) with the build-187 toned glow (after-state mean 60.8,
  0% hot). Zero page errors in every run.
- **NOT REACHED (one scoped item):** the down poses through the
  genuine kill path (scripted `hp=0` doesn't trigger death
  processing) — proven through the production `hv122Draw` entry
  instead, as in builds 192/196/198/202.

## Build 209 (Gandalf, Dec 21, 2026) — Batch 16: Thief & Riders wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Thief & Riders pass —
wire them into the stack"). Local commit only, per Nick's hold
ruling; live remains build 181 until the Working Copy window.
Sibling of builds 191–208 off build 190 — consolidation
sequences them.

- **Pieces (12):** Hill Thief — `spr122_hill_thief` (200×360,
  21,584 B), `spr122_hill_thief_down` (282×255, 11,936 B),
  `monster_hill_thief_121` (576×768, 200,588 B),
  `haint_hill_thief` (384×480, 41,498 B); Night Rider —
  `spr122_night_rider` (303×360, 35,160 B),
  `spr122_night_rider_down` (402×205, 37,610 B),
  `monster_night_rider_121` (576×768, 185,880 B),
  `haint_night_rider` (384×480, 37,454 B); Night Captain —
  `spr122_night_captain` (186×360, 23,750 B),
  `spr122_night_captain_down` (333×249, 24,310 B),
  `monster_night_captain_121` (576×768, 190,026 B),
  `haint_night_captain` (384×480, 41,018 B) — from
  `creatures/batch16-thief-riders/`. NO PLATES exist for this
  batch; the design source is the game's own BESTIARY_LORE,
  the Bald Knobbers folklore tale, and the figure defs (lore
  text ruled over the outgoing art wherever they disagreed —
  see the batch MANIFEST). The Thief wears the grain sack the
  lore puts over his face; the riders' horned hoods are sewn
  costume over the whole head, per lore, tale, and defs; the
  Captain carries his def's marks — red sash `#A83A2A`
  diagonal in all four pieces, the saber (the rider gets the
  club), and the taller stature; his monster card stages the
  lore's line of riders waiting on the ridgeline. Sprites
  installed as-is — NOT re-keyed; the rider/captain down
  poses keep their separate dropped-weapon components by
  design.
- **Facing:** checked before install — the new rider's
  head-mass sits left in the top region like the outgoing art
  (0.86 vs 0.77 left share); thief and captain are near-frontal
  figures, symmetric in both old and new. No mirror needed and
  none applied; all 12 install masters are byte-identical to
  the staged batch files.
- **Channels:** tree files replaced (12); `art-inline.js`
  payloads replaced for the same 12 keys (582 keys total, none
  added/removed); the `HV2.EMBED_ART_178` DATA block extended
  121 → 133 keys (the 12 appended, kill switch intact, zero
  pre-existing payloads changed); ART_META / HV121_ART_META /
  HV122 sprite-meta bytes updated to the new files' exact
  sizes (w/h/flipped/kind unchanged; the down metas' legacy
  draft `src` left as-is). Static audit: build 209 minus the
  intended substitutions reproduces build 190's hv.js and
  art-inline.js byte-exactly.
- **Tuning:** NO change. At the unchanged heights
  (hill_thief 52, night_rider 64, night_captain 56) the
  production draw lands the standing figures at footY+3 / +4 /
  +3 and the down poses at footY+2 — the same sit family as
  every prior batch.
- Bookkeeping: `HV_BUILD_162` "190"→"209"; sw.js cache
  `hv-final4-209`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  c5ed872649) in index.html + sw.js. hv.js 8,648,545 →
  9,783,573 bytes. NOT pushed — local commit only, per Nick's
  hold ruling. No gameplay, tuning, or world changes.

## Build 210 (Gandalf, Dec 21, 2026) — Batch 17: Rawhead & the War Shades wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Rawhead & the War Shades pass —
wire them into the stack"). Local commit only, per Nick's hold
ruling; live remains build 181 until the Working Copy window.
Sibling of builds 191–209 off build 190 — consolidation
sequences them.

- **Pieces (12):** Rawhead (boss set) — `spr122_rawhead`
  (280×360, 21,770 B installed), `spr122_rawhead_down`
  (367×167, 33,866 B), `boss_rawhead` (768×1024, 330,462 B;
  installs under the plain tree name `HV2.ART.boss_rawhead`
  already points at — no `-2` drift on this boss),
  `boss_rawhead_108` (1024×1024, 479,734 B); Bushwhack Ghost —
  `spr122_bushwhack_ghost` (415×360, 39,590 B installed),
  `spr122_bushwhack_ghost_down` (467×273, 43,536 B),
  `monster_bushwhack_ghost_121` (576×768, 176,482 B),
  `haint_bushwhack_ghost` (384×480, 41,554 B); Gallows Shade —
  `spr122_gallows_shade` (171×360, 17,352 B),
  `spr122_gallows_shade_down` (348×192, 20,656 B),
  `monster_gallows_shade_121` (576×768, 183,470 B),
  `haint_gallows_shade` (384×480, 43,224 B) — from
  `creatures/batch17-rawhead-shades/`. NO PLATES exist for this
  batch; the design source is the game's own BESTIARY_LORE
  (lore text ruled over the outgoing art wherever they
  disagreed — see the batch MANIFEST). Rawhead is the literal
  brief: a razorback's raw skull on a walking skeleton of
  bloody bones, tusks short/thick/YELLOW in all four pieces;
  the outgoing boss card didn't depict him at all and is
  replaced wholesale. The Bushwhack Ghost is a shade of a man
  again (the outgoing sprite/card drew a bare skeleton), his
  carbine aimed but never fired — no smoke. The Gallows Shade
  WALKS on two legs with the noose at his neck in all four
  pieces; his card walks a treeless ridge road, as the lore
  insists ("walks without a tree"); the square nail the old
  art put in his hand is dropped (in the lore it is a charm
  carried FROM the oak, not the shade's gear — flagged in the
  batch manifest).
- **Facing — two installs mirrored (build 197/204 precedent):**
  the staged `spr122_rawhead` is strict profile with the snout
  pointing RIGHT and the staged `spr122_bushwhack_ghost`
  kneels aiming his carbine RIGHT, against the game's base
  pose (facing LEFT; hv122 flips on facing>0) — unmirrored
  both would have travelled backwards. Both install as
  deterministic horizontal flops (the batch pipeline's own
  q88/m6 encode; alpha proven the exact flop of the staged
  masters, which stay untouched in the batch folder; mirrored
  install masters kept in `~/workspace/hollow-veil-210-test/install/`).
  Verified through production `hv122Draw` at large height:
  flip=false → snout LEFT / carbine LEFT, flip=true → exact
  mirror — head-first both ways. The Gallows Shade walks left
  as staged; down poses install as-is (corpses don't travel);
  the other 8 pieces are byte-identical to the staged masters.
- **Channels:** tree files replaced (12); `art-inline.js`
  payloads replaced for the same 12 keys (588 keys total, none
  added/removed); the `HV2.EMBED_ART_178` DATA block extended
  121 → 133 keys (the 12 appended, kill switch intact, zero
  pre-existing payloads changed); ART_META / HV108_ART_META /
  HV121_ART_META / HV122 sprite-meta bytes updated to the new
  files' exact sizes (w/h/flipped/kind unchanged; the down
  metas' legacy draft `src` left as-is). Static audit: build
  210 minus the intended substitutions reproduces build 190's
  hv.js and art-inline.js byte-exactly.
- **Tuning:** NO change. At the unchanged heights (rawhead 72,
  bushwhack_ghost 44, gallows_shade 56) the production draw
  A/B vs build 190 lands every figure on the same ground line:
  standing footY+4 / +2 / +3 in both builds, down poses
  footY+2 in both builds. Width deltas are the approved
  redesigns inside the same canvases, not a mis-sit.
- Bookkeeping: `HV_BUILD_162` "190"→"210"; sw.js cache
  `hv-final4-210`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  1bd00068f0) in index.html + sw.js. hv.js 8,648,545 →
  10,558,084 bytes. NOT pushed — local commit only, per Nick's
  hold ruling. No gameplay, tuning, or world changes.
- **NOT REACHED (scoped):** the down poses through the genuine
  kill path (scripted `hp=0` doesn't trigger death processing)
  — proven through the production `hv122Draw` entry instead,
  as in builds 192/196/198/202. Rawhead has no fixed area
  spawn (he is a regional boss), so his in-world render is
  proven via the game's own `HV2.spawnEnemy` at the Gallows
  (boss, hp 240, alive, rendered beside the hero) rather than
  a natural-spawn encounter; the Gallows Shades render from
  the area's own natural cast.


## Build 212 (Gandalf, Dec 21, 2026) — Batch 18 Haints of Place (27 pcs), LOCAL ONLY (not pushed)

- **Batch 18 wired** (approved by Nick Dec 21, 2026): Porch Haint full
  pose set ×11 (base, down, down_nc168, sit1, sit2, rise, walk1, walk2,
  rocker, monster card, haint card), Churchyard Wight ×4, Drowned Kin ×4,
  Haint Wisp ×4, Hitch Girl ×4 (sprite, down, haint card, boss `_108` —
  **no monster card exists for her and none was created**; runtime-verified
  absent from ART / HV121_ART / HV121_ART_META / ART_META). Sibling line
  off build 190 (consolidation sequences 191–212). Staged art installed
  as-is, NOT re-keyed; no text, AI, or tuning values changed.
- **Channels:** tree files replaced under canonical names (27);
  `art-inline.js` payloads replaced for the same 27 keys (582 inline keys,
  count unchanged); `HV2.EMBED_ART_178` DATA extended **121 → 148 keys**
  (kill switch intact). Static audit: all 121 pre-existing embed payloads
  byte-identical, exactly the 27 intended inline payloads changed, and
  27/27 keys byte-identical across batch master / tree / inline / embed.
- **META exact:** HV122 standing + down bytes updated for all five
  creatures; HV121 monster bytes ×4; ART_META haint bytes ×5;
  HV108 `boss_hitch_girl_108` bytes 313,700 → 420,658. The Porch Haint's
  HV160 pose metas carry w/h only and the new pose dims are identical to
  the outgoing ones (218×344 / 217×326 / 202×359 / 263×338 / 238×345 /
  194×296), so they needed no change and were verified exact.
- **Haint Wisp / HV158 note:** build 158's WISP_V2 layer overrides the
  wisp's sprite paths to the `-2` files and substitutes HV158_META for
  its HV122/HV121 metas at runtime. Per the batch manifest, only the
  canonical names were wired (the `-2` tree files are byte-identical to
  build 190, untouched); the image the game draws comes from the
  canonical channels (embed/inline, proven under blockade below), and
  HV158_META's bytes/dims were updated to describe the new canonical art
  (sprite 25,702 → 22,748; down 19,268 → 1,962 with w/h 158×211 →
  138×53, the new smear's true canvas; monster 125,372 → 183,614), so
  every effective runtime meta is exact. HV158's draft `src` fields left
  as-is, per the build-202 precedent. If EMBED_ART_178 is ever switched
  off AND the inline channel is absent, HV158 would fall back to the
  stale `-2` wisp art — a pre-existing build-158 quirk, recorded here.
- **Tuning re-check — NO change, with A/B evidence.** Production
  `hv122Draw` at the unchanged HEIGHT values (52/52/52/92/56), build 190
  vs 212: standing figures land at footY+3 in both builds for porch /
  wight / drowned / hitch (wisp floats at −5 → −4 in both — it is a
  light); down poses land at footY+2/+3 in both. Figure-size deltas are
  the approved redesigns inside identical canvases (the wisp down is now
  the lore's flat guttering smear, 13 px tall at draw vs the old draped
  remnant's 55), not a mis-sit.
- **Porch Haint animation:** the pose *rendering* is proven end-to-end
  through the game's own HV160-patched `Render.creature`: for each state
  it selects `hv160PoseKey`'s key and the rendered pixels are
  **identical (0 differing px)** to a direct `hv122Draw` of that key —
  sit→sit1, sit→sit2 (the rock pair), rise, walk→walk1, walk→walk2; the
  rocker, down and down_nc168 poses also load and draw through
  `hv122Draw`. **NOT REACHED (pre-existing, recorded for Nick):** the
  tick-side driver (`phTick`, which advances sit→rise→walk in live play)
  could not be exercised in the headless harness — `Game.tick._hv160`
  reads false in build 212 **and identically in build 190** (later tick
  wrappers from build 167 replaced `Game.tick` without carrying the
  flag), and 140 manual `Game.tick(0.1)` calls did not initialise
  `_ph160` on a spawned haint in either build. This condition predates
  build 212 and is unchanged by it; whether the cycle advances on a real
  device in live play was not reached by these tests.
- Bookkeeping: `HV_BUILD_162` "190"→"212"; sw.js cache `hv-final4-212`;
  hv.js `?v=` hash recomputed (SHA-1 first-10: d4c01c23d7) in index.html
  + sw.js. hv.js 8,648,545 → 11,048,500 bytes. NOT pushed — local commit
  only, per Nick's hold ruling. Live remains build 181.
- Tests (local headless Chromium, zero page errors in every run; full
  report `~/workspace/hollow-veil-212-test/TEST-REPORT.md`): build string
  on title + pause + `window.HV_BUILD_162 === "212"`; runtime
  byte-identity 27/27 across ART/EMBED/ART_INLINE with exact decoded
  dims and META; embed census 148; all five creatures render in-world
  (porch haint spawned at hp 40 in Widow's Bluff; wight 64, drowned 72,
  wisp 20, hitch girl 88 via `HV2.spawnEnemy`, all alive + nameplated);
  all 10 cards open via `Game.showArtCard` with the displayed `<img>`
  src byte-identical to the wired payload at exact natural dims;
  **decisive embed proof** — all 27 canonical tree paths + the 3 wisp
  `-2` paths + `art-inline.js` 404-armed: **zero requests even
  attempted**, ART === EMBED for all 27, all 17 sprite keys load and
  draw under blockade, porch haint spawns and the hitch `_108` card
  opens under blockade; regressions identical to prior builds — Lara B
  walk2/walk4 opaque 40,513 = 40,513, green-robe Ila pixel-exact
  (23,521), Cole strip 435×194, Den entry + canon Howler boss card
  (1024×1024, fully opaque), Widow's Bluff mark read via the real
  interact path (0→1) with the build-187 toned glow (after-state mean
  58, 0.03% hot). **FAIL: none.** NOT REACHED: the phTick item above,
  and the down poses through the genuine kill path (scripted `hp=0`
  doesn't trigger death processing) — proven through the production
  `hv122Draw` entry instead, as in builds 192/196/198/202.


## Build 213 (Gandalf, Dec 21, 2026) — Batch 19: The Under-Country wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("The Under-Country passes —
wire it into the stack"). Local commit only, per Nick's hold
ruling; live remains build 181 until the Working Copy window.
Sibling of builds 191–212 off build 190 — consolidation
sequences them.

- **Pieces (28):** seven creatures × (sprite, down, monster
  card, haint card) — Cave Creeper `spr122_cave_creeper`
  (438×360, 32,866 B) / down (462×252, 36,642 B) / monster
  (576×768, 150,186 B) / haint (384×480, 40,650 B); Karst
  Lurker (362×360, 31,748 B) / (400×212, 22,836 B) /
  (576×768, 126,414 B) / (384×480, 44,414 B); Blind
  Spring-Fish `blind_fish_swarm` (190×360, 16,702 B) /
  (341×186, 11,556 B) / (576×768, 160,732 B) / (384×480,
  49,988 B); Mine Wight (186×360, 25,148 B) / (357×260,
  28,254 B) / (576×768, 181,542 B) / (384×480, 43,270 B);
  Lost Surveyor `survey_lost` (262×360, 29,530 B) /
  (381×261, 23,460 B) / (576×768, 165,604 B) / (384×480,
  40,530 B); Mill Spark (225×360, 25,068 B) / (364×168,
  22,618 B) / (576×768, 178,694 B) / (384×480, 41,730 B);
  Ruin Keeper `castle_keeper` (191×360, 27,644 B) /
  (333×272, 26,890 B) / (576×768, 172,038 B) / (384×480,
  38,774 B) — from `creatures/batch19-under-country/`.
  NO PLATES exist for this batch; the design source is the
  game's own BESTIARY_LORE + enemy defs (lore text ruled over
  the outgoing art wherever they disagreed — see the batch
  MANIFEST). The blind fish are EYELESS in all four pieces
  (checked head by head) and nine separate bodies, where the
  outgoing sprite was one fused mass with a fanged head. The
  Ruin Keeper has a visible fire-scarred face — the outgoing
  shadow-blank face is corrected (face-in-shadow is Lara's
  alone). The Surveyor's brass-tipped rod is in his true
  hand; the Mine Wight coughs his lead-camp dust cloud.
- **Facing — NO mirroring this batch:** all seven standing
  sprites checked against the game's base pose (facing LEFT;
  hv122 flips on facing>0). The two strict profiles
  (cave_creeper, karst_lurker) carry their heads LEFT as
  staged; the fish swarm is a symmetric vertical column;
  mine_wight, survey_lost, mill_spark and castle_keeper are
  frontal figures. Verified through production `hv122Draw`:
  at flip=false the lurker's top-region head-mass share is
  0.683 LEFT (build 190's art: 0.499), the creeper's 0.573
  (190: 0.489) — head-first both ways, staged masters
  installed untouched.
- **Channels:** tree files replaced (28); `art-inline.js`
  payloads replaced for the same 28 keys (none added/
  removed); the `HV2.EMBED_ART_178` DATA block extended
  121 → 149 keys (the 28 appended, kill switch intact, zero
  pre-existing payloads changed); ART_META / HV121_ART_META /
  HV122 sprite-meta bytes updated to the new files' exact
  sizes (w/h/flipped/kind unchanged; the down metas' legacy
  draft `src` left as-is). Static audit: build 213 minus the
  intended substitutions reproduces build 190's hv.js and
  art-inline.js byte-exactly.
- **Tuning:** NO change. At the unchanged heights (creeper
  26, lurker 42, fish 46, mine wight 52, surveyor 54, spark
  54, keeper 56) the production draw A/B vs build 190 lands
  every figure on the same ground line: standing footY+2 /
  +2 / +3 / +3 / +3 / +3 / +3 in both builds, down poses
  footY+2 in both builds. Size deltas are the approved
  redesigns inside the same canvases, not a mis-sit.
- Bookkeeping: `HV_BUILD_162` "190"→"213"; sw.js cache
  `hv-final4-213`; hv.js `?v=` hash recomputed (SHA-1
  first-10: 97a28e8f1c) in index.html + sw.js. hv.js
  8,648,545 → 11,044,021 bytes. NOT pushed — local commit
  only, per Nick's hold ruling. No gameplay, tuning, or
  world changes.
- **NOT REACHED (scoped):** the down poses through the
  genuine kill path (scripted `hp=0` doesn't trigger death
  processing) — proven through the production `hv122Draw`
  entry instead, as in builds 192/196/198/202/210. All
  seven creatures' in-world renders are proven via the
  game's own `HV2.spawnEnemy` in the Under-Karst (alive,
  nameplated, correct hp 34/96/18/66/54/32/110); the Mine
  Wight, Karst Lurker and Lost Surveyor additionally render
  from the Under-Karst's own natural cast.

## Build 214 (Gandalf, Dec 21, 2026) — Batch 20: The Last Harthall wired, LOCAL ONLY (not pushed)

Nick approved the batch Dec 21, 2026 ("Harthall passes — wire
him in and close the creature campaign"). Local commit only,
per Nick's hold ruling; live remains build 181 until the
Working Copy window. Sibling of builds 191–213 off build 190 —
consolidation sequences them. **With this build the creature
campaign is complete: every creature in the game redrawn.**

- **Pieces (6):** `spr122_last_harthall` (172×360, 29,994 B),
  `spr122_last_harthall_walk1` (220×355, 25,400 B),
  `spr122_last_harthall_walk2` (219×356, 25,610 B),
  `spr122_last_harthall_swing` (238×327, 32,996 B),
  `spr122_last_harthall_down` (343×138, 16,242 B),
  `portrait_last_harthall` (384×480, 79,124 B) — from
  `creatures/batch20-harthall/`. NO PLATE and NO JOURNAL PAGE
  exist for him and none were made; there are no monster/haint
  cards for him and none were created. The design source is
  the game's finale text only: "A Harthall in a coat the fire
  got to first. He carries the chisel that scored the county's
  marks through." One figure across all six pieces — gaunt
  face, scar down his left cheek, scorched coat, the chisel in
  his right fist; the portrait is the same file the people
  campaign counts as batch 23's `portrait_last_harthall`,
  wired here as the portrait channel payload. Finale text
  ruled his details: when he falls the chisel stays IN his
  fist (the outgoing down laid it beside him); the swing is
  the text's one-handed grip (the outgoing struck two-handed);
  the outgoing sprite's red eye glint is dropped — neither the
  text nor the portrait has it.
- **Facing — no mirror:** the staged sprite is a three-quarter
  stance facing LEFT and walk1/walk2 are profile facing LEFT,
  the game's base pose (hv122 flips on facing>0). Installed
  as-is. Verified through production `hv122Draw` at 380px
  height: flip=false -> stand's face/gaze turned left, walk1
  striding left, swing lunging left with the chisel raised;
  flip=true -> exact mirrors. Head-mass share (top 40% of the
  figure) at game height, build 190 -> 214: walk1 0.479 ->
  0.618 at flip=false vs 0.444 flipped — head-first both ways.
- **Channels:** tree files replaced (6); `art-inline.js`
  payloads replaced for the same 6 keys (none added/removed);
  the `HV2.EMBED_ART_178` DATA block: the 5 sprite keys
  appended (121 -> 126 keys) and the `portrait_last_harthall`
  payload replaced IN PLACE (it was already a DATA key from
  batch 23 / build 185 — census unchanged for that key; kill
  switch intact; the other 120 pre-existing payloads
  byte-unchanged); HV122 sprite-meta bytes and ART_META
  portrait bytes updated to the new files' exact sizes
  (w/h/kind unchanged). Static audit: build 214 minus the
  intended substitutions reproduces build 190's hv.js and
  art-inline.js byte-exactly.
- **Tuning:** NO change. The HARTHALL_161 module's own
  heightOf (56 x HV161_META h/360) is untouched; the
  production-draw A/B vs build 190 lands every pose on the
  same ground line: stand / walk1 / walk2 / swing footY+3 in
  both builds, down footY+2 in both builds. Width/height
  deltas are the approved redesign inside the same canvases.
- Bookkeeping: `HV_BUILD_162` "190"->"214"; sw.js cache
  `hv-final4-214`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  05877b2b88) in index.html + sw.js. hv.js 8,648,545 ->
  8,842,661 bytes. NOT pushed — local commit only, per Nick's
  hold ruling. No gameplay, tuning, or world changes.
- **NOT REACHED (scoped):** the down pose through the genuine
  kill path (scripted `hp=0` doesn't trigger death processing)
  — proven through the production `hv122Draw` entry instead,
  as in builds 192/196/198/202/210. Everything else reached:
  he stands in the Under-Karst's NATURAL cast (boss, hp 300,
  alive, nameplated beside the hero in the lantern light);
  `hv161PoseKey` exercised live on him — idle -> base sprite,
  moving -> walk1/walk2 alternating on the distance phase,
  winding -> swing; and his dialogue portrait verified in a
  REAL dialogue (`G.openDialog("last_harthall")` — the
  finale's own call): the panel's portrait <img> is
  hash-identical to the wired payload, beside his fall line,
  advancing to "We raised that hall..." on E.


## Build 215 (Gandalf, Dec 21, 2026) — Batch 27 Critters (59 pcs) + fly_b flap frames wired, LOCAL ONLY (not pushed)

- **Batch:** Batch 27 Critters, approved by Nick Dec 21, 2026. 36 sprites
  (31 replacements + the 5 NEW `fly_b` downstroke frames) and 23 journal
  cards, staged at `hollow-veil-art-rework/creatures/batch27-critters/`
  (MANIFEST.md). All 59 installed as-is, NOT re-keyed, no mirroring.
  Channels: tree files (54 replaced + 5 new); `art-inline.js` payloads
  replaced for the 54 existing keys and 5 fly_b assignments appended
  (588 → 593); `HV2.EMBED_ART_178` DATA extended 121 → 180 keys (all 59
  appended, kill switch intact, zero pre-existing payloads changed);
  sw.js precache gained the 5 fly_b files. Static audit: build 215 hv.js
  minus the intended substitutions reproduces build 190's hv.js
  byte-exactly; every embed + inline payload decodes byte-identical to
  the staged masters.
- **The fly_b hook (the build 174 debt, paid):** build 174 approximated
  the flap by squashing/bobbing the single `_fly` frame. The 5 painted
  downstroke frames (`c129_{crow,cardinal,jay,sparrow,heron}_fly_b`, each
  at its `_fly` canvas dims) are now registered in HV129_ART,
  HV129_ART_META, ART129 (entries copied from their `_fly` partners),
  art-inline, embed and precache. The code change is three lines:
  `art129Key` returns `<kind>_fly_b` instead of `<kind>_fly` on the
  half of the flap cycle where `Math.sin((c.phase||0)*flut) < 0` — the
  same phase 174's squash rides — for the four FLY130 kinds and for the
  heron's lift pose; and drawArt129's `fl174` key test is widened to the
  `_b` keys so both real frames receive 174's identical pitch + bob.
  Kill switch: `HV2.FLAP_FRAMES_215 = false` restores the 174
  single-frame approximation exactly. The vulture keeps its soaring
  single frame (it was never in the 174 flap set; its fly_b stays
  optional on Nick's word, per the batch manifest).
- **HV129_ART_META made exact (pre-existing staleness corrected):**
  build 190's table carried stale bytes for all 29 tabled critter
  sprites (~2× the tree files — it was never kept exact for critters)
  and had NO entries for `c129_cat_walk_a/b` (paths added by build 160).
  All 29 bytes now equal the staged files, the two cat-walk entries are
  added, and the 5 fly_b entries are registered — the table is complete
  (36) and exact. ART_META bytes for the 23 critter cards updated
  (that table was already exact vs the old tree files).
- **Anchor re-check (batch manifest framing note, standing rule 5):**
  the perched birds now stand on a short twig where the outgoing art
  stood on a ground nub. Alpha margins measured old-vs-new for all 21
  bot-anchored ART129 sprites: bottom-margin deltas 0–1 canvas px
  (≤0.38 game px at draw scale) and centre-offset deltas ≤0.17 game px —
  the batch framed the twig into the nub's bottom band, so NO bot/mid
  changes. The four flagged kinds (cardinal, jay, whip, owl) were
  additionally A/B'd through the production draw path in the build test:
  ground line identical to build 190.
- **Loader note (pre-existing architecture, unchanged):** critter
  sprites resolve through HV129_ART tree paths in `art129Img`; the
  embed loop does not feed HV129_ART. The 59 keys are nevertheless in
  embed + inline for channel parity (the critter CARDS do resolve
  through HV2.ART, where the embed channel is decisive — see the build
  test's blocked run). Consolidation may wire HV129_ART to the embed
  channel; this build does not change loader behaviour beyond the
  flap hook.
- Bookkeeping: `HV_BUILD_162` "190"→"215"; sw.js cache `hv-final4-215`;
  hv.js `?v=` hash recomputed (SHA-1 first-10: bc85dbda5d) in
  index.html + sw.js. hv.js 8,648,545 → 9,743,914 bytes. NOT pushed —
  local commit only, per Nick's hold ruling.


## Build 216 (Gandalf, Dec 21, 2026) — Wording fixes: Whitey the fish, Momo no pumpkin (text only), LOCAL ONLY (not pushed)

- **Why:** two text-vs-art mismatches Nick flagged during the creature
  campaign and authorised fixing Dec 21, 2026 ("Fix the wording").
  Build 198's Whitey art (Plate IX) is a true fish, but his boss line
  still described the old multi-horned plated art. Build 199's Momo
  art (Haints plate) is the classic shaggy figure with two orange
  eyes, but the text still called him "pumpkin-headed" (the pumpkin
  set is an unwired alternate). Text only — no art, no mechanics,
  no numbers changed.
- **Whitey — changed lines (verbatim):**
  - BESTIARY_LORE (`whitey:`): "A pale horned **serpent** of the
    underground river, white as a drowned moon." → "A pale horned
    **fish** of the underground river, white as a drowned moon."
    (One word: he is a fish now, not a serpent; the single forehead
    horn stays, so "horned" stays.)
  - Boss line ×3 (all three boss-line tables): "A grey-white horned
    beast of the underground river, **spined and plated**, pale as a
    drowned moon." → "A grey-white horned beast of the underground
    river, **spined and scaled**, pale as a drowned moon." ("Plated"
    is gone — he is scaled, not armored; "spined" stays because the
    spiny dorsal makes it true.)
  - Found and LEFT: the enemy-def desc — "The pale river-thing the
    boatmen told on. A long back, a slow stroke, a waking in the
    flooded towns." No false trait in it; a long back and a slow
    stroke are true of the fish. Chapter/hint entries name him only.
- **Momo — changed lines (verbatim):**
  - Enemy-def desc: "A **pumpkin-headed** walker of the river
    bottoms, three-toed, and shy of a crowd." → "A **shaggy** walker
    of the river bottoms, **face lost in his hair but for two orange
    eyes**, three-toed, and shy of a crowd."
  - BESTIARY_LORE (`momo:`) first sentence: identical change to the
    desc above (the rest of the entry — the flat black stone — is
    untouched).
  - Boss line ×2 (both boss-line tables that carry him): "**Pumpkin-
    headed** and three-toed, the old Missouri walker come up the
    river." → "**All hair and two orange eyes**, three-toed, the old
    Missouri walker come up the river."
  - Quest journal, `bottoms_walker` ask stage: "Cole has heard
    something **pumpkin-headed** in the wisp bottoms, three-toed,
    shy of a crowd." → "Cole has heard something **all hair and two
    orange eyes** in the wisp bottoms, three-toed, shy of a crowd."
  - Ferryman Cole dialogue (`walker` node): "**Pumpkin-headed** and
    three-toed, was it?" → "**All hair and two orange eyes**,
    three-toed, was it?" (Rest of the line untouched.)
  - Found and LEFT: the quest's done-stage journal ("I met the
    bottoms walker. A flat black stone, scored three times, is the
    only proof I kept.") and the Momo's River Stone item flavor —
    neither describes his appearance. Name/title surfaces ("Bottoms
    Walker") are names, not appearance.
- **Audit:** after the edits, hv.js contains ZERO "pumpkin"
  occurrences anywhere. "Plated" survives only in the armadillo
  critter lore ("A plated pilgrim of the dusk roads") — a different
  creature, and true of it. "Serpent" survives only in the joint-
  snake/hoop-snake sign text — not Whitey. (A case-insensitive
  "plated" match inside art-inline.js is base64 payload bytes, not
  text.)
- Bookkeeping: `HV_BUILD_162` "190"→"216"; sw.js cache
  `hv-final4-216`; hv.js `?v=` hash recomputed (SHA-1 first-10:
  3185278dd5) in index.html + sw.js. hv.js 8,648,545 → 8,648,651
  bytes (+106, the longer Momo sentences). `node --check` clean.
  NOT pushed — local commit only, per Nick's hold ruling; sibling
  of the 191–215 lines off build 190, sequenced at consolidation.


## Build 182 (Gandalf, Dec 21, 2026) — Journal witnessing, Places section, and the 23 story moments — LOCAL ONLY, not pushed

Implements the two finish-prep specs Nick commissioned: the field-journal
reconciliation (`hollow-veil-finish-prep/journal-audit.md`) and one story
moment per outdoor area (`hollow-veil-finish-prep/story-moments-spec.md`).
The three build-177 scarred marks are untouched (KEEP per spec; regression
verified end to end). Kill switch for the whole layer:
`HV2.JOURNAL_WITNESS_182 = false`.

- **(a) Beasts unlock on WITNESS, not at spawn.** The Journal install
  wrapper on `Game.spawnArea` no longer grants `"seen"` for every spawned
  entity (in-place edit). A new tick on `HV2.Ambient.tick` (the same hook
  the critter proximity fill uses) grants `"seen"` the first time a live
  beast comes within 460 px of the player — the critter radius. Defeat /
  spare upgrades unchanged; critter, item, and folklore triggers
  unchanged. Proven both directions in a live browser: at 834 px in the
  Den the Howler stayed unseen after a wait; at 200 px it was seen.
- **(b) Fills announce themselves.** First `"seen"` per beast, first
  critter mark, and first item mark each raise one toast in the game's
  own register — "The Hill Book takes a name — <Name>." — throttled to
  one per channel (beast / critter / item) per 6 s of wall time, play
  mode only, never in previews. (First implementation throttled on
  `state.playTime`, which barely advances outside play; caught in
  testing and switched to wall time + per-channel windows so a critter
  marked in the same second can't eat a beast's line. Recorded
  `UI.toast` calls in the Den include the Howler's line verbatim.)
- **(c) HillBook ↔ Journal overlap: cross-linked (audit option a).**
  The audit listed three options cheapest-first and flagged the deeper
  ones as Nick's call, so the cheapest was built: the HillBook gains a
  "The written account" button that opens the Journal, and the Journal
  gains "See the plates in the Hill Book." Both links are re-asserted
  by a MutationObserver because the book re-paints its innerHTML on
  every tab turn. Options (b) fold-in and (c) rename were NOT taken —
  they remain Nick's decision.
- **(d) Places section.** `HillBook.sections` is now
  `["haints","critters","items","places"]` (in-place edits: sections,
  LABELS, catalog and knownOf branches, and `state.places` init in
  `Book.ensure` — old saves gain an empty Places, no format break).
  The catalog is built from the area registry (all 33 areas): name,
  subtitle, `mm_<area>` plate — the mm paths are registered into
  `HV2.ART` by the patch because the Art registry never carried them
  (the world map keeps its own private map). A place is written when
  the player visits the area (same tick) and its page gains the
  moment's line once the area's story moment is done. Unknown places
  keep the book's ink treatment, name and subtitle hidden.
- **Story moments — all 23 new ones**, on the marks model
  (witness walk-over → USE → `<area>_seen` / `<area>_moment` flags +
  journal line + Places payoff), implemented as one data table +
  a `HV2.tryStoryUse` wrapper that runs only after the original
  branches decline, so the marks, Annie's leaf, and the hearth mark
  keep their exact behavior. Anchors were taken from the area
  registry itself (spawns, NPCs, caches, buildings), witness radii
  5–6 tiles, USE radii 3–4. Time gates reuse the game's daypart
  fractions (night <.25/>.78 as in `nightNow`; dusk .64–.88; morning
  .20–.42; ferry dusk-or-night), with a spoken hint toast when USE is
  pressed outside the window. XP 40 per moment (25 spring, 60 Den and
  Glade), granted once via a flag, same scale as the marks.
  - Yarrow Crossing (well-curb names), Post Oak Ridge (a cry too far),
    Cedar Glade (joints in the path), Crooked River (dusk dog),
    Ila's Cabin (spring — heals 25% of hpMax, once per day), Sinkhole
    Country (the sink that breathes), The Crossroads (night, one
    note), Bald Knob (the hood on the post), Stillhouse Hollow (sour
    mash), Drowned Shore (dusk church-step), Lead Camp (the ticking
    rod), White-Stag Woods (blue smoke), Howler Run (the echo),
    Ferry Crossing (dusk/night bell), Wisp Bottoms (night, hold the
    path), High Ledge (morning, the county named), The Gallows (a
    nail in the oak — journal only; the carryable-curio option stays
    Nick's call, not assumed), Harthall Ruins (the lit window),
    Bushwhack Camp (the dishonest fire), Howler's Den (the threshold
    — a frame around the boss, never a gate; text reads pre- or
    post-settling from the bestiary row), Flowering Glade (waiting
    with the white deer — USE beside the living Snawfus completes it
    through the existing `"spare"` unlock; if the beast is already
    settled, a quieter variant line is used), Hanging Hollow (gone
    when you look — witness at the draw mouth, USE at the county oak;
    Annie's quest branch in the original `tryStoryUse` still wins
    that spot while it is active).
  - **Burned Mill — the spec's uncertainty resolved by reading the
    flag:** the branch keys off `state.flags.fire_taught`, which
    proved plainly readable (it is set by Ila's dialogue), so the full
    branch shipped instead of the dim-only fallback: untaught, the
    spark only dims (journal line points to Ila; the moment does NOT
    complete and can be finished later); taught, USE speaks the fire
    out and the moment completes. Both paths tested end to end.
  - **Wisp Bottoms — the spec's uncertainty resolved by the code:**
    the Bottoms Walker (momo) spawn extraction was partial in the
    spec's source pass; the registry confirms momo spawns in
    `wisp_bottoms` at (30,26). The moment itself is the wisp light,
    as specced; no fallback was needed.
  - Cedar Glade's "Ila acknowledgement" and Bald Knob's "Wren line"
    are carried by one-time voice toasts fired the next time the
    player opens Ila's / Wren's dialogue after the moment (flags
    `glade_word_given` / `knob_word_given`), rather than by editing
    dialogue nodes.
- **Opening hook:** only what this work naturally touches was built —
  the Yarrow well moment in the opening area and the Post Oak cry on
  the first road out. No other opening changes were invented; see the
  build-182 test report for the still-owed list.
- Bookkeeping: `HV_BUILD_162` "181"→"182"; sw.js cache
  `hv-final4-182`; hv.js `?v=` recomputed (SHA-1 first-10:
  209c8e8a52) in index.html + sw.js. hv.js 4,543,607 → 4,565,155
  bytes. LOCAL ONLY — nothing pushed; Nick approves live builds
  separately.


## Build 182 addendum — the two books folded into one (Dec 21, 2026)

- **Nick's decision (Dec 21, 2026): "Fold them into one book"** — journal
  audit option (b) over the build-182 cross-links (option a). The Hill
  Book is now the game's only book surface.
- The unified book carries **nine sections in one tab bar**: the four
  plate sections (Haints, Critters, Items, Places) plus the Journal's
  five leaves as folio sections rendered by the Journal's own tab
  renderers — **Accounts** (beasts), **Lore** (folklore), **Stamps**
  (marks), **Roads** (quests + the dated log Pages), **People**
  (companions). Folio sections keep the Journal's content and running
  tallies; plate counts and the Goals panel are untouched (the folio
  never enters `Book.sections` / `Book.counts`).
- Roads and People were folded in as well: retiring the Journal panel
  entirely would otherwise have orphaned quest tracking and companion
  management, which lived only on that surface. Roads quest cards keep
  their click-to-track wiring; People's send-home buttons keep working
  (the Companions module's own handler), with a repaint so the leaf
  reflects the change.
- **Entry points:** pause shows a single "Hill Book" button (the
  separate Journal button is retired); the hotkeys (Shift+J / L) and
  every `Game.openJournal` / `UI.showJournal` caller — including the
  title-screen feature previews (feat-journal → People, feat-bestiary
  → Accounts) — land on the one book. No `.hv-journal` panel is
  reachable anymore.
- **Cross-links removed:** the build-182 layer's section (c) — the
  in-book cross-link buttons and their MutationObserver — is excised;
  one book needs no bridges to itself.
- Implementation is an appended patch layer (house style), kill switch
  `HV2.BOOK_FOLD_183 = false` restores the two-surface behavior. The
  tab bar wraps to two rows so all nine tabs fit the book's width.
  **No state fields changed** — bestiary / folklore / stamps / journal
  log / places read and write exactly as before, so saves written by
  the two-book build load intact (verified: a pre-fold save's counts,
  log lines, places and stamps are identical in the folded build, and
  its writing shows in Accounts / Roads / Places).
- Known deltas: Escape no longer closes the book on the hotkey path
  (the book's Close button is the exit — same as the Hill Book before
  the fold; Nick plays on iPhone, no Escape key); the old journal's
  decorative "Road Back" progress box no longer appears in the book
  (its numbers live in the section running lines and the Goals panel).
- Bookkeeping: build string stays "182" (renumbering happens at stack
  consolidation); sw.js cache stays `hv-final4-182`; hv.js `?v=`
  recomputed (SHA-1 first-10: 99ce8bb460) in index.html + sw.js.
  hv.js 4,565,155 → 4,571,116 bytes. LOCAL ONLY — nothing pushed.

## Build 217 (Gandalf, Dec 21–22, 2026) — CONSOLIDATION: the whole finish-campaign stack in one build, LOCAL ONLY (not pushed)

- What this is: every local sibling build since 181-live folded into ONE build
  on top of the build-190 base (d948d2b), per
  `~/workspace/hollow-veil-finish-prep/consolidation-plan.md`. Nick ships it
  himself via Working Copy (planned Dec 28–29, inside the Pro trial window).
  Nothing pushed, nothing deployed; live stays build 181 until he pushes.
- Folded in, in order: 186 (Veil-shot teaching toast), 188 (throw-toast fix),
  191 Snawfus, 194 (Snawfus journal thumb, right after 191), 192 Gowrow,
  193 Wampus Cat, 195 Spook Light, 196 Crossroads Fiddler, 197 Hoop Snake,
  198 White River Monster, 199 Momo (plate art), 203 (Momo eye brightening,
  right after 199), 200 Jonas Peck, 201 Bolin Shade, 202 Under-Stone,
  205 (Under-Stone eye brightening, right after 202), 204 Joint-Snake,
  206 Whelp & the dogs, 211 (whelp eye brightening, right after 206),
  207 Smalls, 208 Hog/Hag/Still-Hand, 209 Thief & Riders, 210 Rawhead & the
  War Shades, 212 Haints of Place, 213 Under-Country, 214 The Last Harthall,
  215 Critters + fly_b flap frames, 216 wording fixes (Whitey the fish, Momo
  de-pumpkined), then the journal line LAST (182 journal witnessing + Places
  + 23 story moments, and the book fold — one Hill Book), 3-way off the
  181-live base. The people line (182/184/185/187/189/190) is the base itself.
- Method: every transplant applied as exact string pairs derived by chunk
  diff (hv.js), key-union deltas (embed DATA + art-inline.js), and wholesale
  tree files. The machinery was validated first: all 27 transplants reproduce
  their original commits BYTE-FOR-BYTE from their parents (27/27). Sibling
  bookkeeping (their PATCHES sections' build numbers, their sw/?v= lines)
  discarded; each sibling's PATCHES section text is carried above in order.
- Census: embed DATA 352 keys (the plan's ~293 projection was an undercount;
  the key-union of the shipped siblings is authoritative), art-inline.js
  588 keys, tree = inline = embed byte-equal for every key with a tree file.
  hv.js 30,785,238 bytes; art-inline.js 41,897,864 bytes; 241 files changed
  vs the 190 base. Build string 217; sw cache `hv-final4-217`; `?v=`
  c823f7c2d2 (SHA-1 first-10 of the final hv.js) in index.html + sw.js.
  node --check clean on hv.js / art-inline.js / sw.js.
- phTick FIX (the one code change beyond the transplants): the Porch Haint's
  hv160 tick wrapper set its `_hv160` flag via Object.assign, but the two
  build-167 tick wrappers applied after it (tap-walk, lantern-cone) replaced
  `G.tick` WITHOUT copying properties — in the shipped order the flag was
  lost, so patchPorch re-wrapped on every check and the haint's state machine
  could be orphaned. Both 167 wrappers now end with the house-pattern
  `Object.assign(G.tick,origTick)`. Proof (build 217, headless Chromium):
  flag reads true; with the Widow's Bluff intro card dismissed (mode "play" —
  the wrapper's own gate; the 212-era drives ticked in "card" mode, which is
  why the cycle looked dead there too), a spawned Porch Haint runs the full
  cycle end-to-end: _ph160 "sit" (linger 0→2.2 at hero range) → "rise"
  (HV160_ROCKERS gains the anchor entry) → "walk" (ai "rush", speed 115,
  position changes, walk1/walk2 poses alternate, _phWalk accumulates).
- Regression (all PASS, zero page errors anywhere): title + pause read
  "Build 217"; Lara spot matrix pixel-exact (B walk2/walk4 opaque 40,513);
  green-robe Ila 23,521 opaque exact; Cole strip 435×194; Howler Den entry +
  canon boss card; Widow's Bluff mark read by real interact (bluff_seen +
  bluff_traced) with the 187-regime glow (pctHot 0); 186 teach toast fires
  exactly once at first close range; 188 throw — silent on empty world, foe
  in reach gives "Veil-shot: nothing in reach to throw at."; 194 Snawfus
  thumb in the book; Joint-Snake splits at ≤45% HP (bits 0→2, splitDone);
  Spook Light night interact sets promenade_seen + promenade_light_watched;
  eye fixes present byte-exact (217 sprite files sha-identical to the
  approved 203/205/211 worktrees, all differing from 190; Under-Stone teal
  pixel count 434→792 in A/B sampling); real dialogues — Under-Stone,
  Jonas Peck (portrait img exactly the new 384×480 payload), Last Harthall;
  every boss_/monster_/haint_ card in the census opens src-exact via
  Game.showArtCard (0 failures); monster_hitch_girl_121 absent; wisp
  HV158_META intact (bytes 22,748, 284×360, down bytes 1,962, as in 212).
- Journal + fold suites: 19/19 and 33/33 PASS — witnessing at 460 px,
  first-fill toasts, Places 33 areas, 23 story moments, the single folded
  Hill Book (no separate Journal entry, cross-links removed), save pair.
- Flap (215): network-level proof — with HV2.FLAP_FRAMES_215 on, the
  down-stroke fetches c129_jay_fly_b.webp and c129_cardinal_fly_b.webp;
  with the switch off, only the base _fly frames are requested.
- Blocked-embed proof: with EVERY art/*.webp request and art-inline.js
  404-armed, all 352 embed keys still serve as data URIs (ART === EMBED
  352/352, all decode), the Howler boss card opens, and hv122Draw draws the
  Ridge Howler (3,289 opaque px). 183 tree-path requests were attempted and
  blocked (title keyart, chapter plates, c122/c129 sprite files) — those
  channels are tree-fed by the game's pre-existing architecture and load
  from the tree in normal operation; the embed channel's 352 keys are the
  ones proven network-independent.
- 33-area sweep: every area loads with its correct id, hero + cast present,
  zero page errors (day pass all 33; night pass the 24 outdoor areas); one
  save → reload → CONTINUE cycle mid-sweep: marker flag and Places
  (17/33 visited) persisted through the reload.
- Carried NOT REACHED (unchanged, for Nick's iPhone playthrough): down poses
  through the genuine kill path (harness limitation in every build's tests;
  corpses proven via the production hv122Draw path); Nick's pending iPhone
  judgements (night pullback step 2, dusk/dawn in the wild, cave depth +
  Under-Karst performance, two-frame flap quality, crow landing, build 181
  title look, re-added shortcut icon, Lara as hooded hero on the title).
  One probe artifact, not a defect: an early probe flagged
  critter_whip "tree!=embed" — its region slice clipped the final DATA
  entry's closing quote; byte-level audit shows tree = inline = embed =
  build 215's payload (sha 65c2fa8f8f).
- Bookkeeping: LOCAL ONLY — nothing pushed. Ships via Working Copy from the
  staged package (manifest in ~/workspace/hollow-veil-217-test/).

## Build 218 — hound walk frames + mark-read gate (fix build)

Local fix branch `gandalf-218-local` off build 217 (`dc6eced`), from the
Dec 22 cloud sweep suspects + Nick's own iPhone finding. Two code fixes,
two suspects cleared as working-as-designed, one report-only. No game
text, dialogue, or lore wording changed.

### 1. Hound walk frames (Nick-confirmed iPhone defect — FIXED)

The ambient porch hound (Yarrow Crossing + Ila's Cabin) slid across the
ground in his laying pose while the motion layer's prowl routine moved
him: `art129Key` had moving branches for birds, deer and the cat, but
none for the hound, so he always drew the single laying sprite
`c129_hound`. Nick chose painted frames (the cat's build-215 treatment).
- art129Key: hound branch — while `c._mv.moving` (motion.js trackPhase)
  and the frame set is registered, alternates `c129_hound_walk_a` /
  `c129_hound_walk_b` on the critter's movement phase; kill switch
  `HV2.HOUND_WALK_218`; any missing piece falls back to the laying
  sprite, so the build stays correct without the art.
- Both frames installed (Nick approved walk_a Dec 22; walk_b same
  pipeline): `art/c129_hound_walk_a.webp` (3,102 B) +
  `art/c129_hound_walk_b.webp` (3,194 B), 121x64 RGBA — ART129 anchor
  entries (copied from the base hound: s .331, mid -.5, bot 25, v 130;
  ground-line tuning is Nick's phone judgement), HV129_ART_META,
  HV129_ART paths, art-inline.js assignments, DATA embed (census
  352 -> 354), sw.js precache.
- Tests: fallback proven (walk keys deleted in-page: laying sprite
  still renders while moving); both files fetch HTTP 200 and decode;
  alternation proven with controlled solid-colour art swapped into the
  two keys — 90 production-draw frames under real displacement: walk_a
  45, walk_b 44, 1 transitional. Real-art look is Nick's phone check.

### 2. Mark-read toast fired without recording (FIXED)

Pressing USE anywhere in Pine Churchyard / Widow's Bluff / Devil's
Promenade toasted "Mark read: ... (0/3)" while nothing recorded: the
base interact's area-wide mark branches set the `*_seen` flag and
toasted unconditionally, and the hv103 layer's freeze-guard silently
swallowed the flag set (the designed interaction is standing on the
stone — `HV2.readMarkHere` / `MARK_SPOTS`). The three base branches
now also require `HV2.atMarkSpot(area, tile)` when the mark layer is
active (kill-switch-off preserves the original area-wide behaviour).
Tests: off-spot USE in all three areas records nothing and fires no
toast; on-stone USE at Pine Churchyard sets church_seen, count 1,
toast "Mark read: Pine Churchyard (1/3)".

### 3. Simple Poultice — NOT A BUG (working as designed)

Proven by execution, not just reading: a Yarb Doctor at 28/112 Blood
pressed hotbar slot 1 and healed to 50/112 — exactly 22 = the rank-1
20%-of-max fraction, instant, via `HV2.healUnit` (the heal is instant
in code; the over-time wording in the mechanics note is the disputed
reading, flagged there already). Full-Blood guard spent 0 veil and
toasted. Wake-after-death restores 60% Normal / 40% Hard by design.
The sweep's no-heal observation most likely hit the cast cost gate
(veil 6 / stam 4 after the Gallows fight) or a non-play-mode press;
its "~25% Blood" estimates contradict the 60% wake code, so its Blood
readings were unreliable. No change.

### 4. Unwritten-page art — deliberate design, NOT changed

The folded Hill Book renders unwritten entries with the real plate
under the `is-ink` treatment (sepia / desaturated / blurred / faded —
the sketch-until-met look), in the leaf and the index thumbnails
alike. Report-only per Nick's call; renderer untouched.

### 5. Touch controls vanishing in the cloud sweep — NOT A BUG

Code audit: only three functions touch `#touch` (showTouchPlay rebuild,
hideTouch, showRhythmTouch); hideTouch is called only by non-play
overlays (title, rhythm end, credits, tally), and every return-to-play
transition re-shows — including the wake path (`maybeShowTouch`). No
combat/death path hides them permanently. Behaviour test (touch
context): controls render in play, hide on hideTouch, and are rebuilt
by maybeShowTouch. The sweep's loss was the desktop cloud browser: the
touch gate (`shouldUseTouch`) never opens there without a real touch,
and once the sweep reloaded, nothing re-armed it. No change.

### Bookkeeping

- Build string 218; hv.js SHA-1 (first 10) `e40ff81154` in index.html
  + sw.js; cache `hv-final4-218`; hv.js 30,794,498 B; embed census 354.
- `node --check` clean on hv.js / art-inline.js / sw.js. Tests in
  ~/workspace/hollow-veil-218-test/ (run218*.js, results-*.json).
- LOCAL ONLY — nothing pushed. Nick ships via Working Copy.
