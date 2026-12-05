// NO SPARE BURN — discoveries.js
// Scans, surveys, harvests and rescue: the actions that rewrite the
// dilemma numbers. A scan costs telescope hours while oxygen drains, and
// what it reveals changes the next burn you plot — that is the exploration
// loop. Surveys bank data logs at a world; Cinder station buys the logs
// back as delta-v, so going further out can pay for the trip home.
globalThis.NSB = globalThis.NSB || {};

NSB.addLog = function addLog(state, text) {
  state.log.push({ hour: state.t, text: text });
  return state.log[state.log.length - 1];
};

NSB.scanReveal = function scanReveal(siteId) {
  if (siteId === "tank") return "SCAN TANK: +" + NSB.NUMBERS.salvageDv + " propellant aboard Kestrel";
  if (siteId === "giant") return "SCAN VESSA: slingshot −" + NSB.NUMBERS.assistDv + " on home legs";
  if (siteId === "wreck") return "SCAN WRECK: " + NSB.NUMBERS.survivorCount + " lifeboats, air until T+" + NSB.NUMBERS.survivorDeadlineHours + "h";
  if (siteId === "home") return "SCAN HOME: Haven Dock beacon strong, window until T+" + NSB.NUMBERS.windowCloseHours + "h";
  if (siteId === "mott") return "SCAN MOTT: ice shelf — survey, then harvest +" + NSB.SITES.mott.harvestDv + " Δv";
  if (siteId === "keel") return "SCAN KEEL: relay world — survey banks a data log";
  if (siteId === "cinder") return "SCAN CINDER: dock buys survey logs, +" + NSB.NUMBERS.dataDvEach + " Δv each (max " + NSB.NUMBERS.dataConvertCap + ")";
  if (siteId === "oxbow") return "SCAN OXBOW: rich veins +" + NSB.SITES.oxbow.harvestDv + " Δv — a long haul out";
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

// A survey is hands-on work at the world itself: the ship must be there,
// the world must be surveyable, and each world yields one data log.
NSB.survey = function survey(state) {
  if (state.over) return { ok: false, reason: "mission over" };
  const site = NSB.SITES[state.at];
  if (!site || !site.survey) return { ok: false, reason: "nothing to survey here" };
  if (state.surveyed[state.at]) return { ok: false, reason: "already surveyed" };
  state.surveyed[state.at] = true;
  state.data += 1;
  state.t += NSB.NUMBERS.surveyHours;
  const harvestNote = site.harvestDv ? " — harvest +" + site.harvestDv + " Δv ready" : "";
  NSB.addLog(state, "SURVEY " + site.label + ": data log banked (" + state.data + " held)" + harvestNote);
  NSB.settleClocks(state);
  return { ok: true, reason: "" };
};

// Harvest turns a surveyed ice shelf or rock vein into propellant mass.
NSB.harvest = function harvest(state) {
  if (state.over) return { ok: false, reason: "mission over" };
  const site = NSB.SITES[state.at];
  if (!site || !site.harvestDv) return { ok: false, reason: "nothing to harvest here" };
  if (!state.surveyed[state.at]) return { ok: false, reason: "survey first" };
  if (state.harvested[state.at]) return { ok: false, reason: "already harvested" };
  state.harvested[state.at] = true;
  state.dv += site.harvestDv;
  NSB.addLog(state, "HARVEST " + site.label + ": +" + site.harvestDv + " Δv loaded");
  NSB.settleClocks(state);
  return { ok: true, reason: "" };
};

// Cinder station buys banked survey logs as delta-v, up to the mission
// cap. Logs past the cap stay aboard as score, not propellant.
NSB.convert = function convert(state) {
  if (state.over) return { ok: false, reason: "mission over" };
  if (state.at !== "cinder") return { ok: false, reason: "dock at Cinder first" };
  const payable = NSB.dataPayable(state);
  if (payable <= 0) return { ok: false, reason: state.data > 0 ? "Cinder's quota is full" : "no data logs aboard" };
  const paid = payable * NSB.NUMBERS.dataDvEach;
  state.data -= payable;
  state.converted += payable;
  state.dv += paid;
  NSB.addLog(state, "CONVERT: " + payable + " log" + (payable > 1 ? "s" : "") + " sold for +" + paid + " Δv");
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
