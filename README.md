# NO SPARE BURN — 4,400 Needed, 3,100 in the Tank

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/tuongquochieu/no-spare-burn-space/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/tuongquochieu/no-spare-burn-space/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Entered in [make.fun's best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

A complete space exploration game in static files. You fly the survey
skiff **Kite**. The liner **SS Meridian** is drifting with six souls in
lifeboats that hold air until **T+24h**. Rescuing them and getting home
needs **4,400 m/s** of delta-v. Your tank holds **3,100**. You are
**SHORT 1,300** — and the whole game is erasing that number.

## Feature ledger

- **Complete loop on one screen:** ship on a star map (HOME, WRECK, TANK,
  GIANT), a delta-v resource figure, oxygen and clock counters, and a
  discovery log recording every scan, burn, salvage and rescue.
- **Fuel as a decision:** rescue 1,800 + home 2,600 = need 4,400 against
  3,100 aboard. Tanker salvage (+900) alone still shorts 400; the Vessa
  gravity assist (−800) alone still shorts 500; both together win with
  400 to spare. Flying straight home wins cold — and alone.
- **Discoveries change the next move:** scans cost 8h of oxygen and
  rewrite the equation live (SHORT 1,300 → 400 the moment the tanker
  answers). Salvage is refused before a scan; the assist must be plotted.
- **Clocks with teeth:** ship oxygen 72h, survivor deadline T+24h, home
  window closes at T+44h (home legs +600 after). Burn the tank dry away
  from home and you strand; hold position and oxygen strands you slower.
- **Feel:** burns draw plume against a velocity arrow 30° off the nose;
  scans answer with a reticle, a stamped value, a toast and a log line.
- **Structure:** `sites.js` holds every number; `mission.js` is DOM-free
  burn/clock maths; `discoveries.js` owns scan/salvage/rescue;
  `render.js` draws the map; `ui.js` + `dilemma_card.js` own counters
  and the equation stack; `main.js` wires input and staged shots.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`).
Click a site to burn there, or use the buttons: keys **1–4** burn,
**T/G** scan tanker/giant, **S** salvage, **R** rescue, **A** plot
assist, **W** wait. Every button shows its price; a refused burn tells
you the shortfall. Win by docking at HOME — with everyone aboard for
the full win.

## Verify

`node game/src/tests.js` → **17 passed, 0 failed** (shortfall 1300;
cold win spare 500; tank-only short 400; assist-only short 500; both →
full win spare 400; strand at Δv 0; idle O2 loss; late rescue loses
survivors; window +600; scan/salvage gates).

Screenshots are staged from real mission states via
`?shot=cover|burn|scan|stranded&seed=1` (see `shots.json`).

## Why the numbers bite

Neither discovery wins alone, and the clocks punish dithering: scanning
both sites first (16h) still leaves 8h of lifeboat air, but one idle
WAIT too many closes the home window (+600) or silences the lifeboats.
The winning line — scan, rescue, salvage, slingshot — lands with
400 Δv and 11h of oxygen to spare; every shortcut is priced on the
decision bar before you commit to it.
