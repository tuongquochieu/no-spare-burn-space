// NO SPARE BURN — discoveries.js
// Scans, salvage and rescue: the actions that rewrite the dilemma numbers.
// A scan costs telescope hours while oxygen drains, and what it reveals
// changes the next burn you plot — that is the exploration loop.
globalThis.NSB = globalThis.NSB || {};

NSB.addLog = function addLog(state, text) {
  state.log.push({ hour: state.t, text: text });
  return state.log[state.log.length - 1];
};

NSB.scanReveal = function scanReveal(siteId) {
  if (siteId === "tank") return "SCAN TANK: +" + NSB.NUMBERS.salvageDv + " propellant aboard Kestrel";
  if (siteId === "giant") return "SCAN GIANT: Vessa slingshot −" + NSB.NUMBERS.assistDv + " on home legs";
  if (siteId === "wreck") return "SCAN WRECK: " + NSB.NUMBERS.survivorCount + " lifeboats, air until T+" + NSB.NUMBERS.survivorDeadlineHours + "h";
  if (siteId === "home") return "SCAN HOME: Haven Dock beacon strong, window until T+" + NSB.NUMBERS.windowCloseHours + "h";
  return "SCAN " + NSB.SITES[siteId].label + ": nothing new";
};

NSB.scan = function scan(state, siteId) {
  if (state.over) return { ok: false, reason: "mission over" };
  if (state.scanned[siteId]) return { ok: false, reason: "already scanned" };
  state.scanned[siteId] = true;
  state.t += NSB.NUMBERS.scanHours;
  NSB.addLog(state, NSB.scanReveal(siteId));
  NSB.settleClocks(state);
  return { ok: true, reason: "" };
};

NSB.salvage = function salvage(state) {
  if (state.over) return { ok: false, reason: "mission over" };
  if (state.at !== "tank") return { ok: false, reason: "not at the tanker" };
  if (!state.scanned.tank) return { ok: false, reason: "scan the tanker first" };
  if (state.salvaged) return { ok: false, reason: "tanks already dry" };
  state.salvaged = true;
  state.dv += NSB.NUMBERS.salvageDv;
  NSB.addLog(state, "SALVAGE: +" + NSB.NUMBERS.salvageDv + " Δv pumped from Kestrel");
  NSB.settleClocks(state);
  return { ok: true, reason: "" };
};

NSB.rescue = function rescue(state) {
  if (state.over) return { ok: false, reason: "mission over" };
  if (state.at !== "wreck") return { ok: false, reason: "not at the wreck" };
  if (state.rescued) return { ok: false, reason: "lifeboats already checked" };
  state.rescued = true;
  if (state.t <= NSB.NUMBERS.survivorDeadlineHours) {
    state.survivorsAboard = NSB.NUMBERS.survivorCount;
    const spare = NSB.NUMBERS.survivorDeadlineHours - state.t;
    NSB.addLog(state, "RESCUE: " + NSB.NUMBERS.survivorCount + " survivors aboard Kite, " + spare + "h of air to spare");
  } else {
    state.survivorsLost = true;
    const late = state.t - NSB.NUMBERS.survivorDeadlineHours;
    NSB.addLog(state, "RESCUE TOO LATE: lifeboats silent " + late + "h past their air");
  }
  NSB.settleClocks(state);
  return { ok: true, reason: "" };
};

NSB.plotAssist = function plotAssist(state) {
  if (state.over) return { ok: false, reason: "mission over" };
  if (!state.scanned.giant) return { ok: false, reason: "scan Vessa first" };
  if (state.assistPlotted) return { ok: false, reason: "assist already plotted" };
  state.assistPlotted = true;
  NSB.addLog(state, "ASSIST PLOTTED: Vessa bends the home leg −" + NSB.NUMBERS.assistDv);
  return { ok: true, reason: "" };
};

NSB.unplotAssist = function unplotAssist(state) {
  if (!state.assistPlotted) return { ok: false, reason: "no assist plotted" };
  state.assistPlotted = false;
  NSB.addLog(state, "ASSIST CLEARED: flying the direct home leg");
  return { ok: true, reason: "" };
};
