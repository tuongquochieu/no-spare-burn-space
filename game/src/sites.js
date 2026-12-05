// NO SPARE BURN — sites.js
// The one place mission numbers live. Every other module reads from here,
// so the cover equation, the burn plots and the teeth tests can never drift
// apart: rescue 1800 + home 2600 = need 4400 against a 3100 tank.
// Nine labeled worlds: the five mission sites plus four survey worlds
// (KEEL relay, MOTT ice, CINDER station, OXBOW outer rock) whose scans,
// surveys and harvests rewrite the route maths without moving the teeth.
globalThis.NSB = globalThis.NSB || {};

NSB.SITES = {
  start: { id: "start", label: "YOU", name: "Survey skiff Kite", kind: "ship", sub: "KITE", x: 0.1, y: 0.66 },
  keel: { id: "keel", label: "KEEL", name: "Keel relay", kind: "relay", sub: "RELAY", survey: true, x: 0.24, y: 0.44 },
  wreck: { id: "wreck", label: "WRECK", name: "SS Meridian, distressed", kind: "wreck", sub: "6 SOULS", x: 0.43, y: 0.4 },
  giant: { id: "giant", label: "VESSA", name: "Vessa, gas giant", kind: "giant", sub: "GAS GIANT", x: 0.62, y: 0.2 },
  mott: { id: "mott", label: "MOTT", name: "Mott ice shelf", kind: "ice", sub: "ICE WORLD", survey: true, harvestDv: 400, x: 0.58, y: 0.62 },
  tank: { id: "tank", label: "TANK", name: "Tanker Kestrel, derelict", kind: "tanker", sub: "DERELICT", x: 0.7, y: 0.68 },
  cinder: { id: "cinder", label: "CINDER", name: "Cinder station", kind: "station", sub: "STATION", x: 0.76, y: 0.42 },
  oxbow: { id: "oxbow", label: "OXBOW", name: "Oxbow outer rock", kind: "rock", sub: "OUTER ROCK", survey: true, harvestDv: 500, x: 0.24, y: 0.8 },
  home: { id: "home", label: "HOME", name: "Haven Dock", kind: "dock", sub: "HAVEN DOCK", x: 0.9, y: 0.26 },
};

// Direct burn costs in m/s of delta-v, keyed "from>to". Symmetric by design:
// a leg costs the same either way, so route maths stays honest on the map.
// The five mission legs are frozen by the teeth tests; survey-world legs
// price the detours that bank data and harvest ice.
NSB.LEGS = {
  "start>home": 2600,
  "start>wreck": 1800,
  "start>tank": 2300,
  "start>giant": 2100,
  "wreck>home": 2600,
  "wreck>tank": 700,
  "wreck>giant": 900,
  "tank>home": 1900,
  "tank>giant": 1100,
  "giant>home": 1500,
  "start>keel": 600,
  "start>mott": 1200,
  "start>cinder": 1700,
  "start>oxbow": 1500,
  "keel>wreck": 1200,
  "keel>mott": 700,
  "keel>cinder": 1000,
  "keel>tank": 1100,
  "keel>giant": 900,
  "keel>home": 1900,
  "keel>oxbow": 1300,
  "wreck>mott": 1000,
  "wreck>cinder": 1300,
  "wreck>oxbow": 1400,
  "giant>mott": 600,
  "giant>cinder": 1200,
  "giant>oxbow": 1000,
  "mott>tank": 600,
  "mott>cinder": 800,
  "mott>home": 1700,
  "mott>oxbow": 900,
  "tank>cinder": 700,
  "tank>oxbow": 1000,
  "cinder>home": 1100,
  "cinder>oxbow": 1200,
  "home>oxbow": 1700,
};

NSB.NUMBERS = {
  startDv: 3100, // delta-v in the tank at mission start
  salvageDv: 900, // propellant recovered from the tanker, once scanned
  assistDv: 800, // Vessa slingshot saving on a home leg, once scanned
  scanHours: 8, // telescope time per scan; oxygen burns while you look
  surveyHours: 4, // hands-on survey time at a world; banks one data log
  dataDvEach: 300, // delta-v Cinder pays per banked survey log
  dataConvertCap: 2, // logs Cinder will buy per mission (max +600)
  shipO2Hours: 72, // life-support endurance from mission start
  survivorDeadlineHours: 24, // wreck lifeboats hold air until this hour
  survivorCount: 6, // souls aboard the Meridian's lifeboats
  windowCloseHours: 44, // after this, home legs cost the late-window surcharge
  windowSurchargeDv: 600, // late-window penalty on any leg into HOME
  waitStepHours: 4, // one WAIT order
  burnSpeedPerHour: 300, // m/s of burn per hour of flight time
};

NSB.legKey = function legKey(fromId, toId) {
  const forward = fromId + ">" + toId;
  return forward in NSB.LEGS ? forward : toId + ">" + fromId;
};

NSB.legCost = function legCost(fromId, toId) {
  if (fromId === toId) return 0;
  const cost = NSB.LEGS[NSB.legKey(fromId, toId)];
  return typeof cost === "number" ? cost : Infinity;
};

NSB.flightHours = function flightHours(costDv) {
  return Math.max(1, Math.ceil(costDv / NSB.NUMBERS.burnSpeedPerHour));
};

NSB.siteList = function siteList() {
  return Object.keys(NSB.SITES).map(function (id) { return NSB.SITES[id]; });
};

NSB.surveyWorlds = function surveyWorlds() {
  return NSB.siteList().filter(function (site) { return site.survey; });
};
