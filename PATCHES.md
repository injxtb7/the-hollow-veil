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
