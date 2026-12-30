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
