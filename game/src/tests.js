// NO SPARE BURN — tests.js
// Headless teeth tests: node game/src/tests.js
// Loads the same classic scripts the browser plays and drives the mission
// maths directly. Every number on the cover is pinned by a check here.
// Checks 1–17 pin the original mission teeth; 18–23 pin the survey
// economy (nine worlds, survey/harvest/convert, the alternate win).
const fs = require("fs");
const path = require("path");
const vm = require("vm");

["sites.js", "mission.js", "discoveries.js"].forEach(function (file) {
  const code = fs.readFileSync(path.join(__dirname, file), "utf8");
  vm.runInThisContext(code, { filename: file });
});

let passed = 0;
let failed = 0;

function check(name, condition) {
  if (condition) {
    passed += 1;
    console.log("PASS " + name);
  } else {
    failed += 1;
    console.log("FAIL " + name);
  }
}

function fresh() {
  return NSB.createMission();
}

// 1. The hero equation: need 4400, have 3100, short 1300.
{
  const s = fresh();
  const b = NSB.needBreakdown(s);
  check("shortfall at start is 1300 (need 4400, have 3100)", b.need === 4400 && b.have === 3100 && b.short === 1300);
}

// 2. Flying straight home wins cold with 500 to spare.
{
  const s = fresh();
  const r = NSB.burn(s, "home");
  check("direct home: cold win, spare 500", r.ok && s.over === "cold-win" && s.dv === 500);
}

// 3. Rescue alone cannot get home: the home plot is refused, short 1300.
{
  const s = fresh();
  NSB.burn(s, "wreck");
  NSB.rescue(s);
  const plot = NSB.plotBurn(s, "home");
  check("rescue alone: home plot SHORT 1300, burn refused", !plot.ok && plot.shortBy === 1300 && NSB.shortfall(s) === 1300);
}

// 4. Tanker salvage alone still leaves the mission 400 short.
{
  const s = fresh();
  NSB.scan(s, "tank");
  NSB.burn(s, "wreck");
  NSB.rescue(s);
  NSB.burn(s, "tank");
  NSB.salvage(s);
  check("tank alone: short 400", NSB.shortfall(s) === 400 && s.survivorsAboard === 6);
}

// 5. The Vessa assist alone still leaves the mission 500 short.
{
  const s = fresh();
  NSB.scan(s, "giant");
  NSB.burn(s, "wreck");
  NSB.rescue(s);
  NSB.plotAssist(s);
  const plot = NSB.plotBurn(s, "home");
  check("assist alone: short 500", NSB.shortfall(s) === 500 && !plot.ok && plot.cost === 1800);
}

// 6. Rescue + salvage + assist together: full win with 400 spare.
{
  const s = fresh();
  NSB.scan(s, "tank");
  NSB.scan(s, "giant");
  NSB.burn(s, "wreck");
  NSB.rescue(s);
  NSB.burn(s, "tank");
  NSB.salvage(s);
  NSB.plotAssist(s);
  const r = NSB.burn(s, "home");
  check("rescue + tank + assist: full win, spare 400", r.ok && s.over === "full-win" && s.dv === 400 && s.survivorsAboard === 6);
}

// 7. Bringing everyone home outscores flying home alone.
{
  const cold = fresh();
  NSB.burn(cold, "home");
  const full = fresh();
  NSB.scan(full, "tank");
  NSB.scan(full, "giant");
  NSB.burn(full, "wreck");
  NSB.rescue(full);
  NSB.burn(full, "tank");
  NSB.salvage(full);
  NSB.plotAssist(full);
  NSB.burn(full, "home");
  check("full win outscores cold win", NSB.score(full) > NSB.score(cold));
}

// 8. Burning the tank dry away from home strands the ship.
{
  const s = fresh();
  NSB.burn(s, "wreck");
  s.dv = 900;
  NSB.burn(s, "giant");
  check("burn loop: stranded at dv 0", s.dv === 0 && s.over === "stranded");
}

// 9. Holding position burns oxygen until life support fails.
{
  const s = fresh();
  for (let i = 0; i < 18 && !s.over; i += 1) NSB.wait(s);
  check("idle holds: O2 loss triggers", s.over === "o2-loss" && NSB.o2Left(s) === 0);
}

// 10. Arriving after the lifeboat deadline finds no survivors.
{
  const s = fresh();
  for (let i = 0; i < 7; i += 1) NSB.wait(s);
  NSB.burn(s, "wreck");
  NSB.rescue(s);
  check("late rescue: survivors lost", s.survivorsAboard === 0 && s.survivorsLost === true);
}

// 11. After the window closes the home leg costs 3200.
{
  const s = fresh();
  for (let i = 0; i < 11; i += 1) NSB.wait(s);
  check("window closed: home leg 3200", NSB.windowClosed(s) && NSB.homeLegGross(s, "start") === 3200);
}

// 12. Salvage needs the ship alongside the tanker.
{
  const s = fresh();
  const r = NSB.salvage(s);
  check("salvage refused away from tanker", !r.ok && s.dv === 3100);
}

// 13. Salvage needs a scan first: unscanned tanks give nothing.
{
  const s = fresh();
  NSB.burn(s, "tank");
  const r = NSB.salvage(s);
  check("salvage refused before scan", !r.ok && !s.salvaged);
}

// 14. Scan, dock, pump: salvage adds the full 900.
{
  const s = fresh();
  NSB.scan(s, "tank");
  NSB.burn(s, "tank");
  const r = NSB.salvage(s);
  check("salvage works after scan", r.ok && s.dv === 1700);
}

// 15. The telescope answers each site once.
{
  const s = fresh();
  const first = NSB.scan(s, "tank");
  const second = NSB.scan(s, "tank");
  check("second scan refused", first.ok && !second.ok && s.t === 8);
}

// 16. Standing at the wreck with survivors aboard: still 1300 short.
{
  const s = fresh();
  NSB.burn(s, "wreck");
  NSB.rescue(s);
  check("at wreck shortfall 1300", NSB.shortfall(s) === 1300 && s.dv === 1300);
}

// 17. After salvage the same mission is only 400 short.
{
  const s = fresh();
  NSB.scan(s, "tank");
  NSB.burn(s, "wreck");
  NSB.rescue(s);
  NSB.burn(s, "tank");
  NSB.salvage(s);
  check("after salvage shortfall 400", NSB.shortfall(s) === 400 && s.dv === 1500);
}

// 18. Nine labeled worlds, every pair priced: the breadth frame is real.
{
  const sites = NSB.siteList();
  let allPriced = sites.length === 9;
  sites.forEach(function (a) {
    sites.forEach(function (b) {
      if (a.id !== b.id && !isFinite(NSB.legCost(a.id, b.id))) allPriced = false;
    });
  });
  check("nine worlds, all 36 legs priced", allPriced && NSB.surveyWorlds().length === 3);
}

// 19. Survey banks one data log per world, and only on site.
{
  const s = fresh();
  const away = NSB.survey(s);
  NSB.burn(s, "mott");
  const first = NSB.survey(s);
  const second = NSB.survey(s);
  check("survey banks data on site, once per world", !away.ok && first.ok && !second.ok && s.data === 1 && s.t === 8);
}

// 20. Harvest pays only after a survey, and only once.
{
  const s = fresh();
  NSB.burn(s, "mott");
  const early = NSB.harvest(s);
  NSB.survey(s);
  const paid = NSB.harvest(s);
  const again = NSB.harvest(s);
  check("harvest +400 after survey, refused before and twice", !early.ok && paid.ok && !again.ok && s.dv === 2300);
}

// 21. Cinder buys logs at +300, capped at two per mission: three logs
// banked, two paid, the third stays aboard as score.
{
  const s = fresh();
  NSB.burn(s, "keel");
  NSB.survey(s);
  NSB.burn(s, "mott");
  NSB.survey(s);
  NSB.harvest(s);
  NSB.burn(s, "oxbow");
  NSB.survey(s);
  NSB.harvest(s);
  NSB.burn(s, "cinder");
  const before = s.dv;
  const r = NSB.convert(s);
  const again = NSB.convert(s);
  check("convert pays +600 for two logs, cap holds", r.ok && !again.ok && s.dv === before + 600 && s.data === 1 && s.converted === 2);
}

// 22. The survey-economy win: Mott harvest + salvage + one Cinder log
// lands everyone home with exactly 0 to spare, no assist needed.
{
  const s = fresh();
  NSB.scan(s, "tank");
  NSB.burn(s, "mott");
  NSB.survey(s);
  NSB.harvest(s);
  NSB.burn(s, "wreck");
  NSB.rescue(s);
  NSB.burn(s, "tank");
  NSB.salvage(s);
  NSB.burn(s, "cinder");
  NSB.convert(s);
  const r = NSB.burn(s, "home");
  check("survey economy: full win, spare 0", r.ok && s.over === "full-win" && s.dv === 0 && s.survivorsAboard === 6);
}

// 23. Assist + one Cinder log without salvage still cannot finish:
// the teeth keep biting on every shortcut family.
{
  const s = fresh();
  NSB.scan(s, "giant");
  NSB.burn(s, "keel");
  NSB.survey(s);
  NSB.burn(s, "wreck");
  NSB.rescue(s);
  NSB.plotAssist(s);
  const plot = NSB.plotBurn(s, "home");
  check("assist + log, no salvage: home still refused", !plot.ok && NSB.shortfall(s) > 0 && s.survivorsAboard === 6);
}

console.log("");
console.log(passed + " passed, " + failed + " failed");
process.exit(failed === 0 ? 0 : 1);
