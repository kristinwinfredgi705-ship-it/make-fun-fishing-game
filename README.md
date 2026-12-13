# Lantern Lake — 灯湖垂钓

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/kristinwinfredgi705-ship-it/make-fun-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/kristinwinfredgi705-ship-it/make-fun-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One lake, one lantern, twelve fish — and something golden after dark.

You have ten casts, from dawn to night. Charge the cast and choose your
water: reed shallows for quick, honest fish, or the deep middle where
the heavy ones sulk — land in the gold PERFECT bracket and the bite
comes sooner. Watch the bobber: nibbles tease, striking at one startles
the fish (three scares and it is gone), and the real plunge is graded —
a perfect hook starts the fight already winning. Then fight the fish
home: reel with Space, lean against its surges as they build, listen
for the line to creak, and keep the tension out of the red while it
leaps and thrashes; a long fight tires the fish, and the last stretch
to the dock reels fast. Every catch is weighed against its own kind,
priced and entered in the log — missing species still hint where and
when to hunt them; coins buy better bait and rods at the tackle shop, a
daily quest pays a bonus, and the light itself changes what bites:
mist trout at dawn, ember koi at dusk, and the legendary Lantern
Keeper only follows a glowing lure at night. Rain, mist and clear
skies each fish differently, birdsong gives way to crickets, and your
best day is remembered between visits. At nightfall the day is graded
— total weight, heaviest and rarest fish, species found, perfect
hooks, coins earned against the goal.

## Play

Open `game/index.html` in a desktop browser — no build step, no
network, no libraries. All art is code-drawn canvas; all sound is
WebAudio synthesis (lake ambience, cast, plop, bite, reel, arpeggios).

- **Hold & release Space** (or mouse) — charge and cast; **◀ ▶** aim
- **Space** — hook the instant the bobber plunges
- **Hold Space** — reel; **◀ ▶** lean against the fish's surge
- **L** — catch log & tackle shop · **M** — mute

## How it is built

| File | Job |
| --- | --- |
| `game/src/fish.js` | Twelve original species, rarity, baits, rods, catch rolls |
| `game/src/lake.js` | Code-drawn sky, mountains, water, dock, angler, fish |
| `game/src/cast.js` | Power meter, bobber flight, zones, shadows, the bite |
| `game/src/fight.js` | Tension, surges, leaps, distance — the fight model |
| `game/src/render.js` | Scene composition: line, bobber, thrashing fish, HUD |
| `game/src/hud.js` | Top bar, meters, title, caught card, log/shop, summary |
| `game/src/input.js` | Keyboard + mouse + touch, unified |
| `game/src/audio.js` | WebAudio-synthesised ambience and effects |
| `game/src/main.js` | Day loop, quest, shop, screenshot staging |
| `main.ts` | Hands the entry in: copies `game/` + `screenshots/`, writes `dossier.json` |

Screenshots in `screenshots/` are real renders of the game itself,
staged with `?shot=cover|cast|fight|log&seed=1`.
