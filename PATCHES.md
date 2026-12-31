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

## Build 219 — hound walk scale + ghosted NPC sprite repairs (fix build)

Local fix branch `gandalf-219-local` off build 218 (`0d75ccf`), from
Nick's Dec 22 iPhone play of the live 218: the dog walked but rendered
much smaller than laying down, and two townsfolk near him read as
half-invisible. Both mechanisms pinned in
~/workspace/hollow-veil-219-investigate/REPORT.md before any change.
No game text, dialogue, or lore wording changed.

### 1. Hound walk scale (FIXED)

`drawArt129` sizes a critter sprite as natural pixels x the ART129 `s`
value; build 218 copied the laying hound's `s:.331` onto the walk
frames, whose canvases are smaller (121x64 vs 152x115), so the walking
dog drew at ~0.68x body height / ~half the screen area of the laying
dog. Fix is the one number: ART129 `hound_walk_a` / `hound_walk_b`
`s:.331 -> .46` (between the length-match 0.44 and height-match 0.49
targets). `mid`/`bot` untouched — all three sprites are flush with
their canvas bottoms and the draw is bottom-anchored, so the ground
line does not move. The laying `hound` entry is unchanged. Feel and
final size are Nick's phone judgement.

### 2. Ghosted townsfolk sprites — Cald, Mara, Sexton (FIXED)

Not a code fade: no draw path fades town NPCs. The paint itself was
missing — in `spr122_npc_cald(+_side)`, `spr122_npc_mara(+_side)` and
`spr122_npc_sexton(+_side)` the pale coat/dress areas were keyed to
near-zero alpha during sprite production (painted fraction 0.10–0.13
vs 0.44–0.76 for healthy sprites), leaving solid head/hands/props over
a see-through body. All six sprites repainted/re-keyed with the body
paint fully opaque (staged at hollow-veil-art-rework/people-first/
batch27-cald, batch28-mara, batch29-sexton; Cald side-view is the
owner-approved sample). Same canvas dimensions as the originals;
painted fractions now 0.51–0.81. Files replaced in `art/` under their
existing names, embedded copies refreshed to match byte-for-byte
(hv.js EMBED_ART_178 DATA + art-inline.js ART_INLINE), and
HV122_SPRITE_META byte counts updated (dimensions unchanged). No code
change — the draw path was faithfully showing defective art.

### Bookkeeping

- Build string 219; hv.js SHA-1 (first 10) `7cb42f3b46` in index.html
  + sw.js; cache `hv-final4-219`; hv.js 31,076,840 B; embed census 354
  (no new keys — six values refreshed).
- `node --check` clean on hv.js / art-inline.js / sw.js.
- LOCAL ONLY — nothing pushed. Nick ships via Working Copy.

## Build 219 addendum — final defect pass (Dec 25, 2026)

Four standing items investigated in code; two were real and are fixed
here, two did not exist in the current code and were left untouched.
Still build 219 (cache name unchanged); hv.js SHA-1 (first 10) is now
`11e6c5c5a6` in index.html + sw.js, superseding `7cb42f3b46` above.
Full evidence: `~/workspace/hollow-veil-219-fix/REPORT.md` addendum.

### Fixed — Will-o'-the-Wisp death art never reached the game

The wisp's down pose fired correctly (hv152), but the art actually
served for `spr122_haint_wisp_down` was the old 1,962-byte near-invisible
streak (138×53, ~24% painted, avg brightness 28). Build 158 designated a
proper ember-pile replacement (`spr122_haint_wisp_down-2.webp`, 19,268 B,
158×211) and repointed the sprite path, but build 178's embed snapshot —
which overwrites sprite paths with its baked data URIs at runtime —
carried the old file's bytes, and the META entries (base
HV122_SPRITE_META + HV158_META) kept the old file's dimensions, so the
draw math also targeted the streak. The wisp read as vanishing on death.
Fix, mirroring the NPC sprite repair above: `art/spr122_haint_wisp_down.webp`
now holds the v2 ember bytes; the embedded copies in hv.js
(EMBED_ART_178 DATA) and art-inline.js (ART_INLINE) refreshed to match
byte-for-byte; both META entries corrected to bytes 19268, w 158, h 211.
(The wisp's flee/despawn half was already fixed by build 158 itself —
WISP_STAY_158 set its AI from skittish to melee; verified on spawn.)

### Fixed — Under-Karst finale objective banner fell back to generic

`HV2.nextHint` (the hv53 replacement the quest banner reads) had no
branch for the descended finale state: once `flags.descended` is set
(on entering the Under-Karst) and before the Under-Stone is faced
(`ending_pending`), every earlier branch falls through to the generic
"Talk to folks in Yarrow Crossing (look for the ! over them)." — the
descend-guidance branch only covers the not-yet-descended state. One
branch added after the ending-pending line, reusing the function's own
existing wording for this objective (no new text): in the Under-Karst,
"Find the Under-Stone in the Under-Karst."; elsewhere, the travel form
of the same line.

### Fixed — autosave now also fires on area transitions

The periodic autosave (20 s interval / pagehide / visibility) can lose
minutes when the app or browser is hard-killed before a tick fires
(Dec 22, 2026 harness playthrough lost a death, a respawn and two area
crossings). Appended patch layer (kill switch
`HV2.AUTOSAVE_AREA_219 = false`) wraps `Game.enterArea` to call the
existing `HV2.Save.autosave` under the same guards the periodic saver
uses. Save format untouched; older saves load unchanged.

### Investigated — NOT present in current code, no change

- Cave Creeper death: the full hv152 treatment (down pose, ~3.4 s lie)
  fires and renders today — verified by state sampling and screenshots
  in the Fog Caves, via both the damage chain and the real
  `Game.attack()` path, matching the feral-dog control. The hv155-era
  instant vanish does not reproduce.
- Crooked River cottonmouth entry hazard: the nearest cottonmouth
  spawn is 516 px from the Yarrow arrival (345 px is the area's
  tightest arrival clearance, vs 32–200 px elsewhere in the game),
  and an unattended arrival stood untouched for 150 s — the snakes
  never move while the player is away. No spawn sits ~35 px from any
  Crooked River entry.

## Build 220 — UI SAMPLE: "Lantern Glass" modern UI (Dec 25, 2026)

A SAMPLE, built for Nick's verdict before any full rollout. Nick's
direction (Dec 25, 2026): the menus / journal / touch controls / attack
buttons feel like "PowerPoint"; every screen may change completely —
fluid, modern, like thought went into it. Layout constraint lifted the
same evening: no muscle memory to protect; design the best phone UI.

Design language: deep ink-glass panels with hairline lantern-gold rims,
soft layered shadows, rounded corners (11–20 px), gradient meter fills
with a top sheen, small-caps letterspaced labels, Avenir Next for UI
chrome (Palatino stays for in-world text). Palette is the game's own:
parchment, ink, lantern amber, deep green/brown.

What the sample covers:
- Title screen (DOM/CSS): softened wordmark shadow/glow, modern
  letterspaced menu items with a fading radial highlight, new panel +
  button skin on the title sheets (Saves etc.).
- Pause menu (DOM/CSS): the pause panel and its buttons reskinned
  (scoped to the pause panel only via :has(#pmain)) — rounded parchment
  glass, soft shadows, entrance rise/fade.
- Touch controls (DOM/CSS): the 3×2 grid of identical circles is gone.
  A thumb-arc cluster: ATK 84 px ember under the thumb, USE 66 px gold,
  DODGE 62, SKILL 58, PACK/MENU 54 px quiet bark, all smoked-glass with
  soft press states (scale .92). Compact arc under landscape phones.
  Joystick keeps its size/position (its JS measures the live rect and
  hardcodes the knob home at 42 px) — paint only: smoked disc, quiet
  cardinal ticks, soft-shadow parchment knob.
- Canvas HUD (hv.js paint only, same geometry): _ironFrame is now a
  rounded gradient glass frame (HUD panel, hotbar frame, minimap frame
  all share it); bars are rounded tracks with clipped gradient fills
  and sheen (both the full panel and the slim portrait strip); hotbar
  slots are rounded gradient wells; the minimap area-name plate is
  rounded; the quest scroll strip gains a soft drop shadow and a
  paper gradient. Kill switch: HV2.UI_220 = false restores the legacy
  iron-frame paint; the DOM skin is gated by the html.hv220 class.

No game logic, wording, world rendering or sprites changed. The
journal/book, skills, pack/inventory, county map, dialogue boxes,
settings, save slots and ending screens keep the legacy skin in this
sample — they are the rollout list if Nick approves the language.

### Build 220 — FULL ROLLOUT + palette decision (Dec 25, 2026)

Nick approved the sample, then set the palette by answer card:
**ink-green glass everywhere — one material, gold as the only warm
accent.** The cream/parchment panel material is retired, retroactively
on the sample surfaces too. Paper survives only inside the in-world
journal book's page area (`.kb-paper` / `.cb-paper`).

Sample retrofits (index.html, in the sample block):
- Pause panel + title sheets: parchment gradient → ink-green glass
  gradient, gold-rim border, light text.
- Pause/title buttons: bark gradient → the same glass gradient as the
  generic buttons; hover/active shadows re-based on black.
- Pause "next" slate: parchment tint → glass inset.
- Touch PACK/MENU buttons: bark radial → ink-green glass radial,
  matching DODGE/SKILL.

Rollout (index.html, new `HV220 UI ROLLOUT` block before `</style>`;
every rule gated by `html.hv220`):
- Generic: every overlay `.wood-panel` (pause, pack, skills, settings,
  saves, shop, craft, journal overlay, epilogue panels) becomes the
  glass panel; generic `.ink-btn` glass pills, `.gold` = gold gradient,
  `.ghost` = quiet glass; panel heads become sticky glass bars with
  light titles; the brass scroll rod brightens slightly.
- Dialogue: glass panel (border-image removed), speaker chip = glass
  pill with gold name, light lines, choices = glass rows with a gold
  left bar, portrait gets a gold rim.
- Journal: Hill Book / creature book covers → deep-green glass, tabs →
  glass pills with gold `.on`; pages keep paper (see palette note).
  Journal overlay tabs/pages/stamps/frames/herb cards → glass; hand
  notes and page text go light.
- Pack: equipment rows = glass with gold left bar; item cards
  (`.hv-card`) = glass, `.main` gold-tinted; group headers muted gold.
- Skills: rows become glass tiles; requirement text lightens, cost
  goes gold.
- County map: parchment map canvas framed with a gold rim; full-screen
  map card, key sheet, zoom buttons and Close → glass.
- Settings: sticky head → glass; range sliders become rounded glass
  tracks with gold radial thumbs.
- Save slots: dashed glass tiles; difficulty badges → glass pills
  (hard/iron keep a gold rim).
- Letters: the torn-edge sheet keeps its shape and twine/seal dressing
  but the sheet itself is ink-green glass with light text.
- Art/creature cards: full-screen card → glass, gold-rim art.
- Rhythm/jam: pads → glass with the lane colour kept as an inset ring;
  ROLL → gold.
- Endings: tally chips/rows/dots → glass + light; epilogue nav bar →
  glass; title endings strip → glass chips.
- Character creation: name field → dark glass with light text;
  selected calling outline recolours rust → gold (paint only, keyed
  off the existing inline outline style).
- The Road Back: cards → glass, progress bars → gold gradient fill.
- Toasts & announcements: toast → glass pill; area-name plank → glass
  panel; saved tick rounds to a pill.
- Boot splash: backdrop tinted deep ink-green (lamp art untouched).
- Shop footer strip joins the glass family.

Canvas paint (hv.js, all gated by `HV2.UI_220`, geometry unchanged):
- Quest banner: paper gradient → ink-green glass gradient; ink (text,
  torn outline, roll strokes) → lantern parchment; ruled lines, stain
  and divider re-based for glass.
- Exit arrows: chips → dark glass with gold rim and parchment glyph
  (guide arrows keep their gold fill); name labels → glass backing
  with a gold hairline.
- Interact prompt: rounded glass box with a gold rim.
- Enemy name plates: parchment text with a dark outline (bosses gold);
  health bars: rounded glass track, clipped blood fill with sheen,
  gold hairline rim.
- Damage floaters: PARRY/CRIT/HOWLS torn tags → dark-green glass chips
  with gold rim and parchment text. Plain number floaters untouched
  (they carry per-event meaning colours).
- Quest "!" markers were already gold-on-ink — unchanged.

Kill switches unchanged: `HV2.UI_220 = false` restores legacy canvas
paint; removing the `hv220` class from `<html>` restores the legacy
DOM skin. No game logic, wording, world art or sprites changed.

Fresh portrait title keyart (Nick 👍 on the sample, Dec 25, 2026):
`art/title_keyart_portrait.webp` is now the fresh one-pass render
(1179×2556, 729,268 bytes; source + manifest in
`hollow-veil-art-rework/keyart-220/`). The build-181 art it replaces
stays in git history. Both embedded copies were re-embedded with the
new bytes (hv.js embed map and art-inline.js ART_INLINE, verified
byte-identical to the file), and `ART_META` bytes updated
413960 → 729268. The portrait eye-glow anchor moved to the measured
eyes on the new art: `TitleEye.EYE.title_keyart_portrait`
[787, 669] → [434, 1877] (pair midpoint; per-eye [377, 1876] /
[491, 1878]), and the portrait CSS eye defaults in index.html moved
with it (66.75%/26.17% → 36.81%/73.44%). Landscape keyart and its
anchors untouched. NOT moved: `TitleEye.CABIN.title_keyart_portrait`
[902.5, 929.5] — the new art has no cabin, so the title's cabin-window
glow still sits at the old spot (upper-right sky) until Nick decides
whether to reposition or retire it.

New title logo (Nick 👍 on the mock, Dec 25, 2026): the styled-text
wordmark ("The Hollow / Veil / A Tale of the Ozark Hills") is replaced
by the carved-woodcut logo image, `art/title_logo.webp` (1066×784,
true alpha, 462,680 bytes; source + manifest in
`hollow-veil-art-rework/keyart-220/logo/`). Wired like the title art:
ART/ART_META registry entry, BOOT_IDS, and embedded copies in hv.js +
art-inline.js (verified byte-identical). In `showTitle` the wordmark
div now holds `<img class="title-logo">`; CSS sizes it to the approved
mock (~86% of the portrait canvas width, in the keyart's upper
negative space; full wordmark-column width in landscape). The boot
splash has no wordmark (lamp art only), so it is unchanged.
`layoutTitleArt`'s portrait composition anchors moved to the new art
with the rest: FEET_Y 1300 → 2400 (the beast's paw line) and SKY_TOP
540 → 1150 (where the empty sky ends), so the art no longer shifts
down and crops the beast. The title FX overlay anchors (lantern /
wisp / moon / cabin CSS percentages) still hold old-art values —
flagged for Nick, not retuned here.

Late screenshot-pass fixes (same rollout, verified on the iPhone-size
harness): rarity names/legend brightened for glass (the parchment-dark
browns were unreadable on the new panels); the Guide's <details>
section rows glassed (they still wore parchment); the art-card frame
and its Continue button hardened with explicit overrides after the
legacy wood shadow-stack and nailed-gold button showed through; the
settings slider hit area restored (transparent input over a glass
track, gold thumb).

App icon (Nick 👍, Dec 25, 2026): the shipped icon set now derives
from `app-icon-1024-v3-exact.png` — a direct crop of the fresh
keyart's Howler (Nick rejected two generated icons and chose this
exact creature; v1/v2 not used). Regenerated in place, filenames and
references unchanged: `icon-512.png`, `icon-192.png`, `icon-180.png`,
`apple-touch-icon.png` (180), plus the two inline data-URI icons in
index.html (32×32 favicon and 180×180 apple-touch). Manifest and
service-worker references untouched.

Content hash refreshed (hv.js?v=5aa8e08e65); cache stays
hv-final4-220.

Cabin-window glow retired for the portrait title art (Nick's word,
Dec 25, 2026): the fresh portrait keyart has no cabin, so the
`.title-cabin-window` glow floated in empty sky. Removed the
`title_keyart_portrait` entry from `TitleEye.CABIN` and its
`--cabin-x/--cabin-y` wiring in the portrait branch (hv.js), dropped
the cabin defaults from the two `is-portrait-art` CSS rules and hid
the element under `is-portrait-art` (index.html). The landscape
keyart still has a real cabin with lit windows at its anchor
[980,441.5], so the landscape glow path is untouched. Content hash
refreshed (hv.js?v=f96c0258a8); cache stays hv-final4-220.

Title-effects audit and cleanup (Nick's word, Dec 25, 2026: "take
anything away that's not supposed to be there"). Every decorative
effect layered over the title art was audited against the painting
actually on screen. The `.title-fx` layer (built in hv.js) holds:
fog-a, fog-b, lantern-glow, wisp-glow, wisp-sparks, embers,
moon-glow, howler-eye, cabin-window; plus the `.title-ink-fade`
layout gradient under it. `TitleEye` (hv.js) anchors only the eye
and cabin via `--eye-x/y` / `--cabin-x/y`; the rest take CSS
percentages per art path.

PORTRAIT path (fresh keyart `title_keyart_portrait.webp` — monochrome
night hollow, red-eyed Howler, NO moon, lantern, wisp, or cabin in
the painting):
- howler-eye — KEPT. Re-anchored on the measured eyes
  [377,1876]/[491,1878], pair midpoint [434,1877]; `TitleEye.EYE.
  title_keyart_portrait` = [434,1877] = 36.81%/73.44% of 1179×2556,
  matches the CSS fallback. Verified.
- lantern-glow — KEPT at its portrait position (56.3%/41.1%). This
  is the Lantern Glass design's faint lantern glow centered under
  the logo, part of the approved sample design — a design element,
  not an art anchor.
- wisp-glow + wisp-sparks — REMOVED (portrait only). Anchor
  (60.22%/28.09%) was measured against the OLD portrait painting;
  the fresh art has no wisp — the teal glow floated in black sky
  behind the logo. Hidden under `is-portrait-art`; the dead
  portrait wisp resize rule and the `--wisp-x/y` vars were removed
  from the portrait-art rules.
- moon-glow — REMOVED (portrait only). Anchor (71.1%/25.9%) is an
  old-art percentage and the fresh painting has no moon; the huge
  cream wash (88%×74%) hazed the whole upper sky warm. Hidden under
  `is-portrait-art`; `--moon-x/y` vars removed from the portrait
  rule.
- embers — REMOVED (portrait only). The rising gold sparks hang on
  the lantern anchor; with no lantern in the painting they read as
  unexplained specks. (Landscape keeps them — see below.)
- cabin-window — already retired (previous entry).
- fog-a / fog-b — KEPT. Generic drifting mist bands, not anchored
  to any art feature; the fresh painting's lower half is ground
  mist at the same heights, so they read as mist, not as a glow.
- ink-fade — KEPT. Layout gradient that fades the art into the
  screen bottom behind the menu; not a glow.

LANDSCAPE path (`title_keyart.webp`, unchanged) — audited by the
same rule; every anchor sits on a real feature of that painting, so
nothing was removed:
- howler-eye [865,144] — on the Howler's red eye against the moon.
- cabin-window [980,441.5] — on the cabin's lit window (verified in
  the previous entry).
- lantern-glow (56%/78%) — on the lantern the figure holds.
- embers — rise from that same lantern.
- wisp-glow + sparks (60.4%/31.7%) — on the teal staff-flame.
- moon-glow (74%/24%) — centered on the painted full moon.
- fog-a / fog-b — the painting is mist throughout; kept as ambient.

index.html only; hv.js untouched, so the content hash is unchanged
(hv.js?v=f96c0258a8); cache stays hv-final4-220. Verified by a fresh
393×852 capture of the portrait title screen: logo, the designed
lantern glow under it, the beast with its glowing eyes, and no
unexplained glows anywhere in the frame.

**Gaegu typeface pass (Nick's directive, Dec 25, 2026).** Nick: the menu
font should feel handwritten, "like the kids books I'm making have —
just like plain white letters"; the Lantern Glass letterspaced sans
read "like something on a Word document." The Dreams Up books' face is
Gaegu Bold, so Gaegu is now the game's UI face throughout:

- Bundled self-hosted (no runtime hotlinking): `fonts/gaegu-bold.woff2`
  (700) and `fonts/gaegu-regular.woff2` (400), subset to Latin +
  punctuation/arrows/symbols (~17 KB each), declared via @font-face in
  index.html and guide.html, preloaded, precached in sw.js, and warmed
  with `document.fonts.load` just before hv.js boots so canvas text
  paints in Gaegu from the first frame. (Source TTFs: the book-project
  font folder for Bold; Google Fonts GitHub for Regular.)
- DOM: `--hv220-sans`, `--ui-font`, `--title-font`, and `--hand-font`
  all resolve to Gaegu; every explicit Palatino/Georgia stack in the
  stylesheet was swept to Gaegu (0 Palatino / 0 Avenir left). The
  letters/handwriting surfaces (opening letter, journal hand notes)
  now use Gaegu via --hand-font — a real hand face instead of the
  system script stack.
- Canvas (hv.js + desktop.js): every Palatino/Georgia/Impact font
  string — HUD strip, name plates, map labels, banners, jam mode,
  ending tally — now names Gaegu. No wording changed anywhere.
- Colour: primary UI text is now plain white #FFFFFF. All warm-cream
  text colours (#EFE6CC family, #F4E6C6, #E8DCC4 tabs, the #F0DFAE
  toast, rgba cream secondaries) were whitened in `color:`
  declarations; gold survives only as accent (rims, highlights,
  selected states, costs, the gold Resume button's dark label).
  HV2.PAL.parchment (#F8F1E3) is unchanged — it is shared with
  world-art strokes/glows, so canvas world labels keep that off-white;
  every menu/HUD/dialogue surface is pure white.
- Exceptions untouched, as art: the carved title logo image and the
  painted opening-letter artwork. The journal's paper pages keep their
  dark ink text (paper is the surface).
- Legibility at 393x852 verified by fresh captures (rollout folder,
  *-gaegu.png): title, creation, HUD + quest banner, the opening
  story-moment dialogue with choice row, pause, Hill Book. Gaegu runs
  rounder/looser than the old sans; the heaviest Lantern Glass
  letter-spacing was softened (.22em -> .08em, .09em -> .045em). No
  clipped or broken labels found; the dialogue title pill keeps its
  small-caps variant, now in Gaegu and white.

Plumbing: hv.js content hash refreshed to 7395e4a69b and desktop.js to
eb420e5e7c in index.html + sw.js; build string stays 220, cache stays
hv-final4-220.

### Build 220 — COMPASS movement control (Dec 25, 2026)

Nick's call: the movement control goes back to a compass — the
thumb-arc joystick is out — rebuilt dark in the Lantern Glass
material. (He had never actually used the 220 arc; he is saving his
play for the finished game. The compass ships as the control in this
build; the joystick remains one flag away.)

- hv.js, `HV.UI.showTouchPlay`: when `HV2.UI_220` is on and
  `HV2.COMPASS_220` is not false, the new `HV2.bindCompass220`
  (appended block, end of hv.js) swaps the pad's base/knob for an
  inline-SVG compass rose inside the same `#pad` footprint and binds
  its own pointer handlers. If the helper declines (either flag off),
  the original joystick binding runs byte-for-byte as before.
- Input plumbing is unchanged: the pad still reports through
  `handlers.move(x, y)`, quantized to the eight compass points —
  cardinals and diagonals as unit vectors, deadzone 14% of the pad
  radius, release reports (0, 0). ATK / USE / DODGE / SKILL / PACK /
  MENU buttons are untouched.
- Look (index.html, `HV220 COMPASS` block, gated by `html.hv220`):
  ink-green smoked-glass disc, hairline gold rim, eight-point carved
  star (long cardinals, short diagonals), Gaegu N / E / S / W letters
  at the rim. The held direction lights its wedge, star point and
  letter in lantern gold and swings the gold needle to it. Nothing
  bright, no joystick chrome.
- Kill switches: `HV2.COMPASS_220 = false` restores the joystick;
  `HV2.UI_220 = false` still restores the legacy UI wholesale.
- Plumbing: hv.js content hash refreshed in index.html + sw.js;
  build string stays 220, cache stays hv-final4-220.

### Build 220 — UI text colour: pale gold, Nick's pick (Dec 25, 2026)

Nick reversed on the Gaegu pass's plain white text ("I don't like
the white") and picked from a four-way comparison shot on the real
menus (white / parchment cream / pale gold / black). His pick:
**pale gold #E8C97A** — variant C, approved on the gold pause shot.
Black measured ~1:1 on the green glass and was illegible; cream
was the runner-up.

- index.html only: every text colour the Gaegu pass whitened goes
  gold — all 69 `color:#FFFFFF` -> `color:#E8C97A` and all 11
  `color:rgba(255,255,255,a)` secondaries -> `color:rgba(232,201,
  122,a)` at their existing alphas. This is exactly the set the
  comparison recoloured for variant C, verified against the Gaegu
  commit: pre-Gaegu index.html held zero white text colours.
- Untouched, deliberately: the 8 non-`color:` rgba(255,255,255,...)
  glass sheens, the gold accents that were already gold (text and
  accent now share the hue — that is the chosen look), glass
  backgrounds, world art, canvas world name-plates (parchment,
  world palette), and the journal's paper ink.
- hv.js untouched: its sprite whites are world art, and its one
  Gaegu-whitened text colour — the build-label footer's
  rgba(255,255,255,.62) — sat outside the comparison's variant set
  (the comparison report flagged the footer as keeping its tone in
  all four variants), so it stays as Nick approved it in the shots.
- Measured contrast of the gold (comparison): 9.7:1 on panel
  glass, 11.8:1 on low panels, 10.4:1 in the dialogue box, 5.2:1
  on button faces — AA on every surface.
- Plumbing: hv.js unchanged, so its hash stays 2abb4eb881 and
  sw.js is unchanged; build string stays 220, cache stays
  hv-final4-220. Navigations are network-first in sw.js, so the
  new index.html lands on the next launch.

## Story-voice rewrite — Batch 1: the spine (Dec 25, 2026, branch gandalf-rewrite-full, LOCAL ONLY, not pushed)

Full dialogue/choice/narration rewrite in the Arlo Veil story voice
(approved sample v2, Nick's 👍 Dec 25, 2026). STRINGS ONLY: every node
key, speaker, choice structure, effect, flag, and quest logic is
byte-identical outside string literals (verified per batch by a
skeleton diff — the file with all string contents stripped is unchanged
— plus `node --check`).

Batch 1 (the spine): the opening letter, the first-10 beat, Granny
Ila's first conversation, The Thinning's journal (all 9 stages), the
first-quest banner/hint strings, and the six ending lines. Sample
scenes land in the approved sample's exact words; the letter's body
keeps its 3-entry structure (the sample's first two printed paragraphs
share the original's second entry). Two occurrence-scoped edits: the
first-10 bell choice "..." becomes "I watch where it wants me to go."
(the other "..." literals are the generic continue prompt, untouched),
and the nextHint travel-form terminator now ends "...and read the cut
mark — stand on it and tap USE." in both nextHint definitions.
Terminology: damaged marks are "cut" (not scored/scarred) in prose.

Plumbing: hv.js content hash refreshed to 5015f50dbd in index.html +
sw.js; build string stays 220, cache stays hv-final4-220.

## Story-voice rewrite — Batch 2: the town (Dec 25, 2026)

Yarrow Crossing's conversations and journals: Ila's full tree set
(first talk, hearth, Under-Stone briefing, the roads conversation),
Wren, Mara, Otto, Len, Beek, Josie (porch, silver string, the
Under-Karst road), the Sexton, Hattie, and the town journal/moment
lines — all in the approved sample's words where the sample covered
them, the same voice elsewhere. 136 lines rewritten, the rest kept
verbatim where the shipped line was already in the voice or is a
name/label/short answer. Wren's pronouns: the original script is
inconsistent (he/him in places); rewrites avoid pronouns for Wren
where the original didn't force one — flagged for Nick in REVIEW.md.

Plumbing: hv.js content hash refreshed in index.html + sw.js; build
string stays 220, cache stays hv-final4-220.

## Story-voice rewrite — Batch 3: the roads out (Dec 25, 2026)

The road conversations: Wren's full tree set (first, later, oak,
Howler), the Fork Fiddler's terms, Peck at Bald Knob, the roadside
meetings (the man in the dark hat, the still-hand boy, the deer), and
the road journals. The Wren lines the approved sample covered land in
its exact words (the sample's trees are the build-118 variants; the
build-116 variants follow them). One coordinator override: the
bottoms-walker's proof stone keeps the word "scored" — its three
scratches are deliberate proof, not a cut mark (the batch writer
flagged it; logged in REVIEW.md).

Plumbing: hv.js content hash refreshed in index.html + sw.js; build
string stays 220, cache stays hv-final4-220.

## Story-voice rewrite — Batch 4: the deep game (Dec 25, 2026)

The Under-Stone exchanges, the ending-choice lines, the deep quests
(Gowrow scale, the white deer, the deer-curse amends), Harthall and
the Last Harthall, the mark-reading moment set, the late journal and
epilogue layers, and the first-quest banner fragments — which now
compose clean: "Stand on the cut mark here at Widow's Bluff and tap
USE to read it." / "Go to Widow's Bluff and read the cut mark — stand
on it and tap USE." Much of the deep layer was already in the voice
(the Under-Stone's answers are few-word geology) and was left as
written rather than churned; every scored/scarred prose reference to
a damaged mark now reads "cut" (titles keep their shipped names).

Plumbing: hv.js content hash refreshed in index.html + sw.js; build
string stays 220, cache stays hv-final4-220.

## Story-voice rewrite — Batch 5: the furniture (Dec 25, 2026)

Items, skills, the bestiary, area subtitles, songs, banners, hints,
the epilogue outcome lines, the MOMENTS table, and guide.html. Facts,
numbers, effects, and names are exactly as shipped; only the clothes
changed. Journal and moment lines now agree in person (third person
about the Traveler in the Hill Book; the mark-reading set keeps its
shipped second person as a matched set). guide.html: same structure,
same routes — the mark walk now reads "Read the cut marks," and the
road-choice line names what each road means.

Plumbing: hv.js content hash refreshed in index.html + sw.js; build
string stays 220, cache stays hv-final4-220.

REWRITE COMPLETE: 5 batches, strings only, skeleton-verified per
batch (the file with all string contents stripped is byte-identical
to build 220's). Open questions for Nick are collected in
~/workspace/hollow-veil-220-rewrite/REVIEW.md (Wren's pronouns, the
"Lara" greeting, the Howler bestiary wording, and a handful of
one-line ambiguities the writers refused to guess at).

## Story-voice rewrite — post-pass: the "Lara" greeting removed (Dec 25, 2026)

Nick's ruling (voice, Dec 25, 2026): the greeting that names the
Traveler "Lara" out loud comes out — no character in the Hollow knows
that name. One line changed, in Josie Fiddler's rotating openers
(HV2.JOSIE_OPENERS_141): "Pull up a stump, Lara. I only bite on
Saturdays." → "Pull up a stump. I only bite on Saturdays." An
exhaustive word-boundary search confirms that was the only
player-facing occurrence of the name in hv.js (zero remain); the
name survives only in internal code identifiers and in this log's
build history, neither of which a player ever sees. Strings only —
skeleton byte-identical, node --check passes. Resolves REVIEW.md
item 2.

Plumbing: hv.js content hash refreshed in index.html + sw.js; build
string stays 220, cache stays hv-final4-220.

## Story-voice rewrite — post-pass: Sheriff Wren consistency sweep (Dec 25, 2026)

Nick's ruling (Dec 25, 2026): Sheriff Wren is a man, and Wren is his
last name — settling REVIEW.md item 1. An exhaustive scan of every
player-facing string naming Wren or the sheriff found no she/her or
they/them for him anywhere; the he/him in the epilogue outcomes, hints,
and companion lines stands as shipped. The sweep restores natural
he/him in the six lines where the rewrite had dropped his pronoun,
leaving a doubled name or a bare verb: the roster blurb ("He will
believe you at the front door, though."), the Howler bestiary entry
("but he will believe you at the door" — Wren clause only; the entry's
canon wording is REVIEW.md item 3, untouched here), and four
howler_hunt / wren_report journal lines. Surname audit: every use
treats Wren as a surname + office ("Sheriff Wren"; bare "Wren" in
narration, as with Peck and Cald; "I'll see what I can do, Wren.");
the text gives him no first name and no other surname. Strings only —
skeleton byte-identical, node --check passes.

Plumbing: hv.js content hash refreshed in index.html + sw.js
(4d218c35b9); build string stays 220, cache stays hv-final4-220.
(The hv.js / index.html / sw.js changes landed in commit 5bf872d
alongside the "Lara" post-pass; this note and the REVIEW.md
resolution are the sweep's own commit.)

## Story-voice rewrite — post-pass: the Howler set to the 1998 canon (Dec 25, 2026)

Nick's ruling (voice, Dec 25, 2026): "change the Howler's bestiary
entry to what is appropriate." The settled canon (his Dec 19, 2026
decision, master locked): shaggy black, large horns seated on a cat's
skull, a dark goat beard, blazing red eyes. No bear. Eight
player-facing lines carried the old "bear-like" wording; all eight
now carry the canon, in the rewrite's voice, at close to their
original lengths, with every other claim in them untouched:

- The boss card line (three copies — splash map, boss-cards map,
  HV108 LINES): "A hulking, shaggy beast, bear-like, with great horns
  and red eyes." → "A hulking, shaggy black beast, great horns on a
  cat's skull, a dark goat beard, eyes blazing red."
- The enemy-definition desc and the Hill Book bestiary entry: same
  fix ("bear-like in its bulk" / "bear-like beast" out, canon in);
  the bestiary entry's Wren and fang lines stand as the Wren sweep
  left them.
- The lore entry "The Thing That Screams": "black-furred, bear-like
  beast with great horns and eyes like a banked fire" → the canon;
  the ridgetops / old-people sentences stand.
- The in-game guide paragraph: "a hulking, shaggy, bear-like shape
  that walks the ridge" → "a hulking, shaggy black shape that walks
  the ridge, with great horns on a cat's skull, a dark goat beard,
  and eyes blazing red."
- The meeting narration: "Big and shaggy as a bear, great horns black
  against the moon" → "Shaggy black, great horns on a cat's skull,
  dark against the moon, a dark goat beard" — the unblinking red
  eyes stand.

Found and deliberately left: the three whelp lines (the cub is
"shaggy" / "dark-furred," horn-buds showing, "too broad in the
shoulder") — they describe the whelp, not the Howler, make no bear
claim, and do not contradict the canon. The after-fight line ("red
eyes still on the Traveler") already agrees with the canon. An
exhaustive sweep confirms zero "bear-like," "as a bear," or "banked
fire" remain anywhere in player-facing text. Applied with
tools/howler-canon.js — strings only, skeleton byte-identical,
node --check passes. Resolves REVIEW.md item 3.

Plumbing: hv.js content hash refreshed in index.html + sw.js; build
string stays 220, cache stays hv-final4-220.

## Build 220 — FIX PASS part one: coverage-219 defects 1 & 4 (Dec 25, 2026)

From the build-219 full-coverage playthrough
(`~/workspace/hollow-veil-coverage-219/REPORT.md`). Two appended layers
at the end of hv.js; no existing code edited. The Peck-road defect
(HV75 hardFight filtering the parley choice) is deliberately NOT in
this pass — it waits on Nick's design call.

### A. Enemies may not end a tick inside solid tiles (defect 1)

- Repro (coverage): the Mill Spark spawning at tile (31,9) in Harthall
  Hearth kited east until it lodged inside wall cell (38,9) ("#"),
  casting at the hero from inside the wall — unreachable by pathing,
  steering, or melee; only a ranged Veil-shot could kill it. A
  melee-only player soft-locks.
- Root cause: core `Game.tickEnemies` integrates every enemy position
  (chase, caster kite, charge, leash-homing) with no tile collision at
  all. The hero has `Game.tryMove`'s box test; enemies have none. A
  second mover, the combat-feel knockback pass inside `Game.tick`, is
  only centre-point ground-checked, so a hard hit can also shove an
  enemy's body box into a wall between frames.
- Mechanism: the layer wraps `Game.tickEnemies` AND `Game.tick` (the
  frame loop is tick-then-draw, so validating at the end of tick
  covers every rendered frame). Each wrapper snapshots live enemy
  positions, runs the original code unchanged, then validates where
  each enemy ended up. A spot is illegal when the enemy's 16x16
  body box (r=8 — the hero's own box in `Game.tryMove` /
  `Game.snapToWalkable`) touches a solid tile (`HV2.tileSolid`:
  `# H T C ^`; off-grid reads as "#"; water is NOT solid, so swimmers
  and shore-haints are untouched). Illegal endings roll back
  axis-by-axis — (newX, oldY), then (oldX, newY), then the old spot —
  the hero's axis-separated rule. An enemy already inside solid tiles
  when the tick begins (knocked there between ticks, or restored from
  a save holding it there) is stepped to the nearest tile centre whose
  box is clean, spiralling outward like `Game.snapToWalkable`.
- No AI decision, stat, speed, damage, or targeting changes: only
  final positions are clamped to legal ground.
- Kill switch: `HV2.ENEMY_SOLID_220 = false`.

### B. Bolin Camp fire-ring cook overlap (defect 4)

- Repro (coverage): Cal's hat spot (peck_name) is at tile (24,22) in
  Bolin Camp, inside the fire-ring's cook radius; USE there opened the
  cook UI instead of picking the hat up, and USE presses while passing
  the ring (exit hops) dropped the hero into cook mode.
- Root cause: `CAMP_RINGS` puts the ring at (26,23) and
  `HV2.Cooking.canCook` accepted it from up to 2.6 tiles away — the
  hat tile is 2.24 tiles from the ring's centre — while the hv87
  interact wrapper tries forage/cook BEFORE the rest of the USE chain.
- Mechanism (both on `HV2.Cooking`; no camp content moves, no cook
  mechanics change):
  1. `tryCook` defers to quest pickups: if an active
     `HV2.QUEST_PICKUPS` entry is within the pickup system's own USE
     reach (Manhattan <= 2 tiles, needQuest started and not done, not
     yet picked — the exact gate the pickup layer applies), `tryCook`
     returns false and the interact chain reaches the pickup first.
  2. `canCook`'s reach for camp RING spots (Campfires spots keep the
     original reach) is trimmed from 2.6 to 1.6 tiles, so the cook
     bubble hugs the ring itself. The hat tile (2.24) sits outside.
- Kill switch: `HV2.COOK_OVERLAP_220 = false` restores both.

### Plumbing

- hv.js content hash refreshed in index.html + sw.js; build string
  stays 220, cache stays hv-final4-220. Nothing pushed.

## Build 220 — FIX PASS part two: THE PECK ROAD (coverage-219 defects 2 & 3)

Nick's decision (voice, Dec 25, 2026): the parley with Jonas Peck is
restored as a real player choice — "I would make it an option. It's a
choice in the game." — and both roads must carry weight downstream:
"everything needs to ride on the decision… based on every decision
that's made in the game really." One appended layer at the end of
hv.js; no existing code edited. Kill switch for the whole part:
`HV2.PECK_ROAD_220 = false` restores shipped behaviour (the filters
bite again, no follow offer, the ally NPC never appears; the data
additions in C are inert while it is off).

### A. The parley choice is restored (defect 2)

- Repro (coverage): with all marks complete and no road chosen, the
  live `D.peck.terms.choicesFn` returned only "Then we are at odds."
  The base dialogue's parley — "I will not stand against you."
  (sets chose_peck / faction night_ridge, gives the Night Ridge
  Carbine, advances peck_problem peacefully) — never appeared.
- What HV75.hardFight was for: HV75 is the hard-road layer (boss
  levels/HP, poultice charges, XP, heal and travel rules — all of
  those check `isHardRoad`). Its fight rule moves two boss decisions
  behind the fight: you may not talk your way past Peck or the
  Howler; instead HV75 adds post-fight decision nodes
  (`D.peck.after_win` — "Get up. I will stand with Night Ridge." /
  "The riding ends here." — and `D.howler.after_win` — spare or
  fang) and opens them from its `onKill` hooks. That post-fight
  decision is deliberate design and is NOT touched by this pass.
- The defect: HV75's two pre-fight filters — the wrap on
  `D.peck.terms.choicesFn` that deletes any choice setting
  chose_peck, and the replacement `D.howler.meet.choicesFn` that
  deletes the no-fight spare — never check `isHardRoad`. They apply
  on every difficulty, Normal included (coverage played Normal), so
  the peaceful choices the base dialogue wrote were dead everywhere.
- Mechanism: this layer wraps both functions once more. For Peck's
  terms, when the parley is missing AND the base dialogue's own
  conditions hold (marks complete, no road chosen) AND the road-wide
  mark-work gate holds (`HV2.markWorkDone` — the same later layer
  defers Ila's and Cald's road choices until the marks are read;
  that gate is shared design, not part of this defect, and is left
  exactly as is), the base parley choice is re-inserted at the head
  of the list, verbatim — same text, `set`, `give` and `advance`
  as the base node, so everything downstream of it is the game's
  own written content. For the Howler's meeting, the base spare
  choice ("I will listen, and leave it.") is re-inserted verbatim
  when HV75's filter removed it.
- What hardFight still does after this pass: the after_win nodes
  and their onKill hooks (choose the fight — or refuse to listen —
  and the stand/spare decision still waits on the far side of it),
  and nothing else changes. HV75's other features are untouched.

### B. Peck can ride with you (defect 3)

- Root cause (not a knock-on of defect 2): the only system that
  injects "ride along" choices, walks a follower, assists in combat
  and draws one — `HV2.Followers` — defines FOLLOWERS for josie,
  wren and cole only. Peck has a complete base-companion record
  (approval, the peck_name quest, portrait, home bald_knob) but no
  FOLLOWERS entry, no dialogue wrap, no COMPANION_DRAW entry, and
  `COMPANION_BY_ID.peck.canFollow` is never set — and
  `Companions.following()` filters on canFollow, so he could never
  be current follower either. No state the player can reach makes
  the offer exist.
- Second blocker, found in this pass: the core presence filters
  (talk pick, sprite draw, HV104 name tag, ask prompt) all remove
  the jonas_peck NPC from Bald Knob whenever chose_peck,
  peck_hostile OR peck_problem is resolved. For the hostile and
  beaten resolutions that is right; for the befriended one it makes
  Peck's own "after" dialogue — the only place an offer could live —
  unreachable after the parley.
- Mechanism (mirrors the other three followers throughout):
  1. `HV2.Followers.DEFS.peck` added: home bald_knob, assist range
     170 / every 7s. He can join when peck_name is done, approval
     is at his record's own gate (10), he is not hostile — or you
     stood with him after the fight (chose_peck) — and he was not
     killed and left (killCount without chose_peck).
  2. `COMPANION_BY_ID.peck.canFollow = true` (the same grant the
     Followers layer's install makes for wren and cole) and
     `COMPANION_DRAW.peck = "jonas_peck"` (his own rich costume).
  3. Every D.peck node except `start` and HV75's `after_win` is
     wrapped with the Followers layer's own offer pattern: when he
     can join and is not already with you, "Ride with me a while,
     Peck?" (with the "(… will head home.)" suffix when another
     companion is out) is spliced before the node's last choice,
     carrying `followJoin: "peck"` into the existing
     applyDialogChoice wrapper.
  4. `Followers.assist` is wrapped for peck only: a carbine shot
     mirroring Wren's (dmg round(6 + level*1.5), halved vs bosses,
     gold streak bursts, first-help toast). Other followers pass
     through untouched.
  5. The ally NPC: a second Peck (`jonas_peck_ally`, same tile,
     name, hat/coat and dialog as the knob's own entry) is added to
     Bald Knob's npc list, gated through a wrap on
     `HV2.npcIsPresent`: present only while chose_peck stands and
     Peck is not currently following (while he follows, the
     Followers home-hiding treats him like the others). The rich
     figure renderer resolves him to Peck's own costume by name.
     The two Pecks can never be present at once: the original shows
     only before any resolution, the ally only after the friendly
     one. Every presence consumer (talk pick, sprite draw, name
     tag, ask prompt) goes through npcIsPresent, so one gate covers
     them all.
  6. The Followers layer's NAMES table is closure-private and has
     no peck entry, so the three places it would print "undefined"
     for him are covered here: the nudge toast is pre-empted with
     the correct name (same text, "Jonas Peck would walk with you
     now…"), the journal people-tab lead is post-processed
     (undefined → Jonas Peck, lead card only), and the send-home
     toast is corrected on its exact pattern.
- New wording introduced by this part (and nothing else): the offer
  line "Ride with me a while, Peck?", the join line ("Jonas Peck
  rides with you. When a fight starts he shoots: a knobber's shot,
  plain and final."), the matching first-assist toast, the nudge
  toast (the Followers layer's own sentence with his name in it),
  and a journal teaser in the Followers table's own format. No
  existing game text is changed.

### C. Both-paths audit (what the decision rides on)

Verified by code audit; the firing of each item was spot-checked in
the verification harness where noted in the run report.

Peck road (parley, or stand-after-fight): chose_peck /
faction night_ridge set; Night Ridge Carbine granted (legendary,
piece 1 of the 3-piece "Bald Knobber" set — carbine, knobber night
coat, lead camp signet — with set bonuses); peck_problem advances
to done (its journal text covers the bargain: "Peck is dealt with,
or bargained with."); the jonas_peck chapter (Bald Knob, with
chapter card) completes — storyBossBeaten counts chose_peck, and
the chapter-complete toast fires on it; the_thinning advances past
its "faction" stage (the stage journal names Peck's road as one of
the three); descent and hearth gates that read storyBossBeaten are
satisfied; approval web reacts (Peck +14, Wren −14, Cald −8,
Ila −6, Mara −4); the Bald Knobber Stance skill node and the rest
of the set content are reachable; and Peck himself remains on the
knob as your ally (part B) and can ride with you.
Fight road (odds at the terms, or the meet's "I came to end the
riding."): peck_hostile set; the boss spawns beside the hero;
killing him grants the same carbine as loot, sets peck_beaten and
advances peck_problem the same way; HV75's after_win then offers
the second decision — stand with Night Ridge (converts to the Peck
road above, carbine/advance idempotent) or end the riding (Peck
gone for good). The roads diverge in flags, in Peck's fate, in who
stands with you afterward, and in Wren's regard — they converge,
by the game's own writing, on the chapter, the carbine and the
descent.
Cald road (the contrast): chose_cald / faction congregation,
purge offered at the Under-Stone heart as its signature choice.

Written up for Nick (NOT fixed — new content is his call):
1. The Peck road has no signature choice at the Under-Stone heart.
   Ila's road offers "Mend…", Cald's offers "Burn…"; a night_ridge
   player is offered only the shared choices (warden, tear, plus
   the earned drown / seventh-sign). Siding with Peck actually
   REMOVES the mend choice (it requires chose_ila, faction yarb,
   or no faction at all), so the road costs a finale option and
   buys none of its own.
2. `HV2.resolveEnding`'s fallback for a night_ridge player is
   "seal" — the mend ending, whose text ("You mended what was
   scored through…") is Ila-flavoured — yet seal is the one ending
   a Peck player cannot pick at the heart (it hangs off the mend
   choice). The fallback and the heart disagree about his road.
3. The world does not visibly answer the bargain on Bald Knob
   itself: the night riders still spawn hostile there after
   chose_peck (only the boss spawn and Peck's own presence are
   gated). Peck's road's unique content is front-loaded (chapter,
   carbine, set, stance, and now the man himself riding with you);
   after Bald Knob it runs on the shared spine.
   What it would take: a night_ridge heart choice + ending text
   (new writing, Nick's direction), and/or a riders-stand-down
   rule for the knob on chose_peck. Neither is invented here.

### Plumbing

- hv.js content hash refreshed in index.html + sw.js; build string
  stays 220, cache stays hv-final4-220. Nothing pushed.

### Verification (fix-pass harness, real inputs throughout)

Harness: `~/workspace/hollow-veil-fix-test/verify-peck.js`; shots in
`~/workspace/hollow-veil-fix-test/shots-peck/`. Starting saves: the
coverage branchpoint (marks read, no road chosen) and the coverage
save taken inside Howler Den with the hunt active.

- Unit probes: with the fix ON, terms returns the parley and the
  Howler meet returns the spare; with `HV2.PECK_ROAD_220 = false`
  both disappear again (HV75 behaviour restored exactly).
- Parley road: parley visible in-dialogue at the terms; peck_name
  run end-to-end (name_ask → hat at Bolin Camp → name_pay, approval
  34); parley AND follow offer listed together at the terms; parley
  taken → chose_peck, faction night_ridge, carbine granted,
  peck_problem done; Peck still on the knob and talkable (his
  "after" node); offer accepted → Peck current follower, Josie
  headed home; Peck followed through the Bald Knob → Bolin Camp
  transition (follower position 27px from the hero on arrival).
- Fight road: odds → peck_hostile, boss spawns (320 HP); killed
  (one disclosed scaffold: boss HP set to 3 so the level-2 harness
  hero could land the real killing blows — HV75's onKill and
  after_win flow fired naturally) → after_win opens → "stand"
  converts to the Peck road (chose_peck, carbine, peck_problem
  done).
- Howler: meet opens on USE in the den; spare visible in-dialogue;
  taken → howler_spared, howler_hunt done, no kill recorded, hero
  HP unchanged.
- Micro-probes: Peck's combat assist fires (actKind "fire",
  9 damage at hero level 2, cooldown 7, first-help flag); the
  journal people lead reads "Walking with you: Jonas Peck" (no
  "undefined"); the nudge toast reads "Jonas Peck would walk with
  you now…" (no "undefined").
- Adjacent, by design (not defects): Wren's quest offers are
  sequenced by earlier layers — HV102 hides the Howler offer until
  Whitey is beaten, HV118 hides the Peck offer until the Howler is
  settled; both offers stay re-reachable through Wren's "later"
  hub nodes. Noted here so the restored choices' reachability is
  understood end-to-end.

## Prototype — branch `gandalf-duel-proto` (off build 220 @ ccb89da, NOT a numbered build)

"Answering at the Fork": the Crossroads Fiddler duel reworked per
`hollow-veil-duel-rework/DESIGN.md`, appended to hv.js as one patch layer.
Kill switch: `HV2.DUEL_PROTO = false` (default ON in this branch only)
restores the build-220 `HV2.Rhythm` duel untouched.

- Scope: the first "thunder" showdown only, one tune — Cripple Creek
  (traditional, key of A; A+B strains, 12 phrases of 4–8 notes). NG+
  second-string rematch keeps the old rhythm path in this prototype.
- In-world: no rhythm-highway mode cut. New game mode `answerduel` keeps
  the crossroads on screen; a Lantern Glass phrase bar (DOM) shows his
  phrase as string-dots while the new bowed-string synth
  (`HV2.Audio.fiddle`) plays it; the five rhythm pads become five banjo
  strings (D G B d g) in the `#touch` container. Answers use the existing
  Karplus-Strong `HV2.Audio.pluck`; wrong strings thunk.
- Judging: right strings in order, ±300 ms clean window (±380 ms on story
  difficulty); the beat grid anchors to your first note of each answer (you
  pick the tune up at your own attack) and the window judges relative timing
  after it. Right-but-off-grid still counts and holds the light. No
  score/combo/stars. Three wrong strings or two bars of silence = the
  phrase falls apart; one slower replay is free, a second fall loses the
  phrase. The lantern-light circle between the figures (canvas overlay
  in the wrapped `Game.draw`) is the only meter.
- Win: a duel result is handed to the existing `Game.finishRhythm`, so
  the win books exactly as before (showdown_won, jam_unlocked,
  crossroads_letter stage 2, bestiary defeat entry).
- Lose (3 lost phrases): the night is spent — day + 1, clock set to
  morning (0.30), hero wakes at the crossroads sign, journal gains the
  DESIGN.md §2.6 line. Retry the next night. The design's colder-banjo
  item-line variant is stubbed (wording is Nick's to approve).
- Tune source: melody transcribed from the ABC in The Fiddler's
  Companion, sourced there to Frank Maloy's plain setting of the
  traditional tune (Devil's Box vol. 22 no. 3, Fall 1988, pg. 52);
  tune traditional/PD (first printed Journal of American Folklore,
  1915). Fingered one octave down into open-G, frets 0–4.
- Content hash refreshed (hv.js?v=cccfafab16); cache hv-final4-220-duelproto.

## Build 220 (branch gandalf-duel-proto) — Answering at the Fork, FULL CONVERSION

The Cripple Creek prototype (above) proved the form; this pass converts
every duel in the game to the in-world call-and-response and resolves the
prototype's documented stubs. Still one appended patch layer at the end of
hv.js, still governed by the kill switch `HV2.DUEL_PROTO` (default on in
this branch): flag off, every duel takes the original HV2.Rhythm path,
byte-for-byte the game as it was. Nothing else in the game was edited; no
existing game text was changed.

### The ladder as built

The Dark Hat's showdown is now the design's whole sitting — six tunes,
one lantern, phrases answered in full before the next tune begins:

| # | Tune | BPM | Phrases | Notes |
|---|------|-----|---------|-------|
| 1 | Cripple Creek | 100 | 12 | the prototype's chart, unchanged |
| 2 | Soldier's Joy | 106 | 6 | A strain, then the B strain twice through |
| 3 | Old Joe Clark | 112 | 5 | verse figure, chorus twice through |
| 4 | Shady Grove | 100 | 4 | the modal one; the light burns slowest here |
| 5 | Arkansas Traveler | 116 | 4 | **completion phrases** — he plays the question half (4 notes), you play the answer half; nobody repeats anybody |
| 6 | Devil's Dream | 122 | 8 | one fiddle bend in the B strain; the last phrase is the finale (below) |

Three lost phrases in any one tune loses the duel (the count resets per
tune; one light burns for the whole sitting). Story difficulty: phrases
over 8 notes are split into bites of 8 or fewer (the design's §2.5
"fewer notes at once"), tolerance +80ms; finale and completion phrases
are never split.

The other duelists, each with their tune from the same ladder, assigned
by the design's curve (phrase length / speed / strangeness rising):

| Duelist | Place | Tune as built | BPM | Phrases |
|---------|-------|---------------|-----|---------|
| Aunt Tamsen | The Gallows | Arkansas Traveler, echo form | 92 | 6 |
| Linwood Bray | Stillhouse Hollow | Old Joe Clark + the hot finish | 112 | 6 |
| Miss Calva | Drowned Shore | Shady Grove, her longer set | 96 | 6 |
| A Boy With No Shadow (NG+) | High Ledge | Soldier's Joy, quick-time | 120 | 8 |
| The Dark Hat, NG+ rematch | The Crossroads | Bonaparte's Retreat | 96 | 4 × 16 notes |

Routing: `Game.beginShowdown` is wrapped; with the flag on, each
startShowdown song in its home area starts the AnswerDuel instead
("thunder" at the crossroads — first duel, and the NG+ second-string
rematch when `flags.second_duel` is set — "annie", "rail", "haintblue",
"oldchristmas" at their duelists' areas). Any other call falls through
to the original path untouched.

### Transcriptions and sources

Same discipline as Cripple Creek: plain traditional settings, every note
fingered onto the open-G banjo by the module's fingering (lowest fret,
ties toward the melody strings), frets 0–7 (inside the synth's cached
range). The tunes are traditional; the settings follow the printed
tradition — no modern arrangement is copied.

- **Cripple Creek** — as the prototype: ABC transcription in *The
  Fiddler's Companion* (Andrew Kuntz, via ibiblio), sourced there to
  Frank Maloy's plain setting of the traditional tune, *The Devil's Box*
  vol. 22 no. 3 (Fall 1988) p. 52; the tune itself is traditional, in
  print since the *Journal of American Folklore* (1915).
- **Soldier's Joy** — traditional; in print since Aird's *Selection of
  Scotch, English, Irish and Foreign Airs* (1782); the setting here is
  the plain D-major strain pair of the old-time tradition (Ryan's
  *Mammoth Collection*, 1883, carries it).
- **Old Joe Clark** — traditional; sung in print from 1905, first
  published 1918; plain verse/chorus setting, Mixolydian ♭7 and all.
- **Shady Grove** — traditional; first printed in the *Journal of
  American Folklore* (1915), of the Matty Groves ballad family; plain
  Dorian setting.
- **Arkansas Traveler** — melody traditional, in print since W. C.
  Peters's 1847 sheet music (the famous dialogue is later vaudeville
  and is not used); plain strain pair.
- **Devil's Dream** — traditional, descended from the Scottish "The
  De'il Among the Tailors" (c. 1790); plain setting.
- **Bonaparte's Retreat** — traditional; first recorded 1924 (A. A.
  Gray). Not the Copland ballet figure and not the 1950 Pee Wee King
  arrangement — the old-time setting, open-tuned feel kept in the
  fingering (the low string does the drone work).

### The finale

Devil's Dream's last phrase (11 notes) carries the design's wrong note:
at index 8 the tune goes to D (midi 62, the open second string), and he
plays D♯ (midi 63) instead. His call sounds the stranger note; the
phrase bar draws it haint-blue on the string where it fingers, beside
the true note's ember dot. Answering with the true note is an ordinary
correct answer. Answering with *his* note — echoing the stranger — is
judged separately: the light gutters hard (−0.25), and a second echo in
the same tune loses the duel on the spot. One earlier B-strain phrase
carries the design's other Devil-colour: a bent fiddle note
(`HV2.Audio.fiddleBend`, a new voice beside `fiddle` — the saw pair
ramping up into pitch); you answer it plain, as it truly goes.

### Booking: met and held (the prototype's stub, resolved)

The prototype's win kept the old path's bookkeeping, including booking
the showdown as a bestiary **defeat** with a kill count — the fiction
says nobody dies at the fork. Now, with the flag on:

- `Game.finishRhythm` is wrapped (outside the existing second-string
  wrap). For a won AnswerDuel on "thunder", the wrap holds
  `HV2.BOOK_REACH` false across the original call — that flag gates
  exactly the kill-count + defeat parenthetical, nothing else — then
  books the held account itself: bestiary row `seen` + `held: true`
  (new row field), and `Journal.checkStamps` (the *held_the_break*
  stamp keys off `showdown_won`, which still sets). Everything else in
  the original runs as written: `jam_unlocked`, `showdown_won`,
  `crossroads_letter` → stage 2, the toast, and on the NG+ rematch the
  second-string grant (that wrap sits inside this one and is untouched).
- `HV2.healBookReach` is wrapped the same way: with the flag on, a save
  carrying `showdown_won` (or the letter quest done) is healed to
  seen + held instead of kill + defeat. A row already marked defeated
  (an old-path win in an old save) is left exactly as it is — that
  history happened.
- Consequence, deliberate: `HV2.Tally` builds its boss list from kill
  counts, so the Fiddler no longer tallies as a boss put down. He was
  never fought. `HV2.storyBossBeaten` never included him; no chapter
  gating touches him.
- Honest limitation: the Hill Book's row label has no "held" wording of
  its own (the label chain is forgiven / slain / spared / defeated /
  seen). Editing that chain would mean editing base rendering, which
  this patch layer does not do. A held Fiddler's row therefore reads
  "Seen, and still walking." while carrying `held: true`, and the win
  adds a journal line that says the true thing (below). Nick: if you
  want the row itself to read "Met and held.", that's a one-line base
  change with your wording — your call.
- The other duelists' wins book through the original `finishRhythm`
  unchanged (their old booking was a song unlock + toast, no kill), and
  the wrap above only engages for song "thunder".

### Losing, per duelist

Lose = the night, everywhere: toast, day +1, clock to morning (0.30),
wake beside the duelist, journal line. The Fiddler's words are the
design's. The other duelists' lines are NEW WORDING in the same register
(flagged for Nick's review — see the list at the end of this section):
toast "The oak/hollow/water/ledge keeps you a while." and matching
journal lines. Wake tiles: crossroads signpost (28,24); Tamsen (27,28);
Linwood (30,28); Calva (26,30); the Boy (27,28).

### The old engine's new home

Per the design, `HV2.Rhythm` is now a toy inside the world and gates no
story progress: every startShowdown entry routes to the AnswerDuel
under the flag. The jam itself needed no code change — Josie's dialogue
already offers the porch jam ("I'll keep time.") and the jukebox ("Let
me pick a tune."), and the pause/title "Jam Mode" entry already gates
on `jam_unlocked` / `porch_jam_done`, which the new duels still set
through the original `finishRhythm`. The jam list keeps its pattern-
built songs; teaching the jukebox the real tunes is the design's
"later win", deliberately not done here. One deviation from the
design's letter, in its spirit: the design lists Bonaparte's Retreat as
the NG+ rematch tune *and* the Old Christmas boy on the ladder — the
boy keeps his own converted duel (Soldier's Joy, quick-time), and
Bonaparte's Retreat takes the rematch slot alone, so no tune is asked
to be two things.

### New wording (Nick's review)

No existing game text was changed. These lines are new, written in the
prototype Fiddler lines' register:

- Toasts: "The oak keeps you a while." (Tamsen) · "The hollow keeps you
  a while." (Linwood) · "The water keeps you a while." (Calva) ·
  "The ledge keeps you a while." (the Boy)
- Journal, on losing: "The oak kept me till morning. Annie's verse is
  still hers." · "The hollow kept me till morning. Linwood still has
  the break." · "The shore kept me till morning. The drowned tune is
  still hers." · "The ledge kept me till morning. The boy still has his
  reel." · NG+ rematch: "The fork kept me till morning. The second
  string stays his another year."
- Journal, on winning the ladder: "Met and held at the fork — every
  tune answered true."

### Housekeeping

- index.html: hv.js?v=9690f2f056 (content hash, house rule).
- sw.js: CACHE 'hv-final4-220-duelfull'. (The ASSETS list's stale
  hv.js?v= entry is a pre-existing quirk the prototype also left alone.)
- Audio proof of the finale: `~/workspace/hollow-veil-duel-proto/devils-dream-finale.mp3`
  (his call with the stranger note, a held breath, the true answer —
  rendered offline with the game's exact synth maths, as the Cripple
  Creek render was).

### Harness verification (headless Chromium, this branch, Dec 25–26 2026)

All of it through the real dialogue paths unless noted:

- **Fiddler ladder, full win:** all six tunes answered (275 notes, 0
  wrong, 0 phrases lost on the clean run). Asserts: `showdown_won`,
  `jam_unlocked`, `crossroads_letter` stage 2 + done,
  `killCount.crossroads_fiddler` never set, bestiary row
  seen + held and NOT defeated, toast "You held the break.", journal
  stamp line "Held the Break", and the new line "Met and held at the
  fork — every tune answered true."
- **Finale both ways:** answering the true note wins (in the ladder
  run); echoing his note twice loses the duel on the second echo —
  phrasesLost 0, the loss came from the echoes — dawn wake at the
  signpost with the fork journal line. (Echo test driven on a
  Devil's-Dream-only sitting started through the module's own start,
  since the ladder was already won on that save.)
- **Fiddler loss** (an early run lost to patience/wrong strings): toast
  "The fork keeps you a while.", day +1, 0.30, signpost wake, journal
  "The fork kept me till morning. He still has my break."
- **NG+ rematch win:** the "again" node served, Bonaparte's Retreat
  played, `second_string` set, `fork_second_string` item granted, toast
  "The second string is warm in your hand.", booking still held.
- **Tamsen win** (Arkansas Traveler, "annie" unlocked), **Linwood win**
  (Old Joe Clark + hot finish, "rail"), **Calva win** (Shady Grove,
  "haintblue"), **the Boy win** (Soldier's Joy quick-time,
  "oldchristmas") — each with the original duelist toast "You held
  their break. The tune is yours to play on the porch."
- **Tamsen loss:** toast "The oak keeps you a while.", wake (27,28),
  day +1, 0.30, journal "The oak kept me till morning. Annie's verse is
  still hers."
- **Porch jam:** Josie's "I'll keep time." starts HV2.Rhythm practice
  ("porch"); her tunes node serves "Let me pick a tune." and the PORCH
  JUKEBOX opens listing the earned duel tunes.
- **Flag off:** HV2.DUEL_PROTO=false → the Fiddler duel takes the old
  HV2.Rhythm path (mode "rhythm", duel, "thunder"), AnswerDuel idle.
- **healBookReach:** flag on + won save without a row → seen + held,
  kill stays 0; flag on + old defeated row → untouched; flag off → the
  original heal (kill 1, defeated).
- **Story difficulty:** Bonaparte's 16-note phrases split to 8+8
  (8 phrases, max 8 notes), tolerance 0.38.
- Screenshots: `~/workspace/hollow-veil-duel-proto/shots-full/`
  (per-duelist call frames, the finale's blue stranger note, the porch
  jam, the jukebox). Harness note: two screenshots taken at duel start
  also show the opening-letter overlay — a harness artifact of forcing
  the intro state; the letter is dismissed long before any duel in
  real play and never overlays one.

## Prototype (branch gandalf-tb-proto, off build 220) — turn-based battle for the first wisp fight (Dec 25, 2026)

A PROTOTYPE for Nick's verdict, not a rollout. Nick's complaint about
real-time combat: convoluted, two things attack at once, enemies stand
on top of you. His ask: try ONE fight the turn-based way — a battle
scene, you act, it acts, plain turns.

Scope: ONLY the first-10 teach Will-o'-the-Wisp at Yarrow Crossing
(the `haint_wisp` spawned by `Game.startFirst10Fight`, flagged
`_first10`). Engaging it — hero attacks it, its first hit lands, or any
hero strike is aimed at it — opens a Lantern Glass battle scene and the
world pauses behind it (game mode "battle"). Every other fight in the
game is untouched and stays real-time.

- Numbers are the game's own: hero ATTACK calls `HV2.resolveStrike`
  with the same ctx `Game.attack` uses; the wisp's turn mirrors
  `Game._harmHero` line for line (`HV2.hitDamage`, haint-ward effect,
  the first-10 damage cap of 2 and the 50%-of-max hero HP floor).
  Skills go through `Game.cast`, poultices through `Game.useItem`.
- Choices: Attack / Defend (next hit at half strength) / Skill (the
  hero's real active skills) / Poultice (best carried heal, count
  shown; falls back to the Simple Poultice skill) / Run (60% escape;
  the wisp stays in the world and backs off briefly).
- WIN calls `Game.onKill` — identical coins/XP/loot/journal as the
  real-time kill. LOSE calls `Game.onDeath` — the normal wake-on-the-
  porch handling. Note the teach fight is un-losable by design in the
  real game too: the first-10 floor keeps the wisp from ever dropping
  the hero below half health.
- Gate: `HV2.TURNBASED_PROTO`, default ON in this branch only. Setting
  it false restores the real-time teach fight exactly.
- Cache name bumped to hv-final4-220tb1 on this branch so prototype
  test browsers do not serve the cached build-220 hv.js.

## Prototype v2 (branch gandalf-tb-proto) — battle as a scene, groups, sturdy foes (Dec 25, 2026)

V2 of the turn-based prototype, answering Nick's three notes on v1:
the stage was an empty box; the Wendy's game he cited fields two or
three enemies at once, each visibly acting; and foes must be sturdy —
"it can't just hit him once and be dead."

- STAGE: the battle stage now opens on a snapshot of the very spot in
  the world where the fight started (the game canvas, dimmed behind
  glass), a lantern-light pool on the ground, and combatants rendered
  LARGE from their world sprites (`spr122_*`, with the painted card as
  fallback and the `*_down` sprite for the death fall). The hero stands
  at 238px; a solo foe at 276px, scaling to 206px in a trio.
- GROUPS: engaging any non-boss hostile (hero attack, its hit landing,
  or a hero strike aimed at it) gathers a group of up to 3: the engaged
  foe, its same-kind pack (chain rule — same-kind foes within 520px of
  any member), then the nearest other hostiles within 240px. Stage
  order mirrors world left-to-right. The player taps a foe to mark it
  (gold halo, lit chip, marker triangle); ATTACK and targeted skills
  land on the mark; the mark auto-moves when its foe falls. The enemy
  phase runs one foe at a time — telegraph, windup, lunge, its own
  damage floater and log line — never a merged blur. Defend now braces
  against every hit in the coming enemy phase.
- STURDINESS (turn-based mode only): standard foes get HP x1.5
  (Will-o'-the-Wisp 20 -> 30); the first-10 teach wisp gets HP x3
  (12 -> 36). Foe pow is unchanged (wisp pow 6 = 4 dmg per hit against
  the starting hero's def 10; a trio threatens ~12/round). A 3-wisp
  fight runs about 6 player attacks. Scaling is applied when the
  battle opens and restored when it closes — on a win the kills are
  booked through `Game.onKill` per foe first; on flight or defeat the
  survivors hand their real numbers back, damage kept in proportion,
  so real-time play and the flag-off path see byte-identical stats.
- Wrinkles carried from v1: skill cooldowns tick 4s per completed
  round while the world clock is frozen in battle (the skill menu
  shows "ready in about N more rounds" and disables cooling skills),
  and the stage compacts when the skill menu opens so the panel fits
  short viewports.
- Still prototype scope: bosses and scripted fights stay real-time,
  companions do not take turns yet, flee is a flat 60% at any group
  size. Gate unchanged: `HV2.TURNBASED_PROTO`, default ON here only.
  Cache name bumped to hv-final4-220tb2 on this branch.

## Full conversion (branch gandalf-tb-proto) — every fight, bosses, companions (Dec 25, 2026)

Nick approved the full conversion by voice (Dec 25, 2026): it looks
good, he won't know for sure until he plays it, convert them — with
his conditions as requirements: multiple enemies can join, the fight
takes you to a battle scene, and you see the battling. The v2
prototype layer is replaced wholesale by the conversion layer (same
gate, `HV2.TURNBASED_PROTO`, default ON in this branch only; false
restores real-time combat completely). Cache name hv-final4-220tb3.

- SCOPE: `isFoe` no longer excludes bosses — every hostile entity in
  every area converts, through the same three engagement hooks
  (hero attack, a foe's hit landing via `_harmHero`, a hero strike
  via `resolveStrike`). The attack hook's reach extends to 150px for
  bosses (their bodies are bigger than the 84px trash-foe reach).
  Gather/stage/mark/enemy-phase are v2's, unchanged. Boss figures
  render larger (302px solo).
- STURDINESS RULE (generalizes v2's wisp-only numbers): at battle
  open, each foe's turn-based HP = its real HP x a multiplier derived
  from the hero's own expected damage — `perHit` = `HV2.hitDamage`
  of one hero attack against that foe (current derived pow, foe def
  + ward, crit excluded). Targets: teach wisp x3 flat (the
  v2-verified tutorial pacing); minions (<=20 HP) 2 solid hits;
  ordinary foes 3; brutes (80+ HP) 4; bosses 10. Ordinary multipliers
  clamp to [x1.5, x5] of real HP; boss multipliers clamp to
  [x0.6, x2.5] — real-time boss HP is priced for continuous DPS, so
  the raw number converts by rounds, not by value: ten solid rounds
  is the same fight. Pow is never scaled. Scaling is applied at open
  and restored on any close (win/flee/lose), damage kept in
  proportion, exactly as v2 — the world and the flag-off path never
  see inflated numbers. Worked table at the reference hero (fresh
  start: pow 15, the v1/v2 test hero; the multiplier is computed
  live, so a stronger hero's table shifts — perHit rises, weak-foe
  multipliers stay on the x1.5 floor, hits-to-kill falls):

  | creature | RT HP | perHit | x | TB HP |
  |---|---|---|---|---|
  | Will-o'-the-Wisp | 20 | 15 | 1.50 | 30 |
  | Snake Joint (bit) | 12 | 15 | 2.50 | 30 |
  | Fiddleback | 14 | 15 | 2.14 | 30 |
  | Blind Spring-Fish | 18 | 15 | 1.67 | 30 |
  | Cottonmouth | 22 | 15 | 2.05 | 45 |
  | Yard Dog | 28 | 14 | 1.50 | 42 |
  | Joint-Snake | 36 | 14 | 1.50 | 54 |
  | Hoop Snake | 40 | 14 | 1.50 | 60 |
  | Woods Hog | 70 | 12 | 1.50 | 105 |
  | Wampus Cat | 90 | 13 | 1.50 | 135 |
  | Karst Lurker | 96 | 11 | 1.50 | 144 |
  | Ruin Keeper | 110 | 11 | 1.50 | 165 |
  | Bottoms Walker (boss) | 160 | 11 | 0.69 | 110 |
  | The Ozark Howler (boss) | 270 | 11 | 0.60 | 162 |
  | Jonas Peck (boss) | 320 | 11 | 0.60 | 192 |
  | The Gowrow (boss) | 340 | 9 | 0.60 | 204 |
  | The Under-Stone (boss) | 380 | 10 | 0.60 | 228 |

  (Full 42-creature table is reproducible in-game via
  `HV2.TurnBattle.sturdyInfo(id)`.) At boss-appropriate gear
  (pow ~30) the boss rows land on ~10-12 hits: e.g. the Gowrow's
  perHit rises to ~18, its TB HP stays 204 on the x0.6 floor.
- ENEMY TURNS run the game's own brain: the action kind comes from
  `Game._enemyNextKind` (melee / bolt / charge / howl for ordinary
  foes and un-phased bosses), and once a boss crosses the BossPhase
  threshold (`HV2.BossPhase.AT` = 50% of its turn-based HP) the phase
  is entered through `HV2.BossPhase.enter` — the boss's own tag line
  is spoken in the battle log — and `_enemyNextKind` starts dealing
  the phase patterns (surge / volley / ring / tear / rattle, per
  boss), translated at the release multipliers `HV2.BossPhase`
  itself uses: surge x1.1, tear x1.05, volley = 3 shots x0.8, ring =
  6 bolts x0.8 with a coin-flip to land each (in the open they are
  dodged by moving; the stage abstracts the dodge), rattle x0.8 +
  the howl status, charge x1.35, bolt x0.9. The phase stagger costs
  the boss its next action, as the phase does in real time. Every
  damaging action lands through the real `Game._harmHero` (held at
  zero i-frames for the call), so hit damage, haint wards, on-hit
  statuses (poison/bleed/burn), the first-10 cap and difficulty
  layers are the game's own numbers, not a mirror — v2's hand-mirror
  of `_harmHero` is gone. Status durations tick in 0.5s substeps
  across the round (tickStatuses pulses at most once per call), so
  a damage-over-time status deals exactly its real-time total.
  Defend still halves the incoming
  multiplier; Josie's slow multiplies a foe's next action by 0.65
  (STATUS.slow's own number). Hero statuses tick once per round
  (4s, the cooldown tick): poison burns in battle as it does out.
- COMPANIONS: the current follower stands on stage beside the hero
  (rendered from the game's own companion draw functions) and acts
  every second round — their real-time assist cadence (Josie 9s,
  Wren 6.5s, Cole 7.5s) against 4s rounds. Effects are
  `HV2.Followers.assist`'s own: Josie slows every foe (next action
  x0.65) and heals the hero 5% of max (min 2); Wren shoots the mark
  for round(5 + level x 1.4), halved against bosses; Cole sweeps
  the mark for round(3 + level x 0.9), halved against bosses, and a
  non-boss he hits is held fast and loses its next action (the
  root). As in `Followers.hurt`, a follower's blow never kills a
  boss (floored at 1 HP); a follower kill on a trash foe books
  through the same onKill path as the hero's. Cole's knockback has
  no stage meaning and is not translated. Jonas Peck has no
  follower definition in this build (his follow offer is the known
  coverage defect), so there is no Peck assist to convert; the ally
  slot reads `HV2.Followers.current` live, so any follower the game
  gains is picked up automatically.
- SPLIT: `HV2.maybeEnemySplit` fires from real damage as usual; the
  Joint-Snake's bits spawn into the world mid-battle and are adopted
  onto the stage when a slot is free (they wait in the world if the
  stage is full, and join when a slot opens — including before a win
  is declared). Bits are sturdied as minions (30 HP at reference).
- KILL BOOKING: trash foes book `Game.onKill` at the moment of death
  (real-time timing); boss kills are swept at the win so a story
  boss's onKill never fires mid-battle behind the panel. The v2
  kill-count snapshot guard keeps every kill booked exactly once.
  World floaters raised during a battle are dropped at close (the
  panel already showed every number) so they don't burst all at
  once back in the world; the hero's pre-battle i-frames are
  restored at close.
- FLEE: 60% against ordinary groups (v2), 40% when a boss stands
  among the living — a boss is harder to break away from.
- NOT CONVERTED, by nature: the Crossroads Fiddler (an NPC; his
  "fight" is the banjo duel resolved by `Game.finishRhythm`, never
  a combat entity — the duel system is untouched), and scripted
  non-combat encounters generally (dialogue, the duel, Josie's
  porch jam). Searched and found to have no combat consumer in the
  code, so they convert as their AI class: Snawfus's "decoy",
  the Hag's "hex", the Drowned Kin's "soak", the Howler Whelp's
  "howl" (only bosses howl through `_enemyNextKind`), Opal Wray's
  "vanish". The Last Harthall has a bestiary entry and sprites but
  no spawn path in this build (`HV2.bookReach` returns nothing);
  if reached it converts as a boss automatically. There were no
  prototype staging spawns in game code to remove (v2's staged
  wisps lived in the test harness, not the build).

- Verification fixes folded in before the conversion commit's
  harness pass closed: the kill-booking guard is per-entity (a foe
  whose kill books at death was re-booked by the win sweep — every
  kill now counts exactly once, harness-verified on the teach wisp,
  a wisp trio, the Joint-Snake split, Momo and the Gowrow); foe
  names that already carry "The" (The Gowrow, The Under-Stone) no
  longer double it in telegraphs and action lines.

## Build 221 — WORLD OVERHAUL step 1: Yarrow Crossing environment redraw (branch gandalf-world-sample, LOCAL ONLY, not pushed)

The production pass behind the approved concept stills
(~/workspace/hollow-veil-world-upgrade/concept/), governed by
CONSTITUTION.md: layout, geography, buildings, signs, NPC placements
and canon NEVER change; the environment's rendering becomes ours.
Nick's centre: "I love them as they are, but I think they could be
better." Scope: Yarrow Crossing only.

How the town's environment actually lives in the tree (mapped first):
the town is a 60x44 tile grid rendered by the core engine — procedural
atlas tiles (grass/path/dirt) + the build-124 painted ground pattern
(g124_yarrow_ground.webp, a 768x768 repeating texture laid over "."
tiles at 256 world px per repeat) + code-drawn buildings (build-166
roof/wall texture wrap) and props + the WORLD_163 decal chunks and the
build-173 lighting grades. There is no full-area painting. The town's
one true painting is the ground texture; it ships through FOUR
channels: the art/ file, the ART_INLINE base64 embed in art-inline.js
(the hv102 error-fallback channel), the HV124_ART path registration,
and HV124_ART_META. NPC/creature figures are all sprites/entities —
no figures are painted into the town environment (the well-square
wisp is an entity), so nothing human needed flagging or repainting.

What changed:
1. Repainted ground texture, NEW key g221_yarrow_ground (the build-124
   original is untouched in every channel): one clean generation from
   g124_yarrow_ground as reference, no chained edits — same patch
   layout and scale, engraved woodcut grain worked into ground and
   dirt, deeper darks, richer warmer browns. 768x768, WebP q76,
   166,220 bytes (original 117,842; the grain costs bytes). Wrap test:
   no visible seam at the repeat; edge-step ratios match the original's
   character, and the pattern draws at 1/3 scale in game. Ships via
   art/g221_yarrow_ground.webp + a new ART_INLINE entry appended to
   art-inline.js + sw.js precache.
2. WORLD_220 layer (appended to hv.js, house style). Kill switch
   HV2.WORLD_220 = false restores the remembered town exactly:
   - Registers the new key in HV124_ART + HV124_ART_META and wraps
     HV2.hv124Ground so yarrow_crossing's ground pattern reads
     g221 while the flag is on, g124 while it is off.
   - An engraved-grain ground pass wrapped around
     Render.drawGroundDecals (after the WORLD_163 chunks; same 8-tile
     chunk geometry, hash-deterministic, cached, skipped under LowFx):
     fine diagonal grain on dirt ("."), plank grain along the road
     direction on streets (","), darker tufts + soft base shade on
     grass ("g"), and a soft grounding shade on the ground directly
     below tree/wall tiles. It draws under the lighting pass, so the
     build-173 morning/dusk/night grades grade it like everything
     else; the lighting system itself is untouched, and no light is
     baked into the paint beyond the texture's richer base colour.
   - No layout, tile, logic, wording, sprite or minimap changes.
     (mm_yarrow_crossing.webp is a map graphic, not environment
     rendering; left as-is.)

Plumbing: HV_BUILD_162 -> "221", sw cache -> hv-final4-221, hv.js
content hash refreshed in index.html (7395e4a69b -> 1b2d1b9b1d);
desktop.js untouched.

Verification (harness, 393x852 @2x, well square — the concept spot —
plus walk spots; ~/workspace/hollow-veil-world-upgrade/production-shots/):
- prod-morning/dusk/night (flag ON): the same place, richer — warmer,
  more defined dirt, engraved grain in ground and street, deeper
  grass; night lantern pool and fireflies grade over the new ground
  exactly as before.
- prod-off-morning/dusk/night (flag OFF): matches the concept befores —
  the kill switch returns the remembered town byte-for-byte in
  rendering (old key confirmed in-page: HV124_GROUND.yarrow_crossing
  .key flips g221 <-> g124 with the flag).
- Walk spots west/east/south/north across town: no seams, tears or
  misalignments at texture repeats or chunk borders.
- Interaction: standing at the well (29,18) and pressing USE fired the
  well-curb moment line in place — props/prompts align. The north-exit
  transition itself was NOT reached in the harness (the hero walked
  from (29,3) to the tile below the exit before the run stalled, and
  later attempts died with the shared VM's browser under fleet load);
  exits are area data + core logic, neither touched by this build,
  but the transition is recorded as not-reached, not passed.
- Zero page errors in the completed runs.

Honest read: the feeling survives — it is unmistakably the same town,
drawn by the hand that drew the creatures. What production could not
keep from the concept: the concept stills baked a dramatic golden
relight (long raking shadows, pooled lamplight at morning) into the
paint; per the brief, engine light stays the engine's, so the shipped
gain is texture, grain and colour richness rather than that staged
light. The pre-existing soft tone banding at the ground pattern's
repeat boundary is unchanged in character (the new texture's edge
statistics match the original's). Tree canopies and building timber
keep their existing build-166/procedural rendering — the redraw's
paint covers ground and green, as scoped.

**Wayfaring Stranger title theme (Nick's ask, Dec 25, 2026; branch
`gandalf-title-song` off the Gaegu state e8d05e0).** Nick: "Can that song
play on the title page?" — the song being the Wayfaring Stranger v3
master he locked as The Projectors' theme and had preserved the same
evening (`~/workspace/user/keepsakes/wayfaring-stranger-v3-theme-master.mp3`).
The Projectors film is scrapped; its theme now opens the game instead.

- The master ships **bit-identical** — no re-encode: copied to
  `audio/wayfaring-stranger-title.mp3` (1,394,355 bytes, md5
  89bfc3ade2363bde51a381ea70b21c80, 58.0 s, 192 kbps 44.1 kHz stereo,
  peak −4.1 dB). It is in the sw.js ASSETS precache, so the title song
  works fully offline; the price is +1.36 MB on the install download.
- Appended patch layer at the end of hv.js (house style), exposed as
  `HV2.TitleSong`. Kill switch: `HV2.TITLE_SONG = false` restores the
  previous title behaviour exactly (at the shipped `HV2.TITLE_AUDIO`
  default of false that is a stopped ambience bed and no theme — the
  title was silent under its UI sounds; this layer replaces that
  silence, it does not displace any playing music). If TITLE_AUDIO is
  ever re-enabled, its synth "title" theme shares the music bus and
  would overlap the song — the two title-music switches are alternatives,
  not layers.
- Behaviour: fades in over 2.5 s on the title, stays through character
  creation (still pre-game), loops while the title is up, and fades out
  over 1.2 s the moment play begins (new game, continue, save-slot load,
  NG+ — anything that leaves the title modes). The loop is a 4 s
  two-deck crossfade chosen for this recording's shape: the performance
  decays to near-silence across its last ~6 s (−53 dB by 54 s, −83 dB in
  the final half-second) and the opening hum rises out of near-silence,
  so the tail drifts straight into the next beginning — no hard cut, no
  trimmed audio.
- Autoplay honesty: iOS Safari (and desktop Chrome) refuse audible
  audio before the first gesture. The layer decodes the buffer and
  waits; the moment HV2.Audio's context is actually running — the
  game's own pointerdown unlock, i.e. the player's first tap anywhere
  on the title — the song starts. Where autoplay is allowed it starts
  on its own. Either way there is no error state and no double-start.
- Routing: song → own fader → `HV2.Audio.music` bus, so the settings
  music slider (default .7), master volume and mute govern it exactly
  like the synth themes. While the song owns the title it keeps the
  ambience bed stopped, so nothing beds under the vocal. The title's
  lantern/eye FX audio is untouched.

Plumbing: hv.js content hash refreshed to aa62bd7d28 in index.html +
sw.js; build string stays 220, cache stays hv-final4-220.

## Music sample (branch gandalf-music-sample, off build 220 e8d05e0)

Sample only — not a numbered build. One area theme, "town" (Yarrow
Crossing), plays a real recording instead of the synthesized tune,
behind HV2.MUSIC_SAMPLE (default ON in this branch; set it false and
the game is exactly build 220). hv.js is untouched.

- New file music-sample.js (loaded after motion.js, hash a4c6157ea0):
  watches what the Theme engine wants; when it wants "town", it fades
  the synth bus down and loops the recording through the music bus
  (so the Music volume slider and mute still govern it), and hands
  back on any theme change, boss fight, rhythm mode, or mute.
  HV2.MusicSample.debugInfo() reports deck state.
- Track: music/arkansaw-traveler-yarrow.mp3 (798,765 bytes, MP3
  96kbps mono, 66.5s loop) — "Arkansaw Traveler," Henry C. Gilliland
  & A. C. (Eck) Robertson, two fiddles. Victor 18956-B, recorded
  June 30, 1922, issued Sept 1, 1922. Tune traditional (19th c.);
  recording published 1922 — public domain in the US on both layers.
  Source: Internet Archive item
  Gilliland_and_Robertson-Arkansaw_Traveler (78 rpm digitization).
  Prep: 29.5s-96.0s (two full tune cycles, phrase-matched by chroma),
  3s raised-cosine crossfade into the pre-roll so the wrap is
  seamless, gentle 55Hz high-pass, level set to sit as a present
  background (deck gain 0.22 in music-sample.js).
- sw.js: cache bumped to hv-final4-220-music-sample; music-sample.js
  and the track added to the precache so the PWA carries them offline.

## Music rollout batch 1 (branch gandalf-music-sample, on top of the music sample)

Four more area themes now play real pre-1926 recordings through the
same HV2.MUSIC_SAMPLE system (default ON in this branch; flag off =
exactly build 220, all synth). music-sample.js is generalized from the
one-track sample to a theme->track table (hash 4619a39596); hv.js is
still untouched. Each loop: phrase-matched whole tune cycles (cycle
lengths found by pitch-class self-similarity), 3s raised-cosine
crossfade into the pre-roll, 55 Hz high-pass, MP3 96 kbps mono,
level-matched to the town sample (RMS -25.6 dBFS; all four land within
0.5 dB). Seam quality measured on the shipped MP3s as the wrap's max
sample step vs the file's 99.9th-percentile step: 0.61-1.18 (a clean
wrap sits near 1.0; a click would be many times larger). Full
provenance per track:
~/workspace/hollow-veil-music-rework/PROVENANCE.md.

- post_oak_ridge -> music/cripple-creek-post-oak.mp3 (636,387 bytes,
  52.96s loop, source 29.10-82.06s = 2 cycles of 26.51s): "Cripple
  Creek," Fiddlin' Powers & Family, Victor matrix B-30597, recorded
  Aug 19, 1924 (DAHR lists the take as an instrumental ensemble).
  Covers Post Oak Ridge, The Gallows, Bolin's Camp, The Howler's Den,
  Flowering Glade, Hanging Hollow.
- white_stag_woods -> music/sallie-gooden-white-stag.mp3 (680,273
  bytes, 56.62s loop, source 27.15-83.77s = 8 strains of 7.06s):
  "Sallie Gooden," A. C. (Eck) Robertson, fiddle, Victor 18956-A,
  recorded Jun 30, 1922. 46 isolated surface ticks repaired by
  neighbour-median before levelling. Covers White-Stag Woods, Widow's
  Bluff, Bald Knob, High Ledge.
- under_karst -> music/cluck-old-hen-karst.mp3 (791,555 bytes, 65.90s
  loop, source 20.50-86.40s = 3 cycles of 21.90s): "Cluck Old Hen,"
  Fiddlin' Powers & Family, Edison Diamond Disc 52083, matrix 10620,
  recorded Oct 6, 1925. The transfer is ~19 dB quieter than the others;
  42 tick samples (two passes) were repaired so the loop could be
  level-matched (+12.3 dB) without the ticks capping the gain. Covers
  Gowrow Ravine, Yocum Vault, The Underground River, The Under-Karst.
- drowned_shore -> music/first-waltz-drowned-shore.mp3 (631,999
  bytes, 52.60s loop, source 5.10-57.70s = 4 strains of 13.18s):
  "First Waltz," Marconi Brothers (accordion duet), Columbia A2891,
  recorded 1918; Auguste Durand, 1880s. Covers Crooked River, Drowned
  Shore, Ferry Crossing.
- Batch adds 2,740,214 bytes of audio; the five recordings together
  weigh 3,538,979 bytes. sw.js: cache bumped to
  hv-final4-220-music-batch1; all four tracks added to the precache.
- Title theme deliberately NOT touched: HV2.TITLE_AUDIO / the
  Wayfaring Stranger title-song work owns the title screen. The
  audit's 4th slot fell to drowned_shore (3 areas, tied with
  spanish_mine at 3; the river family was picked for mood variety —
  spanish_mine is karst-adjacent and this batch already covers the
  caves).

## Music rollout batch 2 (branch gandalf-music-sample, on top of batch 1)

Every remaining area theme, plus the boss and ending mode themes, now
plays a real pre-1926 recording through the same HV2.MUSIC_SAMPLE
system (default ON in this branch; flag off = exactly build 220, all
synth). music-sample.js's theme->track table grows from 5 to 18
entries (hash aa2b1c5f89); hv.js is still untouched. Prep is the
batch standard (phrase-matched whole cycles, 3s crossfade into the
pre-roll, 55 Hz high-pass, level-matched to the town sample); the
quiet violin sides are encoded at 80 kbps mono per the audit's size
strategy, the rest at 96 kbps. Two prep refinements, both documented
per track in PROVENANCE.md: a pass-2 tick repair (the fix_cluck.py
method) where isolated surface ticks were capping the gain, and a
seam micro-shift (start/end shifted together, loop length unchanged)
where the first wrap measured hot. Final wrap ratios: 0.39–1.19
(batch 1 shipped 0.61–1.18). The folk sides all land at RMS
-26.0/-26.1 dBFS; five salon/orchestral sides are peak-capped by
their performances' genuine dynamic range (-25.9 to -29.2) — the same
documented outcome as batch 1's Cluck Old Hen, not compression.
Full provenance per track:
~/workspace/hollow-veil-music-rework/PROVENANCE.md (entries 6–18).

- fog_caves -> music/fifth-nocturne-fog-caves.mp3 (329,710 bytes,
  32.90s loop, source 17.30-50.20s): "Fifth Nocturne" (Leybach),
  Maud Powell, violin, Victor, 1917. Covers Fog Caves.
- pine_churchyard -> music/ave-maria-pine-churchyard.mp3 (329,188
  bytes, 32.85s loop): "Ave Maria" (Schubert/Wilhelmj), Mischa
  Elman, violin, Victor, 1919. Covers Pine Churchyard.
- burned_mill -> music/the-swan-burned-mill.mp3 (327,359 bytes,
  32.66s loop): "The Swan" (Saint-Saens), Maud Powell, Victor,
  1914. Covers Burned Mill, Harthall Ruins.
- wisp_bottoms -> music/the-smiler-wisp-bottoms.mp3 (382,477 bytes,
  31.80s loop): "The Smiler" (Wenrich), Fred Van Eps, banjo, Edison
  51514, rec. Feb 25, 1925. Covers Wisp Bottoms.
- ilas_cabin -> music/silver-threads-ilas-cabin.mp3 (331,016 bytes,
  33.02s loop): "Silver Threads Among the Gold" (Danks), Maud
  Powell, Victor, 1914. Covers Ila's Cabin.
- cedar_glade -> music/mississippi-sawyer-cedar-glade.mp3 (404,734
  bytes, 33.65s loop): "Mississippi Sawyer," Don Richardson,
  fiddle, Columbia, rec. Apr 16, 1916. Covers Cedar Glade.
- stillwater_hollow -> music/cradle-song-stillwater.mp3 (300,714
  bytes, 30.00s loop): "Slavonic Cradle Song" (Neruda), Maud
  Powell, Monarch, 1904. Covers Stillhouse Hollow.
- crossroads -> music/southern-blues-crossroads.mp3 (509,119 bytes,
  42.36s loop): "Southern Blues" (Ferera), Ferera & Paaluhi, slide
  guitars, Edison 51616, rec. Sep 4, 1925. Covers The Crossroads,
  Devil's Promenade.
- howler_run -> music/grey-eagle-howler-run.mp3 (440,469 bytes,
  36.63s loop): "Grey Eagle," Uncle "Am" Stuart, fiddle, Vocalion,
  rec. Jun 6, 1924. Covers Howler Run.
- spanish_mine -> music/largo-spanish-mine.mp3 (668,780 bytes,
  66.80s loop): "Largo" (Handel), Maud Powell, Victor, 1916.
  Covers The Spanish Mine, Sinkhole Country, Lead Camp.
- harthall_hearth -> music/missouri-waltz-harthall.mp3 (584,038
  bytes, 48.60s loop): "The Missouri Waltz" (Logan/Eppel), Jaudas'
  Society Orchestra, Edison, 1917. Covers Harthall Hearth.
- boss -> music/sugar-in-the-gourd-boss.mp3 (526,673 bytes, 43.81s
  loop): "Sugar in the Gourd," Fiddlin' Powers & Family, Edison
  Diamond Disc 52083, matrix 10623, rec. Oct 7, 1925 — the same
  disc/session as batch 1's Cluck Old Hen. Plays in boss fights.
- ending -> music/meditation-ending.mp3 (505,357 bytes, 42.05s
  loop): "Meditation" from Thais (Massenet), Mischa Elman, violin,
  HMV, 1917. Plays in the ending sequence.
- Batch adds 5,639,634 bytes of audio; all eighteen recordings
  together weigh 9,178,613 bytes in the precache. sw.js: cache
  bumped to hv-final4-220-music-batch2; all thirteen tracks added
  to the precache.
- Title theme still deliberately NOT touched (Wayfaring Stranger
  owns it). drowned_shore: a second, direct search for a pre-1926
  string-band waltz found none with a documentable trail (the
  era's string-band waltzes are 1927+); the "First Waltz"
  placeholder stands — see PROVENANCE.md, "The drowned_shore
  waltz, revisited."

### Build 222 — THE FOLD (Dec 26, 2026)

Every finished Dec 25–26 branch folded into ONE build tree on branch
`gandalf-final-fold` — the single Working Copy upload. Nothing pushed; Nick
pushes. Method: hv.js landed per branch by token-level 3-way merge (proper JS
lexer + GNU-diff hunk combiner) against each branch's merge-base, so string
edits and appended layers compose without dropping a layer; PATCHES.md
sections appended in fold order; plumbing reconciled once at the end.

Constituents (original branch @ commit):
- Trunk: gandalf-220-local @ 2ba3564 — Lantern Glass UI, Gaegu, pale-gold
  text, compass (HV2.UI_220 / HV2.COMPASS_220).
- Fold 1: gandalf-rewrite-full @ 43aa244 — full story-voice rewrite
  (ab7e9b0, 91c3c5d, f37ac24, 484e69e, 2b72578) + post-pass (5bf872d Lara
  greeting out, d939f6e Wren sweep, 43aa244 Howler 1998 canon) + guide.html.
- Fold 2: gandalf-fix-220 @ d11431c — 9371b69 enemy-solid + cook overlap
  (HV2.ENEMY_SOLID_220 / HV2.COOK_OVERLAP_220), d11431c Peck road restored
  (HV2.PECK_ROAD_220).
- Fold 3: gandalf-duel-proto @ cf2e87d — edd75a2 prototype + cf2e87d full
  duel conversion (HV2.DUEL_PROTO).
- Fold 4: gandalf-tb-proto @ 78665cd — b6889e0 / b7045e3 prototypes +
  ed8db0c full turn-based conversion + 78665cd fixes (HV2.TURNBASED_PROTO).
- Fold 5: gandalf-world-sample @ 9baea32 — "Build 221" Yarrow Crossing
  ground redraw (HV2.WORLD_220; g221 ground via art file + ART_INLINE).
- Fold 6: gandalf-title-song @ ee7fbcb — Wayfaring Stranger v3 on the title
  (HV2.TITLE_SONG; audio bit-identical to the keepsake master, md5
  89bfc3ade2363bde51a381ea70b21c80).
- Fold 7: gandalf-music-sample @ 0f00ede — 33dd22f / 22dc433 / 0f00ede,
  18 pre-1926 recordings for every theme (HV2.MUSIC_SAMPLE, music-sample.js).
- Fold 8: gandalf-world-sample @ 9993228 — Yarrow Crossing second pass:
  engraved canopy/trunk grain, timber grain, wood-bodied fences, and the
  golden dawn restored as an engine light grade (HV2.WORLD_222_TOWN /
  HV2.WORLD_222_DAWN, under the WORLD_220 family; defaults ON).

Identity: HV_BUILD_162 = "222", hv.js sha1 = 0728783152 (index.html + sw.js),
cache hv-final4-222, music-sample.js sha1 = aa2b1c5f89. sw.js precache is the
union of all branches (35 entries: fonts, icons, 18 music tracks, title song,
g221 ground). All kill switches survive; shipped defaults are the NEW
behaviours ON (compass, turn-based, duels, recordings, title song, Peck road,
world redraw, autosave); HV2.TITLE_AUDIO stays off (the title song owns the
title — they are alternatives, not layers).

PENDING PICKS (not in this build; cherry-pick onto gandalf-final-fold when
they land, then refresh the hv.js hash + this section):
- The Peck heart commit(s) on gandalf-fix-220 after d11431c (not landed as
  of this fold; branch still at d11431c).
- The world rollout batches on gandalf-world-rollout after 9993228 (the
  remaining 32 areas; branch created at 9993228, no batch commits yet).
  Nick HELD the upload (Dec 26, 2026) until the whole map is one hand —
  this tree is a DRAFT checkpoint, not the upload build. The final
  integrated build takes the next clean build number after 222.

## Build 222 — WORLD OVERHAUL step 2: Yarrow Crossing single hand — canopies, timber, fences + the dawn restored as light (branch gandalf-world-sample, LOCAL ONLY, not pushed)

Nick approved the 221 ground ("I think it looks good", Dec 26, 2026)
and ruled "A single hand for sure" for what stands above it; added
ruling the same day: the concept stills' baked golden dawn may be lost
only if losing it does not take the beauty of the first dawn over
Yarrow Crossing — if it does, bring it back as LIGHT, not paint.

Channel map (mapped first): canopies and timber have no raster
channels — no art files, no embeds, no atlas tiles. Trees are
Render.tree -> oakTree/cedarTree, deterministic from the tile seed
(variant, scale, flip, lean, blob/layer tables). Buildings are
Render.building -> _drawCabin/_drawFalseFront/_drawChurch/_drawSmithy
with per-kind roof/body colours, plus the build-166 pattern wrap
(cabin/inn/sheriff/ruin/shed kinds only; store/church/smithy never
received it). Fences are Render.fence props — pure ink, no wood fill.
The new hand therefore ships through the same channel as the old: one
appended painter layer in hv.js. Full map + production notes:
~/workspace/hollow-veil-art-rework/world-222-yarrow/MANIFEST.md.

The layer (Yarrow only; every stroke clipped inside the base
painters' own geometry, so silhouettes are the base game's):
- Render.tree wrap: engraved-grain overlay re-derived from each
  tree's seed — denser two-angle engraved hatch and a deepened lower
  core in every oak blob / cedar layer, warm flecks on lit edges,
  vertical grain + warm wash + base shade on trunks; follows the
  base cover-fade alphas.
- Render.building wrap: for a town building's call the build-166
  pattern wrap stands down (its generic tiles are the old hand) and
  fills are watched for the kind's own colours — wall fill gets
  plank grain inside the wall rect (the painter's planks, windows
  and door paint over it); roof path fill gets an engraved wash
  inside the roof's own path (fill-only overlay; the painter's
  outline path is never disturbed); shingle-field fills get a finer
  second row engraving clipped to the roof triangles + a warm ridge
  highlight. Church walls are plaster, not timber — left as painted;
  only its roofs are grained.
- Render.fence wrap: warm wood body stroke centred on and narrower
  than the base ink rails/pickets + a thin warm top light.
- Render.drawLighting wrap — the dawn grade. Verdict on the concept's
  golden dawn: it did NOT hold in 221 (at the game's morning hour the
  build-173 morning wash has already faded; the shipped morning read
  as grey daylight). Restored as light per Nick's ruling: warm
  low-sun soft-light wash from the upper right, a soft pool of dawn
  light over the square, raking shafts in the build-166 morning
  family (skipped under LowFx), weighted across the game's own
  Dawn+Morning hours (.18 ramp-in, full to .42, out by .52). No
  per-object shadows faked — those belong to the figures.

Kill switches: HV2.WORLD_220=false restores the remembered town
whole (ground included). Sub-flags defaulting to follow WORLD_220:
HV2.WORLD_222_TOWN (canopy/timber/fences), HV2.WORLD_222_DAWN (dawn
grade). No new art files; precache list and art-inline.js unchanged.

Verification (harness, 393x852 @2x, zero page errors;
~/workspace/hollow-veil-world-upgrade/production-shots-2/, before-221
pairs copied in; harness prod-shots-2.js + prod-shots-2b.js):
- Well square morning/dusk/night + Dawn band (t=0.26) + the four 221
  walk spots, flag on: no seams or layout drift. 221-vs-222 dusk
  visible-diff 1.31% (timber/canopy edges + dynamic life only).
- Flag off: ground key flips back to g124 in-page; off-dusk/off-
  morning diffs vs the 221 off shots show only dynamic life (wisp,
  birds, critters, motes) and a one-session help overlay — zero
  environment pixels. The kill switch returns the remembered town.
- Sub-flag isolation at the well (morning): town pass alone moves
  1.67% of pixels (it lives where trees/buildings stand); dawn grade
  alone moves 61.9% (it is the light). Three-way morning comparison
  (concept / 221 / 222): morning-comparison.png.
- Framing spots carry the read: inn wall + fence run, church +
  steeple, sheriff roof + oak canopies, buildings at dusk.
- Interactions: well-curb moment fires in place; Josie Fiddler's
  dialogue opens (portrait, name, choices) from her west side.
- North-exit transition not re-attempted (untouched by this pass;
  not-reached in 221, remains the phone's to judge).

Honest read: the town now reads as one drawing — the canopies carry
the same engraved grain and deepened darks as the ground, the timber
is warm-grained in the same browns, the fences are wood inside their
ink. The dawn is back as light: warmer and more golden than 221 by a
wide margin, a touch gentler than the concept's staged paint (its
longest shadows were baked; not faked). Where it still strains: the
church's plaster walls stay pale against the deepened town (a
different material, kept honest); crop rows and small shrubs are
atlas/procedural greens outside this pass's scope; at the open well
square the timber pass is quiet by geography — its work shows at the
town's edges, where the buildings and trees actually stand.

## Build 223 — WORLD_220 rollout batch 1: the town ring in a single hand (branch gandalf-world-rollout, LOCAL ONLY, not pushed)

Nick ruled Dec 26, 2026 that the upload waits until the whole map is
redrawn in the single hand — all 33 areas, Yarrow the approved template,
rollout in batches per his verdicts. Full census + batch plan:
~/workspace/hollow-veil-world-upgrade/ROLLOUT-MAP.md. Batch 1 is the
town ring — Yarrow's direct neighbours, sharing its exact rendering
systems: post_oak_ridge, cedar_glade, crooked_river, pine_churchyard.

One appended layer at the end of hv.js:
- The approved build-222 painter overlays re-gated from yarrow_crossing
  to the ring, unchanged in hand: Render.tree engraved canopy/trunk
  grain, Render.building timber fill-watch (the ring's one building is
  Pine Churchyard's church — roofs grained, plaster walls left honest),
  Render.fence wood body, and the dawn grade as engine light
  (drawLighting wrap, same Dawn+Morning weighting as town).
- A build-221-style engraved-grain chunk pass (Render.drawGroundDecals
  wrap, cached 8-tile chunks, hash-deterministic, under the lighting
  pass) generalized to the ring's tile set: grass tufts + grain, road
  grain along the path direction, dirt grain, gravel speck, bluff
  strata, stone grain, wood/floor plank grain, grounding shade below
  trees and stone. Water tiles untouched — the water pass is batch 4;
  Crooked River's land takes the hand now, its river waits.
- No layout, tile, logic, wording or sprite changes; every stroke sits
  inside the base painters' own geometry.

Kill switches: HV2.WORLD_220 = false restores every area's remembered
self; HV2.WORLD_223_RING = false turns off batch 1 only; sub-flags
HV2.WORLD_223_GROUND / _223_TOWN / _223_DAWN default to following it.

Verification (harness, 393x852 @2x, zero page errors across both runs;
shots in ~/workspace/hollow-veil-world-upgrade/rollout-batch1/):
on/off pairs at each area's characteristic hour — post_oak_ridge
morning + dawn band, cedar_glade morning, crooked_river morning at the
bank, pine_churchyard dusk + morning at the church. On-vs-off visible
diff 70-74% at morning hours (the frame-wide dawn grade dominates, as
it did in town: 61.9% for the grade alone in build 222's isolation),
30% at dusk (ground + canopy + church grain only). WORLD_220=false vs
WORLD_223_RING=false in cedar_glade differ by 2.34% — dynamic life
only, zero environment pixels: both switches restore the same
remembered rendering. Real transition walked: Yarrow Crossing north
exit -> Post Oak Ridge (arrived (28,38), mode=play, screenshot on
arrival). HV_BUILD_162 -> "223", sw cache hv-final4-223, hv.js hash
a8c08d2774 in index.html + sw.js. No new art files; precache unchanged.
Production notes: ~/workspace/hollow-veil-art-rework/world-223-ring/MANIFEST.md.

## Build 224 — the dawn light un-barred (branch gandalf-world-rollout, LOCAL ONLY, not pushed)

Nick's verdict on batch 1's frames (Dec 26, 2026, from his own
screenshots of Crooked River morning, Pine Churchyard morning, Post Oak
Ridge dawn): the light falls in long diagonal bars — long straight
lines with visible breaks in them. He was right, and the bars had TWO
sources drawing the same wrong shape:

1. The dawn grade's shafts (222 town layer, re-gated to the ring in
   223): four rects at one angle (0.42 rad), evenly spaced, flat alpha
   across their width, gradient only along their length — hard long
   side edges, striping the whole frame.
2. The build-166 morning wash inside base drawLighting: five rects,
   same construction. This set predates the grade, runs in every area,
   and is the set visible in the live game — Nick's phone screenshots
   were of it as much as of the grade.

The fix, one treatment in both places:
- The grade's shaft loop is replaced by a single shared renderer,
  HV2.dawnShafts, defined once in the 222 layer and called by both the
  222 (town) and 223 (ring) drawLighting wraps. Six shafts at
  hash-varied angles (0.42 +/- 0.08 rad), widths (56-154px) and
  irregular spacing; each feathered across its width by a gradient
  (alpha zero at both edges, every rect drawn wider than its gradient
  so no rect edge can ever show); each broken along its length into
  six drifting segments whose alpha follows a sine envelope and
  hash-gaps — some segments gutter to near-nothing, like sun through
  canopy; over it, fourteen soft radial dapples of warm light.
- The 166 wash loop is edited in place (the only way to reach it —
  it lives inside base drawLighting): same positions, sway, shimmer
  and alpha budget, widened x1.7 for the feather, with the identical
  cross-feather gradient and segmented length. NOTE: this one edit is
  base code, not flag-gated — the bars Nick rejected live in the
  shipped game itself, so the corrected wash applies wherever the
  wash runs. The grade's own layers remain fully flag-gated as
  before (WORLD_220 / WORLD_222_DAWN / WORLD_223_* untouched; LowFx
  still skips the shafts).

Untouched: the grade's warmth, strength, well/square pooling, and
Dawn+Morning weighting (dawnW) — Nick approved the gold; only its
rendering as bars was rejected.

Verification (harness, 393x852 @2x, zero page errors; before/after
pairs in ~/workspace/hollow-veil-world-upgrade/dawn-fix/): the exact
frames Nick judged — crooked_river morning at the bank,
pine_churchyard morning at the church, post_oak_ridge dawn, yarrow
well square morning. After frames show no continuous hard diagonal
edge crossing any frame; the light reads as soft pooled dawn with
dappled variation. Batch-1 regression run re-passed (on/off diffs in
family, 73.55% church-morning; zero page errors; the walk-only
transition probe stalled at the exit sign as documented in 223 —
tap-USE crossing, not a defect). HV_BUILD_162 -> "224", sw cache
hv-final4-224, hv.js hash 353e54e4c3 in index.html + sw.js. No new
art files; precache otherwise unchanged.

## Build 225 — WORLD_220 rollout batch 2: the inner woods in a single hand (branch gandalf-world-rollout, LOCAL ONLY, not pushed)

Batch 2 of the single-hand rollout (map:
~/workspace/hollow-veil-world-upgrade/ROLLOUT-MAP.md): the woods-biome
heartland — ila_cabin, stillhouse_hollow, white_stag_woods,
the_gallows, bolin_camp, howler_run, hanging_hollow, snawfus_glade,
howler_den. The densest forest on the map: 343 oak/cedar tiles across
the nine areas.

One appended layer at the end of hv.js — the build-223 layer's five
wraps re-gated from the ring to the woods, unchanged in hand:
- Render.drawGroundDecals wrap: the engraved-grain chunk pass over
  the woods' tile set (grass, path, dirt, gravel, bluff strata —
  Howler Run's and the Den's bluff bands take it here — stone, wood,
  floor; grounding shade below trees and stone). Water untouched:
  the Ila's Cabin and Stillhouse ponds (64 tiles each) wait for
  batch 4 with Crooked River's water.
- Render.tree wrap: the 222 canopy/trunk grain, at its fullest here.
- Render.building wrap: the 222 timber fill-watch. It fires on Ila's
  Cabin — the batch's only building-painter structure — plank-grained
  walls, engraved shingles, on the home the player returns to. Bolin
  Camp has no building-painter structures (the camp renders through
  props and decals); the watch stands armed there and the
  ground/canopy hand carries the area.
- Render.fence wrap: stands ready; no fence props in the batch.
- Render.drawLighting wrap: the dawn grade at town's strength and
  Dawn+Morning weighting, calling the build-224 un-barred shafts
  (HV2.dawnShafts) shared from the 222 layer.
- No layout, tile, logic, wording or sprite changes; every stroke
  sits inside the base painters' own geometry.

Kill switches: HV2.WORLD_220 = false restores every area's remembered
self; HV2.WORLD_225_WOODS = false turns off batch 2 only; sub-flags
HV2.WORLD_225_GROUND / _225_TOWN / _225_DAWN default to following it.

Verification (harness, 393x852 @2x, zero page errors across all runs;
shots in ~/workspace/hollow-veil-world-upgrade/rollout-batch2/):
on/off pairs at characteristic hours — ila_cabin dawn at the cabin
67.7% and morning 78.9%, stillhouse_hollow morning 69.8%,
white_stag_woods dawn 70.7% and morning 69.0%, bolin_camp morning
70.4%, howler_run morning 70.4%, snawfus_glade morning 68.7% visible
diff (morning diffs dominated by the frame-wide dawn grade, as in
222/223; the four ila/stillhouse/stag-dawn figures were re-measured
from the saved frame pairs at the same >8 threshold after the run
log scrolled). Dusk pairs: the_gallows 4.8%, hanging_hollow 4.5%,
howler_den 5.9% — no dawn weight at dusk and those start frames are
open ground, so the grain alone reads quiet there. Kill-switch proof
in white_stag_woods: batch-flag-off vs WORLD_220-off frames in the
main run differed 8.40% across a two-minute gap; re-run back-to-back
they differ 0.77%, while a same-state control recapture differs
4.37% — the dense woods' ambient life (falling leaves, motes,
wandering creatures) drifts more between frames than the two
switches do; both restore the same remembered rendering,
environment-identical. Real transition walked: Post Oak Ridge west
exit -> Ila's Cabin (arrived (52,20), mode=play). Visual read of the
dawn frames (White-Stag Woods, Ila's Cabin): the fixed shafts render
as soft, broken, pooled light — no continuous hard diagonal edge in
any frame; the dawn is clean in deep woods. HV_BUILD_162 -> "225",
sw cache hv-final4-225, hv.js hash b1385b9f24 in index.html + sw.js.
No new art files; precache unchanged. Production notes:
~/workspace/hollow-veil-art-rework/world-225-woods/MANIFEST.md.

## Build 226 — WORLD_220 rollout batch 3: roads & bluffs in a single hand (branch gandalf-world-rollout, LOCAL ONLY, not pushed)

- One appended patch layer: the build-225 layer's five wraps re-gated
  to the_crossroads, devil_promenade, widows_bluff, bald_knob,
  high_ledge (flag family WORLD_226_ROADS / _GROUND / _TOWN / _DAWN
  under WORLD_220). Painter overlays verbatim (canopy/trunk grain,
  timber fill-watch armed — no building-painter structures in the
  batch, fences likewise), dawn grade calling the build-224 un-barred
  shafts (HV2.dawnShafts); the grade weighs zero at night, so the
  Crossroads keeps its honest dark.
- Ground chunk pass identical to 223/225 for grass/path/dirt/gravel/
  stone/wood/floor (road grain at scale on the two road areas); the
  bluff (^) branch rebuilt as the batch's headline — an engraved face
  that follows the rock's own banding: the base face painter's two
  light seam lines per tile are replicated from its own area hash and
  given engraved tick shadow + a deepened companion under the second;
  worn ledge seams (hashed segments) on the face's row boundaries;
  the lip tile (by the base painter's south/north-face rule) catches
  a warm rim, the foot tile deepens; ashlar joints staggered per
  tile, rare weather streaks, sparse pits. Water untouched (batch 4),
  including the base painter's pools at the bluffs' feet.
- No layout, tile, logic, wording or sprite changes; every stroke
  sits inside the base painters' own geometry.

Kill switches: HV2.WORLD_220 = false restores every area's remembered
self; HV2.WORLD_226_ROADS = false turns off batch 3 only; sub-flags
HV2.WORLD_226_GROUND / _226_TOWN / _226_DAWN default to following it.

Verification (harness, 393x852 @2x, zero page errors across all runs;
shots in ~/workspace/hollow-veil-world-upgrade/rollout-batch3/):
on/off pairs at characteristic hours — Bald Knob by day 69.45%,
Widow's Bluff at dawn 76.85%, Devil's Promenade morning 70.31%
(dawn/morning diffs dominated by the frame-wide dawn grade, as in
222/223/225), High Ledge dusk 5.77%, the Crossroads at night 2.70%
(the hand lives inside the lantern light; the dark beyond the
duel site's circle stays the base game's dark). Widow's Bluff dusk
face frame: on/off 21.95% — the engraved face is the diff.
Kill-switch proof at Widow's Bluff (dusk, single entry, back-to-back):
batch-flag-off vs WORLD_220-off differ 4.61%, same-state control
5.89% — environment-identical (a first dawn attempt at the proof was
discarded as methodology noise: animated shafts + title card + help
overlay; the dusk proof replaces it). Real transition walked: the
Crossroads north exit -> Bald Knob (arrived (28,39), mode=play).
HV_BUILD_162 -> "226", sw cache hv-final4-226, hv.js hash 09761a79e7
in index.html + sw.js. No new art files; precache unchanged.
Production notes:
~/workspace/hollow-veil-art-rework/world-226-roads-bluffs/MANIFEST.md.
Batch 4 (water & bottoms) does not start until Nick's verdict on
batch 3.

## Build 227 — the full bluff face comes to the woods (branch gandalf-world-rollout, LOCAL ONLY, not pushed)

- Nick approved the full face (Dec 26, 2026: "I approve the full
  face"). One appended patch layer re-gates the build-226 engraved
  face branch — verbatim, following each rock's own banding hash —
  to howler_run (240 bluff tiles) and howler_den (200), whose bands
  (rows 2–6, north-facing, a 4-wide path gap mid-band in each) wore
  batch 2's lighter 225 strata. The face draws as its own chunk pass
  over the 225 ground chunks, gated by WORLD_227_FACE under
  WORLD_220 and following batch 2's gates (WORLD_225_WOODS /
  _225_GROUND must be on).
- The 225 layer's bluff branch stands down in the two areas while
  the face draws (documented in-place edit, build-224 precedent):
  its light strata + deepening are skipped there when
  WORLD_227_FACE is on, and its chunk cache key gains a ":face227"
  variant for the two areas so mid-session flag toggles re-bake the
  right chunks both ways. No double-drawing; FACE off restores the
  225 rendering exactly.
- No layout, tile, logic, wording or sprite changes; every stroke
  sits inside the base face painter's own geometry.

Kill switches: HV2.WORLD_220 = false restores every area's
remembered self; HV2.WORLD_227_FACE = false stands the full face
down in the woods and the build-225 light strata return there.

Verification (harness, 393x852 @2x, zero page errors across all
runs; shots in ~/workspace/hollow-veil-world-upgrade/rollout-batch4/,
p1-*): on/off pairs at the Den and the Run framed on solid bluff
runs (Den hero (12,9), Run (14,9) — both bands carry a mid-map path
gap the first framing attempts centred on). The Den's band, unseen
from its start frame in batch 2, is framed properly here. Screen
pixel-diffs in these two areas are dominated by ambient life
(drifting leaves, fireflies, wandering creatures — same-state
controls run 3–11%), so the decisive proof was taken at the chunk
level: intercepting the chunk canvases the decal wraps draw shows,
with the face on, a third chunk per position painting ONLY bluff
tiles (350–800 painted px/tile) while the 225 chunk's bluff tiles
are empty (stood down); with WORLD_227_FACE off the third chunk
vanishes and the 225 chunk's bluff tiles carry the light strata
again (~330–380 px/tile). The background chunk system beneath both
is byte-identical across the toggle. HV_BUILD_162 -> "227", sw
cache hv-final4-227, hv.js hash 4af5799b2a in index.html + sw.js.
No new art files; precache unchanged. Production notes:
~/workspace/hollow-veil-art-rework/world-227-woods-face/MANIFEST.md.
Batch 4 (water & bottoms) follows in build 228.

## Build 228 — rollout batch 4: water & bottoms (branch gandalf-world-rollout, LOCAL ONLY, not pushed)

- One appended patch layer in two parts. THE LAND: the approved
  painter overlays (canopy/trunk grain, timber fill-watch, fences,
  engraved-grain ground chunk pass, dawn as light with the build-224
  un-barred shafts) re-gated to ferry_crossing, drowned_shore and
  wisp_bottoms under WORLD_228_BOTTOMS (sub-flags _228_GROUND /
  _228_TOWN / _228_DAWN follow it). The ground pass carries its
  bluff branch verbatim; no bluff tiles stand in the batch.
- THE WATER (the batch's headline, section 5 of the layer): water
  renders in Render.drawWater — the pass that paints the water body
  OVER the ground — so a ground-chunk treatment would be painted
  over. The layer wraps drawWater and, after the base pass, lays an
  engraved register over the wet tiles, clipped to the game's own
  organic shoreline loops (area._orgShores) so no stroke crosses
  the water's edge: wavy engraved wave grain on every wet tile (a
  dark cut with a pale companion — the bluff face's seam-and-
  catch-light pairing), a second angled register and a darkened
  bottom in the deep tiles, deepening by distance from shore,
  hatched shallows where water meets land (paired strokes parallel
  to the shore), rare warm glints. Gated by WORLD_228_WATER to
  every area whose water waited: the three batch areas plus
  crooked_river (batch 1), the ponds at ila_cabin and
  stillhouse_hollow (batch 2), and widows_bluff / bald_knob /
  high_ledge — which a tile probe shows hold no water tiles at
  all: the water at the bluffs' feet is Crooked River itself, and
  it is treated. The base pass's animated currents, lily pads,
  knees, mud islands and sunken log are untouched and swim over
  the engraving; docks, the Ferryman and all water logic are
  untouched. One tuning note: the register's first tuning was
  invisible against the water body's dark palette (deltas of 2–4
  units); it was strengthened once, to land-hand contrast, before
  verification.
- No layout, tile, logic, wording or sprite changes; shorelines
  and silhouettes are the base game's own.

Kill switches: HV2.WORLD_220 = false restores every area's
remembered self; HV2.WORLD_228_BOTTOMS = false turns off batch 4
(land and water); HV2.WORLD_228_WATER = false stands the water
pass down everywhere while the land hands stay.

Verification (harness, 393x852 @2x, zero page errors across all
runs; shots in ~/workspace/hollow-veil-world-upgrade/rollout-batch4/,
b4-* and wc-*): Ferry Crossing at dawn (whole batch 67.99% vs
17.13% same-state floor — dawn drift and traffic run high there);
Drowned Shore at dusk (water pass alone 14.97% vs 3.72% floor);
Wisp Bottoms at night (11.86% — the pair is combat-contaminated:
the Bottoms Walker's first-sighting card fires at its lair and the
fight was live behind the frames; the hand is visible in the
lantern circle on its pools); retro sites: Crooked River in the
frame Nick judged (water toggle 9.59% vs 2.25%; in-water close-up
12.07% vs 2.04%), Ila's pond (7.93% vs 0.81%), Ferry in-water
close-up (9.35% vs 2.34%), Drowned in-water at dusk (3.45% vs
3.07% — dusk swallows contrast; the shore-side pair carries the
proof there). A direct-call test of the wrapped drawWater (harness
diag228b.js) restored exactly (mean 23.95 on / 20.75 off / 23.95
on). Kill-switch proof at Drowned Shore: batch-off vs WORLD_220-
off differ by 6.84% against a 10.03% same-state floor — the two
off states are indistinguishable within the area's ambient noise.
One real transition walked in real play: Crooked River's east edge
into Ferry Crossing at dawn (arrived (3,22), mode play). The v1
harness run is on record too: its later pairs were zeroed by the
Walker's undismissed modal — a framing failure, not a code one;
v2 dismisses cards in go(). HV_BUILD_162 -> "228", sw cache
hv-final4-228, hv.js hash 51a82e29b4 in index.html + sw.js. No new
art files; precache unchanged. Production notes:
~/workspace/hollow-veil-art-rework/world-228-water-bottoms/MANIFEST.md.
Batch 5 (karst & ruins) does not start until Nick's verdict on
batch 4.

## Build 229 — WORLD_220 rollout batch 5: karst & ruins in a single hand (branch gandalf-world-rollout, LOCAL ONLY, not pushed)

- One appended patch layer. The approved painter overlays
  (canopy/trunk grain, timber fill-watch, fences, engraved-grain
  ground chunk pass, dawn as light with the build-224 un-barred
  shafts) re-gated to sinkhole_country, lead_camp, burned_mill and
  harthall_ruins under WORLD_229_KARST (sub-flags _229_GROUND /
  _229_TOWN / _229_DAWN / _229_WATER follow it).
- THE GROUND grows three devices for ruin and karst. (1) SINKHOLE
  RIMS: the base decal painter lays soft dip patches on a 3-tile grid
  (hash area.id+":rg:cx:cy", patch when rh%3===0 at anchor
  (3cx+1,3cy+1)); in the two karst areas the chunk pass replicates
  that placement and engraves each dip — pale limestone lip on the
  upper arc, deepened inner shadow on the lower arc, five hashed
  fracture cracks radiating outward, drawn per tile and clipped to
  the tile so chunk seams cannot cut a rim. (2) STONE, TWO WAYS: a
  '#' tile touching H/f work is LAID stone and takes ashlar joints
  with the bluff face's tick shadow; wild stone takes fracture grain
  (one main crack, one branch, limestone catch on the top edge).
  (3) Karst grass accents: limestone chalk flecks in both karst
  areas; dark lead-grey slag flecks with a rare cold glint in
  lead_camp; a pale dust fleck on the halls' 'f' floors.
- THE MILL, LEARNED FIRST: Render._drawMill shrinks a big mill to
  .62/.78 of its plot and draws the cabin there. The fill-watch
  follows it via an effRect resolver replicating the shrink, and a
  cabinStarted gate holds the roof grain until the wall match, so
  the mill's roof-coloured rubble shards (drawn before the cabin)
  are not grained as roof. A post-draw CHAR overlay gives the ruined
  mill its burn: soft vertical char streaks with crackle and ash
  blooms climbing the wall, scorch fans over the windows, char on
  the roof deepening toward the break, fracture ticks on the base's
  own rubble shards (placement and skip condition replicated from
  the "millr" hash) and across its two fallen beams.
- THE RUIN: a post-draw overlay for Harthall carries the base
  roof-break down the wall as a branching crack at .6 of the width,
  lays six fallen-stone shards along the wall foot, and deepens the
  wall-foot shade. Full hand, honest dark.
- THE WATER: section 5 wraps the already-wrapped drawWater and lays
  the build-228 engraved register (wchunk verbatim) over
  burned_mill's race and pond under _229_WATER — the 228 set does
  not reach it, and this wrap reaches nothing else.
- Census notes that shaped the batch: lead_camp holds NO timber
  works in code (no buildings, props or floor tiles — the camp is
  ground and scatter), so the timber test lands on the mill alone;
  both ruins' buildings are inferBuildings products (mill ruined +
  unlit; the hall ruined + lit).
- Verified (harness, 393×852, zero page errors): on/off pairs at
  characteristic hours (sinkhole dawn 67.95% / morning 69.22%,
  lead morning 72.50%, mill morning 73.57% / dusk 4.15% — below the
  frame's own 8.45% ambient floor of drifting embers, harthall
  morning 66.06% / inside 74.57% / dusk 20.91%); kill-switch proof
  at Harthall (batch-off vs WORLD_220-off 2.09% < same-state floor
  2.39% — environment-identical restore); rim proof by ground-only
  diff heatmap (clean elliptical traces at the replicated :rg:
  anchors); char proof by wall crop compare; one real transition
  walked Sinkhole Country → Lead Camp (arrived (3,22), play mode —
  the exit is a tap-USE prompt tile). Shots:
  ~/workspace/hollow-veil-world-upgrade/rollout-batch5/.
- Plumbing: HV_BUILD_162 → "229", sw.js cache hv-final4-229, hv.js
  hash 429ce79bab in index.html + sw.js. No new art files; precache
  unchanged. Production notes:
  ~/workspace/hollow-veil-art-rework/world-229-karst-ruins/MANIFEST.md.
  Batch 6 (the caves & the deep — the last batch) does not start
  until Nick's verdict on batch 5.

## Build 230 — WORLD_220 rollout batch 6: the caves and the deep in a single hand — THE LAST BATCH (branch gandalf-world-rollout, LOCAL ONLY, not pushed)

- With this batch all 33 areas carry the single hand. One appended
  patch layer (flags WORLD_230_CAVES under WORLD_220; sub-flags
  _230_FLOORS / _230_GROUND / _230_TOWN / _230_WATER follow it) for
  fog_caves, spanish_mine, gowrow_ravine, yocum_vault,
  underground_river, under_karst and harthall_hearth. Census: all
  seven are pure cave — '#' walls, 'g' floors, small '~' water, no
  buildings, props or trees in code. Caves have no dawn — there is
  no grade section; the lantern is the light and the hand lives
  inside its reach.
- THE LAST TWO PAINTED FLOORS: fog_caves and harthall_hearth held
  the map's last build-124 pattern paintings. Each got ONE clean
  generation repaint in the house hand (the 221 discipline — no
  chained edits, measured before acceptance) shipped as new keys
  through every channel (art file, ART_INLINE embed, HV124 ART +
  META, sw.js precache): g230_fogcaves_floor.webp (768×768, 89,112 B;
  luminance 35.01 → 36.94 with the original's 1.22 META lift kept;
  wrap seam ratios 1.39/0.90 vs the original's 1.87/1.14; edge-map
  layout correlation 0.849) and g230_harthall_floor.webp (768×631,
  46,208 B; luminance 73.96 → 73.22, lift 1; seams 3.41/0.95 vs
  6.83/4.21; structural edge correlation 0.559). A hv124Ground wrap
  swaps the keys (the wrap also covers the darkened wall pattern
  those two areas draw); WORLD_230_FLOORS off — or WORLD_220 off —
  restores the original g124 keys exactly.
- THE CAVE FABRIC: a chunk-cached (8-tile, hash-deterministic)
  grain pass over a drawGroundDecals wrap gated to the seven
  areas — strata seams, fracture and wall-foot catch-lines on '#'
  walls; fine grain on 'g' floors, warm variant in
  harthall_hearth. The build-172 slabs, glowing veins and
  stalagmites of the base cave decals are untouched; Gowrow
  Ravine's already-heavy base hatching is left alone.
- THE WATER UNDERGROUND: the build-228 engraved register in its
  underground form (cold-teal catch-lines, rare cold glints) via a
  drawWater wrap clipped to area._orgShores — fog_caves,
  spanish_mine, underground_river, under_karst pools.
- THE WORKED THINGS: post-draw grain on the three code-drawn
  landmarks — _lmMineTipple (timber grain, joint shadow, nail
  heads), _lmVault (rivet shade, scratches), _lmCaveMouth (strata
  in the arch, gated to fog_caves only so the Howler Den's
  approved painter keeps its own hand).
- Verified (harness, 393×852, zero page errors in every run):
  on/off pairs at characteristic spots (mine-start 6.70% over a
  0.46% ambient floor, hearth-start 28.52%/1.37%, vault-door
  10.94%/2.21%, fog-mouth 5.08%/2.17%, tipple framed 8.54%/2.78%;
  several deep-cave pairs sit at or below their ambient floors —
  fog, pulsing veins, animated water and moving creatures move
  more pixels than grain does; the read there is visual);
  floors-only swap 71.82% with the g124 key probe returning under
  WORLD_230_FLOORS off; kill-switch proofs at fog_caves (batch-off
  vs WORLD_220-off 0.15% < floor 0.07% family) and under_karst
  (0.22% / 0.11%) — environment-identical restore on a
  painted-floor area and a slab area; one real transition walked
  Spanish Mine → Under-Karst in play (east onto the (46,18) stair
  tile, USE; arrived (4,23), play mode). Note: that stair is
  story-gated in the base game — areaGate refuses a fresh tester
  until the Under-Karst has been visited; the gate is base
  behaviour (builds 118/148), untouched here. Shots:
  ~/workspace/hollow-veil-world-upgrade/rollout-batch6/.
- Plumbing: HV_BUILD_162 → "230", sw.js cache hv-final4-230, hv.js
  hash 3b166cdb02 in index.html + sw.js; precache +2 (the two g230
  floors); art-inline.js embeds both new keys. Production notes:
  ~/workspace/hollow-veil-art-rework/world-230-caves/MANIFEST.md.
  The rollout is complete: 33 of 33 areas in the single hand.
  What remains is the fold (Peck heart + oath art + all rollout
  batches into gandalf-final-fold) and Nick's one upload, on his
  word.

## Build 230 — Lead Camp gets its camp (branch gandalf-lead-camp, LOCAL ONLY, not pushed)

Nick's instruction (Dec 26, 2026): "Give lead its camp." The build-229
census found lead_camp holding no structures at all — a mining camp
that was only ground and scatter. This build BUILDS the camp, as
set-dressing only: no dialogue, NPCs, items, quests or encounters
added; no existing content moved or altered.

- THE CAMP: a timber headframe over the shaft (22,10, 4×3) — four
  legs, girts and X-bracing, crown beam with a spoked sheave, rope
  and ore bucket over a dark shaft mouth, windlass, ladder, and a
  plank deck drawn by its own painter; two canvas wall tents
  (13,13 and 33,14, 5×3 — the captain's with a stovepipe and a
  breath of smoke, the second patched, its door offset); a small
  ridge tent (18,24, 4×3) with its bedroll; an ore wagon (6,18,
  5×2) — sideboards, stakes, ore heap, spoked wheels, tongue resting
  on a stone. Dressing on the landmark channel: the game's own
  _lmFireRing burning at (24,18), ore sacks at (26,8), an ore pile
  with the shovel stuck in it at (12,19), a cordwood stack at
  (11,14), a water keg on a trestle at (38,17).
- HOW IT STANDS: the structures are buildings in the game's own
  systems — footprints stamped '#' (solid stone) in lead_camp's
  cells with matching entries in area.buildings, and new building
  kinds (headframe / tentwall / tentridge / wagon) with painters on
  Render._buildings, drawn in the locked woodcut hand (ink outline,
  hatched shade, the cabin palette's timbers, their grain in the
  painters — the WORLD fill-watches key on known kinds and pass
  these by, by design). Stone, not 'H': the world ground pass
  renders 'H' floor as a raised plank platform larger than the
  footprint it serves (probed in the harness: a brown slab standing
  proud behind each tent), while '#' is the karst's own footing and
  the 229 pass already speaks it. The existing Breakables scatter
  (13 crates/barrels for this area) re-anchored itself around the
  new buildings unasked — barrels at the wagon and both tents,
  crates at the headframe's foot and the ridge tent's door.
- PLACEMENT keeps everything existing clear: all four exits and
  their landings, the start tile, both mine-wight spawns, the
  survey_lost spawn and his moment at (28,12), the chest (16,10),
  the cache (40,14), the Yocum lore stone (24,20), the ore-bucket
  landmark (22,16), and the east-west desire line.
- Verified (harness, 393×852, zero page errors across the whole
  session): the camp framed morning and dusk; bump tests — the
  hero stops exactly at the foot of tent A (ty 17), the headframe
  (ty 13), the wagon (ty 20) and a crate (ty 28); all four exits
  crossed and returned (west and south walked end-to-end; east and
  north are story-gated by the base game — the gates' own refusal
  texts verified at the tiles, the transitions themselves verified
  with the gate scaffolded off in the harness only); the surveyor
  moment fires on its spot (toast, journal line, +40 XP); the
  chest opens (Lead-Camp Signet + 8 gold); the Yocum Silver lore
  reads at its stone; save/load in the area restores the session
  whole with the camp standing. Kill-switch proof in a fresh
  browser (flag set before load): HV2.LEAD_CAMP_230 = false →
  0 buildings, every cell '.', no painters registered, no errors —
  the camp was never built. Shots:
  ~/workspace/hollow-veil-world-upgrade/lead-camp/.
- Plumbing: HV_BUILD_162 → "230", sw.js cache hv-final4-230, hv.js
  hash 328ff9b7f7 in index.html + sw.js. No new art files; precache
  unchanged. Production notes:
  ~/workspace/hollow-veil-art-rework/world-230-lead-camp/MANIFEST.md.
  Built on gandalf-lead-camp from gandalf-world-rollout @ 73b9003
  (build 229) because batch 6 holds the rollout worktree; this
  branch is picked into the rollout line after batch 6.

## Build 220 — FIX PASS part three: THE PECK ROAD GETS ITS OWN HEART

Nick's call, Dec 26, 2026 ("I'd say it should get its own heart"),
closing the thinness part two's audit wrote up: at the Under-Stone
heart the night_ridge road had no signature choice (Mend needs
chose_ila / yarb / no faction, so siding with Peck removed it), and
`resolveEnding`'s fallback sent night_ridge to "seal" — the mend
ending in Ila-flavoured text, hanging off a choice the Peck player
was never offered. Bald Knob's night riders also stayed hostile
after `chose_peck`. One appended layer at the end of hv.js; no
shipped code edited. Kill switch: `HV2.PECK_HEART_220 = false`
restores the shipped heart choice set, shipped ending resolution,
and shipped rider behaviour exactly. (Part two's
`HV2.PECK_ROAD_220` still governs the restoration itself.)

### A. The signature choice — "Swear the riders to the marks."

Built only from the game's own Peck material: his terms ("Leave
the knobbers their night work… Stand with us, even, and the carbine
is yours"), his meet ("ride to keep a county the law forgot about.
I talk like a lawman because somebody's got to"), the the_thinning
faction journal ("let Jonas Peck use the panic"), and the folklore
("a police, and then something rougher than a police"). The choice
is gated on `chose_peck || faction === "night_ridge"` — the same
gate style as seal (chose_ila) and purge (chose_cald) — and inserted
ahead of the shared warden choice, where the signature choices lead
their lists. Its confirmation node is the stone's dry answer: it
has been prayed at and burned at; it has never once been policed.
The consequence differs in kind: no mark is written and nothing is
burned — the thin places stay open on purpose and the Night Ridge
becomes the county's standing night-law, Peck's "use the panic"
made permanent and sworn.

### B. Its own ending — "oath" / THE RIDERS KEEP THE NIGHT

`HV2.ENDINGS` gains `{id:"oath", title:"THE RIDERS KEEP THE NIGHT",
line:"You wrote no last mark. You swore the riders to the thin
places, and the county keeps its fear — and is kept by it."}`.
`applyEndingChoice` is intercepted for "oath" before the base map
can see it — the base map falls back to `map.seal` for unknown ids,
which would have stamped chose_ila/yarb onto Peck's ending. The
interception sets chose_peck, faction night_ridge, oath_sworn,
ending, and advances the_thinning to stage 8 (the shared "decided"
step every road takes; the other roads have no heart-specific
journal entry, so neither does this one — verified against the
shipped pattern). `Chapters.slides` names the road actually taken
on slide 2 ("You stood with Peck, and swore the riders to the
marks.") with the base marks suffix preserved word for word.
Peck's epilogue fate line for the oath ending is his own, banded
high/mid/low like the shipped table (the seal fallback's "took his
riders off the knob when the marks held" would be fiction-wrong —
the riders never come off the knob; they are sworn onto it).
`EndingsFound.list` counts the seventh ending while the switch is
on and filters it back out when off. No epilogue art exists for
"oath" (epiArt falls back to the monogram plate, credits to the
title keyart) — a future art batch item, not a code gap.

### C. The fallback reconciled

`resolveEnding` wrap: a state carrying chose_peck / night_ridge
that resolves to "seal" was never offered seal at the heart — that
landing came from the base comma fallback or the seventh-sign
demotion — so it resolves to "oath". Explicit roads keep
precedence (the wrap only fires when the base chain already
returned "seal"): tore_veil still tears, drowned_county still
drowns, a warden choice still resolves warden, and a pure Ila
state (yarb without chose_peck) keeps her seal untouched. A
night_ridge player who takes a shared choice lands on that
choice's own ending; one who reaches the fallback lands on his
road's ending. A state carrying both roads' flags (talked to Ila
AND parleyed) follows its faction of record — the last road
taken: yarb keeps her seal, night_ridge takes the oath. The heart
and the ending logic now agree.

### D. The riders answer the bargain

On Bald Knob, while `chose_peck` stands, night_rider and
night_captain entities stand down: aggro multiplied to 0.0001 (0
itself fails — the tick reads `en._aggroMul||1`), windups cleared
every tick before the original tickEnemies runs, and damage gated
at resolveStrike, applyTrueDamage, and Followers.hurt so the
bargain cannot be broken by accident or experiment. Marking runs
in spawnArea and in a tickEnemies pre-pass, so it covers both a
fresh entry and the parley taken mid-visit on the knob itself. One
toast, once per save, on first standing entry: "The riders keep
their posts and let you pass. The bargain holds." Scoped to Bald
Knob and to the flag: the game models no way to break the road
(Peck never revokes; only his death sets peck_hostile, and the
parley road removes him from the spawn table), so the flag IS the
bargain — the stand-down follows chose_peck automatically.
Switching off mid-visit restores each rider's pre-bargain aggro
multiplier and clears the mark. The lone night_rider spawn at
Bolin Camp (the HV75 boss-fight arena) is out of scope per the
brief (Bald Knob only) and stays hostile.

### Plumbing

- hv.js: one appended IIFE layer (marker `_hv220heart` on every
  wrap). Build string stays 220; cache stays `hv-final4-220`;
  content hash refreshed in index.html + sw.js precache
  (`afa4968bf7` → `512b38e4f4`).

### Verification (fix-pass harness)

Two shifts; the first was cut off after its run completed but
before committing, the second audited the diff, re-ran, and added
the visual pass. hv.js identical across both (hash `512b38e4f4`).

- **State probes (A1–A16)** — ending registered with its exact
  title/line; confirmation node carries the policed line and the
  `oath` ending choice; factionless heart = [seal, warden, tear];
  night_ridge heart = [oath, warden, tear] (oath leads, Mend gone);
  Ila heart unchanged; switch OFF returns the night_ridge heart to
  the shipped [warden, tear]. Resolve matrix: peck_plain → oath,
  peck_tear → tear, peck_drown → drown, peck_warden → warden,
  ila → seal, mixed_knob → oath, mixed_yarb → seal, switch OFF →
  seal. applyEndingChoice("oath") sets ending/oath_sworn/faction
  and advances the_thinning to stage 8 (done). Chapters: title
  slide is the oath title; road slide names the Peck road with the
  base marks suffix word for word. Peck's oath fate line is his
  own (high band probed); his seal line untouched. Endings list
  counts seven with the switch on, six with it off.
- **Real play (B)** — travelled to Bald Knob, took the real parley
  (chose_peck + night_ridge from the dialogue itself), then the
  heart via the game's own post-boss dialog call (descent/kill
  flags staged — disclosed scaffold, same as part two): the oath
  is offered first, the stone answers with the policed line,
  "Swear them in." lands on the NEW ending screen (mode=ending,
  title THE RIDERS KEEP THE NIGHT, road slide naming the road,
  flags ending=resolved=oath, oath_sworn set).
- **Shared choice from the Peck road (C)** — warden taken at the
  same heart resolves and titles WARDEN OF THE HOLLOW; heart and
  fallback agree.
- **Non-Peck heart (D)** — Mend present, no oath, shipped set.
- **Riders (E)** — night on Bald Knob with the bargain standing:
  two night_riders + the night_captain spawn already stood down
  (mark set, toast flag set once); four seconds beside a rider,
  hero untouched; all three damage paths gated (strike dmg 0,
  true damage 0, follower hurt no-op, hp 58 → 58). Switch OFF:
  riders spawn unmarked and hunt again (180 → 104 px). No-bargain
  control: hostile, unmarked. One logged FAIL (E5) was a harness
  probe artifact — it read `e.maxHp`, entities store `hpMax`;
  the riders' hp was identical at spawn and after (58/58/80),
  and E6 proves the gates independently. Probe fixed in the
  harness; a confirmation re-run re-passed A1–A16 in full before
  a runtime restart cut it during B travel — B–E stand on the
  first run against the identical tree.
- **Visual pass (393×852, `visual-peck-heart.js`)** — the first
  run's heart/ending screenshots caught the Under-the-Hills area
  card, not the screens (state probes were read live and stand);
  the visual pass dismisses the card first. Shots in
  shots-peck-heart/: `visual-heart-choices-night-ridge` (oath
  leads the list in the Under-Stone's dialogue),
  `visual-heart-oath-confirm` (the policed line, "Swear them
  in."), `visual-ending-oath-title` (1 of 5, THE RIDERS KEEP
  THE NIGHT, monogram plate), `visual-ending-oath-road`
  (2 of 5, THE ROAD YOU TOOK), `visual-heart-choices-non-peck`
  (Mend, no oath). The E-series rider shots from the first run
  are real gameplay frames and stand as taken.

### Art addendum — the oath ending's plates (Dec 26, 2026)

Nick: "Paint the oath end as well." The oath ending shipped with no
epilogue art, so its slides and the credits plate fell back to the
monogram. It has its plate now: one woodcut painting — a lantern
rider in the foreground holding the gold up on the ridge road, the
sworn riders spaced along the crest behind him, the county asleep
in the valley below with its windows lit, full moon over all —
painted in one clean generation in the set's hand (dark woodcut,
umber/sepia night, lantern-gold the one warm accent; staged at
`~/workspace/hollow-veil-art-rework/endings/oath/` with MANIFEST).

Registered exactly as the other six endings' art is registered:
`epilogue_oath_1` (1280×720, slide 1), `epilogue_oath_2` (1280×800,
slide 2), `epilogue_oath_5` (1280×720, slide 5 + credits plate) —
the art/ files, `HV2.ART` + `HV2.ART_META` registrations (appended
layer at the end of hv.js), `HV.ART_INLINE` embeds in
art-inline.js, and the sw.js precache. _1 and _5 are one painting
(the set's _1/_5 are two frames of a scene; this ending has one
painting, used at both ends of its telling); _2 is its full
1280×800 frame and _1/_5 its centre crop. The monogram remains
the fallback only if the art is missing. Build string stays 220;
cache stays `hv-final4-220`; hv.js `?v=` hash recomputed
(SHA-1 first-10: `c3cb485ec6`) in index.html + sw.js.
Verified in the harness (393×852, `visual-oath-art.js` +
`visual-oath-credits.js` in hollow-veil-fix-test): real parley at
Bald Knob → heart → "Swear them in." → ending reached; slide 1
renders `epilogue_oath_1`, slide 2 `epilogue_oath_2`, slide 5
`epilogue_oath_5`, and the credits plate ("The last plate") renders
`epilogue_oath_5` with the frame's `has-art` class — no monogram
anywhere on the oath road. Shots: shots-peck-heart/
`visual-ending-oath-art-{title,road,final,credits}`.

## Build 220 — THE DREAD PASS, SAMPLE: THE WELL AT NIGHT

Nick approved the dread-elements set Dec 26, 2026: horror as an
element of the game, like beauty — small authored moments of
presence, no gore, no jump-scares, nothing gating progress. The full
set (the well / red eyes in the treeline / the Gallows rope / the
distance-keeping light / the Drowned Shore figure / the cave light)
is approved in direction; this build is the SAMPLE — the well only —
for Nick's verdict before the rest are built. One appended layer at
the end of hv.js; no shipped code edited. Kill switch:
`HV2.DREAD_220 = false` — the well is only a well, exactly as
shipped.

Mara's warning made real ("Some nights it remembers being a
mouth."). On certain nights something stands at the Yarrow Crossing
well (prop tile 29,18): a still, too-tall shape drawn in the game's
woodcut language inside `Render.well`'s own draw call (world order,
under the night lighting, so the lantern finds it the way it finds
everything else) — drowned-coat body in duskDeep/ink, parchment
hatch, arms hung too long, head a smooth dark oval. No face. Dead
still, where every townsfolk breathes.

The night is seeded, never schedulable: a hash roll on the day
number (exposed for testing as `HV2.DreadWell220.rollFor /
eligibleDay`), eligible on ~22% of nights — and only ~7% once it
has been seen, ever. It never forms on day 1 (the opening owns that
night), never outside free play (`mode !== "play"`, dialogue,
preview), never in a storm, and never under the player's nose (it
only stands once the hero is > 3.4 tiles off). State machine runs in
a `Game.tick` wrap: present → seen (the well inside the camera
while it stands) → gone. Cross within 2.4 tiles and it is simply
not there — a hard cut, no fade; `flags.dread_well_night` persists
the night so it cannot re-form before dawn, even across a reload.

Sound, on the game's own audio: while it stands and the hero is
within 9 tiles, the well's water sounds wrong — a drip cadence on
`HV2.Audio`'s context and ambience bus in the idiom of its own
evDrip/evEerie events, each drip lower than the last, the gaps
stretching (0.9s → 4.2s), and every fifth drip a low detuned
off-note underneath (96Hz against 101.5Hz). It stops the moment
the shape is gone. No new audio engine; if the context is locked
or absent, the visual stands alone.

Aftermath, once: the first time it is truly seen, one journal line
is written silently (`HV2.addJournal`, autosaved) — no toast, no
Hill Book entry, no quest, no reward. NEW WRITING, flagged for
Nick's review: "Yarrow Crossing: somebody stood at the well last
night, at the edge of the lantern light. When I crossed the
square, nobody. But the bucket was still swinging on its rope."

Build string stays 220; cache stays `hv-final4-220`; hv.js `?v=`
hash recomputed (SHA-1 first-10: `c3cb485ec6`) in index.html +
sw.js. Verification: harness at 393×852 (script + shots/GIF in
`~/workspace/hollow-veil-dread-sample/`).

## Build 220 — THE DREAD PASS: THE REST OF THE SET

The well sample was approved (👍 on the approach GIF, Dec 26, 2026);
the remaining five moments, built to the sample's exact standard.
One appended layer at the end of hv.js; no shipped code edited.
Seeded rarity throughout — a hash roll on the day, salted per
moment so the five do not cluster: ~22% of eligible nights, ~7%
once seen; never on day 1, never outside free play, never in a
storm (the outdoor four), never while a boss theme owns the air.
Nothing gated, no prompts, no fights, no rewards; hard-cut
vanishes; one silent journal line per moment, the first time it is
truly seen. Kill switches: `HV2.DREAD_220 = false` stills the set;
per moment, `HV2.DREAD_EYES_220` / `DREAD_ROPE_220` /
`DREAD_LIGHT_220` / `DREAD_SHORE_220` / `DREAD_CAVE_220`.

1. **Red eyes in the treeline** (howler_run) — two red points at
   Howler head height (34px up) on the ridge: east spot (44,5) on
   the Den approach, west spot (14,3), chosen by the day's roll.
   Drawn after the lighting pass (they are lights in the dark, not
   things lit by one), steady — the rewrite's meeting line says his
   eyes "never once blink," so these do not blink. Vanish radius
   5 tiles (the well's is 2.4 — he is warier); arm radius 6. Never
   in the Den itself, never an encounter. NEW WRITING: "Howler Run:
   red eyes in the treeline, high up, keeping their distance. When
   I walked at them, the dark was only dark." — claims no more
   than was seen.
2. **The Gallows rope** (the_gallows) — three older ropes drawn
   over `Render._lmGallows`' own call, at the painter's own
   coordinates, hanging from the beam beside its one taut rope.
   Two sway in the wind's rhythm (cycle 4.6s); the third swings
   half a cycle out, and the creak schedule (extremes at
   .25/.33 — a pair; the wrong rope at 0/.5) puts its creak
   between the pairs. Creaks are the game's own audio idiom: a
   detuned triangle glide + bandpassed pink-noise breath on the
   ambience bus, audible within 11 tiles. Nothing on any rope.
   Stand within 2.2 tiles of the post and the swaying stops dead
   for the night — the ropes hang limp (phase "still"). NEW
   WRITING: "The Gallows: the ropes were creaking in the wind's
   time, all but one. That one swung half a beat off, like it kept
   time with weather from somewhere else."
3. **The light that keeps its distance** (devil_promenade,
   post_oak_ridge, the_crossroads) — a lantern glow on the road
   centre line, 4.4 tiles ahead east–west / 8.5 north–south (the
   portrait view is wider than it is broad), re-placed every tick
   at exactly that distance from the hero: never nearer, never
   farther, with a carried lantern's small sway. It ends — gone
   next glance, night flag set — when the player turns back
   (reversal sustained 0.6s), leaves the road band, or crowds it
   against the road's end (under 5.5 tiles of room). NEW WRITING
   (place name templated from the area): "<Area>: a lantern on the
   road ahead kept its distance the whole way — never nearer,
   never farther — and no hand under it that I could see. When I
   turned back, the road behind me was dark."
4. **The Drowned Shore figure** (drowned_shore) — a bowed figure
   at the water's edge (tile 24,32, between the church step and
   the water step), drawn inside the `Render.drawLighting` wrap
   BEFORE the shipped lighting pass, so the dark finds it like
   everything else; a dark reflection smudge in the water below.
   Dusk or night (t ≥ .66 or < .25). Vanish at 3.2 tiles — reached
   the sand: nobody. While it stands, the area's waltz is
   distance-gated through the theme system's own fade
   (`Audio.Theme._fadeTo` on its bus — verified to hold against
   the per-tick sync): ~0.30× at range, swelling to ~0.92× at the
   sand, restored over 1.4s when the figure goes. Overlap note for
   the fold: this branch is the fix line; batch 4's water hand
   (rollout line) treats the water register only — this layer
   draws on the sand and in the lighting pass. No shared surface.
   NEW WRITING: "The Drowned Shore: somebody stood at the water's
   edge in the dusk, facing the water. By the time I reached the
   sand, nobody — and the waltz playing on, the way it does."
5. **The cave light** (under_karst) — a steady glow (no flicker —
   no lantern ever burned this even) crossing the long southern
   gallery (y = 33.5 tiles) westward at 2 tiles/s, triggered when
   the hero settles in the mid chambers (rows 18–28) on an
   eligible day. One bell tone — sine 196Hz with its 541Hz
   partial, 3.4s decay, a sound the game makes nowhere else —
   struck once when it comes within 15 tiles. If the hero closes
   within 4 tiles it goes out rather than be met. Documented
   divergence: no isNight gate — the deep does not know the sun,
   so this one seeds on the day you went down. NEW WRITING: "The
   Under-Karst: far down the long gallery, a light crossed the
   dark — steady, no lantern's flicker, and nothing under it that
   I could see. It never slowed."

Hooks: `Game.tick` (state machines), `Render.drawLighting`
(figure before, eyes/lights after), `Render._lmGallows` (ropes).
Per-frame cost: a handful of hypot checks per moment in tick;
draws only while a moment stands. Build string stays 220; cache
stays `hv-final4-220`; hv.js `?v=` hash recomputed (SHA-1
first-10) in index.html + sw.js. Verification: harness at 393×852
(scripts + shots/GIFs in `~/workspace/hollow-veil-dread-pass/`),
including an injected oscillator log as the creaks' and the
bell's evidence trail.

**Addendum (same day, verification-driven):** two guard rules were
refined after harness work against the shipped layer. (1) An
interruption — a creature card, a dialogue, a battle — no longer
ends a moment: the state waits, exactly as the well sample's own
figure waits out a conversation, and the sighting still counts when
the moment ends properly. The one exception is the shore figure:
its waltz duck is a live change to shared audio, so on interruption
the theme is handed back and the figure dissolves, spending no
night flag. (2) The cave light is exempt from the boss-theme
guard: the Under-Karst's boss flag is latched for the whole
descent, so the guard would have stilled that moment forever. It
answers to free play only — a boss fight is a battle, and a battle
is not "play" mode. The four outdoor moments keep the stricter
rule. hv.js `?v=` refreshed again for these two edits
(`f6343029c6`); cache stays `hv-final4-220`.

### Build 231 — THE FOLD, ENDGAME (Dec 26, 2026)

Every approved branch married into ONE build on `gandalf-final-fold` — the
single Working Copy upload. Nothing pushed; Nick pushes. Method: each source
diff proved to be a pure EOF append on its branch (plus build 224's three
surgical edits), so the marriage is verified block transplants — anchors
checked before every move, syntax checked after every stage.

Fold 9 — world rollout (gandalf-world-rollout @ d4cb7be, builds 223–230):
the 3,733-line EOF layer block appended whole; build 224's dawn fix
transplanted by anchor — the 51-line HV2.dawnShafts block inserted after
dawnW, the 222 grade's 10-line shaft loop replaced by the dawnShafts call,
and the build-166 morning-wash feather applied as a 309→780-char segment
replace inside the base drawLighting line (segment located verbatim in the
fold tree first). g230 repainted floors via art files + ART_INLINE IIFE +
HV124 registration already inside the layer block; PATCHES sections
223–230 appended.
Fold 10 — Lead Camp (gandalf-lead-camp @ bd62fc4, picked onto the 230 tip):
388-line layer + PATCHES section appended. Its self-label "230" is
superseded by this build's identity.
Fold 11 — Peck heart + oath art + dread (gandalf-fix-220 @ ac0b99f +
563daa4; gandalf-dread-sample @ 24abc33 + c35469e): the three commits form
one 1,022-line EOF append on their line (heart, oath registrations, the
well, the five) — appended whole after the rollout and camp layers; oath
plates via art files + the ART_INLINE oath IIFE; PATCHES sections appended.

Identity: HV_BUILD_162 = "231", hv.js sha1 = 5fbff3d71e (index.html +
sw.js), cache hv-final4-231. sw.js precache gains the two g230 floors and
the three oath plates; audit: 642 entries, zero missing on disk, 75.33 MiB
across 635 unique files (music 8.75 MiB, title song 1,394,355 B
bit-identical to the keepsake master).

Final verification (harness, 393×852, zero page errors across the whole
run): title → creation → rewritten opening letter and opening dialogue;
Yarrow at dawn (un-barred light) and at night on an eligible day with the
dread shape standing at the well; turn-based group fight (3 wisps gathered
at TB-sturdy 30 HP, attack resolves both ways, rewritten battle prose);
Tamsen's banjo duel at the Gallows (invitation → Arkansas Traveler opening
→ answering → clean loss exit); the Peck road in real play — parley offered
and taken (chose_peck, faction night_ridge, Night Ridge Carbine,
peck_problem advanced), the heart offering "Swear the riders to the marks."
first, the confirmation node verbatim, ending = oath with
THE RIDERS KEEP THE NIGHT in the ending sequence and the oath painting
behind the slides, the riders' stand-down toast firing in play after;
Lead Camp standing (headframe/tentwall×2/tentridge/wagon registered; bump
test stops the hero exactly one tile south of tent A); the Drowned Shore
figure present against the treated 228 water (phase present, waltz ducked,
seen registered, vanish on approach observed); Fog Caves with the g230
floor registered in HV124_ART and WORLD_230_FLOORS on; save/continue
round-trip through a full page reload.
Kill switches spot-checked in the merged build: PECK_HEART_220 off →
heart choices revert to the shipped set [warden, tear], on → oath returns;
LEAD_CAMP_230 pre-seeded false before load → 0 buildings, zero errors.
WORLD_220 / DREAD_220 / UI_220 / TURNBASED_PROTO / DUEL_PROTO off-states
stand on their branches' floor-level proofs (the merged layers are the
branch layers verbatim); the harness Chromium destabilised late in the
session and their pre-load re-checks could not be re-run — recorded
plainly, not smoothed over.

## Build 232 — title-screen fixes (Nick's iPhone report on build 231)

Two defects, both on the title screen; the approved keyart is untouched.

1) The flashing red light between the Howler's eyes. HV2.TitleEye holds a
single portrait anchor, [434,1877] — the midpoint between the eyes — and
.title-howler-eye pulses there. Fix (HV2.TITLE_EYE_232, default on): an
appended hv.js layer rides HV2.TitleEye.apply and replaces the midpoint
dot with two small STEADY glows on the measured eyes. Eye positions
re-measured from the shipped painting's red clusters for this build:
left centroid [377,1876], right centroid [491,1878] (clusters x 370-386 /
482-498, y 1868-1884, in the 1179x2556 portrait keyart). The dots are
divs (.title-howler-eye2) created inside .title-fx; --eye-l/r-x/y are set
on the wrap from the image's natural size (fallbacks in the appended
index.html CSS are the same fractions); 4px, #C0392B, opacity .55, no
animation. Landscape: that painting shows ONE visible eye (profile
against the moon; red-cluster centroid [865,144] = the existing anchor),
so the layer only steadies the existing glow (animation off, opacity
.45). Flag off = no eye glow at all, painting exactly as approved.

2) The menu in front of the Howler's face. In portrait the menu was
bottom-anchored across the head, and layoutTitleArt's feet/sky clamps
cannot clear it once the phone's safe-area insets push the wordmark
down. Fix (HV2.TITLE_MENU_232, default on): the layer wraps
HV2.UI.layoutTitleArt — after the original layout runs, the menu is
placed in the misty valley band directly under the wordmark (top =
wordmark bottom + 10px, bottom anchor released via inline style) and
the keyart wrap is eased down just enough that the horn tips (painting
y 1420; tips measured L [367,1432] / R [582,1427]) clear the menu's
bottom edge by 10px. It never shifts the painting up past the original
layout, it re-runs on resize, and it leaves the landscape layout to the
original code untouched. Flag off = build 231 title layout exactly.

Identity: HV_BUILD_162 = "232", hv.js sha1 = 2fb071b8ef (index.html +
sw.js), cache hv-final4-232. Files changed vs build 231: hv.js,
index.html, sw.js, PATCHES.md. No art, no media.

Verification (harness, 393x852, zero page errors in every run):
portrait before/after — menu y 676-820 -> 288-432 (wordmark bottom 278
+ 10); horn line lands at menu bottom + 10 in both the plain and the
inset runs; the two dots sit centered on the measured eyes, screen
(126,594) / (164,595); the original midpoint dot is display:none; dot
opacity is a constant .55 sampled at t+0/3/6s (animationName "none").
With simulated iPhone insets (--sat 59px, --sab 34px): wordmark
109-337, menu 347-491, horn line 501 = menu bottom + 10, dots on the
eyes, settings gear and the Build 232 label clear at the bottom.
Kill switches pre-seeded before load: TITLE_EYE_232=false ->
hv232-eyes-off, zero dots, original dot hidden, menu fix still
applies; TITLE_MENU_232=false -> menu 676-820 and wrap -93, exactly
the build-231 geometry, eye fix still applies. Landscape (852x393):
original composition untouched, the single eye glow steady at opacity
.45 with animation none, no dots created. Continue from the title
boots into Yarrow Crossing (mode "play") with zero errors.
Strain noted: with a four-item menu (New Game+ present) the same rule
pushes the painting lower by the extra row's height; horn clearance
still holds by construction, but that variant was not
screenshot-verified (no NG+ save in the harness profile).

---

## Build 233 — the first-play fixes (from Nick's first real play of live 232)

One appended layer at the end of hv.js (after the 232 layer) plus
companion CSS in index.html. Six jobs, all from Nick playing the live
build on his phone.

1) The window glitch (HV2.WINDOW_FIX_233, default on). Nick: walking
past houses at dusk, lit panes "literally move out of the house and up
ahead on the path." Mechanism, proven in code and harness: the
build-163 window layer wraps Render.building and hooks ctx.fillRect —
every gold pane rect is recorded into a shared WINS list using the
canvas transform in force at paint time, and the build-163/173
lighting pass later plots those coordinates on the main canvas to
re-draw the panes with their after-dark glow. Separately, the BASE
building painter fades a building when the hero stands close beside
or behind it: it repaints the building onto a shared scratch canvas
(Render._blitLocal, with a 640px downscale cap) at a cover alpha, then
stamps it back. The recursive repaint passes through the 163 capture
wrap, which records the panes in SCRATCH-canvas coordinates; the
lighting pass plots those numbers on the main canvas — so the panes
land displaced up-path from the house and squeezed together (Nick's
screenshot: floater spacing ratio ~0.59, the 640-cap fingerprint).
It happens exactly while walking past because that is when the cover
fade engages. Fix: the 233 layer wraps Render.building once more
(outermost); during a cover-fade repaint (coverAlpha < .995) it
holds HV2.WORLD_163_WINDOWS off for that paint only, so no
scratch-space panes are recorded. The painter's own panes still draw
inside the faded stamp, in their walls; they simply do not get the
extra glow overlay until the fade lifts. Flag off (pre-seeded) =
build-232 behaviour, floaters return.

2) The entry breath (HV2.ENTRY_BREATH_233, default on). Nick: the
title song runs straight into the area theme and "jumps the vibe."
On the first exit from the title family in a session only, the area
theme is held ~5s: the title song fades out exactly as before, there
is quiet, then the area theme starts with its own normal fade. The
gate is PRE-ARMED — entering an area calls Theme.set synchronously
inside the same task that leaves the title, so the layer closes the
gate from the moment a title-family mode has been seen (harmless
there: the wanted theme on the title is "title" or null, which
always pass) and a 150ms watcher starts the 5s countdown when it
observes the exit, then releases with the original Theme.sync. The
wrapped Theme.set/sync swallow non-title requests during the hold
(want stays null, so the recordings layer in music-sample.js, which
watches want, waits too). For a new game the exit is the opening
letter opening — the area theme otherwise starts under the letter;
for a continue it is play itself. Ordinary area-to-area transitions
are never held. Ambience beds (Audio.setArea) are deliberately
untouched. Flag off = build-232 behaviour exactly.

3) The title shade (HV2.TITLE_SHADE_233, default on). Nick, on live
232: the bottom shadow "obscures his face quite a bit, especially if
the screen is not on full brightness." The fade governing the
portrait title is the is-portrait-art .title-ink-fade rule (30%
tall, gradient 0 -> 0.18@28% -> 0.55@62% -> 0.82@100%); the 232
layout eased the keyart down to clear the menu, putting the face in
that gradient's heavy band. Companion CSS in index.html, gated on
the .hv233-shade class the layer keeps on the title screen, lowers
and lightens the fade: 26% tall, stops 0 -> 0.08@40% -> 0.38@72% ->
0.88@100% — a whisper across the face band, grounding darkness only
at the very bottom edge behind the footer and gear. The two
repeating grain gradients are kept; the painting is untouched.
Note: the reach change (30% -> 26%) plus the much lighter stops is
more than Nick's word "slightly" — it is what his stated goal (the
face clear at reduced brightness) requires; he judges from the
shots. Flag off = build-232 title shadow exactly.

4) The letter seal (HV2.LETTER_SEAL_233, default on). The opening
letter is DOM text over the painted paper (art/letter_opening.webp,
600x800, hv103-art mode); the wax seal is painted into the paper's
upper right (measured on the shipped art: x 70.5-94%, y 4.9-22.8%)
and the body text ran full-width underneath it, so the seal ate the
middle of the first paragraph's opening lines. The hv103 layer
already protects the kicker/from lines (padding-right 26%); the body
had none. Companion CSS in index.html, gated on the .hv233-letter
class the layer keeps on <html>, floats an invisible spacer at the
body's top-right (30% wide, 92px tall — the seal's footprint plus a
line of margin), so the opening lines wrap clear of the seal and
the rest of the letter keeps its full width. Font, size, paper and
seal exactly as they were. Flag off = build-232 letter layout.

5) Three text fixes, approved by Nick verbatim (string contents
only, in the layers where the strings live; skeleton unchanged):
- D.first10 node "light": "There is only nobody there." -> "And
  there is nobody there."
- Crossroads duel loss line (HV2.Rhythm family): "The fork took
  the last word. It usually keeps it safe for you." -> "The fork
  took the last word — and the fork keeps what it takes." (The
  different line "The fork took the last word. You can try again —
  the fork is patient." deliberately untouched.)
- Journal, The Thinning, stage "arrive": the letter's words now in
  quotation marks — 'would write "come before dark" and underline
  nothing'. (The letter's own line untouched.)
Each old string occurs 0 times in the final hv.js; each new string
exactly once.

Identity: HV_BUILD_162 = "233", hv.js sha1 = e4c4c38a73 (index.html
+ sw.js), cache hv-final4-233. Files changed vs build 232: hv.js,
index.html, sw.js, PATCHES.md. No art, no media.

Verification (harness, 393x852, zero page errors in every run):
- Windows: at the inn cover spot (hero 842,304, dusk, coverFade
  0.5008) the 232 tree shows two bright cross-framed panes with
  halos floating in the grass north of the inn; the 233 tree shows
  them gone, the inn's own windows dim in its wall (correct for the
  faded state). Dawn/day/night frames at a town spot: windows in
  their walls at every phase, the 222 grain hand still rendering on
  the same buildings. Kill switch pre-seeded false: the floaters
  return at the same spot.
- Breath (timestamps, ms from logger start): 232 — mode letter at
  3393 with want/live already "town" (0s gap, song still fading).
  233 — letter at 3091, song fading 3125, stopped 6420, want/live
  stay null until 8684 (~5.6s after entry: the 5s hold + watcher and
  logger grain), then "town". Area transition at 13906 -> want/live
  "post_oak_ridge" at 14795 (~0.9s, no hold).
- Title shade: .hv233-shade present on the title screen; fade
  measures 222px (26%) with top at 74%. Standard and simulated
  ~50%-brightness shots: at half brightness the 232 face sinks
  (muzzle/beard merge into black) while the 233 face still reads.
- Letter: before — line 2 runs into the seal ("am done pretending
  otherw—", "I" and "ise to anybody" eaten). After — the first
  paragraph wraps clear ("The hills have gone thin, / child, and I
  am done / pretending otherwise to anybody."), every word visible,
  full width resumes below the seal.
- Layer inventory on the final tree: WINDOW_FIX_233,
  ENTRY_BREATH_233, TITLE_SHADE_233, LETTER_SEAL_233 all default on;
  building wrap, Theme.set wrap and layout wrap all installed.

## Build 234 — title shade, round 2 (HV2.TITLE_SHADE_234)

One appended layer at the end of hv.js (after the 233 layer) plus
companion CSS in index.html. (Build 234 also carries the turn-based
tuning, battle-visibility, window-steady and boot-screen jobs;
their sections follow this one.)

Title shade round 2 (HV2.TITLE_SHADE_234, default on). Nick, on live
233 from his iPhone at real-world brightness: the Howler is STILL a
black mass in the lower third — face gone, eyes only. Round 1's own
caveat named the risk (harness insets placing the face higher than
his phone does); round 2 measured from HIS geometry instead.
Reproduction (harness, 393x852 @DSF3, iPhone UA, --sat 59px / --sab
34px stamped from the first frame, seeded save so the menu carries
Continue + caption like his screenshot): menu measures 40.8-57.7%
of screen height (his screenshot: ~41-57%), the art wrap carries
translateY(+28px) — the 232 layout's downward ease — and the eye
dots land at 76.7% of screen height, INSIDE the 233 fade's box
(top at 74%). The muzzle/beard ride the fade's rising band and its
two grain overlays. The painting's face band is near-black to begin
with (mean luminance 17-24/255 with the fade hidden entirely), so
the ~6-8% the 233 fade + grain still took was enough to crush it at
phone brightness; in the 233 half-brightness crop the grain's line
grid is plainly visible across the muzzle.

Fix: supersede the grade, don't stretch it. The layer keeps a
second class, .hv234-shade, on the title screen (same hook points
as 233: layoutTitleArt + TitleEye.apply wraps, interval, resize).
The companion CSS (.title-screen.is-portrait-art.hv234-shade
.title-ink-fade, after the 233 rule) shrinks the fade element to
the bottom 16% of the screen and re-grades it: alpha 0 from the
box top (84% of screen height) until 55% of the box (~93% of
screen height), reaching only 0.25 at the very bottom edge, behind
the build footer and the gear. The grain overlays are NOT carried
into the new rule — over the beard's lower fringe their dark lines
were part of the crush, and the remaining sliver doesn't need
them. Painting untouched, layout untouched, landscape title
untouched (the rule is portrait-scoped).

Verification (same harness, zero page errors in every run):
- Flag on: classes "hv233-shade hv234-shade" both present; fade
  box measures top 84.0%, height 16%. Face-band pixel audit
  (x 20-55% of width, 2% bands): build 234 vs the same shot with
  the fade hidden — luminance ratio 1.00 in every band from 74%
  to 90% of screen height; the face is now pixel-identical to the
  bare painting. (233 measured 0.92-0.96 across the same bands.)
  Eyes region 24.2 vs no-fade 24.1 (233: 22.9); beard region 17.6
  vs no-fade 17.5 (233: 17.0).
- ~50%-brightness simulations (pixel values halved): in the 234
  face crop the horns, both eyes, muzzle and beard all read, with
  no overlay banding; in the 233 crop the grain grid still prints
  across the muzzle. The face now reads exactly as well as the
  painting itself reads — the overlay takes nothing.
- Flag off (HV2.TITLE_SHADE_234 pre-seeded false): .hv234-shade
  never lands, fade measures top 74% / height 26% — build 233
  behaviour restored exactly.
- Insets used and why: --sat 59px / --sab 34px are the iPhone
  Dynamic Island / home-indicator safe areas for a 393x852 phone
  (Nick's screenshot is 1179x2556 = 393x852 @3x), stamped via init
  script from the first frame rather than after load, so every
  layout pass (including the 232 menu placement and its downward
  ease of the art) runs with the phone's real geometry.

Files changed vs build 233: hv.js, index.html, sw.js, PATCHES.md.
No art, no media.

## Build 234 — turn-based tuning on easy (HV2.TB_TUNE_234)

One appended layer at the end of hv.js (after the shade layer).
Nick's first real play of live 233, on EASY (story), level 1: dead
inside two battles — a feral hog + joint snake pair, then a 2x cave
creeper fight that left him at 25/112 and a follow-up hog that
finished him. He likes the turn-based system; this is numbers only.

Why easy failed (measured, harness 393x852, level-1 'yarb' hero,
112 HP, attack-the-mark play): EASY's scaling DOES reach turn-based
fights — foes spawn at story's x0.8 HP / x0.75 damage and TB enemy
hits run through the real Game._harmHero. The failure is fight
LENGTH. The shipped sturdiness rule prices ordinary foes in hero
hits (2 hits for small foes, 3 for ordinary, 4 for 80+ HP brutes)
but then clamps the multiplier to a x1.5 FLOOR — and whenever the
honest price costs less than 1.5x real HP, the floor silently
overrides the price. At level 1 on story: feral hog RT 56 HP,
hero hits for 12, priced at 3 hits (36) — the floor stretched it
to 84 HP = 7 hits. Joint snake: priced 3 hits, floored to 44.
Cave creeper: priced 3 hits (39), floored to 41-51. Meanwhile every
foe acts every round, so each phantom hit costs the hero another
6-24 damage absorbed. The same pair in real-time cost 4-10 damage
total; in turn-based it cost 93-104 (3 runs: wins at 18.6 / 7.6 /
13.6 HP of 112 — and worse rolls die, as Nick's did).

Fix (smallest lever the numbers justify): on STORY only, the layer
reprices each non-boss foe at its design price — multiplier =
clamp(perHit x wantHits / realHp, 0.5, 5), applied by rescaling
hp/hpMax at the priced multiplier (damage fraction preserved;
_tbOrig kept truthful so closeBattle's restore stays exact).
The layer wraps the three battle-opening hooks outside the TB
layer's own wraps and re-checks on a slow interval (split
adoptees). It never hardens a foe: where the shipped multiplier
already equals or beats the price (joint_bit, priced 2 hits,
shipped 30 HP), the foe is left alone. Bosses are untouched
(their clamp [x0.6, x2.5] already honours the 10-hit price —
Momo measures mul 0.69, 110 HP = 10 hits, before and after), the
teach wisp's x3 flat is untouched, and hollow/hard/iron are
untouched by construction (the repricing is difficulty-scoped).
Enemy damage, the gather rule and real-time combat are unchanged.
HV2.TB_TUNE_234=false restores build-233 combat exactly (proven:
flag off, the pair is back to 84/44 and plays out as before).

Verification (harness, zero page errors in every run):
- Hog+snake, story, x3: BEFORE wins at 18.6/7.6/13.6 HP (11-12
  rounds). AFTER: hog 36 (3 hits), snake 42 (3 hits), bit 30
  (2 hits, unchanged); WINS at 45.2 / 41.2 / 56.6 HP (7 rounds).
- 2x cave creeper, story, x2: BEFORE 41 HP each (4 hits), hero
  ends 72/69. AFTER: 39 each (3 hits), hero ends 81/84.
- The chain (creeper pair -> hog, no healing), story, x2: BEFORE
  ends at 36 HP at harness spec (and killed Nick at his). AFTER:
  leg 1 ends 84, the hog ends 72/68 — the chain no longer kills
  a straightforward easy player.
- Hollow contrast x1: hog 105 / snake 54 — build-233 numbers,
  unchanged.
- Boss sanity (Momo, story, L1): 110 TB HP, 10 hits to kill,
  deals 8-13/hit; the facetanking harness hero won at 41 HP and
  levelled — shipped boss balance, not softened.
- Real-time comparison stands from the investigation: the same
  pair with the TB kill switch off cost 4-10 damage total.

Observed wart, NOT fixed (out of scope): the TB battle log can
print a fractional damage line ("0.1999... damage") — hero HP is
a float in the base game (real-time leaves float HP too); only
the log's raw print shows it. A display-rounding edit inside the
TB layer's foeActLine is the whole fix, for a future build.

## Build 234 — battle visibility (HV2.TB_VIS_234)

Same appended layer (a runtime-injected <style> + a slow watcher).
Nick: "When you kill one cave creeper while fighting two, you
can't see the second one when the first one dies."

Mechanism (reproduced and measured in the harness): it is the
death animation's own layout. When a foe dies, markDown swaps its
figure's <img> to the down (corpse) art — for the cave creeper
that art is much wider of aspect (462x252) than the standing art
(438x360), and since figure height is fixed, the dead figure's
box grows ~44px wider. The stage's foe row is a non-shrinking
flex row docked to the right; the wider corpse shoves the
survivor past the stage's right edge, where overflow clips it —
post-kill probe: survivor at x=334 of a ~381px panel, only ~53px
of its 129px showing (Nick's screenshot: legs at the edge). The
fight continued correctly; the sprite was off-stage.

Fix: as the corpse fades (.down, opacity transition .8s), its
figure also collapses sideways to width 0 over the same .8s (the
watcher pins the figure's current width first so the transition
has a definite start), and the survivor glides back into view.
Post-kill probe after: dead figure width 0, survivor at x=209,
fully on stage (screenshot: survivor centre-stage with name chip
and HP bar while the log narrates the kill).
Header pill: Nick's screenshot also showed the target-HP bar as a
broken red/black blob — reproduced: the header is a flex row of
[nowrap foe name][flex bar][turn pill]; a long name ("the middle
cave creeper") crushed the bar to 2px wide. The layer's CSS gives
the name min-width:0 + ellipsis and the bar a 72px floor; the
probe now measures the bar at 72px with "39 / 39" legible.
HV2.TB_VIS_234=false (or removing the injected style) restores
the shipped stage behaviour.

## Build 234 — window light flicker (HV2.WINDOW_STEADY_234)

Same appended layer (an outermost Render.building wrap). Nick,
two screenshots seconds apart at night in Yarrow: a lit window
DARK in one, LIT GOLD in the next — "They flicker on and off as
you move past." Same pipeline as 233's floating panes, different
symptom.

Mechanism (proven by instrumentation, not guessed): the pane
recorder's list is per-frame and complete — buildings repaint
every frame, there is no distance culling and no chunk cache.
The toggle is the cover-fade feather. Walking the south street
past the general store, the hero crosses the store's fade feather
for a long stretch (hx ~352-565): the store paints through
Render._blitLocal onto a 412x438 scratch canvas (stack-captured:
store -> _drawFalseFront -> _drawCabin -> win), and under 233's
suppression (correct, and kept) none of those panes are recorded
— so for the whole stretch the store's windows get no glow
overlay and read DARK; stepping out of the feather restores
direct paints and the glow pops back on: LIT. On/off switching
exactly as the hero crosses the feather boundary.

Fix: while a building is in its fade (coverAlpha < .995) on the
MAIN canvas, the layer repaints that one building once more,
invisibly — zero-area clip AND zero alpha, with coverAlpha:1 —
purely so the build-163 recorder hears its gold panes in true
main-canvas coordinates and the ordinary lighting pass draws the
halo as usual. The recorder can only ever hear main-canvas paints
from this layer, so floating panes remain impossible (233's
invariant is preserved, arguably strengthened). The halo is drawn
by the base pipeline itself, so fade and non-fade frames are
pixel-identical in treatment (same hash, same flicker warmth).
Gated to lit hours when Game.isNight/isDusk answer, and to
HV2.WORLD_163_WINDOWS not being off.
Verification (night walk harness, zero page errors): BEFORE,
main-canvas pane count dropped 13 -> 11 for the whole fade
stretch; AFTER, 13 on every frame of both walks, screenshots show
the store's windows lit gold through the fade. The 233 spot check
was re-run at the DSF-3 inn spot (hero 842,304, coverFade
0.50 -> 0.35): panes recorded on the main canvas, halos on the
faded inn's true windows, no floaters. HV2.WINDOW_STEADY_234=false
restores the flicker (pane count drops to 11 again) = build-233
behaviour exactly.

## Build 234 — boot screen, Direction A2 (html.hv234-boot)

index.html only: new DOM inside #boot-splash + companion CSS +
one gate line in the boot inline script. Nick approved Direction
A2 from the loading-screen sample (the lantern composition with
the seam blended out) and this wires that composition as live
DOM/CSS in the game's own idiom: ink-green ground grade with the
sample's centre lift; the shipped boot lamp (the lampSrc art and
its own glow/pool/flame children, untouched) repositioned to the
sample's spot — 196px wide, top at 34.7% — hung on a dark cord
that passes behind the approved wordmark (art/title_logo.webp,
already a boot-preload asset, no new files, no precache change);
the kindling line (176px gold track, one breathing glow segment,
indeterminate — no percentage) over the Gaegu line "Lighting the
lantern..." set with three periods (the self-hosted Gaegu subset
has no U+2026 glyph). The A2 seam cure is baked into the mist:
each band's alpha is windowed by a sin^2-shaped mask — exactly 0
at the band's top and bottom rows, full only mid-band — so no
band edge can print a straight line at any height. The sample's
per-pixel grain is the one element not carried. Gate:
html.hv234-boot, added by the boot inline script unless
?boot234=0 or window.__hvBoot234===false — flag off restores the
old boot screen exactly (verified by screenshot: lantern alone,
centred, as shipped). The separate iOS splash.png (old ram-horn
design) is a different surface and was NOT touched, per brief.
Verification (harness 393x852, zero page errors): the A2 splash
held and screenshotted (wordmark, cord, lantern, line, text all
in place); seam test on the live screenshot — the single-row
luminance step at y=300 (mist band 1's top edge, the handle
height) measures -0.03, vs +4.59 in Direction A; band 2's bottom
edge measures <=0.99; the only larger steps in the zone are the
lantern painting's own features, present in the old screen too.
Half-brightness version holds up (the lantern carries its own
light). Boot -> title flow verified end to end (Build 234 title,
splash hidden cleanly).

Files changed vs build 233: hv.js, index.html, sw.js, PATCHES.md.
No art, no media.

## Canopy sample (unnumbered — NOT a build) — true crown rework, Yarrow only (HV2.CANOPY_SAMPLE)

Sample-first, Nick's call Dec 26, 2026. Playing live 233 he judged the
rollout's trees "a lot like the originals" — correctly: the 222 pass
engraved inside the base painters' shapes and changed no silhouette.
Offered the fork (turn the engraving up vs a true canopy rework), he
chose the rework, sampled on Yarrow Crossing like the 221 ground.

One appended layer at the end of hv.js wraps Render.tree. In
yarrow_crossing only, while HV2.CANOPY_SAMPLE !== false, trees are
painted by two sample painters instead of the remembered chain:

- Oak: the crown is rebuilt from six layered boughs per variant —
  broader (~130 local units wide vs ~90) and taller (tops to -132 vs
  -98), scalloped lower rims so the masses read as hanging foliage
  rather than ellipse blobs, a deepened core inside every bough, the
  222 hand carried in (two engraved hatch passes + the fine 222 pass,
  gradient fall, gold flecks, rim light, trunk grain), and two longer
  limbs reaching into the crown so the masses sit on visible wood.
  Trunk below the limbs, roots and ground shadow are the base
  painter's own.
- Cedar: the tier stack is rebuilt wider (skirts to 36 half-width vs
  28) and taller (tops to -96 vs -74), five/six tiers with downturned
  tips and air between tiers, same engraved hand. Cedar still reads
  cedar, oak still reads oak; the species never trade shapes.

Same seed stream as the base painters (variant, scale, flip consumed
identically), so every tree is itself: same tile, variant, size class
and lean. Positions, footprints and collision are the grid's and do
not move. Cover-fade trunk/canopy alphas are honoured through
Render._blitLocal under sample-only cache keys (kT/kC/kU/kD), so
walking behind a Yarrow tree fades the new crown exactly as before.
The flag is read per draw: HV2.CANOPY_SAMPLE = false restores build
234 exactly, and every other area keeps the remembered painters even
with the flag on. hv.js ?v= hash recomputed (e847a8ba7e) in
index.html + sw.js; build identity stays 234, cache hv-final4-234.
Nothing pushed; this is a verdict sample.

Verification: harness 393x852, zero page errors — see
~/workspace/hollow-veil-canopy-sample/ (dawn/day/dusk on-off pairs
from identical camera/state, tree census, strain notes).

## Build 235 — Canopy rollout: the crown rework goes everywhere, with the two adjustments (HV2.CANOPY_235)

Nick approved the recommendation verbatim (Dec 26, 2026): roll the
canopy sample out to the whole map as its own build, after 234, with
(1) the dusk lightened a notch and (2) the cover-fade box fixed. This
build is the sample layer promoted in place — same appended layer at
the end of hv.js, same painters, same seed stream — with the
yarrow_crossing-only scope removed. Every area that draws trees wears
the new crowns (26 of 33 areas; census in the sample README's terms:
post_oak_ridge 48, white_stag_woods 57, howler_run 47, cedar_glade 45
...). The 7 areas with no trees (fog_caves, spanish_mine,
gowrow_ravine, yocum_vault, underground_river, under_karst,
harthall_hearth) never call the painters — verified below.

Flags (all read per draw): HV2.CANOPY_235 (default on) is the build
flag; the sample's HV2.CANOPY_SAMPLE = false is still honoured as the
same off switch. Either off = the remembered painters and the
remembered fade, exactly (both wraps are pure pass-throughs when
off). Sub-flags HV2.CANOPY_235_DARKEASE / HV2.CANOPY_235_FADEBOX
(default on) revert just their adjustment.

### Adjustment A — the dusk, lightened a notch

A smooth dark-phase weight w(t) is read from state.world.time at
paint time, aligned to the game's own build-173 phase bands (dusk
.66–.84, night .84–.20): w = 0 across t in [.24, .64] (morning/day —
dawn .26 and midday .5 are untouched, the sampled richness stands),
w = 1 across deep dusk/night (t >= .74 or t < .14), smoothstep ramps
between. At weight w the painters ease exactly the two knobs the
sample named:
- deepest core alpha x (1 - .34w): oak .38 -> .251, cedar .30 -> .198
  at full weight;
- third hatch pass x (1 - .50w): oak .20 -> .10, cedar .22 -> .11 at
  full weight.
The fade-blit cache keys (kC/kD) carry a phase bucket (|w0..|w4) so a
ghosted crown never reuses another phase's paint.
Measured (Yarrow grove, dusk t=.75, DARKEASE off vs on): 6.99% of
frame pixels change; of the changed pixels 83% get lighter, mean
+25.3 luminance (0–255). The bottom-of-frame crowns keep their
silhouette and gain back their internal scallop/hatch structure —
dark, not flat.

### Adjustment B — the cover-fade box, grown to the crowns

Mechanism, measured first: Render.coverFade tests the actor's 32x54
box against a fixed 190x204 box hung at (baseX-95, baseY-220), full
ghost (.35) on overlap, smoothstep feather over 32px outside it. The
new crowns reach baseY-396 at the largest oak scale (local top -132 x
scale 3.0). A hero standing behind a crown's upper reaches — sprite
visibly under the top boughs — could stand 36px+ short of the old
box's feather and the crown stayed at alpha 1.0 over him. (The
sample's fade-day framing, hero one tile behind the trunk, was
already inside the old box; the defect lives further north, which is
why the pair there looked almost right.)

The fix wraps Render.coverFade in the same layer. The tree-canopy
call is the only coverFade call in the game with a 190x204 box (the
only other callers: the trunk's 48x128 and buildings' own boxes —
never touched). For that call alone, the box is recomputed per tree:
the caller hands over (baseX-95, baseY-220), so the tile is exact;
species, variant, scale and flip are replicated from the same seed
stream the painters consume (oak: rng("oak"+seed), scale
2.15+rng()*.85, flip from the next draw; cedar: rng("cdr"+seed),
scale 1.95+rng()*.75), the crown's true local extents are taken from
OAK_BOUGHS / CEDAR_TIERS (with stroke/rotation margins), scaled to
world px, and UNIONED with the old box — the result can only grow,
never shrink. Boxes are cached per area+tile. No tree at the derived
tile, or any error: the call passes through with its original
arguments, untouched.

Measured on the sample's own tree, the (2,11) Yarrow oak (variant 1,
scale 2.434): its box grows 190x204 -> 258x317 (top -220 -> -333).
- F1 (the sample's fade-day framing, hero (2,10), full scene):
  canopyAlpha .35 with FADEBOX off and .35 with it on; frames differ
  by 0.27% — that framing was always covered, as diagnosed.
- F2 (decisive: same tree isolated, hero at (2,3), behind the crown's
  top boughs): canopyAlpha 1.0 (crown fully solid, hero hidden) with
  FADEBOX off -> .35 (full ghost, hero and ground read through the
  crown) with it on. Before/after frames in the rollout shots folder.

### Verification (harness 393x852, zero page errors in all sessions)

Shots + harnesses: ~/workspace/hollow-veil-235-rollout/ (shots235.js,
shots235b.js, fogcontrol.js, probe-fade*.js, census.js).
- On/off pairs (flag off -> on, % of frame pixels changed): Yarrow
  grove dawn 24.28 / day 14.32 / dusk 11.20; White Stag Woods day
  21.59 / dusk 10.53; The Crossroads day 7.62 / dusk 6.49; Pine
  Churchyard day 9.18 / dusk 5.18; Ila's Cabin day 4.02 / dusk 3.33.
  The new crowns are present and unmistakable in every area checked.
- No-trees proof (fog_caves): with the flag on, an observer wrap
  counted 0 Render.tree calls in the area, and the area's tree
  registry is empty, so the fade wrap's lookup can only pass through
  — the layer has no mechanism to touch a frame there. The off/on
  frame diff (5.97%) sits in the lantern pool mid-frame (bats, fog
  drift, flame flicker; a same-session off/off control measured a
  1.15% floor) — ambient cave life, not the layer.
- Save/continue round-trip: autosave ok; after a page reload,
  hasAuto() true and Game.continueAuto() restored mode "play" in
  yarrow_crossing at (176, 432) — the exact saved spot.
- Frame cost (CPU-starved harness, ~3–12 fps; directional noise):
  grove median 83.4ms off vs 83.4ms on (p90 133.3 vs 100.1); White
  Stag Woods median 350 vs 333.3 (p90 616.7 vs 500). The "on" side
  measuring faster is harness noise — the sample run measured the
  opposite sign. No cost is measurable in this environment either
  way; the phone remains the real test, as with the sample.
- Identity: HV_BUILD_162 = 235, hv.js ?v= ff0136c8a2 (index.html +
  sw.js), cache hv-final4-235. Built on the canopy-sample branch off
  the 234 shade commit; NOT pushed, no overlay zip — the fold onto
  finished 234 happens later.

### Strains, plainly

- The grove closes over everywhere now, not just in Yarrow: White
  Stag Woods at midday is a near-continuous canopy wall, and the
  ground under dense stands goes darker at dawn/dusk (Adjustment A
  offsets the dusk half of that). It reads as a real wood; it is the
  largest feel change in the build after the crowns themselves.
- Tight areas: crowns overhang decoratively — in Pine Churchyard
  they lean over the church roof edge and the graves, at Ila's Cabin
  they ring the clearing. In every checked framing the path,
  doorways, graves and NPC spots stay readable and nothing
  interactable is swallowed; a per-area NPC-spot audit beyond the
  sample's Yarrow one was not done (spot checks in 4 areas clean).
- North-edge trees in every area poke further off the top of the
  world than before — the base game's own clipping, more of it.
- The sample's bare-limb read carries over unchanged (the two long
  limbs can show as bare wood between boughs).
- The fade wrap derives its tree from the CURRENT area (Game.area),
  which is the area the world render is drawing. If a preview path
  ever drew another area's trees through the same caller while a
  same-tile tree existed in the current area, that preview tree
  would borrow the wrong box — fade-only and cosmetic; no such path
  was observed (the only 190x204 callers are the world render's
  hero/focusFoe pair).

## Build 236 — the sketch map, wired (HV2.MAP_SKETCH)

Nick approved the map-sketch sample in full (current state, filled state,
fill-in GIF). This build promotes the sample's CountyMap painter swap to a
proper appended layer and lands the three wiring-pass fixes the sample
report named. Built on the 234 tree in parallel with 234/235; the fold
happens later. No overlay zip for this build yet.

The layer (appended at the end of hv.js, nothing in the base CountyMap
IIFE edited):
- HV2.MAP_SKETCH defaults on. The layer wraps HV.CountyMap.renderInk:
  flag on = the layer's own self-contained sketch renderInk (sample
  painters y/p/m/T/b/k/w/v/g/S/_, the pencil-ghost SKGH pass, re-handed
  player lantern NOT included — see strains); flag off = the saved
  original renderInk, called with the same arguments.
- Geography, layout, reveal logic, zoom, labels, markers: the live
  behaviour. The sketch renderInk is a copy of the live one with only the
  hand changed; label placement runs the same candidates in the same
  order (verified: _labels identical between live and 236-off, and
  between sample and 236-on, at both test states).

The three wiring fixes, all inside the layer's copies:
1. THE FERRY (landmark composition, ferry_crossing): the flat black raft
   bar + dead-straight cable are replaced by a sketched ferry (new
   painter F): trapezoid hull with plank lines in the paper-cut light
   hand, two posts and a crossbar, a drop line from a cable that now
   sags in a hand-drawn curve (with a fainter echo line under it), an
   amber lamp on the right post, and a water stroke under the hull.
   Ghost (fog) form uses the pencil hand and no amber, like the houses.
2. BLUFF CLUSTERS: the scatter pass now pre-computes every known area's
   label box with the label loop's own algorithm (same candidates, same
   landmark boxes, same processing order, letterSpacing mirrored) and
   skips any bluff scatter glyph whose bounding box intersects a label
   box (5px margin). A second rule skips a bluff glyph that would overlap
   an already-drawn bluff glyph by more than 45% of the smaller glyph.
   Geography and labels do not move; only scatter glyphs are thinned.
   At Widow's Bluff the scatter crest that crossed the label in the
   sample is gone; the printed label sits clean (zoom-bluff-on.png).
   Honest measure: raw dark-pixel count inside the label box is NOT
   lower than the sample (5.5% vs 4.5%) — the box also catches the river
   band edge and road dashes that pass beside the label in every
   version, live included (6.6%). What changed is that no bluff GLYPH
   intersects the box; the remaining ink is linework that was always
   there.
3. THE RIVER: bank construction rebuilt on the path's true normals. The
   centre curve (same quadratic-midpoint path as live) is sampled at 10
   points per segment; per-point normals come from neighbouring samples;
   both banks are offset polylines at exactly ±12 along the normals, the
   dashed flow lines ride the centre and ±5 normal offsets, and the
   lower-bank hatch ticks step along the down-screen normal with even
   spacing. The pinch/spread on steep diagonal stretches is gone
   (crop-river-before/after.png, zoom-river-on.png).

Also re-handed inside the M copy, as the sample report suggested:
- THE GALLOWS: beam now curves with a hair of sag, a pale grain line
  under it, a diagonal brace, the rope wobbles instead of ruling
  straight, and the noose is a double ellipse.
- BURNED MILL SMOKE: the six filled dots are now four rising smoke
  wisps — fading curved strokes with a small open curl at the top.

Verification (harness 393×852, zero page errors in every run):
- Flag-off proof, byte level: renderInk ink-canvas pixel hash with
  HV2.MAP_SKETCH=false is IDENTICAL to the live 234 build's renderInk
  hash at Nick's reveal state (dfb503e2/b3fa869) and at the filled state
  (5e11c58c/b5c7360e); _labels identical too.
- Nick's exact reveal state + filled state, flag on: matches the
  approved sample except exactly where the fixes land (ink-canvas diff
  at Nick's state is confined to the Burned Mill ghost-smoke cell; at
  the filled state to the river corridor, the ferry, Widow's Bluff and
  the gallows).
- Fill-in sequence step0..step5: areas ink in one by one as in the
  sample; GIF rebuilt from the 236 frames (shots/fill-in.gif).
- Map open/close/reopen through the real CLOSE button: returns to play
  mode, reopens with its view intact. Zoom views at s=1.05 on the
  ferry, the bluffs and the river all render; the quest wax-seal and
  the player lantern draw as live.
- Half-brightness: inked country, labels and markers stay legible; the
  pencil ghost sinks further, which is its job (on-nick-halfbright.png,
  on-filled-halfbright.png).
- Save/continue round-trip: new game saved, page reloaded, title shows
  "Build 236" and Continue; continuing restores hero name, area and the
  discovered set, zero errors (roundtrip-236.js).

Strains, plainly:
- THE PLAYER LANTERN keeps its LIVE drawing. The sample re-handed it,
  but the lantern is drawn inside show()'s private frame loop, not in
  renderInk — there is no interception point an appended layer can use
  without replacing show() wholesale, which is outside layer discipline.
  It sits comfortably next to the sketched Ila's cabin (same amber pane),
  but it is the one sample element this build does not carry.
- Ghost oaks still read as lollipops (sample strain, unchanged — the
  ghost hand is a barely-there underdrawing by design).
- The bluff calming thins scatter only; the landmark bluff composition
  at Widow's Bluff (the big crest behind the label) is the live game's
  own drawing and still crosses the road/river as it always has.
- Identity: HV_BUILD_162 = "236", hv.js sha1 2ca049ee29, cache
  hv-final4-236. Files changed vs build 234: hv.js, index.html, sw.js,
  PATCHES.md. No new assets. Shots and probes in
  ~/workspace/hollow-veil-236/shots/; build script build-236.js in
  ~/workspace/hollow-veil-236/ (the layer is assembled from the sample
  and pristine sources, so the branch can be rebuilt deterministically).

## Build 237 — THE FOLD: builds 234 + 235 + 236 married into one build

Not a new feature — the consolidation of the three verified builds into a
single shippable tree, by assertion-verified block transplant onto the
build-234 tree (the Dec 26 fold method: packed hv.js lines conflict under
wholesale cherry-picks, so each appended layer block was transplanted with
count assertions — strict-prefix proof, block occurs exactly once,
node --check after each fold). Round-trip proof: the married hv.js, with
the build string reverted and the two transplanted tails removed, equals
build 234's hv.js byte-for-byte. Nothing else differs.

Contents, by origin build:
- **234** (base tree, commit 4a639a5): title shade round 2
  (HV2.TITLE_SHADE_234), story-scoped turn-based repricing
  (HV2.TB_TUNE_234), battle visibility + header pill floor
  (HV2.TB_VIS_234), window-steady shadow paint (HV2.WINDOW_STEADY_234),
  Direction A2 boot splash (html.hv234-boot).
- **235** (fold 1, from ac23302): canopy rollout to all 26 tree-bearing
  areas (HV2.CANOPY_235), dusk/night easing (CANOPY_235_DARKEASE),
  cover-fade box growth (CANOPY_235_FADEBOX).
- **236** (fold 2, from b2bb7a7): sketch county map (HV2.MAP_SKETCH) with
  the ferry, bluff-label and river-bank fixes.

Identity reconciled to 237 everywhere: HV_BUILD_162 = "237" (title footer
reads "Build 237"), hv.js sha1 e33061bc03 filled into index.html + sw.js,
service-worker cache hv-final4-237. Precache audit: 642 entries (635
unique), zero missing files, all ?v= hashes match their files.

Verification (harness 393x852, iPhone UA; ZERO page errors in every run —
title, title-off, boot, boot-flow, fights, tune-off, flicker, canopy,
round-trip, and all eight map ink probes):
- Title (Nick's geometry, insets 59/34, seeded save): menu 40.8–57.7%,
  eyes at 76.7%, fade box top 84.0%; face-band luminance ratio vs the
  no-fade painting 1.000–1.005 across 74–90% (the 234 standard).
- Boot: html.hv234-boot gate on, "Lighting the lantern..." (three
  periods); seam step at handle height y=300 measures -0.03 (Direction A
  was +4.59); boot -> title lands on the Build 237 title.
- Opening letter renders in full, text column clear of the wax seal.
- Turn-based, story L1: hog+snake opens at the repriced 36/42 (was
  84/44), WIN at 44.2 HP (234 after-band 41–57); creeper pair opens 39/39,
  WIN at 84 HP. Post-kill figure dump: corpse collapsed to width 0
  (hv234-collapse), survivor at x=209 fully inside the stage, header bar
  at its 72px floor reading "39 / 39".
- Window flicker walk (Yarrow south street, night frozen): main-canvas
  gold-pane count 13 on all 118 frames, straight through the inn's
  cover-fade (cf up to 1.0); the 233 DSF-3 spot re-shot clean.
- County map ink hashes: 237 OFF = dfb503e2/b3fa869 (Nick state) and
  5e11c58c/b5c7360e (filled) — byte-identical to the pure 234 tree;
  237 ON = f44b360/8fa8c7ea and 23323958/f858555 — byte-identical to the
  pure 236 tree. In-game map opens at Nick's reveal state with the sketch
  hand on (renderInk wrapped, _hv236).
- Canopy: grove on/off pairs dawn/day/dusk and White Stag dusk all show
  the new crowns (changed-pixel shares in the 235 family); dusk-ease pair
  present; fade probe at the (2,11) oak, hero at (2,3): canopyAlpha 1.0
  with FADEBOX off -> 0.35 on (the 235 decisive numbers); fog_caves makes
  zero Render.tree calls with the flag on.
- Save/continue round-trip through a full reload: hero, area and the
  discovered set (Nick's four areas) restored exactly.
- Kill switches re-proven live in the merged tree: TB_TUNE_234 off ->
  battle opens 84/44 (old prices); TITLE_SHADE_234 off -> fade box back
  to top 74% (build-233 behaviour); MAP_SKETCH off -> byte-identical ink
  (above); CANOPY_235 off -> the layer's pass-through restores the
  remembered painters (in-session toggle pairs; byte-identity against the
  234 world frame is not claimable — ambient animation moves the frame,
  the same caveat as build 235's own report).

Package: hollow-veil-237-overlay.zip — 4 files vs the pushed build 233
tree (commit be13f3e; pushed by Nick as 6f9408), all modified, none added,
none deleted: hv.js, index.html, sw.js, PATCHES.md. NOT pushed — Nick
pushes via Working Copy on his word.

## Build 238 — the lantern set lower, the painting to the frame's edge, a second wind, and the dawn eased

Four fixes, all from Nick's live play of build 237 (plus the dawn-light
ease he delegated and approved from the measured sample). Identity:
HV_BUILD_162 = 238, hv.js sha1 8600862fbe, cache hv-final4-238,
precache audit 642 entries / 0 missing. Zero page errors in every
verification run below.

### Job 1 — boot screen composition rebalance (index.html, the 234 boot rules)

Nick: "Lamp sits too high. Good gap on the bottom." The whole lantern
group — cord, lantern, its glow pool, both mist bands, the kindling
line and the text — shifts DOWN 68px at 852 height as one rigid group
via a single custom property (--hv238-shift: 68px) added to the six
positioned rules inside the html.hv234-boot block. The wordmark does
not move; the ground grade, colours and artwork are unchanged; every
internal spacing is preserved. Measured (393x852, held splash):
wordmark bottom 244.7 -> 244.7 (28.7%); cord bottom 303.6 -> 371.6;
lantern top 295.6 -> 363.6 (34.7% -> 42.7%), bottom 682.4 -> 750.4;
pool bottom 703.4 -> 771.4; mist1 top 299.9 -> 367.9; mist2 top
559.8 -> 627.8; kindling line 725.9 -> 793.9; text bottom 766.9 ->
834.9 (90.0% -> 98.0%); dead band below the text 10.0% -> 2.0%.
Every group element moved exactly +68.0px. A2 seam test at the new
handle height (y=368): single-row luminance step -0.09 (the 234
standard is ~0; un-blended Direction A was +4.59) — the mist bands'
sin^2 window moved with the group intact. Flag-off proof: the
?boot234=0 screenshot is byte-identical before and after this build
(md5 67813f4c3db7e2b7b6c6480808677c91) — the original pre-A2 boot
screen returns exactly. Boot -> title flow verified (footer reads
Build 238).

### Job 2 — title dead band (HV2.TITLE_COVER_238, default on)

Nick's 237 title: the painting ended at ~94% of screen height in a
straight cutoff across the Howler's legs, flat black below, the gear
and footer floating in the painting's lowest strip above the gap.
Diagnosis, from the geometry: at a true 393x852 layout the painting
already overflows (wrap bottom 103.28%, translateY +28px) — the
defect needs the layout box to resolve SHORT of the screen, which is
what his phone does: the percentage height chain (html/body/#app at
height:100%) sizes to the browser's small/dynamic viewport while the
screenshot spans the full 852px, so the title screen — top-anchored,
overflow hidden — clips the painting at its own bottom edge and the
page's near-black background shows below. Reproduced by forcing the
app root to 780px in the harness: title screen 0-780 (91.55%),
footer bottom at 90.61% in the painting's lowest strip, every pixel
row below 780 flat (mean 11.64, sd 0.00). The fix: the 238 layer
keeps .hv238-cover on the portrait title screen and the companion
CSS in index.html sizes that screen to 100lvh (the LARGE viewport
height) instead of the percentage chain. In the same simulation with
the layer on: screen 0-852 (100%), painting texture to the bottom
edge, footer 99.06%, gear 95.54%, face-band ratio 1.000. Where the
layout box already equals the large viewport (the desktop harness,
and any full-height phone state) 100lvh is the same height and no
measured geometry moves — Nick-geometry title before vs after is
rect-for-rect identical (menu 347.3-491.3 in the valley band, horn
clearance via the unchanged 232 ease, eyes on the measured anchors
[377,1876]/[491,1878] at 31.98%/76.68% and 41.65%/76.75%, NG+
four-row variant likewise identical, eyes 82.32%/82.39%). The 234
face standard holds: face-band luminance vs the bare painting
1.000-1.001 in every band 74-90%, in the normal frame and in the
simulation. Flag-off states re-proven on the merged tree:
TITLE_COVER_238 off (in the simulation the strip returns, screen
0-780); TITLE_SHADE_234 off -> fade top back to 74% (build 233);
TITLE_MENU_232 off -> menu back to its bottom-anchored 656-800,
wrap bottom 818; TITLE_EYE_232 off -> twin dots gone. Landscape
title checked: landscape keyart fills 0-393 of 393, no portrait
class, no cover class, no gap, no regression. No side/top cost:
the painting is not scaled — cover comes from the screen element
reaching the screen's bottom edge, and the 232 layout's own
downward ease (+28px) still absorbs the top.

### Job 3 — battle attrition: the Second Wind family (HV2.SECOND_WIND_238, default on)

Nick's chain on 237: two snake-joints won at 41/118 with zero
poultices carried, then a Cottonmouth won at 8/118. 234's
single-fight pricing held; the killer was attrition. Three pieces,
exactly as approved; no enemy number changes anywhere:
(1) SECOND WIND — winning a turn-based battle restores
round(hpMax/3), capped at max. STORY only; boss wins included
(their numbers untouched — the wind is the same post-win breath).
A watcher on the battle's open/close edge fires only when every
foe is down and the hero is on his feet, so a flee (foes standing)
or a loss (hero down) can never trigger it.
(2) STARTING POULTICES — a new game starts with 3 Field Poultices,
EVERY difficulty: the grant hangs on the creation seed
(HV2.newState), not on difficulty, and NG+ states get it too
because makeNgPlusState builds through newState. Entries are
HV2.makeShopItem instances, the shape a shop purchase produces.
(3) YARROW REST — entering Yarrow Crossing in free play (never
mid-battle) heals to full. STORY only.
Flag off = build 237 behaviour exactly, including the old new-game
inventory (the grant is gated at creation).
Verification (scripted, harness hero L1, max 112 — Nick's save was
a geared L2 at 118, so absolute HP lands gentler here; the
mechanism numbers are exact): fresh story game starts with 3
poultices. Fight 1, two joint-snakes (TB 42/42, 234's prices): last
foe falls at 57.6 HP, battle closes at 94.6 — the wind added
exactly round(112/3) = 37. Fight 2, Cottonmouth (TB 30 at this
level): entered at 94.6, last fall at 90.6, closed at 112 (wind
capped at max). Hero alive and walking after both, both runs
identical. At Nick's own numbers the same arithmetic reads:
41 + round(118/3) = 80 into fight 2, minus his measured 237
fight-2 cost of 33 -> ~47, inside the 35-50 target band.
Poultice: the TB POULTICE action is live in the first fight; a
cast at 50 HP restored exactly +28 (the Field Poultice's shipped
use.hp — flat 28, measured uncapped; the button advertises
"heals 28"), count 3 -> 2. Yarrow rest: hero wounded to 30 outside
Yarrow, control travel to Cedar Glade leaves him at 30, entering
Yarrow Crossing restores 112/112 on entry. Hollow contrast: new
game still starts with 3 poultices (creation seed), a won fight
ends at 41.2 with NO wind (== HP at last fall), Yarrow entry at 30
heals nothing; hollow snake pricing untouched (TB 54). Boss
sanity: Momo opens at TB 110 HP on story — build 237's number,
identical. Save/continue round-trip through a full reload: the 3
poultices and the run state restore intact. Flag off
(SECOND_WIND_238=false seeded): new game starts with 0 poultices,
a story win ends at 73.6 == HP at last fall (no wind), Yarrow
entry at 30 heals nothing — build 237 exactly.

### Job 4 — the dawn-light ease (HV2.DAWNLIGHT_238, default on)

Sampled, measured and decided in
~/workspace/hollow-veil-dawnlight-sample (Nick delegated the call;
the ladder evidence decided it; he has seen the decided frames).
At dawn the hip lantern's pool and the 222 dawn grade peak together
and the pool centre is saturated, so the response is a knee:
-20% moved sprite contrast 15.5 -> 16.2 (nothing), -80% -> 23.4
against a healthy-sprite reference of ~25. The decided set, across
the dawn/dusk band (build-173 band weighting; dawnW exists only
t .18-.52, the lantern band mirrors it on the evening side):
lantern additive peak x0.20 (-80%) at full band weight, easing with
the band weight; pool radius -10% at full band weight; dawn grade
x0.88 via the single multiplier HV2.DAWNLIGHT_GRADE_MUL read by
the six dawnW defs. The depth lives in ONE named constant,
DAWNLIGHT_LANTERN_CUT_238 (0.80) — soften to -70% by changing it
to 0.70 (the gentler neighbour: contrast 22.1, pool 218.5). -90%
was rejected as removal, not ease. Dusk has no grade term and gets
the lantern half only — that asymmetry is correct. Night: band
weight 0, untouched by construction.
Verification on the merged tree (Crooked River, hero on the E-W
road tile (28,20), time pinned, 393x852; the sample's measure.py):
dawn t=.26 flag on — sprite std 23.5/23.6/23.5 across three frames
(the decision metric; sample decided 23.4), sprite mean down from
215.2 (flag off) to 173.6-183.0 (decided 173.4), pool centre
207.6 at the matching lantern-flicker phase (decided 207.3; the
pool reading rides the lantern's +-6% radius flicker — three
frames read 218.0/212.4/207.6), corners 97.7-98.4 (decided 97.5).
Dusk t=.75 flag on — sprite std 25.8 (detail kept; decided 26.3),
pool centre 151.8 (an ember; decided 152.7), corners 48.6
(decided 47.6). Night t=.97 — band weight measured 0; flag-on vs
flag-off full-frame diff mean |d| 2.01, 1.88% px >10, inside the
ambient floor measured between two untouched night frames in the
same harness (2.27 / 2.58%). Flag off at dawn — sprite
215.2/15.3, pool 236.3, corners 101.7 vs build 237's own
213.5/15.5, 234.9, 101.4: build 237 lighting exactly, within
frame wobble; the grade multiplier reads null when off.

Package: hollow-veil-238-overlay.zip — 4 files vs the pushed build
237 tree (commit eb772a's contents = branch gandalf-237-fold @
deb7316), all modified, none added, none deleted: hv.js,
index.html, sw.js, PATCHES.md. NOT pushed — Nick pushes via
Working Copy on his word.

## Build 239 — viewport fit: the footer comes home, the boot fits its frame (HV2.VIEWPORT_239)

One fix from Nick's iPhone after build 238 went live (Dec 27, 2026):
the title footer had vanished, the title still showed a black band
at the bottom, and the boot composition's tail crowded or cut at
shorter heights. Phone evidence, measured off his screenshots
(1179×2556, app view and iOS Chrome): EVERY surface — title, boot
splash, and ordinary gameplay on build 237 — renders inside the
top 2378 rows (93.04%); below that, every row is a uniform
#0B0C0A (std 0.00, one deviating pixel in the whole strip). The
webview's layout height on his phone is therefore 793pt of the
852pt screen — 852 − 59, the status-bar strip — in the standalone
app and in iOS Chrome alike. That letterbox predates build 238 and
no in-page sizing can paint into it; in Safari, whose layout
viewport is the full screen, his painting instead runs to 96.5%,
under the bottom toolbar.

Build 238's one true regression lives inside that geometry. Job
2's height:100lvh resolves to the full 852 on his phone, so the
title screen overflows the 793pt rendered area and its
bottom-anchored children fall past the edge: the build footer
(bottom:8px of the screen) is pushed clean out of the frame — zero
text pixels anywhere below the painting's last row — and the gear
(bottom:max(10px, --sab + 4px)) is clipped at exactly the
painting's bottom row, 2378. In Safari the same overshoot parks
the footer behind the bottom toolbar. The 238 harness could not
see any of this: in Chromium the percentage chain, dvh, lvh and
visualViewport all agree, so the overshoot does not exist there.

THE FIX (HV2.VIEWPORT_239, default on). An appended layer
publishes the visible layout height the browser itself reports —
window.visualViewport.height, innerHeight as fallback — as
--hv-vh (and the width as --hv-vw) on <html>, refreshed on
resize / orientationchange / visualViewport-resize and on a
250ms keeper that also keeps the .hv239-fit classes. Companion
CSS in index.html sizes the two full-screen surfaces to it:

- The portrait title screen: a rule with the 238 rule's exact
  selector shape, .hv239-fit in place of .hv238-cover, later in
  the file — while the class is present the screen is
  var(--hv-vh) tall instead of 100lvh. Footer and gear anchor to
  that height and are back inside the rendered area in every
  context. The 232 menu placement, the 234 face grade and the
  twin eye anchors are computed from live rects and follow.
- The boot splash: height var(--hv-vh), and build 238's
  --hv238-shift capped at 8.4% of the visible height. The splash
  is displayed before hv.js arrives, so its rule is gated on
  html.hv239-boot, a class set by the boot inline script (the
  html.hv234-boot pattern: ?viewport239=0 or
  window.__hvViewport239===false withholds it; the hv.js layer
  keeps it in sync with the flag afterwards) and its height
  rides the 100dvh fallback until the layer publishes --hv-vh. The fixed
  +68px tail (kindling line at 85.2% + 68, text 17px lower)
  overflows any splash shorter than ~723pt — a collapsed-toolbar
  phone browser, a short desktop window. The cap is exactly 68px
  at 852, trims 1.4px at 793, and keeps the text whole at 640.
  The wordmark, artwork and internal spacings are untouched.

The game canvas and all other surfaces are untouched: at any
geometry where the layout height already equals the screen
(desktop, the 393×852 harness) --hv-vh is that same height and no
measured geometry moves. Flag off removes the classes and the
inline vars: build 238 behaviour returns exactly — the 100lvh
rule, the flat 68px shift, all of it.

THE LETTERBOX ITSELF is addressed at the install level. The game
declared no apple-touch-startup-image at all — the classic cause
of a letterboxed home-screen web app. Build 239 ships
startup-1179x2556.png (the approved portrait keyart, native size,
3,337,131 bytes, repo root so the overlay carries no folder) and
links it from index.html for Nick's exact device (393×852 @3x,
portrait). It is deliberately NOT in the service-worker precache:
iOS fetches a startup image directly at launch, outside the SW.
It takes effect when the app is re-added from Safari. Whether it
restores the full 852pt on his phone is a PHONE VERDICT — not
claimed here. If it does, every surface in this build follows
automatically, because all of them size to the reported layout
height. The stale splash.png in the precache (1170×2532, the
superseded ram-horn art) is a separate, already-flagged item and
is not touched by this build.

THE BOOT WORDMARK'S TOP LINE ("THE" reading ghost-faint in Nick's
Chrome shot) was investigated and is NOT a layout defect: no
overlay, fade or mask covers the boot logo (the mist bands begin
at 35% of the splash; the logo's only filter is its drop-shadow),
and in the source art the line is simply small type — its bright
pixels measure the same 231 mean as HOLLOW's, across 29% of the
band's width against HOLLOW's 86%. At the boot's 262px wordmark
(vs the title's 338px) its top sliver also sits inside the
status-bar strip (logo top = 6.1% of 793 = 48pt; the strip is
59pt), and a JPEG of a dark screen does the rest. In the harness
at full resolution the line reads solid. No code change; an art
pass on the wordmark is a separate decision for Nick.

Verification (harness, playwright Chromium; the phone's split
geometry emulated by serving a variant whose 238 rule reads
height:852px while the window — the layout viewport — is the
shorter height; full record in the build 239 FILELIST): title and
boot measured at 393×852 full height, at the 793 letterbox, at a
740 short-visible (Safari) geometry, and on desktop at 1440×900
and 1280×720. At full height the 239 title is rect-for-rect the
238 title (menu band, eye anchors, footer, face-band luminance
ratio 1.00 against the no-fade frame) and the boot is the 238
boot (shift exactly 68px). In the letterbox and short-visible
geometries the 238 tree (with the overshoot emulated) puts the
footer past the rendered edge; the 239 tree keeps the footer,
gear, painting box and boot text inside the layout height in
every geometry. Flag-offs re-proven: VIEWPORT_239 off restores
the 238 numbers including the overshoot; TITLE_SHADE_234,
TITLE_MENU_232 and TITLE_EYE_232 off-states unchanged. Zero page
errors in every run.

Package: hollow-veil-239-overlay.zip — 5 files vs the pushed
build 238 tree (commit 448f77's contents): hv.js, index.html,
sw.js, PATCHES.md modified; startup-1179x2556.png added at the
repo root. No folders — the iOS Files folder-paste trap cannot
recur. NOT pushed — Nick pushes via Working Copy on his word.

## Build 240 — boot recomposition + the stronger wordmark (HV2.BOOT_240)

From Nick's phone probe of build 239 (Dec 27, 2026) and the bench
audit that followed it (~/workspace/hollow-veil-240-audit/AUDIT.md,
Audit 2). Nick approved both halves: "Build 240 — boot fix plus
the stronger wordmark." The title band from the same probe is NOT
in this build: the audit's row math shows the painting reaching
the canvas bottom in every build since 232 — the band is the iOS
letterbox below the canvas, and its remaining lever is the
post-propagation re-add described in the audit, not page code.

JOB 1 — THE BOOT RECOMPOSITION. Three root causes, all measured
by the audit in the real boot condition (hv.js not yet loaded):

(a) The splash never received --hv-vh while it was showing.
Build 239's publisher lives in hv.js (tick239), which by
definition has not run while the splash is up — harness EXTRA at
both phone heights read hvVh: null. Every real 239 boot sized
#boot-splash to the 100dvh fallback (index.html, the hv239-boot
rule). In the app 100dvh happens to equal the visible height, so
the bottom fit; the variable the build was sold on never
arrived.

(b) No boot rule anywhere referenced the safe area.
.boot-a2-logo's top:6.1% is 48.4pt at the 793pt canvas; the logo
image's "THE" glyphs (rows 40–120 of 784) land at ~58pt — within
~1pt of the 59pt safe-area boundary, horizontally centred in
the Dynamic Island's span. Nick's "the word sits behind the
camera" is the measurement, not a metaphor.

(c) In iOS Chrome 100dvh resolves LARGER than the visible
viewport, so the same fallback pushed the composition's tail —
kindling line and "Lighting the lantern..." — behind the bottom
toolbar (his Chrome boot shot: a gold sliver of the text line
visible at the toolbar's top edge).

The fix, all inside the boot's own pre-hv.js world:

- The boot inline script now publishes --hv-vh/--hv-vw ITSELF,
  pre-paint, with the 239 layer's own measure (window.
  visualViewport, inner-size fallback), and keeps it fresh on
  resize / orientationchange / visualViewport-resize. hv.js's
  keeper publishes the same values once it loads; nothing
  downstream changes.
- A new CSS block gated on html.hv240-boot: the splash height
  and the --hv238-shift cap resolve against that pre-paint
  --hv-vh (same formulas as 239's rules — the 238 lantern
  lowering's intent, ~68px at 852, is preserved), and
  .boot-a2-logo's top becomes max(6.1%, calc(var(--sat) +
  14px)): 73pt on Nick's phone, "THE" glyph tops at ~83pt,
  clear of the status strip with ~24pt of margin; where there
  is no safe area (desktop) the 6.1% stands. The lantern
  group's anchors are percentages of the splash plus the shift
  cap, so they re-derive from the same visible height — the
  Chrome cut is cured by the same stroke: at a 740pt visible
  height the splash IS 740, and line + text sit inside it.
- The gate mirrors hv234/hv239: the boot inline script adds
  html.hv240-boot unless ?boot240=0 or window.__hvBoot240===
  false (which also withholds the publisher), and the small
  hv.js tail layer (HV2.BOOT_240, default on) strips the class
  if the flag is set false. Flag off = build 239 boot exactly,
  fallback and all.
- The approved A2 composition is untouched: same lantern
  painting, sin^2-windowed mist, kindling line with its
  breathing segment, "Lighting the lantern..." with three
  periods. The seam discipline is unchanged (the mist masks
  are height-relative and the splash's ground grade is
  unchanged; the handle-height seam is re-measured in
  verification below).

JOB 2 — THE WORDMARK, STRENGTHENED (art/title_logo.webp).
The audit measured the approved wordmark art as uniformly
translucent: alpha of the letter mass ~0.57 (lit-pixel alpha
141–149/255 in every band). HOLLOW VEIL survives on stroke
mass (46.1% of its band lit); "THE"'s thin strokes light only
9.1% of theirs. This is a PIXEL OPERATION on the existing art,
never a regeneration — the drawing is Nick-approved as drawn:

- Alpha channel scaled x1.75, clamped at 255; RGB untouched.
  The shipped file decodes with RGB bit-identical to the old
  file at every pixel (the re-encode is lossless WebP with
  exact=True — a first pass without it silently rewrote the
  RGB of fully transparent pixels and was redone). Alpha 0
  stays 0; the edges' relative falloff is the old falloff,
  scaled. Letter-core alpha goes from a ~170 mean to ~248 —
  effectively solid; the wordmark's drop-shadow on the boot
  splash deepens in proportion, as a solid sign's would.
- The logo ships through four channels and all four carry
  the new bytes: art/title_logo.webp itself (the boot splash's
  <img>), HV.ART_INLINE["title_logo"] in art-inline.js, the
  data-URI copy embedded in hv.js's own art map (the channel
  the title screen actually renders from — the first title
  harness run caught it still serving the old art, which is
  why this list is explicit), and HV2.ART_META.title_logo's
  byte count in hv.js. File size:
  462,680 -> 1,165,736 bytes — the growth is the lossless
  encode; re-quantizing the approved painting to save bytes
  was not an option. Git holds the old file.
- Both renderings verified after the change (harness shots in
  ~/workspace/hollow-veil-240-fix/shots/): the boot splash at
  phone geometry, and the title screen, where the wordmark
  sits over the painting's sky — it reads as the same carved
  sign, only solid; spelling untouched (it is the same pixels,
  brighter).

Verification (harness, playwright Chromium; boot runs with
hv.js ABORTED — the real first-paint condition; --sat stamped
59px / --sab 34px as in the 239/240-audit harnesses; full table
in the build 240 FILELIST):

- "THE" glyph tops, measured off the rendered frames: build
  239 at the 793pt canvas = 57.4pt — inside the 59pt status
  strip; build 240 = 82.0pt, clear of it by 23pt (at 852:
  61.0 -> 82.0pt). Logo top 48.4 -> 73pt at 793.
- --hv-vh is live during the splash: EXTRA reads "793px" /
  "852px" / "740px" with hv.js aborted (239 read null in every
  boot run), and the shift resolves against it.
- Kindling line + text inside the visible frame at all three
  heights: text bottom 97.99% (852), 98.77% (793), 99.14%
  (740) — identical to 239's window-height numbers, as the
  composition below the logo did not move. In the Chrome
  simulation (852 window, visualViewport faked to 740 — the
  condition from Nick's Chrome shot) 239's text bottom sits at
  112.82% of the visible frame (cut, reproduced); 240's splash
  takes the 740 and the text lands at 99.14% of visible. Cured.
- Seam at the mist band's top row (the handle-height seam's
  address): single-row step 0.03 at 793, 0.09 at 852 — identical
  to 239; no new line anywhere (max |step| within +/-12 rows
  of the band edge <= 0.49, soft gradient only).
- Wordmark, same ruler before/after (luminance >= 50 over the
  logo's "THE" band): boot — lit coverage 8.4% -> 9.8%,
  lit-mean 107 -> 138 (the audit's captures read 9.1% / 109 on
  their ruler); title — lit-mean 131 -> 185 at unchanged
  coverage (19.9% -> 19.8%) and an unchanged bounding box: the
  same drawing, burning solid. File side: letter-core alpha
  mean 170 -> 248; decoded RGB bit-identical to the old file.
- Flag-off (?boot240=0): no hv240-boot class, --hv-vh
  unpublished, logo top back to 48.4pt, shift back to the
  unresolved 100dvh form — build 239 boot exactly. HV2.
  BOOT_240 pre-seeded false: the hv.js layer strips the class
  at runtime. Title/bootflow on the full tree: footer reads
  "Build 240". Zero page errors in every run. Precache audit:
  636 entries (37 install + 599 art-warming, same count as
  239), 0 missing.

Package: hollow-veil-240-overlay.zip — 6 files vs the pushed
build 239 tree (commit e55c31's contents): hv.js, index.html,
sw.js, PATCHES.md, art-inline.js and art/title_logo.webp
modified. No folders. NOT pushed — Nick pushes via Working
Copy on his word.

## Build 240 — revision (pre-push, Dec 28, 2026)

Three changes on Nick's word after the 239 phone probe and the
audit (~/workspace/hollow-veil-240-audit/AUDIT.md). The boot
recomposition and wordmark work above stand untouched.

1. THE STARTUP IMAGE IS REMOVED (Nick's decision). Build 239's
   <link rel="apple-touch-startup-image"> is out of index.html.
   It displayed full-screen at launch — a bare wordless keyart
   page flashing before the lantern — and bought nothing: after
   the decisive retest (Safari-confirmed Build 239, delete +
   re-add post-propagation) the letterbox stood unchanged, so
   the lever is spent. startup-1179x2556.png stays in the repo
   dormant and unreferenced (it was never in the precache); no
   deletion step is added to the upload. Launches return to
   boot-first, as before 239.

2. THE TITLE MELT (HV2.TITLE_MELT_240, default on). One hv.js
   layer keeping a .hv240-melt class on the title screen (same
   hook points as 233/234) + companion CSS re-grading the SAME
   .title-ink-fade element under .hv234-shade.hv240-melt.
   Final geometry: the gradient is 234's grade verbatim through
   75% of the fade box (96% of screen height), then eases in —
   0.111 @75%, 0.181 @82%, 0.351 @88%, 0.572 @93%, 0.799 @97%,
   0.930 @99%, 1.0 @100% — to alpha 1.0 of #0B0C0A at the
   canvas's last row, through the dark ground below the beard.
   Verification (harness 393x793 and 393x852, iPhone insets
   stamped, seeded save, zero page errors in every run):
   - Face bands (x 20-55%, 2% bands, 74-90% of screen height,
     melt on vs melt off): worst |ratio - 1| = 0.0009 at 793;
     at 852 the eight ratios span 0.9997-1.0012 with max pixel
     diff 1.2 — the melt's alpha is 0 across every band by
     construction; the residue is load-to-load noise. The 234
     standard holds.
   - Bottom rows at 793, full width, melt ON: per-row std
     decays 2.46 -> 0.50 across the last 14 rows and the last
     row reads RGB (10.50,11.50,9.50) against the strip's
     (11,12,10) — a 0.63-luminance step into the strip, no
     edge. Melt OFF (the unrevised 240 title): last row
     (8.43,9.17,12.33), std 3.14 — texture alive and blue-cast
     at the cut, 2.3 luminance below the strip.
   - At ~50% brightness (pixel values halved) the melt-on
     frame's last row reads (5.00,5.50,4.50) against the halved
     strip (5.5,6,5), std 0.35 — the seam stays hidden at the
     brightness where Nick first saw the shade problem.
   - Footer/gear are NOT dimmed: on the footer text + gear
     strokes (off-shot pixels with luminance > 60 in the
     bottom-right zone), on/off mean ratio 1.0016, max diff
     1.8. The melt treats the painting only.
   - Flag off (HV2.TITLE_MELT_240 pre-seeded false): the class
     never lands and the title is the unrevised build 240
     title exactly (verified in the same runs).

3. THE BOOT GROUND FEATHER. Nick, live 239: the boot "also has
   the same gap at the bottom — it never did before." Same
   strip, second screen: the A2 ground is ink-green and ended
   on a straight edge against #0B0C0A where the pre-A2 boot was
   black at the bottom. One extra layer at the head of the
   splash's background stack (gated html.hv234-boot.hv240-boot
   in index.html) washes #0B0C0A from alpha 0 at 90% of the
   splash to 1.0 at the last row; the rest of the stack is the
   shipped ground verbatim. Background layers paint below every
   splash child — the lantern group, kindling line and text do
   not move (boot geometry at 793 is rect-identical to the
   unrevised 240: logo top 73pt, text bottom 98.77%).
   Verification (real first-paint condition, hv.js aborted):
   ground corners (x 2-12% and 88-98%, clear of the lantern
   pool), last 24 rows at 793 — build 239's boot ends at RGB
   (3.98,6.78,5.61), luminance 5.81, a green-cast cliff 5.8
   below the strip's 11.6; the revised boot converges row by
   row to (10.96,11.78,9.62), luminance 11.29, max single-row
   step 0.49 — no edge. The centre columns end ~1.2 luminance
   above the strip: that is the lantern pool's own soft glow
   (an element of the approved composition), not an edge.
   ?boot240=0 returns build 239's boot exactly (logo 48.4pt,
   --hv-vh unpublished, step present), as before.

4. THE BOOT WORDMARK, SHOWN (Nick: "the [word] is still
   blurred at the top — that needs fixed this time too").
   - No blur exists in the logo's stack in the shipped files:
     .boot-a2-logo's only filter is drop-shadow(0 8px 22px
     rgba(0,0,0,0.55)); no rule on #boot-splash, #app, body or
     html applies any filter; there is no backdrop-filter
     anywhere in index.html or hv.js. The blur() calls inside
     the splash belong to the lantern's glow, pool, flame and
     mist children (z-index 0, at the lantern's address, below
     the logo's z-index 2) — none touches the logo. hv.js's
     two blur() uses are a canvas art operation and the battle
     backdrop, and hv.js has not loaded while the splash is up
     in any case. The softness was the art's ~57% alpha plus
     the wordmark's seat inside the status strip; 240 fixed
     both (alpha x1.75; logo top 73pt, glyph tops ~82pt).
   - The crop Nick judges (shots-rev/boot-wordmark-crop-793.png)
     is taken from the final packaged files at 393x793 with
     hv.js aborted. "THE"-band numbers on one ruler (logo-
     relative y 4-20%, x 30-70%, luminance >= 50): build 239
     coverage 22.6%, lit-mean 127; revised 240 coverage 25.1%,
     lit-mean 168 — identical to the unrevised 240 on the same
     ruler (the revision did not touch the art), and the crop
     shows the letters carved and solid, clear of the top.

Identity after revision: hv.js sha1 967a78abc8 (was
e564468371), cache hv-final4-240 unchanged; precache audit
clean (0 missing); footer reads "Build 240"; zero page errors
in every verification run. Package rebuilt from this tree —
see ~/workspace/hollow-veil-240-fix/FILELIST.md.

## Build 241 — the old fade back, the face lifted only (HV2.TITLE_FADE_241) + the boot's foot, flat (HV2.BOOT_FOOT_241)

Branch `gandalf-241-fade` on top of build 240 (d9acd51). Nick's
order, Dec 28, 2026: "Build it: old fade back, face lifted only."
His forensic verdict on live 240: the title "had been full screen
the entire time until we tried to bring the Howler's face out of
the dark." The audit (Audit 3) had the mechanism: the 59pt strip
below the 793pt canvas is iOS's in every build, but the pre-234
fade dissolved the painting's bottom edge into it, so no seam
ever read; build 234's shade fix re-graded the WHOLE fade to lift
the face, and the dissolve went with it. Four attempts since —
238's sizing, 239's viewport + startup image, the re-add test,
240's melt — all failed on his phone: the melt measured blended
on the bench, but a colour match cannot fake texture. This build
is the one combination never tried.

### Job 1 — the title (HV2.TITLE_FADE_241, default on)

The companion CSS in index.html restores the 233-era fade grade
VERBATIM as the bottom grade — extracted from be13f3e, where the
.hv233-shade rule governed the portrait title (26% tall; stops
0 -> 0.08@40% -> 0.38@72% -> 0.88@100%; both repeating grain
overlays as shipped) — and keeps the face at the 234 standard
with a soft clear zone in the fade itself: an elliptical mask on
the fade element (ellipse 40% x 66% at 37.5%, 16% of the fade
box; mask-alpha 0 out to 78% of the ray, ramping 78->100%, fully
opaque from box y ~82% — screen ~95.5% — down at every x). The
face (x 20-55%, box y 0-62%: eyes at box ~12%, muzzle/beard
~19-50%) sits inside the clear zone; below the beard and across
the bottom rows the exact grade that hid the seam for two months
holds. The rule supersedes the melt when the flag is on (same
specificity, later in source); HV2.TITLE_MELT_240 is untouched
beneath it. Flag OFF removes the class and build 240 returns
exactly. Portrait only; painting, layout and wordmark untouched.
The hv.js layer mirrors the melt layer (layoutTitleArt /
TitleEye.apply wrappers, 1s keeper, resize).

### Job 2 — the boot's foot (HV2.BOOT_FOOT_241, default on)

The loading screen showed the same strip: the A2 boot's
ink-green ground ends in texture against flat black, where the
pre-A2 boot was black at the foot and never showed a seam.
240's feather reached the strip's colour only AT the last row;
on Nick's phone the bottom still read as a gap ("good at the top
now, not at the bottom"). The boot inline script now also adds
html.hv241-boot pre-paint (?boot241=0 or
window.__hvBoot241===false withholds it), and the CSS re-grades
the head layer of the splash's background stack to FULLY OPAQUE
#0B0C0A from 89% of the splash down (0 until 83%, 0.50@86.5%,
1@89%, 1@100%) — flat meeting flat for the bottom ~11%. The rest
of the stack is verbatim; background layers paint below every
splash child, so lantern, cord, glow pool, kindling line and
text do not move and are not dimmed; the pool's glow spills over
the flat foot and fades into it on its own gradient. The hv.js
layer is the runtime half of the flag (mirrors BOOT_240): flag
false strips the class and 240's feather returns exactly.

### Verification (harness 393x793, iPhone insets stamped, seeded save; zero page errors in every run)

- FACE STANDARD (x 20-55%, 2% bands, 74-90% of screen height,
  241-on vs the shipped 240 title): every band ratio within
  0.9991-1.0004; worst |ratio - 1| = 0.0009 — identical to the
  melt's own figure in 240. Max pixel diff 1.2. The 234 face is
  pixel-for-pixel the shipped 240 face; no halo (the grade the
  mask feathers into is itself ~0 until deep in the box).
- BOTTOM STANDARD (per-row texture, std over the left 80%):
  texture (std > 2) last reads at 96.09% of canvas height and
  the last 30 rows are flat (std 0.71 at the last row) — the
  233-era captures in the audit dissolved at ~95.5% with std
  ~1.2-1.6 in the flat zone. Last row RGB (10.25, 11.21, 9.97)
  against the strip's (11, 12, 10): the 0.88-alpha grade sits
  ~0.8 under the strip colour at the last row, exactly as the
  233 original did (its grade also topped out at 0.88). Edge
  measure: the raw max single-row luminance step in the bottom
  40 rows is 2.77, and it is the restored grain overlay's own
  3pt period (row means sawtooth ~10.8 / ~12.9 with a 3-row
  cycle — the grain shipped in the 233 grade verbatim); with
  the grain's period averaged out, the max step is 0.12 — the
  smoothest of the three grades (melt 0.23, 234 sliver 0.22).
  There is no edge; there is grain, as there was for two
  months. Control rows: the 234 sliver (240 melt-off) reads
  texture to 99.87% of the canvas with last-row std 2.97.
- BOOT FOOT (ground corners, x 2-12% / 88-98%): last row
  (11.00, 11.78, 9.60), distance 0.62 to the strip colour, std
  0.31 — flat. Max single-row step over the bottom 15% is 1.09
  (240's feather: 1.70). The background layer itself is opaque
  #0B0C0A from 89% down; the residual brightness above the
  strip colour in the 89-96% rows is the lantern glow's spill
  (a child element of the approved composition, the same glow
  240 accepted at centre), over a ground that is now the
  strip's exact colour. Composition rect-identical to 240
  (BOOTGEO: logo top 73pt, text bottom 98.77%, cord/lamp/mist/
  line all equal, on and off).
- FLAG OFF = 240 EXACTLY. Boot with ?boot241=0 is
  PIXEL-IDENTICAL to the shipped 240 boot (mean |diff| 0.000,
  max 0.0). Title with HV2.TITLE_FADE_241=false pre-seeded: the
  hv241-fade class never lands; in the fade-governed zone
  (y 90-100%, x 58-80%) the frame matches the shipped 240 title
  with mean |diff| 0.057 and zero sampled pixels over 2. The
  full-frame residual (mean 0.210, 1.58% of samples over 2) is
  capture-to-capture animation phase — the archived 240 tree's
  own melt-on/melt-off pair differs by MORE on the same ruler
  (0.156 mean, 2.41% over 2) — plus the footer digit (241 vs
  240, the identity bump itself).
- Identity: build string 241, hv.js sha1 2d2d645e6c, cache
  hv-final4-241; precache audit clean (0 missing across all
  644 file references, every ?v= hash verified); footer reads
  "Build 241". Startup image stays removed; the strengthened
  wordmark is untouched in all its channels.

### Not claimed

- The letterbox itself is still not cured — no build can paint
  below the canvas. What is restored is the exact arrangement
  that made it invisible for two months (the 233 grade) with
  the one improvement Nick asked for kept (the face at the 234
  standard, measured). 240's lesson stands: his phone outranks
  every number here. If the seam still reads on device, the
  next evidence is his screenshot, not another bench theory.
- iOS geometry is harness-reproduced (insets stamped,
  visualViewport honest at 793), not device-run.

## Build 242 — both screens sized to the visible window (Dec 28, 2026)

The forensic finding, code-checked after build 241's restored
fade changed nothing on Nick's phone: build 233 (be13f3e)
contains ZERO occurrences of `100lvh` in index.html and hv.js.
The title screen there carried no height declaration at all —
`.title-screen` is `position:absolute;inset:0` and took the
layout viewport's height (793pt on his phone) from the
stretch; the boot splash was sized the same way. Build 238's
JOB 2 gave the portrait title `height:100lvh` — the LARGE
viewport height, the full 852pt screen — and builds 239/240
swapped the value for `var(--hv-vh,100dvh)` without changing
the outcome on device: the title box kept resolving taller
than the 793pt window it is shown in, so the painting's
bottom rows and the fade's finishing rows hang below the
visible edge and are clipped. 240's melt and 241's restored
233 grade both measured blended in the desktop harness —
where lvh equals the window height and the split does not
exist — and both were perfecting a region that is not
visible on his phone.

- **JOB 1 — TITLE (`HV2.TITLE_SIZE_242`, default ON).** A new
  hv.js layer keeps `.hv242-size` on the title screen; the
  companion rule in index.html (the 238/239 rules' exact
  selector shape, later in source, so it wins while the class
  is present) sets `height:auto` — the 233 geometry restored:
  the inset:0 stretch, sized by the layout viewport itself.
  No lvh/dvh unit and no script-measured variable governs the
  title's height while the flag is on, and the
  bottom-anchored fade (26% of the box) completes its grade
  inside the visible area again. Everything 241 kept is
  untouched: the restored grade with its face mask (face
  bands vs shipped 241: worst |ratio−1| 0.0011), the
  strengthened wordmark, the footer, the startup image still
  absent. Flag off removes the class and 241 returns exactly.
- **JOB 2 — BOOT (`HV2.BOOT_SIZE_242`, default ON).** The
  audit found the splash's only height rules were the
  239/240 `var(--hv-vh,100dvh)` pair — the same disease
  shape. The boot inline script adds `html.hv242-boot`
  pre-paint (`?boot242=0` or `window.__hvBoot242===false`
  withholds it; the hv.js layer strips it if the flag is
  false), and the CSS sets the splash's `height:auto` under
  it — the inset:0 stretch again. The 240 composition is not
  restated: `--hv238-shift` still computes from `--hv-vh`
  (published pre-paint by the 240 inline publisher in every
  real boot), and the harness proof is that no rect drifted:
  logo top 73pt, "Lighting the lantern..." bottom 98.77% of
  the splash, pixel diff vs the shipped 241 boot inside the
  breathing animation's own envelope (mean |Δ| 0.133).
- **Verification, with the split modelled explicitly** (the
  desktop harness cannot split lvh from layout height
  natively): BEFORE — the 241 code with the window at 852 and
  the visible cut at 793: the title box computed 852px, the
  fade sat 73.4% through its run at the cut (alpha ~0.40 of
  its 0.88 full grade), texture std 3.64 — alive — at the
  last visible row, and the footer (pt 828–844) lay entirely
  below the cut. AFTER — 242 at 793: title and splash
  computed heights both 793px == the visible viewport; the
  fade box ends at 793 with its grade complete (texture last
  reads at 96.09% of the canvas, flat for the last 30 rows,
  last row (10.25, 11.22, 9.97) — 241's verified bottom,
  reproduced); footer bottom 8px above the edge. Zero page
  errors in every run; flag-off frames sit inside the same
  animation-phase envelope 241 documented for its own
  on/off pair. The modelled split is a model — Nick's phone
  remains the only true test.
- Identity: build string 242, hv.js sha1 `5a22fee16a` filled
  into index.html + sw.js, cache `hv-final4-242`, precache
  audit clean (0 missing across the sw.js refs).
## Build 244 — the boot's method, finished on the title (Dec 28, 2026)

Nick's order, after 243's phone probe split the two screens — the load
screen fixed ("I don't see a box"), the title still banded ("totally
visible... almost looks green black at the bottom"): "How did you fix
the load screen? Use the same method." The boot's method was: the
ground itself is flat page-black #0B0C0A, full stop, so there is no
edge left for the eye to find. 243 had matched the benchmark's MEAN
darkness in the painting's last rows but left them dark TEXTURE —
texture ending is what the eye catches. So:

1. THE PAINTING FINISHES FLAT, in the file. From the shipped 243
   painting, a second deterministic pass (no generative edit): above
   row 2172 the file is pixel-identical to 243 (face untouched, max
   diff 0); across the existing ramp (rows 2172-2300) each pixel
   blends toward #0B0C0A on an amplitude-weighted smoothstep
   (residual = (painting - flat) x (1-t)^1.6), so the texture dies
   ahead of the colour: per-row std 31.7 -> 10.4 -> 1.5 -> 0 across
   rows 2236/2260/2280, indistinguishable from flat from ~2280, and
   from row 2300 (90.0%) to the last row every pixel is exactly
   (11, 12, 10) — per-row std 0, row-mean exact. Lossless WebP,
   1,569,260 B (sha1 af172bf6...), shipped byte-identical through
   every channel 243 used: the art/ file, the hv.js EMBED_ART data
   URI, the art-inline.js ART_INLINE data URI; ART_META bytes
   updated. Browser canvas readback of the shipped img confirms
   rows 2290/2350/2550 decode to exactly (11, 12, 10).

2. THE INK VIGNETTE STOPS TINTING THE FLAT. Running the composed
   frame down layer by layer found a second painter the file work
   could not reach: HV2.TitleInk (a 232-era layer) lays canvas
   vignette ellipses of INK [4,4,9] — a deep navy — at alpha up to
   ~0.95 over the painting's bottom corners and ~0.74 at bottom
   centre. With the painting flat, the composed bottom still read
   (4.6, 4.6, 8.7) through the stack — the "green black" itself.
   The fix keeps the ink's colour and shape and takes its brush
   away at the foot: after the vignette ellipses are drawn, a
   destination-out gradient erases the vignette canvas on a
   smoothstep from painting row 2172 (where the painting's own
   grade begins) to row 2300 (where it is flat), so over the flat
   zone the ink paints nothing at all. Above the grade the vignette
   is byte-for-byte the 243 layer — the face bands measure
   unchanged — and the amber glows and soft-light noise canvases
   are untouched. (Changing INK's colour instead was tried in
   verification and rejected: it brightened the lower face bands
   up to 1.23x against 243.) This is the one change in 244 beyond
   the painting file, and it is the boot method applied to the
   layer that broke it: the boot has no ink canvas, which is why
   the boot could go flat and the title could not. The 241 fade
   (Nick's restored 233 grade, grain and all) is NOT touched;
   FEET_Y and layoutTitleArt are NOT touched.

3. THE ANCHOR, RUN DOWN (no change). Through the real layout path
   the portrait img displays 393x852pt with translateY +27.98pt at
   BOTH window heights, so the 793 cut shows painting rows up to
   2295 in both the native and the cropped compositions — the flat
   zone (2300+) sits ~2pt past the visible edge and the last visible
   rows are the blend's tail (t >= 0.98, texture amplitude < 0.5%),
   which is where the composition needed them. FEET_Y stays 2400.

Identity: HV_BUILD_162 "244"; hv.js sha1 b4c09fcf44 filled into
index.html (1x) + sw.js (2x); cache hv-final4-244; precache audit
clean (635 refs, 0 missing, every ?v= hash verified).

## Build 243 — the benchmark's darkness, baked in (Dec 28, 2026)

The forensic diff (~/workspace/hollow-veil-benchmark-diff/DIFF.md)
closed the gap saga's geometry question: the title's layout math
never changed — the painting displays at exactly 852pt tall in
the Grok benchmark and in build 242 alike, clipped 59pt by a
793pt window in both. What changed is the painting's content at
the cut: the benchmark's rows there measure luminance 6.4, the
page black's own family, so a clip, a fade, or a letterbox were
invisible by construction; build 220's beast close-up put lit
fur and fog at the frame's bottom (cut-zone luminance 49.5) and
every edge showed. The boot is the same story: the benchmark
was a lamp on flat #0B0C0A; the A2 ground (234) is an ink-green
gradient that reaches black only at 89–100% of the splash, with
the lamp's glow and the low mist spilling into the same rows.
Builds 238–242 all worked in the layout layer — the layer whose
on-device behaviour is in dispute. Build 243 works in the file
and in the ground, which render the same in any window. Nick
approved the graded painting as a sample first
(~/workspace/hollow-veil-243-sample/REPORT.md).

- **JOB 1 — THE GRADED PAINTING, shipped byte-identical.**
  `art/title_keyart_portrait.webp` is now the approved sample
  file itself (1179×2556, lossless, 1,839,704 B, sha1
  `8aa782e7…`): a deterministic per-row luminance grade of the
  shipped close-up — face bit-identical above row 2172 (max
  channel diff 0), ramp 2172–2300, full grade below, cut-zone
  (90–96%) luminance 6.68 against the benchmark's 6.69 and the
  old painting's 52.73. The exact sample bytes were carried
  through every channel the title reads the portrait keyart
  from: the `art/` file, the EMBED_ART data URI inside hv.js
  (with `HV2.ART_META` bytes updated to 1839704), and the
  ART_INLINE data URI inside art-inline.js; the sw.js precache
  lists the art by path (unversioned) and picks the new bytes
  up under the new cache name. No flag: the painting is the
  painting. The title logo/wordmark is a separate asset,
  untouched. The LANDSCAPE keyart (`art/title_keyart.webp`) is
  a separate file and is NOT graded — it is not the
  phone-portrait case; flagged here so the exclusion is on
  record.
- **JOB 2 — BOOT GROUND FLAT (`HV2.BOOT_FLAT_243`, default
  ON).** Under `html.hv243-boot` (boot inline script;
  `?boot243=0` or `window.__hvBoot243===false` withholds it;
  `HV2.BOOT_FLAT_243=false` strips it via the hv.js layer) the
  splash background is flat `#0B0C0A`, full stop — the whole
  A2 gradient stack replaced, not re-graded. The lamp glow is
  confined to the lamp (180% × 58%, centred at 56% of the
  lamp: its visible falloff ends above the bottom quarter
  under both window heights), the light pool is tucked to the
  lantern's base (in place it lit the ground at 84–95% of the
  frame), and the low mist band is lifted to hug the lantern
  (falloff ends above the bottom quarter). The composition is
  not restated: logo top 73pt, cord, lantern anchors, the
  kindling line and "Lighting the lantern..." (bottom 98.77%)
  measure rect-identical to build 242, and the lamp art is
  unchanged. Flag off returns build 242's boot exactly
  (pixel diff vs the 242 baseline inside its own
  animation-phase envelope: mean |Δ| 0.072).
- **Verification** (zero page errors in every run; the split
  modelled as before — 852 render, visible cut at 793):
  channels decoded back out of the packaged tree byte-compare
  identical to the approved sample (all three data channels);
  cut-zone luminance re-measured from the shipped art file:
  6.68. Title cut test from the built files: last visible row
  luminance 11.65, a 0.18 step from page black, the frame
  row-for-row the sample's approved after-frame (≤0.02 — the
  old painting under the same measure: step 4.75, texture
  alive at the edge). Face bands vs the sample frame: worst
  |ratio−1| 0.0005. Boot ground, bottom 15% of the visible
  frame: outer columns max channel deviation from #0B0C0A =
  0.07 at 793 and 0.59 under the split, per-row std ≤ 0.61
  (build 242: 12.48–13.31, std 5.41–6.60). Footer "Build 243"
  home, 8px above the edge. The modelled split is a model —
  Nick's phone remains the only true test.
- Identity: build string 243, hv.js sha1 `49aeacc3cc` filled
  into index.html + sw.js, cache `hv-final4-243`, precache
  audit clean (635 refs, 0 missing, all `?v=` hashes match
  disk).

## Build 245 — the new title cover (HV2.COVER_245) (Dec 28, 2026)

Nick's own road out of the gap saga: stop repairing the close-up and
regenerate the cover as a scene, composed right at birth. He approved
the composite ("YES", Dec 28, 2026) — the benchmark's composition
(Traveler with lantern on the path, the Howler on the rock against
the moon, cabin below right, dark scene content running to the LAST
row), his real wordmark file over it, the beast in front of the
letters, and the L of VEIL split: stem behind him, foot in front of
his leg. This build wires exactly that composite into the game.
Nothing is baked into any image; the wordmark file is untouched.

- **The painting** (all channels, unconditional like 243/244): the
  approved scene painting ships as `art/title_keyart_portrait.webp`
  (1179×2556, 825,948 bytes, sha1 `befe77ad42`) and byte-identical
  through the EMBED_ART_178 data URI in hv.js and ART_INLINE in
  art-inline.js (both decoded back and byte-compared to the file);
  ART_META bytes updated to 825948. Landscape keyart unchanged.
- **The beast cut-out** (new art `title_beast_cutout`, 1179×2556,
  143,962 bytes, sha1 `c66a92d537`): the Howler and his rock, cut
  from the same painting deterministically (hand polygon ∩
  luminance<78, erode 1, largest connected component ONLY — the
  fringe islands are dropped; they were the "black smudges" on the
  L — holes filled, feather 1.2px). Shipped through every channel:
  art file, an embed in the 245 layer, ART_INLINE, sw.js precache,
  index.html preload. The layer draws it registered 1:1 over the
  painting's displayed rect, ABOVE the wordmark, so the letters sit
  behind him where he crosses them (the W).
- **The L foot** (new art `title_l_foot`, 339×63, 24,308 bytes,
  sha1 `9b4b7473e2`): the L's bottom bar at full length, cropped
  from the REAL logo file (native rect x 631–970, y 639–702 of
  1066×784) with its alpha remapped `clip((a−50)/110, 0, 1)` — the
  logo's smoke/halo removed, worn pixels made solid; the mock's
  exact treatment. The layer draws it above the beast at the
  sub-rect it was cropped from, positioned from the placed logo's
  own rect by fractions (x .59193–.90994, y .81505–.89541 of the
  logo file), so it tracks the wordmark at any viewport.
- **Anchors**: the close-up's layout clamps (FEET_Y 2400 / SKY_TOP
  1150) resolve to a +27.98pt wrap shift; the layer sets the
  portrait wrap to translateY(0) — top-anchored, the approved
  mock's own registration. Measured at the game's real logo
  placement (top 109pt, 310.45×228.31pt at 393 wide), the L foot
  lands at painting rows 885–940 (mock: 885–938); at +27.98 it
  would ride ~80 rows high, across his chest instead of his leg.
  The 232 menu placement (directly under the wordmark) is kept;
  its horn-clearance shift (HORN_Y 1420, the close-up's horns) is
  superseded by the fixed anchor — this layer runs last in the
  layout chain. Menu, settings gear and footer are unmoved.
- **Close-up layers retired under the flag** (built for the beast
  close-up; they fight a scene painting): TitleInk's navy vignette
  and amber glows (apply() wrapped to a no-op that strips any
  .title-ink canvases — harness counts 0), the `.title-ink-fade`
  element (CSS display:none — this painting needs no fade; its
  bottom is picture to the last row), and the DOM eye glows (the
  pulsing midpoint dot and the 232 pair; their anchors are the
  close-up's eyes at painting rows ~1876, dark ground here — the
  scene Howler carries his own painted red eyes at scene scale).
  The fx fog and the lantern glow stay: the lantern anchor
  (56.3%, 41.1%) sits on the Traveler's lantern in this painting.
- **The boot is not touched** (no boot code, CSS or assets in this
  diff). Harness boot frame vs build 244's: full-frame mean |Δ|
  0.022, the only pixels differing >8 are 8 px of the lantern
  flame's own flicker; bottom 15% mean |Δ| 0.006, max 1; last row
  exactly (11, 12, 10) in both.
- **Verification** (zero page errors in every run): title at 793 —
  wrap transform translateY(0), painting rows 0–2379 visible with
  scene content to the last visible row; beast rect identical to
  the painting rect; L-foot rect (225.03, 295.08, 98.72×18.34)pt;
  footer "Build 245" home. Title at 852 — the painting fills the
  frame to its own last row (2556), textured ground at the bottom
  (per-row std ~7, picture, not a slab); the 852-cropped-at-793 cut
  test shows scene content continuing past the cut. Zoom audit of
  the composed frame: every letter of THE HOLLOW VEIL solid and
  unbroken (the real logo file, never regenerated), the beast in
  front of the W, the L's stem behind his chest and its foot in
  front of his front leg at full length, clean — matching the
  approved mock. Flag OFF (HV2.COVER_245=false): build 244's title
  behaviour returns exactly (transform +27.98, TitleInk's 4
  canvases back, the 241 fade back, no cover layers) over the new
  painting.
- Identity: build string 245, hv.js sha1 `fa71ba7894` filled into
  index.html (1×) + sw.js (2×), cache `hv-final4-245`, precache
  audit clean (637 unique refs, 0 missing, all `?v=` hashes match
  disk). Changed vs 244: hv.js, art-inline.js, index.html, sw.js,
  PATCHES.md, art/title_keyart_portrait.webp (replaced),
  art/title_beast_cutout.webp (new), art/title_l_foot.webp (new).
  The bench is a model — Nick's phone judges the shipped build.

### Amendment (Dec 28, 2026) — menu placement fix, same build 245

- **Nick's phone screenshot of shipped 245** showed the menu across
  the Traveller: Continue at ~43% of the frame, its sub-line
  "Yarrow Crossing, Morning" at ~46%, New Game at ~52% (at her
  hood), Saves at ~59% (across her shoulders). The whole block now
  sits **below her feet** in the dark path band; she is fully
  visible, nothing over her figure.
- **Inside the 245 layer only** (`HV2.COVER_245`, portrait): the
  menu's top is computed from the measured painting rect at her
  boot soles (painting row **1795**, measured on the shipped
  painting) **+ 12pt**, every time the layer places. The block is
  tightened by cover-scoped CSS in index.html (`.title-btns` gap 0,
  `.title-item` min-height 34px with vertical padding 0, the main
  line at 1.08, the sub-line at 11px/1.15 with no top margin;
  NG+'s `has-long-menu` tightens to 31px). The composition rises
  **20pt** to make the room: the wrap goes to translateY(−20px)
  and the wordmark is translated by the same −20px, so painting,
  beast (placed from the fx rect), logo and L foot (placed from
  the logo rect) keep the approved cover's pixel registration
  exactly — verified: the L foot still lands at painting rows
  **885.2–940.3**, the beast rect still equals the painting rect.
  The shift is handed back (dataset-guarded) when the flag is off
  or the art is not portrait. Landscape and the shared 232 menu
  logic are untouched.
- **Measured at 793** (zero page errors): menu block **590.33 →
  692.33pt** (74.4% → 87.3% of frame; rows of 34pt: Continue
  590.33, New Game 624.33, Saves 658.33). Her soles land at
  578.33pt — the menu's top edge is **12pt below her feet**, clear
  space, no overlap. Settings gear (707–755pt): block clears it by
  **14.7pt**. Footer "Build 245" (top 769.41): clears by **77pt**.
  NG+ four-row variant (simulated: Continue / New Game /
  New Game+ / Saves at 31px rows): block 590.33 → 716.48pt —
  footer clear by 52.9pt; its box crosses the settings button's
  transparent top padding by 9.5pt in the right-edge sliver only
  (the gear's icon starts at 717pt, below the block's bottom, and
  every menu label is centred, clear of the corner). The endings
  gear (`.title-endings`) is not present on the harness save; it
  bottom-anchors in the same corner when present and is not moved.
- **Flag OFF = 244, re-verified**: the flag-off layout run is
  field-for-field identical to the pre-amendment flag-off run
  (wrap +27.98, menu 347.31–491.31, wordmark 109–337.31, TitleInk
  and fade back). **Boot re-verified** vs build 244's baseline:
  full-frame mean |Δ| 0.013, 3 px >8 (the lantern flame's own
  flicker phase), last row exactly (11, 12, 10) in both. **852
  cut test**: the 852 frame cropped at 793 still ends in textured
  scene (bottom rows std 19.6) — no edge. Note the 20pt rise
  leaves the painting's bottom edge at 832pt in a full-height
  852 window (below the 793 the game is played at; the cut test
  is unaffected).
- **Locked assets byte-identical**: the painting
  (`befe77ad42…`), the beast cut-out (`c66a92d537…`), the L foot
  (`9b4b7473e2…`), the wordmark and art-inline.js are untouched;
  the amendment changes only hv.js (245 layer code + header),
  index.html (cover-scoped menu CSS + the hv.js hash ref) and
  sw.js (the hv.js hash refs). New hv.js sha1 `61e68593a4` filled
  into index.html (1×) + sw.js (2×); cache stays `hv-final4-245`,
  build string stays 245. The bench is a model — Nick's phone
  judges the shipped build.

## Build 246 — the painting grows downward, and Sample A goes wide (HV2.COVER_246) (Dec 28, 2026)

Nick's phone probe of live 245: the cover itself perfect — wordmark,
beast, L, menu below the Traveller, footer home — but the painting's
bottom edge showed as a flat black strip under it in the 852pt frame:
the menu amendment's 20pt rise set the width-sized painting's bottom
at 832pt, and below that edge the frame is backdrop. The saga's
settled method (243's boot cure) applies: don't fight the window,
bake it into the asset.

- **The portrait painting is extended in the file** (all channels,
  unconditional like 243–245): `art/title_keyart_portrait.webp` is
  now 1179×2860 (3,345,582 bytes, sha1 `6a7518123c`). Rows 0–2555
  are the approved painting, **bit-identical** — the extension is
  encoded lossless because a lossy re-encode shifted the approved
  rows by up to 14 levels (measured) and was rejected. Rows
  2556–2859 are a deterministic continuation (no generative tools):
  a vertical mirror of rows 2252–2555, graded per-row toward page
  black (11,12,10) — texture alive at the top of the extension,
  luminance falling smoothly (row means: 20.33 @2560, 15.40 @2650,
  11.91 @2750) to exactly (11,12,10) by row ~2780, the final ~80
  rows flat with texture amplitude at zero. Byte-identical through
  the art file, the EMBED_ART_178 data URI and ART_INLINE (decoded
  and byte-compared); ART_META now {w:1179, h:2860, bytes:3345582}.
  The wordmark, the beast cut-out and the L foot are byte-identical
  to 245 (sha1s re-verified).
- **Re-anchoring (HV2.COVER_246 layer, appended to hv.js)**: the
  taller file changes every height the layout derives from it —
  the base layout sizes `.title-fx` off the img's natural height
  (852 → 953pt) and the 245 layer copies that height to the beast
  and reads the menu's anchor off it. Every cover anchor was
  calibrated in the painting's own units (rows of 2556 at the
  painting's displayed width), so the layer re-anchors to the
  width: fx height and beast height become `fr.width × 2556/1179`
  (852pt at 393 wide — the approved painting's displayed height),
  the menu's top is recomputed as `fr.top + (1795/1179) × fr.width
  + 12` (her soles, row 1795, plus the amendment's 12pt — build
  245's exact numbers), and the portrait art's top fade is pinned
  in px to its 245 length (the base rule's 14% would stretch over
  the taller element). The L foot (placed from the logo rect), the
  wordmark (CSS top), the footer and the gear (screen-anchored)
  never read the painting's height and are untouched. The
  corrections run whenever the portrait cover is up, in both
  switch positions of the flag: they are what "off = 245" means
  over a taller asset — with `HV2.COVER_246 = false` the composed
  portrait title is build 245 field-for-field (harness-verified).
  The menu correction defers to the 245 layer's hand-back when
  `HV2.COVER_245` is false, as in 245.
- **The landscape keyart is Sample A** (Nick's pick): the wide
  companion painting (2048×1152, 823,606 bytes, sha1 `8c6d01658b`)
  ships as `art/title_keyart.webp` through every channel the old
  engraving used (art file, EMBED_ART_178, ART_INLINE, precache);
  ART_META {w:2048, h:1152, bytes:823606}. **Flag-gated, unlike the
  portrait swaps**: the old engraving (1280×720, 253,092 bytes,
  sha1 `4c821060fd`) is embedded in the 246 layer, and with the
  flag off the layer hands it back — HV2.ART, ART_META, and a live
  title img — so flag-off is build 245 exactly, old landscape
  included. The wordmark stays the real logo file, drawn by the
  existing landscape layout; nothing is baked into the painting.
  - **The DOM eye glow is off in landscape under the flag** (CSS):
    build 232's glow was anchored to the engraving's profile eye
    and lands as a stray dot in Sample A's sky (harness-measured
    at frame (356, 20), opacity 0.45); Sample A's beast carries
    his own two red eyes in the art, as the portrait painting does.
  - **The wordmark moves in landscape under the flag** (CSS:
    `.hv246-cover` wordmark 250pt wide, top 30pt): at its old size
    and place (360pt wide, top 110pt) the logo's red ember line
    ran at frame y ≈ 351–353 across the Traveller's lower body,
    and Nick's one objection to Sample A was that line over her.
    At 250 wide / top 30 the line falls at frame y ≈ 183 — some
    27pt above her hood (frame y ≈ 210 at 852×393) and 45+pt left
    of her head: the line clears her entirely, the same
    nothing-over-her rule as the portrait menu. Portrait logo
    placement is exactly 245's.
- **The boot is not touched.** Build string 246; cache
  `hv-final4-246`; new hv.js sha1 `a07d750961` filled into
  index.html (1×) + sw.js (2×). The bench is a model — Nick's
  phone judges the shipped build.

## Build 247 — the old art's weather comes off the landscape title (HV2.COVER_247) (Dec 28, 2026)

Nick's phone probe of live 246, landscape: Sample A is in and the
wordmark sits right (ember line clear of the Traveller's head), but
the retired engraving's effect stack is still painting over the new
painting — "Landscape looks like there some effect left in. Gold
dots running in a row." Every layer below was anchored to the OLD
landscape art (the CSS var anchor sets on the title art box) and
none of them was retired when the art changed in 246 — only build
232's DOM eye was. Harness attribution (852×393, layers toggled one
at a time on the 246 frame) names each one:

- **`.title-wisp-glow`** — the TEAL BLOB in the centre sky: the old
  art's staff-flame glow (teal radial, screen blend) at the wisp
  anchor (measured rect 451–578 × 99–150 in the 852×393 frame).
  Sample A has no staff and no teal flame.
- **`.title-wisp-sparks`** — four teal-white spark spans riding the
  same anchor (a spark point sits at the blob's centre).
- **`.title-cabin-window`** — the PALE SMUDGE in the sky: the old
  cabin's window glow, a 31×13pt pale-gold patch (measured
  392–423 × 141–154) whose anchor lands mid-sky in Sample A;
  Sample A's cabin sits lower right, in the art.
- **`.title-lantern-glow`** — the YELLOW BAND low at centre: a warm
  gold ellipse (measured 328–626 × 254–359) at the old lantern
  anchor, which in Sample A falls on empty hillside — her lantern
  is in the art, lower left of centre.
- **`.title-embers`** — five gold spans (#E8C547) rising from that
  same lantern anchor: Nick's GOLD DOTS.
- **`.title-moon-glow`** — a pale wash 88%×74% of the frame across
  the right sky at the old moon anchor.
- **`.title-fog-a` / `.title-fog-b`** — the two drifting fog bands
  (bottom 22% / 8% of the fx box).
- **`.title-howler-eye`** — build 232's DOM eye; already off in
  landscape since 246, and a child of `.title-fx` besides.
- **`.title-ink-fade`** — the bottom shade, OUTSIDE `.title-fx`:
  its two repeating grain gradients draw a CROSSHATCH GRID across
  the bottom band over the dark gradient (harness: hiding the fade
  removes the grid; hiding the fog does not). Portrait retired
  this fade in 245; landscape kept it.
- **TitleInk (`.title-ink` canvases)** — audited, nothing to gate:
  already a no-op in landscape since 245's wrap (the harness
  counts 0 ink canvases in landscape); verified again here.

- **The fix (HV2.COVER_247 layer, appended to hv.js)**: the layer
  only keeps the `hv247-cover` class on the title screen while the
  flag is on; the CSS companion in index.html does the gating, in
  LANDSCAPE ONLY — `.title-fx` and `.title-ink-fade` are
  `display:none` on `:not(.is-portrait-art)` screens, so the
  landscape title is the Sample A painting, the real wordmark, the
  menu, the footer and the gear: the cleanliness portrait got in
  245. Portrait is untouched in every particular (its fx fog and
  lantern glow stay, as 245 kept them), and the 246 landscape
  wordmark placement — ember line clear of the Traveller's head —
  is preserved: this layer moves nothing. Flag OFF
  (`HV2.COVER_247 = false`) removes the class and build 246
  returns exactly, effects and all.
- **The boot is not touched.** No art files change. Build string
  247; cache `hv-final4-247`; new hv.js sha1 `9ebea0d088` filled
  into index.html (1×) + sw.js (2×). The bench is a model — Nick's
  phone judges the shipped build.

## Build 248 — the old art's lantern glow comes off the portrait title (HV2.COVER_248) (Dec 28, 2026)

Nick's phone probe of live 247, portrait: he circled (green) a
yellow-green glow in the treeline at centre-right, just below the
wordmark's ember line and above the Traveller's head — "Same thing
on the title screen. An old glow." He was right. Build 245 gated
TitleInk, the ink fade and the DOM eye glows in portrait, and
build 247 gated the whole `.title-fx` stack in landscape only —
but the `.title-fx` children were never gated in portrait, and
their anchors were composed for the old close-up keyart. Harness
attribution (393×793, layers toggled one at a time on the 247
code; circled zone = window x 165–275pt, y 277–356pt in the 793
frame, core x 190–260, y 300–350):

- **`.title-lantern-glow`** — THE GLOW. A warm gold ellipse at the
  old close-up's lantern anchor (measured rect 152.6–289.9 ×
  216.3–444.0 in the 793 frame, opacity ~0.90, flickering), which
  on the new cover falls on empty treeline above the Traveller's
  head — her lantern is in the painting, lower. Hiding it alone:
  zone mean luminance 76.29 → 60.32 (Δ −15.97), core 66.11 →
  38.44 (Δ −27.67); the zone's warm cast (mean RGB 84.0/75.4/62.6)
  goes blue-forest (58.5/60.8/61.1). The painting file itself
  carries NO glow there: `art/title_keyart_portrait.webp`
  x 495–825, rows 954–1209 measures mean luminance 37.15, mean
  RGB 25.9/39.8/43.8 (blue-dominant) — Nick's phone zone measured
  mean luminance 54.83, mean RGB 54.6/55.9/44.9 (warm).
- **`.title-fog-a` / `.title-fog-b`** — the only other fx children
  still `display:block` in portrait (rects top 525.25 / 405.98):
  drifting fog bands anchored to the old art. They do not reach
  the circled zone (toggle Δ −1.04, inside the ±1.71
  animation-phase noise measured by toggling already-hidden
  layers), but they are old-art light on the new painting and
  they go too.
- **`.title-wisp-glow`, `.title-wisp-sparks`, `.title-embers`,
  `.title-moon-glow`, `.title-cabin-window`, `.title-howler-eye`,
  `.title-howler-eye2` (l/r)** — already `display:none` in
  portrait under the earlier builds' rules (verified in the 247
  run's fxKids dump); toggle deltas in the zone are pure noise
  (−0.67 … −1.71). Gated here as well, so the portrait end state
  does not depend on those older rules.
- **`.title-ink-fade`** — already `display:none` in portrait
  since 245; verified again, nothing to gate.
- **TitleInk (`.title-ink` canvases)** — already a no-op in
  portrait since 245's wrap; the harness counts 0 ink canvases
  in portrait, before and after. Nothing to gate.

- **The fix (HV2.COVER_248 layer, appended to hv.js)**: the layer
  only keeps the `hv248-cover` class on the title screen while
  the flag is on; the CSS companion in index.html does the
  gating, in PORTRAIT ONLY — every `.title-fx` child is
  `display:none` on `.is-portrait-art` screens, so the portrait
  title is the painting, the beast cut-out, the real wordmark,
  the L foot, the menu, the footer and the gear: nothing else
  paints light onto the art. **The gate names the children, not
  the container**: in portrait the fx box is a layout participant
  (the 246 layer sets its height from the painting's width and
  derives the beast cut-out's height and the menu's top from its
  rect) — measured on 247, hiding the container collapses the fx
  and beast rects to 0 and drags the menu from top 590.30 to
  327.31, while hiding the children leaves every layout field
  identical and its zone pixels identical to the
  lantern-glow-only attribution frame (0 px differ > 8 in zone
  and core). Landscape is exactly as 247 left it (its rules are
  `:not(.is-portrait-art)`-scoped, this build's are
  `.is-portrait-art`-scoped). The 245/246 portrait particulars —
  menu 12pt below her soles (painting row 1795), the L split,
  wordmark placement, footer — are preserved: this layer moves
  nothing. Flag OFF (`HV2.COVER_248 = false`) removes the class
  and build 247 returns exactly, glow and fog and all.
- **The boot is not touched.** No art files change. Build string
  248; cache `hv-final4-248`; new hv.js sha1 `c3ac4777b7` filled
  into index.html (1×) + sw.js (2×). The bench is a model —
  Nick's phone judges the shipped build.

## Build 249 — the duel staff names its strings (HV2.DUEL_LABELS_249) (Dec 28, 2026)

- **Nick's report, from live play on 248 (Dec 28, 2026, 10:14 p.m.):**
  the banjo duel shows the notes you can choose from, but the notes
  are identifiable only by ear — unless a player can recognise a
  note by sound, they can't know which one to click. He authorised
  this push the same evening.
- **What was wrong, in the code:** `HV2.AnswerDuel.paintBar` drew
  the phrase as bare dots on a five-line staff whose lines carried
  no names, while the five string pads below are lettered
  D G B d g. Nothing on the staff said which line was which
  string, so the only bridge from his call to your answer was
  pitch recognition.
- **The fix (presentation only, inside the duel block; no phrase,
  timing, judging or audio logic changes):**
  1. Each staff line now carries its string's letter at its left
     end — the same letters the pads wear (row r is labelled
     `DISPLAY_LABEL[4-r]`, the exact inverse of the dot-row math).
     The lines start 18px in to make room, and the dots' span
     shifts with them (7% + 90% in place of 4% + 92%).
  2. When his note sounds during the call, its pad flashes
     (`flashPad`, the same flash your own tap makes), tying the
     sound, the named line and the pad together.
- **Flag:** `HV2.DUEL_LABELS_249 = false` restores build 248's
  duel presentation exactly — unlabelled lines, original dot
  span, no pad flash on the call.
- Build string 249; cache `hv-final4-249`; new hv.js sha1
  `693195b585` filled into index.html (1×) + sw.js (2×). No art
  files change. The bench is a model — Nick's phone judges the
  shipped build.

## Build 250 — Tamsen's exit moves; Peck takes the ally stage; the companion at the duel's edge (Dec 28, 2026)

Three Nick reports from live play on 248/249, all fixed in this build:

- **Aunt Tamsen unreachable (HV2.GALLOWS_EXIT_250).** She stands at
  (27,26) in the_gallows; the Hanging Hollow exit sat at (28,24),
  and the Use key resolves exits before NPCs at three gates (the
  widest claims any exit within Manhattan 3). Every natural
  approach tile — the player arrives from Hanging Hollow standing
  beside that exit — was consumed by travel; only the south and
  west tiles ever opened her dialogue. The fix moves that one
  exit to (28,21): verified in the running game, every tile in
  her talk ring is now ≥4 from the exit, outside all three gates.
  Her dialogue, the landing from Hanging Hollow (28,23) and every
  other exit are untouched. The flag is read at load; off restores
  the (28,24) exit on the next load.
- **Companion missing from battles (HV2.ALLY_STAGE_250).**
  TurnBattle was built with an ally slot whose ALLY_NAMES listed
  josie/wren/cole only; when build 220 made Jonas Peck followable,
  the battle never gained him, so a Peck companion meant no ally
  figure, no "stands with you" line, no ally turn. He is admitted
  (ALLY_NAMES + an allyAct branch: a careful shot at Wren's
  weight, the assist build 220 already gave him, booked through
  the same allyDamage path). All four companions' portraits were
  render-tested with the battle's own arguments — all draw — so
  admission is the whole fix. Flag off closes the gate for Peck
  only; the other three are untouched either way.
- **Companion at the duel's edge (HV2.DUEL_COMPANION_250).**
  The banjo duel never drew the companion (a staged one-on-one);
  Nick's call Dec 28, 2026: they stand at the edge of the light.
  A wrap on AnswerDuel.drawOverlay draws the follower's own
  figure past the hero at 0.8 of the light's radius, darkened as
  half-light, facing the fiddler. Presence only — no actions, no
  scoring. Verified by pixel diff: the figure appears with a
  follower set and is absent without one. Flag off removes it.
- Build string 250; cache `hv-final4-250`; new hv.js sha1
  `3c58ff0f71` filled into index.html (1×) + sw.js (2×). No art
  files change. The bench is a model — Nick's phone judges the
  shipped build.

## Build 251 — the duel companion stands down (Dec 28, 2026)

- Nick's clarification (Dec 28, 2026, 11:29 p.m.): the companion
  report was only ever about battles with creatures and bosses —
  Lara hit it in a battle; the banjo duel was never part of that
  issue. The duel figure added in build 250 was Gandalf's
  overreach from Nick's earlier "the companion in duel" phrasing.
- Change: `HV2.DUEL_COMPANION_250` now defaults OFF. The duel is
  exactly its pre-250 one-on-one self; the wrap stays in the file
  behind the flag in case the idea is ever wanted deliberately.
  Builds 249 (duel string names) and 250 (Tamsen's exit, Peck in
  battles) are untouched.
- Build string 251; cache `hv-final4-251`; new hv.js sha1
  `4e255c1755` filled into index.html (1×) + sw.js (2×).

## Build 252 — the Guitar Hero duel; Cole visible in battles; Peck stays dead, and hunts only his own country (Dec 28–29, 2026)

Four items, each behind its own flag; every flag off = build 251
behaviour exactly.

### 1. The banjo duel is a scrolling chart now (flag `HV2.DUEL_SCROLL_252`, default on)

- What Nick asked (voice call, Dec 28, 2026): keep build 249's
  upgrades (string names on the staff, the fiddler's note flashing
  its pad), but "make it more like Guitar Hero… you don't have to
  match the cadence or anything like that. You just have to hit the
  notes on time" — and a miss must never back him out of the duel.
  Difficulty must ramp: "start out learning how to do it… it needs
  to get a little harder."
- The cadence mechanism he was feeling (pre-252, in AnswerDuel):
  the answer phase counted wrong-lane taps (`wrongs>=3` →
  `fallApart()`), and stalling longer than `PATIENCE_BEATS` (4)
  beats in tick's answer branch also called `fallApart()`. A first
  fall-apart replayed the phrase at 1.3× tempo; a second lost the
  phrase. Three lost phrases — or two stranger echoes via
  `strangerEcho()` — called `lose()`: cleanup, the lose
  toast/journal, **day +1, time set to morning, and
  `game.enterArea(cfg.areaId, cfg.wake.x, cfg.wake.y)`** — the
  player was put out of the duel and woken up elsewhere. That is
  the "backs you out" he reported. The old `win()` had no accuracy
  bar at all: survive every phrase of every tune.
- What replaced it: call, breath and answer are collapsed into
  **one continuous chart per phrase** (phase `"chart"`). The
  phrase's whole line becomes `chartNotes` (thinned by the tier
  gap, below); the fiddler's line is scheduled in time with the
  chart (bend and stranger-note substitutions preserved — the
  stranger's note rides as a haint-blue ghost and is force-kept
  through thinning); your taps pluck the banjo. The highway lives
  in the existing `#duel-strings` host: five lanes carrying 249's
  string names (rows g d B G D), a strike line at 30% width with
  receptor rings, notes spawning at the right and travelling left.
  The staged scene, tunes/ladders data, audio, and the
  end-of-duel booking (win()/lose() with their journal/quest
  effects) are unchanged — the result is computed and booked at
  the END of the duel, never mid-song.
- Judging, per note: a tap of the correct lane inside the timing
  window = matched (**clean** inside `tol()`, **found** at the
  window's edge). A note that crosses the line unplayed = missed,
  marked red on that note, and the phrase CONTINUES. A wrong-lane
  tap while another note is due marks THAT note missed. A tap
  with nothing due = a stray (thunk, and the phrase's clean bonus
  is lost; nothing is marked). **Nothing ejects mid-song**: no
  fallApart, no patience ejection, no stranger ejection in chart
  mode — a fully missed phrase just plays out and the duel moves
  on. Booking (`finishDuel252()`, through the existing
  win()/lose()): **win iff matched ≥ 50% of all chart notes AND
  strangerEchoes < 2**; two or more stranger echoes book a loss
  at the end, never mid-song. (The 50% bar replaces the old
  per-phrase ejection bar with the same effective standard —
  hold about half the line — applied once, at the end.)
- Difficulty is one function, `diff252()`, so it can be retuned
  from one place. Tier comes from the duel ladder (`cfg.songId`:
  annie 0, rail 1, oldchristmas 2, thunder 3, haintblue 4; a
  thunder duel with a one-tune cfg is the rematch → tier 4).
  Heat = min(6, phraseIdx + tuneIdx×2), so later phrases and
  later tunes run hotter inside the same duel.
  - Note travel time = max(.95, 1.8 − .2·tier − .06·heat) seconds
    — 1.8s at tier 0 (the lesson), 1.0s at tier 4.
  - Note density: the chart keeps the phrase's notes at a minimum
    beat gap of max(.25, [1, .75, .5, .375, .25][tier] − .125·heat)
    — tier 0 keeps only notes a full beat apart (sparse), the top
    tiers keep the tune's in-between notes down to a quarter beat.
    No new chart format; the tune data's own note set, thinned.
  - Timing window = max(.34, (tol()+.22) × winMul), winMul =
    max(.85, [1.25, 1.15, 1.05, 1, .92][tier] − .03·heat) —
    generous early, tighter late.
- Verified in the harness (fake-context duel): the diff table
  returns exactly the numbers above; a tier-0 chart thins an
  8-note quarter-beat phrase to 2 notes while the top tier keeps
  all 8; notes scroll and cross the strike line; a correct-lane
  tap in the window scores clean; a fully missed phrase marks
  every note missed and the duel advances, still active (no
  ejection); finishDuel252 books 60%→win, 40%→lose, 50%→win,
  2 stranger echoes→lose; flag off restores the 251
  call-and-answer path intact (staff dots, noteIdx input). No
  page errors.

### 2. The battle companion was under the hero (flag `HV2.ALLY_VISIBLE_252`, default on)

- Lara's report: her companion Cole (the Ferryman) never showed
  up in any creature/haint fight. Proven cause, from her decoded
  save: state, portraits and ally logic were all correct — the
  battle had `ally={cole}`, the ally figure was `display:block`,
  and "Ferryman Cole stands with you." was in the log. He was
  **rendered underneath the hero**: `.tb-allyfig` sat at
  `left:16.5%`, z-index 2, ~90px wide, entirely inside the hero
  figure's footprint (~269px wide, z-index 3) — invisible in
  every battle, for every companion, since the ally stage was
  built. (Build 250's Peck ally-stage fix was a separate, real
  bug; it was not Lara's case.)
- Fix: in TurnBattle's `injectCss()`, the `.tb-allyfig` rule is
  conditional on the flag — on: `left:0.5%`, z-index 4, so the
  companion stands at the hero's left edge, in front of it, and
  reads as a second person standing with her. Off: the original
  rule string exactly.
- Verified in a real driven battle (Cole following, night at the
  gallows): portrait 393px — ally box l=30 r=112 vs hero l=40
  r=157 (not contained), z 4 above hero's 3, name chip "Ferryman
  Cole" readable, foes start at x=139 (no overlap); landscape
  852px — ally l=109 vs hero l=128, not contained, foes at 317
  clear. Flag off restored the old geometry.

### 3. Peck stays dead (flag `HV2.PECK_STAYS_DEAD_252`, default on)

- The bug (proven by the Peck-case investigation): a hostile
  line in Peck's dialogue sets `state.flags.peck_hostile`, and
  nothing ever clears it. A block in `Game.pickDialog` then ran
  after ANY dialog choice resolved: if `peck_hostile` and no
  live jonas_peck entity in the current area, it spawned a boss
  Peck 36px from the hero — inside the battle trigger radius,
  in whatever area she was in. It never checked his defeat
  record, so every conversation anywhere re-armed a boss fight
  with a man already killed.
- Fix (the investigation's minimal proposal — one clause): the
  respawn condition now also requires, when the flag is on,
  `!(HV2.storyBossBeaten && HV2.storyBossBeaten(state,
  "jonas_peck"))` — the game's own settled-test (the same one
  spawnArea uses for Whitey/Howler): `peck_beaten || chose_peck
  || killCount.jonas_peck || questDone("peck_problem") ||
  hasItem("night_ridge_carbine")`. It works retroactively on
  existing saves, including Lara's. Flag off removes the clause
  (251 behaviour). The hostile-but-unbeaten pursuit is
  unchanged; the optional syncWorld `peck_hostile` clear was
  deliberately NOT added.
- Verified in the harness: hostile+beaten state → a dialog
  choice spawns NO Peck; the same state with the flags off →
  he spawns at 36px (251 behaviour); hostile + NOT beaten →
  he still spawns. (Harness note: the build-123 prose-gallery
  wrapper turns a dialog's pages before a choice executes, so
  the test picks until `applyDialogChoice` actually fires —
  the same path a player's taps take.)

### 4. The Peck hunt stays in Peck's country (flag `HV2.PECK_HOME_GROUND_252`, default on)

- Nick's decision (Dec 29, 2026, 12:05 a.m.): confine the hunt
  to Peck's country, and let her see him coming. Independent of
  item 3's flag; flag off = the ambush works anywhere, at 36px
  (251 behaviour).
- Peck country (`HV2.PECK_COUNTRY_252`), from the game's own
  data:
  - `bald_knob` — Bald Knob, Peck's seat: his NPC/ally instance
    (`jonas_peck_ally`) is placed there, the peck_problem quest
    ("The Bald Knobbers") is about it, and the quest text says
    "find Jonas Peck on Bald Knob".
  - `bolin_camp` — Bolin's Camp, the Bushwhack camp: his
    ending/carbine ground, directly adjoining Bald Knob.
  - `howler_run` — Howler Run, the road that directly joins the
    two: both bald_knob and bolin_camp exit into it, and it
    exits into both.
  Town areas (yarrow_crossing and the like) are OUT.
  post_oak_ridge and high_ledge were considered and excluded:
  they are ridges, but no Peck placement or quest text touches
  them, and post_oak_ridge exits straight into yarrow_crossing
  and ila_cabin. The set is one array — easy to extend if Nick
  wants it wider.
- Placement: when the ambush fires, Peck no longer spawns 36px
  away inside the trigger radius. `HV2.peckAmbushSpot252(game)`
  finds a walkable tile centre 150–300px from the hero —
  preferring ~248px — using the game's own walk test
  (`HV2.getTile` + `HV2.tileWalkable`, the four-corner clean
  test from `Game.snapToWalkable`). If no such tile exists the
  ambush simply does not fire that time — never inside 150.
  He is the same boss entity under the existing foe behaviour;
  the battle now triggers by his approach or hers (bossNear is
  150), not instantly. Placement only — no new AI.
- Verified in the harness: hostile+unbeaten in yarrow_crossing
  → NO spawn; the same state in bald_knob → spawn at 250px on
  a walkable tile; in bolin_camp → spawn at 250px; flag off in
  yarrow_crossing → spawn at 36px (251 behaviour).

- Build string 252; cache `hv-final4-252`; new hv.js sha1
  `61f6874073` filled into index.html (1×) + sw.js (2×).

## Build 253 — the wrap build: the battle wedge guard, Peck re-joins on entry, Len's dollar, the congregation set completed, the ending step-back (Dec 29, 2026)

Source: the final sweep on build 248 (`~/workspace/hollow-veil-final-sweep/`),
defects D1–D5 plus the dead-content pair, the hearth hint and the XP display
note. Nick's authorisation: "Fix whatever you need to from your test and
let's wrap it" (Dec 29, 2026, 7:57 a.m.) and the explicit go-ahead at
7:59 a.m. Every behavioural fix is flag-gated (`HV2.<NAME>_253`, default
on); flag off restores build 252 behaviour exactly. All verification below
was done in the headless harness on this tree (build string 253), one tab,
real inputs where the harness allows; phone feel is Nick's verdict, as
always.

### D1 — SEVERE: the battle wedge (GUARD, not a proven root-cause fix)

Sweep finding: after the first hostile-Peck encounter, the turn-based
battle layer could wedge for the rest of the session — no battle would
start again (foes damaged the hero in real time, boss fights could not be
fought); runtime-only, a page reload cleared it. The sweep's A/B proof:
`G.attack()` 20px from a feral dog produced no battle while the dog mauled
the hero; after reload the identical test converted.

Diagnosis (documented serious attempt, on the 252 tree via 252's actual
spawn path — full log in the build-253 session notes):

- The wedge signature is exactly reproduced by one latch state:
  `TurnBattle.active === true` while the game sits in mode `"play"` with
  no live battle. With the latch set, all three conversion hooks no-op or
  fall through exactly as the sweep observed: `G.attack` returns early,
  `G._harmHero` skips conversion and deals real-time damage,
  `HV2.resolveStrike` skips conversion. Proven synthetically on 253 with
  the guard flag OFF: forcing that latch state next to a foe, `G.attack()`
  produced no battle and mode stayed `"play"`; clearing the latch by hand
  made the identical call convert.
- `closeBattle` is the only place `B.active` is cleared, and it runs on
  every win/lose/flee path inspected. No healthy path was found that
  leaves the latch set in play mode.
- Live reproductions attempted and NOT wedging: the Peck ambush via the
  real dialog (clean 67-round win, dog A/B converts after); Peck ambush →
  flee → re-engage → 64-round win → A/B converts; the Howler scripted-
  floor handover three times (dialog opens while the battle is still
  latched — `active/busy` true, 106 pending timers — and the battle
  self-closes ~2s later, every time); the spare picked after the close
  (DOM click) applies cleanly. Zero page errors across all sessions.
  The one cell the serial harness could not land in was a dialog pick
  inside the ~1.5s handover window while the latch was still set; that
  window is a suspect, not a proof.

Fix (guard): `wedgeCheck253()` runs at the top of the three conversion
wrappers (`G.attack`, `G._harmHero`, `HV2.resolveStrike`). If the latch
is set while the game is in open play — mode `"play"`, not busy, not
resolving — the battle is stale by definition (in every healthy battle
state the mode is `"battle"` or `"dialogue"`, or a turn is mid-flight),
so the guard clears it through the layer's own `closeBattle("win")`
teardown and the player's requested conversion proceeds. Kill switch:
`HV2.BATTLE_WEDGE_GUARD_253`.

Verified: guard ON + synthetically latched state next to a Night Rider →
`G.attack()` cleared the latch and opened the real battle (rider +
captain). Guard OFF + same latch → no battle (252 behaviour, the wedge
signature). Ordinary battles all session (Peck, Whitey, Howler, thief,
dog, hoop snake, night riders) converted and closed normally; the guard
is a no-op in every healthy state by construction (mode test).

What remains unproven: the original trigger that set the latch in the
sweep's session was not isolated. If it ever fires again, the guard makes
it self-healing at the next conversion request instead of session-ending;
a phone report of a battle that "hiccuped" once would be the tell.

### D2 — hostile Peck stranded: the ambush also runs on area entry

Sweep finding: if the first Bald Knob fight was interrupted (fled/died),
hostile Peck never respawned on the Knob — his only spawn point was the
dialog-close handler — while the hint still said "Settle with Jonas Peck
here on Bald Knob."

Fix: an appended layer wraps `Game.enterArea` (the single funnel for all
area entry — travel, respawn, scripted moves) and runs the build-252
ambush check there too: same flags (`peck_hostile`, stays-dead via
`storyBossBeaten`, home-ground country list), same edge-of-sight
placement via `HV2.peckAmbushSpot252`. Guarded against preview mode.
Kill switch: `HV2.PECK_ENTRY_253`.

Verified (harness, save with `peck_hostile` set and Peck unbeaten):
entering `bald_knob` on foot → boss Peck present at 205px, no
conversation needed; entering `yarrow_crossing` → nothing; with Peck
marked beaten → re-entering `bald_knob` → nothing.

### D3 — Len's inn drains ALL gold

Sweep finding: resting took every carried coin (72→0, 10→0) though Len's
text prices "a dollar, or what you have if you have less."

What was found: the HV146 rest wrapper computed the fee as
`Math.min(100, gold)` — everything up to a hundred. Fixed in place to
`Math.min(1, gold)` (flag `HV2.INN_FEE_253`; off restores the old cap).
The rest itself (HP refill, day advance) is untouched.

Verified via the game's own `applyDialogChoice` with a rest choice:
72 gold → 71 (restFee 1); 0 gold → 0 (restFee 0); flag off → 72 → 0
(build 252 behaviour).

### Dead content pair — the congregation set can be completed

Sweep finding: `preacher_cedar` and `promenade_boots` were annotated
`drop:{quest:"congregation_lamp"}` / `drop:{quest:"spook_light"}` — no
code reads `drop.quest`, so neither item could ever be obtained.

Fix: an appended layer wraps `HV2.advanceQuest`; when `congregation_lamp`
or `spook_light` transitions to done, the matching item is granted
through the game's own `HV2.giveUnique` (refuses duplicates, respects
the equipped set) with a "Found:" toast. Kill switch:
`HV2.QUEST_GRANTS_253`.

Verified: completing `congregation_lamp` → `preacher_cedar` in the pack;
completing `spook_light` → `promenade_boots`; re-completing grants no
duplicate. (The quests' own completion paths are pre-existing game
content; the grant hook is what was missing and is what was tested.)

### D4 — the Under-Stone choice card's between-state

Sweep finding: the ending choice card first surfaced while mode read
"play"; a first pick might not register; re-talking reopened it cleanly.

What was found (proven live at the Howler's identical handover): a
scripted post-fight dialog (an `after_win` node, the ending card) opens
from inside the battle's win sequence; ~1.5s later the battle's
`closeBattle("win")` unconditionally set `G.mode = "play"`, leaving a
live dialog in play mode — visible and tappable, but keyboard picks did
not route and the state was inconsistent. That is the between-state, and
it is a clear ordering slip in `closeBattle`.

Fix (in place, one expression): when a dialog is live (`G._dlg`),
`closeBattle` now leaves the mode at `"dialogue"` instead of forcing
`"play"`. Kill switch: `HV2.DIALOG_MODE_253`.

Verified at the Howler handover on 253: after the battle closed
(`active` false), mode read `"dialogue"` with the choice open in six
consecutive samples (252 read `"play"`); the spare was then picked with
the keyboard-driven harness pick on the first attempt (on 252 that pick
looped without effect in this state) and applied cleanly.

### D5 — the ending confirmation has a road back

Sweep finding: the ending-choice confirmation ("I accept the cost" /
"I will keep it") had no road back to the choice itself; a mistap was
final.

Fix: an appended layer gives each of the six Under-Stone confirmation
nodes (`seal`, `purge`, `warden`, `tear`, `drown`, `true`) a choicesFn
that appends one plain step-back — "Not yet — let me think." — returning
to the `heart` choice node. No ending's text, content or availability
changed. Kill switch: `HV2.ENDING_STEPBACK_253`.

Verified: all six nodes present the step-back (flag off → the original
single choice); in the live dialog flow, heart → "Burn the thin places
shut." → confirmation → "Not yet — let me think." → heart again →
confirmation → "I accept the cost." → the purge ending applied
(`flags.ending = "purge"`, mode `"ending"`).

### Hearth hint names the right Ila

Sweep friction: the hearth hint sent players to "Granny Ila" for a
conversation that lives in her Yarrow Crossing tree, not the cabin tree —
one wasted trip.

Fix (smallest true change, in place in `HV2.nextHint`): at Ila's cabin
the hint now falls through to the travel form, which names the place —
"Talk to Granny Ila in Yarrow Crossing. …" In Yarrow Crossing itself the
hint is unchanged (she is there). The conversation was not duplicated.
Kill switch: `HV2.HEARTH_HINT_253`.

Verified via `HV2.nextHint` with the hearth step staged: from
`ila_cabin` → "Talk to Granny Ila in Yarrow Crossing. The first mark was
cut in the hearth at Harthall. Head east from Ila's Cabin: Post Oak
Ridge > Yarrow Crossing."; from `yarrow_crossing` → "Talk to Granny Ila
(look for the !). …"; from `bald_knob` → names Yarrow Crossing with the
westward route.

### XP display — the battle spoils line dropped earned XP at a level-up

Sweep note (investigate only; level math verified correct): XP counters
read inconsistently between surfaces.

What was found: the turn-based spoils line computed the battle's XP as
`hero.xp − snap.xp`. But `hero.xp` is progress *within* the current
level — it wraps at a level-up — so any battle that crossed a level
boundary produced a negative delta and the spoils line silently omitted
the XP (the "level N!" note still printed). That is a display-side
cause, so it is fixed display-side only: `xpEarned253()` prices the
battle's true XP across the boundary from the game's own curve
(`HV2.xpToNext`). The save's per-level counter and the level math are
untouched; the two surfaces now agree because the battle total is the
real total. Kill switch: `HV2.XP_SPOILS_253`.

Verified in a real battle: snapshot level 5 at 425/433 XP; the hero
killed a Hoop Snake, levelled to 6 and ended at 12 XP. True earned =
(433−425)+12 = 20 — the spoils line read "Spoils: 13 coin · 20 XP ·
level 6!". On the old formula the XP would have been dropped (12−425
< 0).

### Not in scope (sweep judged fine / by design — untouched)

Gallows-Shade early gate, Under-Stone difficulty, travel battle density,
Headless Raider despawn-on-linger.

- Build string 253; cache `hv-final4-253`; new hv.js sha1
  `76e98b6be1` filled into index.html (1×) + sw.js (2×).

## Build 254 — the Veil-shot comes home: a battle command and a field opener; the Journal's roads verified (Dec 29, 2026)

Source: Lara's report (via Nick, Dec 29, 2026) that the ranged attack
"wasn't working," and Nick's decisions the same evening: BOTH homes for
the Veil-shot (battle command + field opener), plain hits must still open
battles exactly as before, and a check of the Journal's mission list —
all "at your own pace." Diagnosis, confirmed in the 253 source before
any fix: the Veil-shot was never removed. `Game.chargedShot` and its
teaching (hint strip, guide text, toasts) are intact — but since the
turn-based conversion (Dec 25–26, 2026) it only fires in field "play"
mode, and the battle layer's `HV2.resolveStrike` wrap converts a field
throw into a battle BEFORE the strike lands: the throw paid its 10
stamina, floatered a "0", and the foe opened the battle whole. In a game
where every real fight is a battle, the move was orphaned — for a
player, the same thing as removed. Every fix below is flag-gated
(`HV2.<NAME>_254`, default on); flag off restores build 253 behaviour
for that item. All verification was done in the headless harness on this
tree (build string 254); phone feel is Nick's and Lara's verdict, as
always.

### Item 1 — the Veil-shot as a battle command (`HV2.VEILSHOT_BATTLE_254`)

In-place edits inside the turn-based layer (the build-253 precedent for
this layer), plus a teaching line:

- The battle panel gains a sixth button, **Veil-shot** ("Hurl a shot at
  the marked foe · costs 10 Stam"), beside Attack/Defend/Skill/Poultice/
  Run. `onAction` routes it to a new `doVeilShot`, modelled line-for-line
  on `doAttack`: it strikes the currently marked foe (`B.target` — the
  same mark the companion's shot uses) through `HV2.resolveStrike` with
  the battle Attack's own context, including the howl-status adjustment.
  It is therefore recognisably the same move as the field throw: one
  hero strike, the game's own damage formula, crits and all. Log line in
  plain words: "You hurl a Veil-shot at the Yard Dog — 14." (crit: "A
  telling throw! …"). Kills book through the battle's own `foeDied`
  path; boss phase checks run as for any hit.
- **Cost: 10 stamina — the field throw's exact cost**, charged from the
  same well the battle HUD already displays ("Veil · Stam"). Why this
  limiter: battles already track the hero's stamina and already charge
  it for skills, so the field price carries over with no new economy;
  and battle stamina does not refill mid-fight (it returns in the
  field), so the cost is self-limiting — a fresh well (64 at level 1)
  buys a handful of throws alongside skill use, never an endless rain.
  Under 10 stamina the throw is refused with the field's own words —
  "Too winded to throw — a Veil-shot takes 10 stamina." — and, like a
  refused skill cast, the turn is NOT spent.
- Teaching: the button carries its own explanation, and the first battle
  of a save logs once (flag `flags.hv254_veil_hint`): "Your Veil-shot is
  on the menu in a fight, too — a thrown shot at the marked foe, for 10
  stamina."

Verified: button present on the menu; a throw at 64 stamina left the
hero at 54 (exactly −10); the foe's battle HP fell by exactly the logged
damage (42 → 28 on a logged 14); the winded refusal left HP, the action
count and the turn untouched; a Veil-shot kill at 1 HP ended the foe and
the battle with the kill booked (killCount 1). Flag off: the button is
not rendered and the menu is build 253's.

### Item 2 — the Veil-shot as a field opener (`HV2.VEILSHOT_OPENER_254`)

Appended patch layer at the end of hv.js. Two wraps:

- `Game.chargedShot` is wrapped to mark its duration
  (`HV2._veilThrow254`), so the opener can tell a thrown strike from any
  other field strike.
- The outermost `HV2.resolveStrike` wrap: when a marked throw strikes a
  battle-eligible foe in play mode, the battle layer's own resolving
  gate holds its conversion off for this one strike, so the throw lands
  for real under the game's own strike rules. Then:
  - **Foe dies** → nothing more. `chargedShot`'s own `onKill` books the
    kill (loot, XP, kill count, bestiary) exactly as a field kill, and
    NO battle opens.
  - **Foe lives** → the battle is opened on the wounded foe through the
    game's own harm hook (`Game._harmHero`, whose battle wrap converts
    without dealing harm). Packmates join per the existing gather rules,
    unhurt. Because `applySturdy` scales from the foe's CURRENT HP, the
    throw's share of damage carries into the battle exactly: a 28 HP
    Yard Dog thrown for 14 entered its battle with a battle-original HP
    of 14 (harness-measured, `_tbOrig.hp`).
  - **No target / no foe in reach** → untouched: the current silent
    behaviour (build 188) is preserved.
- Plain contact and plain melee are NOT touched: they convert through
  `Game.attack` / `Game._harmHero` as they always have. Nick asked
  explicitly; the harness regression proves a plain attack still opens
  its battle with the foe at full health (`_tbOrig.hp` = full raw HP).
  The opener is a head start, never a requirement.

Verified: throw at 250px (beyond melee conversion range) dealt 14,
opened the battle on that foe with the damage already in; lethal throw
(foe at 1 HP) killed outright — no battle, kill booked, stamina paid;
flag off restored build 253 exactly (battle opened, foe whole).

### Item 3 — the Journal's roads: ALREADY WORKING (verified, no change)

Nick remembered a list of accepted missions you could switch between at
will, and asked whether it was removed. It was not removed — it moved.
Since the build-183 fold, the pause menu's separate Journal button is
retired and the one book (pause → **Hill Book**) carries the Journal's
leaves; the mission list is its **Roads** leaf, rendered by the
Journal's own `roadsHtml`. Harness proof on this tree, end to end:

- With a main quest and two side quests active, the Roads leaf listed
  all three, each card showing the quest's name and its CURRENT step
  text (e.g. Haint-Blue: "Ila says a haint-blue shawl — …").
- Untouched side cards read "Tap to follow"; tapping one set
  `state.trackedQuest` to it, the repainted card gained the gold
  **Following** marker, and the game's hint (`HV2.nextHint`) became that
  quest's tracked hint verbatim ("Haint-Blue: Find the haint-blue dye
  box at Granny Ila's cabin. Head north from Yarrow Crossing: Post Oak
  Ridge > Ila's Cabin."). Tapping the other side road switched tracking
  to it. The book closed back to play.
- One by-design note: the MAIN story road cannot be tracked — it is the
  default the directions follow whenever nothing else is followed
  (`HV2.setTrackedQuest` returns null for main quests, and the Roads
  leaf shows the main card as the followed one in that state). Side
  roads are the switchable ones, as Nick remembered.
- Save/load round-trip preserved the active quest set and the tracked
  quest.

No journal code was changed in this build; there is no
`HV2.<NAME>_254` journal flag because there was nothing to restore.

### Regression spot-checks (253 paths)

- A full battle fought to a win on mixed Attack/Veil-shot actions,
  kill booked, hero standing. *(see harness log)*
- D1 wedge guard: with the latch synthetically forced (`TurnBattle.
  active` true in open play), `Game.attack()` beside a foe cleared the
  latch and opened the real battle (guard intact, build 254 wraps
  delegate around it).
- Peck paths: untouched by this build (no 254 code on the dialog-spawn,
  home-ground or entry-ambush paths); the guard/entry behaviour rides on
  the same conversion hooks exercised above.
- Zero page errors across the whole harness run.

- Build string 254; cache `hv-final4-254`; new hv.js sha1
  `9fd500c9d7` filled into index.html (1×) + sw.js (2×). Harness:
  35/35 checks, zero page errors, zero console errors
  (`~/workspace/hollow-veil-254-harness/run.js`, log `run-full.log`).

## Build 255 — Hill Book cleanup: findable lore pages, honest empty leaves, the Fiddler booked, one Joint-Snake (Dec 29, 2026)

Lara's play report on live Build 254, four items. One appended patch layer
at the end of hv.js; kill switches `HV2.LORE_PAGES_255`,
`HV2.BOOK_LEAVES_255`, `HV2.FIDDLER_BOOK_255`, `HV2.BOOK_DEDUPE_255`
(all default ON; each off restores Build 254 behaviour for its item).
Full evidence: the 255 package REPORT.md; harness
`~/workspace/hollow-veil-255-harness/` (72/72 new checks + the 254
regression suite re-run 35/35, zero page/console errors).

### Item 1 — the 12 lore pages were unfindable (`HV2.LORE_PAGES_255`)

Root cause: nothing in the world showed where a page was. No render code
anywhere referenced HV2.FOLKLORE — no marker, no decal, no prompt (the
only on-screen USE prompt in the game is the exit prompt). The book said
"Tap USE near a marked place", but no place was marked. The pickup code
itself was sound (standing on a spot and pressing USE fired all 12 in the
baseline harness); players simply never had a reason to press USE on an
unremarkable mid-area tile, and one spot — the Gowrow page at (24,18) in
gowrow_ravine — is listed on a solid-rock tile.

- Each unfound page now draws a loose page on the ground (a parchment
  leaf with a folded corner and ink lines) through the landmark sprite
  pass — the game's own mark/decal language, no quest sparkle. Within 3
  tiles it carries a small plate: "A loose page — tap USE".
- Pickup is anchored: a page's effective spot is the nearest walkable
  tile to its listed spot (Manhattan ring search). Eleven pages anchor
  on their listed tile; the Gowrow page anchors at (26,18), the walkable
  tile two steps east of the rock. The marker, the prompt and the pickup
  all use the anchor, and the original spot check still runs behind it.
- The Lore leaf's lead line now says to look for a loose page.
- Verified individually for all 12: marker sprite present while unfound
  and gone once found; the real `Game.interact()` USE path at each
  anchor increments the count (0 → 12 of 12); flag off removes the
  markers and restores the 254 pickup exactly.

### Item 2 — ridiculous placeholders (`HV2.BOOK_LEAVES_255`, rendering only)

Root cause: the grid's unwritten-entry rendering was three different
accidents — Items fell back to an ink silhouette whose default shape is
a person (head-and-shoulders bust, hence people among the items), while
Haints/Critters/Places showed the entry's real art under a faded blur
(the spoiler smudge), all of them named "—".

- One treatment everywhere now, applied as a post-render pass on
  HillBook.html: an empty dark leaf card (`.cb-empty255`), labelled
  "Not yet seen" — "Not yet found" in Items. No silhouette, no real art,
  no "—". Applies to the index grid and the single-page view.
- Known entries with real art render byte-for-byte as before. A known
  entry with NO art key (33 items, e.g. Ash Pole) previously showed the
  person silhouette even when found; it now gets the same empty leaf
  under its real name.
- Unpressed stamps showed their real art faded grey; they now show the
  plain stamp face (·) and keep their hint text.
- Grid templates and plate geometry are untouched; the empty leaf is a
  fixed-aspect card inside the same plate box.

### Item 3 — the Fiddler not booked as seen (`HV2.FIDDLER_BOOK_255`)

The book entry is `crossroads_fiddler`, "The Fork Fiddler" (Haints) —
not Josie Fiddler (a companion, People leaf) and not a separate Dark Hat
entry: the Man in the Dark Hat at the crossroads IS this fiddler (NPC id
"fiddler", dialog "fiddler"). The book reads
`state.bestiary.crossroads_fiddler.seen`, but nothing in the encounter
ever set it on a meeting: he is an NPC, not a combat entity, and the
only bookings were duel WINS (the old path's "defeat", the 252 path's
held "seen" on the answer-duel thunder win, plus the load heal keyed to
`showdown_won` / crossroads_letter done). Meet him, talk to him, even
duel and lose — the book still said unseen.

- `Game.openDialog("fiddler")` now sets `flags.met_fiddler` and books
  him as seen (seen, not defeated — no kill count, no toast spam:
  silent).
- A heal on book open (`HillBook.ensure`) and on save load
  (`healBookReach` chain) backfills the seen row from any proof an older
  save already carries: `showdown_won`, `jam_unlocked`, `second_duel`,
  `second_string`, a `killCount.crossroads_fiddler`, or the
  crossroads_letter quest done. Lara's current save corrects itself the
  first time the book opens — no restart.
- Verified: fresh save unseen; dialog opens → seen, name + real art on
  the card; each old-flag-only save backfills on book open; flag off =
  no backfill.

### Item 4 — duplicates and the full section sweep (`HV2.BOOK_DEDUPE_255`)

The audit (every entry: id, name, art, category — full inventory in the
255 REPORT.md) found NO literal duplicate id, name or art inside any
section. The "two joint snakes" is real but it is not a data double:

- `joint_bit` ("Snake Joint") is the Joint-Snake's own split-off
  segment. `bookReach` shows it is reachable ONLY as a split from
  `joint_snake` (`maybeEnemySplit`); it spawns in no area. The book was
  listing one creature twice, under two names, with two snake pictures.
- The book now lists the Joint-Snake once: `HillBook.haints()` filters
  `joint_bit` out, the Accounts leaf renders against the filtered
  bestiary while it paints (header and counts say 40, matching), and a
  `joint_bit` sighting/kill mirrors onto `joint_snake`
  (`Journal.unlockBeast` wrap + ensure-time mirror). The enemy in play
  is untouched; saves keep their `joint_bit` row harmlessly and the
  book never resurrects the second entry, because the list is derived
  fresh on every render.
- Category check: the animal cards under the Haints tab (Yard Dog,
  Booger Dog, Cottonmouth, the snakes…) are NOT tab mixing — Haints is
  the bestiary, and those are combat foes; the Critters tab is the
  separate ambient-wildlife list (23, no overlap in ids or art). It is
  leaf pagination in Lara's screenshots, not misfiled entries. No
  change.
- Placeholder/random art on real entries: none in Haints, Critters or
  Places (every entry's art key resolves). Items: 33 entries have no
  art key at all — listed in the REPORT — handled under Item 2.
- People leaf: companions render with their portraits/standing by
  design (no unwritten state); Roads and Lore leaves carry no entry
  images. Stamps: 12, no doubles; see Item 2 for their art treatment.

### Regression spot-checks (253/254 paths)

- The full 254 harness re-run on this tree: 35/35 — Veil-shot battle
  command (button, −10 stamina, exact damage, winded refusal, kill
  booked), Veil-shot field opener (damage carries in, lethal throw
  opens no battle), plain attack/contact unchanged, D1 wedge guard
  clears the latch and opens the real battle, both 254 flags off
  restore 253, Journal Roads tap-to-track, save/load round-trip, a full
  battle fought to a win. Zero page errors, zero console errors.

- Build string 255 (`HV_BUILD_162`); cache `hv-final4-255`; new hv.js
  sha1 `67e47c2473` filled into index.html (1×) + sw.js (2×). Harness:
  72/72 new checks + 35/35 regression, zero page errors, zero console
  errors (`~/workspace/hollow-veil-255-harness/run.js` + `run-full.log`,
  `run-regression.js` + `run-regression.log`).

## Build 256 — Battle skills that did nothing, fast travel that wouldn't say why, and the banjo duel (Dec 29, 2026)

Lara's first three reports in her reports space, one build. Kill switches
(all default ON; each off restores Build 255 behaviour for its item):
`HV2.BATTLE_SKILLS_256` (item 1), `HV2.FAST_TRAVEL_REASONS_256`
(item 2), `HV2.DUEL_SPEED_256`, `HV2.DUEL_COLORS_256`,
`HV2.DUEL_LEAVE_256`, `HV2.DUEL_PROMPT_FAIL_256` (item 3). Full
evidence: the 256 package REPORT.md; harness
`~/workspace/hollow-veil-256-harness/`.

### Item 1 — battle skills announced "done" that did nothing (`HV2.BATTLE_SKILLS_256`)

Lara: "Some of the skills aren't working as described, I'll use one in
a battle and nothing happens, especially the ones that are supposed
to be used against groups like wide sweep and split the rail. It will
say skill done, but nothing happens."

Root causes, all in the old resolution path: the battle menu's
`doSkill` delegated to the FIELD caster (`G.cast`), and —

1. **World distance.** The field caster strikes by pixel distance from
   the hero (melee/sweep 70–78px, cone 90px). A battle pack stands
   where it gathered — packmates up to 520px away are never
   repositioned — so Wide Sweep, Powder Burn, Scatter, Hymn of the
   Fork, True Verse and Open the Mark only ever clipped the nearest
   foe. Reproduced on 255: Wide Sweep vs a pack at 60/200/300px dealt
   [16, 0, 0].
2. **Unhandled effect families.** `aria`, `hex`, `trap`, `zone`,
   `wardZone`, `tauntPull`, `overcharge`, `stance`, `selfHex` and
   `nextCharmFree` have no handler anywhere in the field caster, so
   Trap Line, Shape-Note, Name-Taking, Call the Meeting, Draw the
   Thin Place, Inscribe Ward, Maker's Mark and both stances were
   inert by construction — the stances didn't even spend the turn or
   log a line.
3. **Dropped riders.** Split the Rail's knockdown, Killing Stroke's
   threshold bonus, Double Tap's second shot, Guard Break's stagger,
   Talk the Fire Out's heal, Shot and Patch's cleanse, Nightshade's
   sleep chance, Last Round's crit/free-load and Open the Mark's
   self-hex were all silently ignored by the field caster.
4. **The "done" lie.** `cast()` pays the cost and starts the cooldown
   BEFORE effects run, so `doSkill`'s "paid" test passed even when
   the effect no-oped: turn spent, cost charged, log said "done."
5. **No battle translation.** Statuses that landed (root, slow,
   chill) never gated a foe's battle action — `enemyAct` only reads
   the `_tb*` flags that ally/boss code sets — so Binding Vine/Word
   and Bind Spirit "held" nothing in a battle.

Fix: `doSkill256`, a battle-native resolver inside the battle module.
Single strikes hit the marked foe; sweeps/cones/spreads/novas hit
every living foe in the pack; riders land as their descriptions say
(control riders use the battle's own `_tbRoot`/`_tbStagger`/`_tbSlow`
flags, and `enemyAct` now also honours carried root/sleep/slow/chill/
stagger statuses); buffs (Shape-Note, Maker's Mark, stances, Draw
the Thin Place) are tracked against battle actions and strengthen
battle strikes and plain Attacks. Hard rule: a skill that changes
nothing observable refunds its cost and cooldown and does NOT spend
the turn; refusals (cooling, can't pay, no living foe) spend nothing
and say why in plain words. Costs charge exactly once. The field
caster is untouched — field behaviour of these skills is unchanged
(the unhandled families are inert in the field too; that is
pre-existing and flagged in REPORT.md, out of scope here). Aimed
Shot now hits its described single target (the marked foe) instead
of everything within 300px.

### Item 2 — fast travel refusals were silent (`HV2.FAST_TRAVEL_REASONS_256`)

Lara: "Sometimes I'm able to fast travel but sometimes I'm not.
Currently in the flowering glade where the Snawfus is at, and I
can't fast travel to the crossroads."

Diagnosis: the gates are the game's design, not a bug — the roads
only run between the seven campfires (`FAST_TRAVEL_CAMPS`; the
Crossroads is not one), and the Flowering Glade is on the fast-travel
layer's own no-road-out list (`TRAVEL_BLOCK_FROM`). But the County
Map's place card simply hid the "Take the road" button and left its
status line empty, so every refusal was silent and read as
intermittent breakage. No gate changes: `HV2.fastTravelBlock256`
mirrors `canFastTravel` check by check and returns the plain-words
reason for the first gate that refuses (not a camp, not yet walked,
no road out of here, a shut way, something too close, the hard
road's rested-fire rule), and the map card — edited in place — now
prints that reason in its status line whenever the road is refused.
Harness sweep: all 33 origins × 10 destinations — every allowed pair
travels, every refused pair carries a reason.

### Item 3 — the banjo duel: speed, colours, no way out, slow fail

Lara: "The speed is way too fast and can you color code the letters
to match the notes on the scale. Also it wouldn't let me back out or
have the fork take me for a while like it usually does when I fail."

- **Speed (`HV2.DUEL_SPEED_256`).** Note crossing time came from
  `diff252`: `max(.95, 1.8 − .2·tier − .06·heat)` seconds. The whole
  curve shifts down in speed (up in time) with the same ramp shape:
  `max(1.5, 2.6 − .2·tier − .06·heat)`. Lesson tier (Tamsen's annie):
  1.8s → 2.6s fresh, 1.44s → 2.24s hot. Top tier floor: .95s → 1.5s.
- **Colours (`HV2.DUEL_COLORS_256`).** Each of the five strings now
  owns a colour — D #FF6B35, G #FFC53D, B #51CF66, d #4DABF7,
  g #DA77F2 — worn consistently by the falling notes, the lane
  letters on the scale, the strike rings and the pad letters, in the
  highway and the staff view alike. Letters stay; colour is an
  addition. The stranger's note keeps its haint-blue.
- **Backing out (`HV2.DUEL_LEAVE_256`).** There was no exit control
  at all: the duel bar ignores pointer input, the duel replaces the
  touch controls (MENU included), and the keyboard handler only knew
  the string keys. A started duel could only end in a win or in the
  song playing out. Now a visible "✕ Leave the duel" button sits on
  the duel bar (Escape works too): leaving books nothing — no
  result, no journal, no night spent — and the duel can be taken up
  again from the top.
- **Prompt fail (`HV2.DUEL_PROMPT_FAIL_256`).** Build 252 moved all
  booking to the end of the whole song sequence ("nothing ends the
  duel mid-song"), so a failing player in the Fiddler's six-tune
  ladder had to sit through up to 24 phrases before the fork took
  her. The old bar now applies at the phrase line: a phrase with
  under half its notes answered is a lost phrase, three lost phrases
  end the night on the spot (the usual lose() — morning, wake, the
  "keeps you" toast), and two stranger echoes lose at once again.
  `finishDuel252` still books any duel that reaches the end.

### Packaging

- Build string 256 (`HV_BUILD_162`); cache `hv-final4-256`; new hv.js
  sha1 `c3ab6d3fda` filled into index.html (1×) + sw.js (2×).
  Harness: 123 checks in the 256 harness (118 pass; the four
  first-pass failures were harness calibration errors, corrected
  and re-verified green; one zero-console-error check recorded
  host-memory resource-load failures with zero JS page errors) +
  the 255 harness re-run 71/72 (the one failure is its own
  build-string assertion, now correctly reading 256) + the 254
  regression re-run 35/35, zero page errors
  (`~/workspace/hollow-veil-256-harness/`).

## Build 257 — Field skills that did nothing (Dec 30, 2026)

One switch: `HV2.FIELD_SKILLS_257` (default ON; false restores Build 256
field behaviour exactly). Appended layer at the end of `hv.js`, plus one
in-place hook in `Game.cast` (`HV2._freeCast257===id&&(cost.veil=0)`,
inert unless the layer sets it). Full numbers: `REPORT.md`.

Build 256 fixed these skills in battle and left the field caster alone.
`applySkillEffect` had no handler for ten effect families, so eleven
skills took their cost and cooldown in the open world and did nothing (or
dropped their rider).

- **trap** (Trap Line): one snare on the ground at the hero, 30s. The
  first foe within 22px takes the damage and is rooted; then it is spent.
- **aria** (Shape-Note): +pow / +crit for the hero, and for a companion
  within 140px.
- **hex** (Name-Taking): nearest foe within 160px. Damage to it is divided
  by `defMul`; damage it deals is multiplied by `powMul`.
- **tauntPull** (Call the Meeting): foes in the radius come 40px nearer,
  never inside 48px. Bosses are not pulled. Ward for the duration.
- **zone** (Draw the Thin Place): a ring on the ground. Spirit-element
  skills cast from inside it are multiplied; haints inside it are lit.
- **wardZone** (Inscribe Ward): a ring that gives ward while stood in.
- **overcharge** (Maker's Mark): +pow and +light for 12s.
- **stance** (Post-Oak, Bald Knobber): a real toggle. One at a time;
  letting go is free. Rides the save.
- **selfHex** (Open the Mark): the hero takes more for 6s.
- **nextCharmFree** (The Unwritten Verse): `flags._charmFree257`; the next
  charm-tree cast costs 0 veil.

A cast of these families that would do nothing is refused or refunded in
full, and says why.

Battle is untouched: every hook stands aside while a battle is live.
**In normal play, touching a foe opens a battle, so the field's ward,
defence, thorns and self-hex terms only bite with
`HV2.TURNBASED_PROTO=false`.** See REPORT.md.

### Packaging

- Build string 257 (`HV_BUILD_162`); cache `hv-final4-257`; new hv.js
  sha1 `1b85d39f07` filled into index.html (1×) + sw.js (2×).
- Harness: 58 field checks; 70/70 field traces identical to 256 with the
  flag off; 35/35 battle traces identical to 256 with it on; zero page or
  console errors.

## Build 258 — the hero's ward stops harm; the mark never sits on a corpse (Dec 30, 2026)

Four bug fixes on top of Build 257, one switch: `HV2.WARD_MARK_258`
(default ON; false restores Build 257 exactly). Numbers: `REPORT.md`.

- **Wards.** Cedar Smoke and every other ward the hero called up were
  ignored when a foe hit the hero, in battle and in the field:
  `Game._harmHero` read only the derived sheet, never the ward status. It
  now uses the two terms `resolveStrike` already gives a warded target:
  the status ward joins the ward figure in `hitDamage`, and a warded
  target takes 85% of the result. With a Build 257 ring as well, all the
  ward is added into one figure and the 85% is taken once. Foe-side wards
  are untouched.
- **The mark.** When the marked foe died of a burn or poison, or to a
  companion, the mark stayed on the corpse and Attack did nothing. The mark
  now moves to the first living foe and the log says "The mark moves to
  the …"; with nobody left it clears. Attack and Veil-shot check it again
  when pressed.
- **Burn and poison deaths.** A foe that died of a burn or poison at
  round's end got no "Down goes" line, its figure stayed standing, and its
  reward was lost if the hero then ran. It is now booked like any other
  death, once. If the hero falls in the same tick it is still a loss, with
  no reward for that foe.
- **Two wards at once.** The hero's wards shared one slot, so a weaker one
  cast second overwrote a stronger one. Each now keeps its own strength and
  its own time; the strongest standing one counts and they never add up.
  Letting a stance go no longer takes another ward with it.

### Packaging

- Build string 258 (`HV_BUILD_162`); cache `hv-final4-258`; new hv.js
  sha1 `54af6bdd6e` filled into index.html (1×) + sw.js (2×).

## Build 259 — the breathing goes in (Dec 31, 2026)

Presentation only. Kill switch: `HV2.IDLE_259` (default on; false is Build
258: the same stills, the same behaviour, no idle file fetched).

- **What plays.** 79 idle sets (branch `claude-idle-frames`), 50 frames, 2.5 s,
  straight through and looping, for the base standing pose of 35 creatures,
  27 townsfolk, 14 side views and the hero's three coats. Down poses and every
  special pose (Porch Haint, Snawfus, Last Harthall, Josie's fiddle, all
  walking and attack pictures) win as before.
- **Files.** `art/idle259/<sprite>.webp`, one sheet a set, 14.9 MB in all.
  NOT in sw.js: each is fetched when its sprite comes within about 300 px of
  the view, kept by the worker once seen, and let go from memory after 90 s
  unused. Do not add them to ASSETS or ART, or to `HV122_SPRITES`.
- **Until a sheet is in, or if it never comes,** the still is drawn.
- **The Howler** breathes in the battle panel only. On the field his still has
  its eyes set down in the sockets (a small box laid over the still when it is
  drawn; the art file is unchanged).
- **The hero and ally portraits** in the battle panel are canvases while they
  breathe. `data-r` and `TurnBattle.els.heroImg` / `allyImg` point at whichever
  element is on screen.
- **Six folk without a side set** keep their breathing front picture when the
  hero comes near.
- **motion.js** changed (one line each for foes and kids): a sprite breathing
  by its own frames is no longer also stretched by the patch's idle breath.
  The painter's own 1.2% stretch is off for the same sprites.

### Packaging

- Build string 259 (`HV_BUILD_162`); cache `hv-final4-259`; new hv.js
  sha1 `f43156a9df` filled into index.html (1×) + sw.js (2×); new motion.js
  sha1 `8d253e1c59` in index.html (1×) + sw.js (1×).
