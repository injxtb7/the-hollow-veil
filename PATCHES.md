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
