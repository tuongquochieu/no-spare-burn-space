// NO SPARE BURN — sites.js
// The one place mission numbers live. Every other module reads from here,
// so the cover equation, the burn plots and the teeth tests can never drift
// apart: rescue 1800 + home 2600 = need 4400 against a 3100 tank.
globalThis.NSB = globalThis.NSB || {};

NSB.SITES = {
  start: { id: "start", label: "YOU", name: "Survey skiff Kite", x: 0.14, y: 0.62 },
  wreck: { id: "wreck", label: "WRECK", name: "SS Meridian, distressed", x: 0.42, y: 0.34 },
  tank: { id: "tank", label: "TANK", name: "Tanker Kestrel, derelict", x: 0.66, y: 0.58 },
  giant: { id: "giant", label: "GIANT", name: "Vessa, gas giant", x: 0.58, y: 0.21 },
  home: { id: "home", label: "HOME", name: "Haven Dock", x: 0.88, y: 0.3 },
};

// Direct burn costs in m/s of delta-v, keyed "from>to". Symmetric by design:
// a leg costs the same either way, so route maths stays honest on the map.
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
};

NSB.NUMBERS = {
  startDv: 3100, // delta-v in the tank at mission start
  salvageDv: 900, // propellant recovered from the tanker, once scanned
  assistDv: 800, // Vessa slingshot saving on a home leg, once scanned
  scanHours: 8, // telescope time per scan; oxygen burns while you look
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
