# Build 258 — wards that work, a mark that moves

Branch `claude-258-ward-mark-fixes`, on top of Build 257 (`0494221`).
Switch: `HV2.WARD_MARK_258` (off = Build 257). hv.js SHA-1 starts `54af6bdd6e`.
The Build 257 report follows below, unchanged.

## Fix 1 — hero wards

Same foe, same roll (no crit), sheet defence 9 and ward 4. Battle hits came from
the foe's own turn after a skill picked from the menu; field hits from a foe's
swing in the running game with real-time combat on.

| Hit on the hero | 257 | 258 |
|---|---|---|
| Battle, no ward (ordinary / heavy foe) | 8 / 263 | 8 / 263 |
| Battle, Cedar Smoke (28) | 8 / 263 | 4 / 129 |
| Field, no ward | 8 / 263 | 8 / 263 |
| Field, Cedar Smoke (28) | 8 / 263 | 4 / 129 |
| Field, Inscribe Ward ring only (30) | 147 | 147 |
| Field, ring + Cedar Smoke | 147 | 88 |

Reference: the game's own `resolveStrike` on a target with the same sheet gives
263 unwarded, 129 with ward 28, and **88** with one ward of 58. The overlap case
matches that exactly, so nothing is counted twice.

**How the overlap works:** the ring's ward and the status ward are added into the
one ward figure of the one damage roll; the 15% off for a warded target is taken
once. Call the Meeting's field ward is skipped in the new sum because 257 has
already added it (179 before and after).

## Fix 2 — the mark

| Case | 257 | 258 |
|---|---|---|
| Marked foe burns to death at round's end, Attack pressed | 0 damage, no action, no line | "The mark moves to the middle woods hog.", 12 damage, 1 action |
| Marked foe killed by Attack | mark moved, no line | mark moves, line printed, next Attack 12 |
| Marked foe killed by Sheriff Wren | mark stuck, Attack 0 | mark moves, line printed, Attack 12 |
| Attack pressed on a dead mark | 0 | 12 |
| Last foe dies | mark left on it | mark clears, battle won |

## Fix 3 — burn and poison deaths (added at the owner's request)

A foe worth 9 XP and 5 coin dies of its burn at round's end. Poison gave the
same numbers.

| | 257 | 258 |
|---|---|---|
| Log | nothing | "Down goes the left-hand woods hog." |
| Figure | stays standing | falls |
| Hero then runs: kills / XP / coin | 0 / 0 / 0 | 1 / 9 / 7 |
| Hero then wins: kills | the battle stalled on the dead mark | 2 for 2 foes, so paid once |
| Hero and foe both die in the same tick | loss | loss, no reward |

## Fix 4 — a weaker ward no longer replaces a stronger one (owner's request)

Hits from the same heavy foe; 263 with no ward.

| Case | Ward in 257 | Ward in 258 | Hit in 258 |
|---|---|---|---|
| Field: Cedar Smoke 28, then 16 | 16 | 28 | 129 |
| Field: Cedar Smoke 16, then 28 | 28 | 28 | 129 |
| Same Cedar Smoke twice | 28 | 28, one entry | 129 |
| Battle: Cedar Smoke 28, then Post-Oak 10 | 10 | 28 | 129 |
| Battle: the same, then Post-Oak let go | none | 28 | 129 |
| Battle: Cedar Smoke 28, then Bald Knobber −4 | −4 | 28 − 4 | 137 |
| Battle: Cedar Smoke 28, then Call the Meeting 18 | 18 | 28 | 83 (the crowded foes also hit softer) |

## Regression

- 258 switch off: 70/70 field traces and 35/35 battles identical to 257, and
  every row above goes back to its 257 number.
- All 58 of the Build 257 field checks pass on 258 with the switch on.
- Wide Sweep on a pack of three: 17, 17, 17, same as 257. A full three-foe
  battle fought to a win, 3 kills booked.
- Zero page or console errors. Not tested on a phone.

## Judgement calls

1. **Battles get easier for warded heroes.** The battle versions of Inscribe
   Ward, Call the Meeting and Post-Oak Stance use the same ward status, so they
   now work too (Inscribe Ward: 263 → 125).
2. Bald Knobber Stance in battle is stored as a ward of −4. It now costs what it
   says (263 → 294), and does not get the 15% off, which would have turned a
   lowered guard into protection.
3. Field buffs still do not carry into a battle, except an ordinary ward such as
   Cedar Smoke, which was always the same status in both places.
4. Veil-shot had the same dead button as Attack, so it got the same check.
5. The 15% off comes before the haint ward and the tutorial damage cap.
6. If the hero dies in the same tick as the foe, that foe pays nothing: a
   level-up there would heal the hero out of a lost fight.
7. Two wards never add up: the strongest standing one counts. Each runs its own
   time. Before, a strong ward cast over a longer weak one also borrowed its
   longer time; it no longer does. The Build 257 ground ring still adds, as before.

## Found, not fixed

- In battle, the game remembers a stance after the fight ends. If you finish a
  battle holding one, using that stance first in the next battle lifts it
  instead of setting it.
- Cedar Smoke's extra protection against haints is still read by nothing.
- Build 257's report below lists wards and the dead Attack button as broken. Both
  are fixed here.

---

# Build 257 — field skills that did nothing

Branch `claude-257-field-skills`, from main at Build 256 (`801db83`).
Switch: `HV2.FIELD_SKILLS_257` (off = Build 256 field behaviour).
hv.js SHA-1 starts `1b85d39f07`. The commit hash is in the hand-off message (a
file cannot hold the hash of its own commit).

## Read this first

**In the shipped game, touching a foe in the open world starts a battle, and
battle is frozen for this build.** So all 11 skills now do what they say in the
field, but some field terms rarely get a chance to matter in normal play:

- Felt in normal play: the snare; the pull; stance speed; the brighter lantern;
  the lit haints; the free charm; and Shape-Note, Maker's Mark, stance crit and
  Name-Taking on the Veil-shot opener and on companion hits.
- Only felt with real-time combat on (`HV2.TURNBASED_PROTO=false`): ward,
  stance defence, thorns, Open the Mark's "thinner", and Name-Taking's "hits
  softer". In normal play no foe harms the hero outside a battle.
- An area skill's first hit opens the battle and deals 0, as in 256. The Thin
  Place multiplier therefore shows on the second and later foes caught.
- No field buff carries into a battle.

Numbers marked RT below were measured with real-time combat on.

## Per skill (top rank, level 20 test hero, real `G.cast`)

Before, on 256: all eleven charged cost and cooldown; the effect was missing.

| Skill | What happens now | Measured |
|---|---|---|
| Trap Line | Snare at the hero's feet; first foe to step in is hurt and held | Hog walked 90px, sprung at 20.6px: HP 100000 → 99960 (40), held 3.2s with 0px moved, then moved on; second foe untouched; expires at 30s |
| Shape-Note | +9 power, +9 crit; companion too | RT swing 12 → 19; a roll of .10 went from no crit (12) to crit (31); Wren 33 → 42, or 33 if beyond 140px; back to 12 after 14s |
| Name-Taking | Nearest foe within 160px takes more, hits softer | RT dealt to it 12 → 17 (÷.70); dealt by it 263 → 237 (×.9), ordinary hog 8 → 7, unhexed control 8. No target: 0 veil, 0 cooldown, "Name-Taking — no foe near enough to name." |
| Call the Meeting | Lesser foes come a step in; ward +18 for 5s | Gaps 150 → 110, 70 → 48, 40 → 40; out of reach 230 → 230; boss 150 → 150. RT hit taken 263 → 179 |
| Draw the Thin Place | Ring: spirit skills ×1.5, haints lit | RT Open the Mark 27 outside, 40 inside; Wide Sweep 17 both; 1 of 2 haints lit (the one inside); 14s |
| Inscribe Ward | Ring: +30 ward while inside | RT hit taken 263 → 147 inside, 263 at 81px out; 28s |
| Maker's Mark | +8 power, +16 light for 12s | RT swing 12 → 19 → 12; lantern radius 282 → 329 → 278 (flicker included) |
| Post-Oak Stance | Slower, sturdier, thorns | Walk 116 → 102.1 px/s; RT hit 263 → 208; took 208, gave back 25; charge took 281, gave 34; bolt gave 0. Lifted: 116 and 263 again, nothing charged |
| Bald Knobber Stance | Faster, sharper, softer | Walk 116 → 123.0 px/s; RT roll of .15 went 12 → 19 (crit); hit taken 263 → 294; replaces the other stance |
| Open the Mark | Rider lands: hero takes more for 6s | Nova 27; RT hit taken 263 → 310 (÷.85), then 263 |
| The Unwritten Verse | Next charm is free | Shape-Note cost 0 with 3 veil left, line says "free"; the one after cost 8. A non-charm skill or a refused charm does not use it up |

Default mode, Veil-shot opener: 12 plain, 17 on a hexed foe, 19 with
Shape-Note, 19 with Maker's Mark.

## Other proof

- Field, switch off: 70 of 70 scripted traces identical to 256 (all 35 active
  skills, turn-based and real-time).
- Battle, switch on: 35 of 35 seeded battles identical to 256, including 35 of
  35 entered carrying field buffs and hexes. 34 reached the win; the other
  stalls the same way on 256 (first item under "Found broken").
- 58 field checks pass. Zero page or console errors in every 257 run.
- Not tested: a phone, a live service-worker update, or every area.

## Files changed

`hv.js`, `index.html`, `sw.js`, `PATCHES.md`, `REPORT.md`. No art.

## Judgement calls

1. Battle frozen was read strictly: no field buff or hex counts in a battle.
   One edge: when a field cast's own first hit opens the battle, that same
   cast's remaining hits still use field terms.
2. Bosses are not pulled by Call the Meeting. The brief says "every foe"; the
   skill text says "lesser foes". Followed the text.
3. Pull is 40px, stopping at 48px, just past a foe's 44px reach.
4. Snare trigger radius 22px. Any hostile springs it, haints included.
5. Name-Taking reaches 160px, the field caster's default.
6. **There is no existing haint-reveal drawing.** Veil Sight's reveal effects
   are read by nothing. Used the game's own glow and foe-light instead.
7. Lifting a stance costs nothing and works even while it cools.
8. Stances ride the save (statuses are saved). Dying clears them. Snare and
   rings are not saved and vanish on leaving the area.
9. Thorns answer melee blows and charges, not bolts, howls or ground hazards;
   at least 1 damage.
10. A companion's hits gain the power, and a crit chance at ×1.6. Companions
    cannot be hurt, so ward on them is recorded but has nothing to stop.
11. Recasting a ring replaces the old one.
12. The free charm is kept apart from battle's own free-charm flag, so neither
    leaks into the other.
13. The new wards use their own status names, so older ward skills behave as
    before.
14. A cleansing item no longer strips your own buffs from these skills; it
    would have dropped a stance silently.
15. Open the Mark and The Unwritten Verse still charge with no foe near: their
    riders do land.
16. Each cast prints one plain line saying what happened.

## Found broken, not fixed

- **Battle: Attack goes dead when the marked foe dies of burn or poison at
  round's end.** The mark stays on the corpse and Attack does nothing until
  another foe is tapped. Reproduced on 256.
- **Ward statuses on the hero stop no damage, in battle or field.** On 256 a +50
  ward left a 263 hit at 263 in both. This covers Cedar Smoke and the battle
  versions of Inscribe Ward, Call the Meeting and Post-Oak's defence.
- Veil Sight's "see the haints" part does nothing (see 6).
- The field caster still drops other riders: bonus against haints, haint stun
  (The Unwritten Verse), knockdown, second shot, sleep chance.
- The charm-cost discount applies to every skill tree, not only charms.
- The Build 220 stand-down guard on strikes reads its arguments one place off;
  a second guard on damage covers it.
