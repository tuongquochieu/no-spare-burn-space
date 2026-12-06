# NO SPARE BURN — 4,400 Needed, 3,100 in the Tank

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/tuongquochieu/no-spare-burn-space/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/tuongquochieu/no-spare-burn-space/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Entered in [make.fun's best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

A complete space exploration game in static files. You fly the survey
skiff **Kite** across a sector of nine labeled worlds. The liner
**SS Meridian** is drifting with six souls in lifeboats that hold air
until **T+24h**. Rescuing them and getting home needs **4,400 m/s** of
delta-v. Your tank holds **3,100**. You are **SHORT 1,300** — and the
whole game is erasing that number: survey worlds, harvest ice, sell
data logs at Cinder station, salvage the tanker, ride Vessa's gravity.
Two solution families win; neither fits in the tank you start with.

## Feature ledger

- **The equation, priced in the frame:** rescue 1,800 + home 2,600 =
  need 4,400 against 3,100 aboard — SHORT 1,300. Tanker salvage +900
  rewrites the forecast to SHORT 400; the Vessa assist −800 alone still
  shorts 500; salvage + assist together land with 400 spare. Four
  staged states prove it: the gameplay cover (tanker forecast with
  full HUD at 1024×640), home-plot refusal at the wreck, the
  all-six-home ledger, and the title poster.
- **Complete loop on one screen:** ship travelling course lines on a
  sector chart (HOME, WRECK, TANK, VESSA, CINDER station, MOTT ice,
  KEEL relay, OXBOW rock), delta-v / oxygen / clock / souls / data
  counters, and a discovery log recording every scan, survey, burn,
  harvest and rescue. Title card opens the game; the win banner closes
  it with a restart.
- **Fuel as a decision:** rescue 1,800 + home 2,600 = need 4,400 against
  3,100 aboard. Tanker salvage (+900) alone still shorts 400; the Vessa
  gravity assist (−800) alone still shorts 500; both together win with
  400 to spare. Flying straight home wins cold — and alone.
- **A second solution family:** the survey economy. Survey MOTT and
  harvest its ice (+400), salvage the tanker (+900), sell one data log
  at CINDER (+300) — and land with exactly 0 to spare. Assist plus a
  log without salvage still cannot finish; every shortcut family is
  priced and tested.
- **Discoveries change the next move:** scans cost 8h of oxygen and
  rewrite the equation live (SHORT 1,300 → 400 the moment the tanker
  answers; a Cinder scan prices banked logs into NEED on the spot).
  Salvage is refused before a scan; harvests need a survey first; the
  assist must be plotted.
- **Clocks with teeth:** ship oxygen 72h, survivor deadline T+24h, home
  window closes at T+44h (home legs +600 after). Burn the tank dry away
  from home and you strand; hold position and oxygen strands you slower.
- **Feel:** burns travel their course lines with plume, ghost positions
  and a velocity arrow 30° off the nose; scans answer with a reticle, a
  stamped value, a toast and a log line.
- **Structure:** `sites.js` holds every number; `mission.js` is DOM-free
  burn/clock maths; `discoveries.js` owns scan/survey/harvest/convert/
  salvage/rescue; `render.js` draws the chart; `ui.js` +
  `dilemma_card.js` own counters and the equation stack; `main.js`
  wires input, burn animation and staged shots.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`).
Click a world to burn there, or use the buttons: keys **1–8** burn,
**T/G/M** scan tanker/Vessa/Mott, **V** survey, **H** harvest, **C**
convert logs at Cinder, **S** salvage, **R** rescue, **A** plot assist,
**W** wait. Every button shows its price; a refused burn tells you the
shortfall. Win by docking at HOME — with everyone aboard for the full
win.

## Verify

`node game/src/tests.js` → **23 passed, 0 failed** (shortfall 1300;
cold win spare 500; tank-only short 400; assist-only short 500; both →
full win spare 400; strand at Δv 0; idle O2 loss; late rescue loses
survivors; window +600; scan/salvage gates; nine worlds all legs
priced; survey/harvest/convert gates; survey-economy win spare 0).

Screenshots are staged from real mission states via
`?shot=cover|branch|win|title&seed=1` (see `shots.json`).

## Why the numbers bite

Neither classic discovery wins alone, and the clocks punish dithering:
scanning both sites first (16h) still leaves 8h of lifeboat air, but
one idle WAIT too many closes the home window (+600) or silences the
lifeboats. The survey economy rewards going further out — MOTT's ice
and a Cinder log close the gap with nothing to spare — while OXBOW's
rich veins are priced as bait: the round trip eats the rescue margin.
Every shortcut is priced on the decision bar before you commit to it.
