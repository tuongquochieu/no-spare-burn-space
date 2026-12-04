// NO SPARE BURN — mission.js
// Burn plots, mission clocks and win/loss, with no DOM anywhere: the same
// code the browser plays is the code tests.js drives headless in Node.
// Delta-v is hull integrity here — spend it wrong and the map strands you.
globalThis.NSB = globalThis.NSB || {};

NSB.createMission = function createMission() {
  return {
    at: "start",
    dv: NSB.NUMBERS.startDv,
    t: 0,
    scanned: {},
    salvaged: false,
    rescued: false,
    survivorsAboard: 0,
    survivorsLost: false,
    assistPlotted: false,
    over: null,
    lastBurn: null,
    log: [],
  };
};

NSB.o2Left = function o2Left(state) {
  return Math.max(0, NSB.NUMBERS.shipO2Hours - state.t);
};

NSB.windowClosed = function windowClosed(state) {
  return state.t >= NSB.NUMBERS.windowCloseHours;
};

NSB.rescuePending = function rescuePending(state) {
  return !state.rescued && !state.survivorsLost;
};

NSB.homeLegGross = function homeLegGross(state, fromId) {
  let cost = NSB.legCost(fromId, "home");
  if (NSB.windowClosed(state)) cost += NSB.NUMBERS.windowSurchargeDv;
  return cost;
};

NSB.assistCredit = function assistCredit(state) {
  return state.assistPlotted ? NSB.NUMBERS.assistDv : 0;
};

NSB.salvageCredit = function salvageCredit(state) {
  return state.scanned.tank && !state.salvaged ? NSB.NUMBERS.salvageDv : 0;
};

// The dilemma equation: what finishing the mission still costs, counting
// only what scans have actually revealed. Unscanned salvage buys nothing.
NSB.needBreakdown = function needBreakdown(state) {
  const pending = NSB.rescuePending(state);
  const rescue = pending ? NSB.legCost(state.at, "wreck") : 0;
  const homeFrom = pending ? "wreck" : state.at;
  const home = state.at === "home" ? 0 : NSB.homeLegGross(state, homeFrom);
  const salvage = NSB.salvageCredit(state);
  const assist = NSB.assistCredit(state);
  const need = Math.max(0, rescue + home - salvage - assist);
  return {
    rescue: rescue,
    home: home,
    salvage: salvage,
    assist: assist,
    need: need,
    have: state.dv,
    short: Math.max(0, need - state.dv),
  };
};

NSB.shortfall = function shortfall(state) {
  return NSB.needBreakdown(state).short;
};

NSB.plotBurn = function plotBurn(state, toId) {
  if (state.over) return { ok: false, cost: 0, shortBy: 0, reason: "mission over" };
  if (toId === state.at) return { ok: false, cost: 0, shortBy: 0, reason: "already there" };
  let cost = NSB.legCost(state.at, toId);
  if (toId === "home") cost = NSB.homeLegGross(state, state.at) - NSB.assistCredit(state);
  if (cost > state.dv) {
    return { ok: false, cost: cost, shortBy: cost - state.dv, reason: "short " + (cost - state.dv) };
  }
  return { ok: true, cost: cost, shortBy: 0, reason: "" };
};

NSB.cheapestLegFrom = function cheapestLegFrom(state, fromId) {
  let best = Infinity;
  NSB.siteList().forEach(function (site) {
    if (site.id === fromId) return;
    const plot = NSB.plotBurnCostOnly(state, fromId, site.id);
    if (plot < best) best = plot;
  });
  return best;
};

NSB.plotBurnCostOnly = function plotBurnCostOnly(state, fromId, toId) {
  if (toId === "home") return NSB.homeLegGross(state, fromId) - NSB.assistCredit(state);
  return NSB.legCost(fromId, toId);
};

NSB.settleClocks = function settleClocks(state) {
  if (state.over) return state.over;
  if (state.at === "home") {
    state.over = state.survivorsAboard > 0 ? "full-win" : "cold-win";
    return state.over;
  }
  if (!state.rescued && state.t > NSB.NUMBERS.survivorDeadlineHours) {
    state.survivorsLost = true;
  }
  const reachableDv = state.dv + (state.at === "tank" && !state.salvaged ? NSB.NUMBERS.salvageDv : 0);
  if (reachableDv < NSB.cheapestLegFrom(state, state.at)) {
    state.over = "stranded";
    return state.over;
  }
  if (state.t >= NSB.NUMBERS.shipO2Hours) {
    state.over = "o2-loss";
    return state.over;
  }
  return null;
};

NSB.burn = function burn(state, toId) {
  const plot = NSB.plotBurn(state, toId);
  if (!plot.ok) return plot;
  const fromId = state.at;
  state.dv -= plot.cost;
  state.t += NSB.flightHours(plot.cost);
  state.at = toId;
  state.lastBurn = { from: fromId, to: toId, cost: plot.cost };
  if (toId === "home") state.assistPlotted = false;
  NSB.settleClocks(state);
  return { ok: true, cost: plot.cost, shortBy: 0, reason: "" };
};

NSB.wait = function wait(state) {
  if (state.over) return { ok: false, reason: "mission over" };
  state.t += NSB.NUMBERS.waitStepHours;
  NSB.settleClocks(state);
  return { ok: true, reason: "" };
};

NSB.score = function score(state) {
  return state.survivorsAboard * 1000 + state.dv + NSB.o2Left(state) * 10;
};

NSB.outcomeText = function outcomeText(state) {
  if (state.over === "full-win") return "HOME — EVERYONE ABOARD";
  if (state.over === "cold-win") return "HOME — COLD AND ALONE";
  if (state.over === "stranded") return "STRANDED — NO BURN LEFT";
  if (state.over === "o2-loss") return "O2 GONE — SIGNAL LOST";
  return "";
};
