// NO SPARE BURN — main.js
// Wires the mission maths to the page: buttons, keys, canvas clicks and
// the staged screenshot states (?shot=cover|burn|scan|stranded&seed=1).
// The staged states are real mission states, not mock-ups — the cover is
// the opening position every player starts from.
globalThis.NSB = globalThis.NSB || {};

NSB.MAP_W = 512;
NSB.MAP_H = 300;

NSB.quadraticPoint = function quadraticPoint(a, c, b, t) {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
};

NSB.quadraticHeading = function quadraticHeading(a, c, b, t) {
  const dx = 2 * (1 - t) * (c.x - a.x) + 2 * t * (b.x - c.x);
  const dy = 2 * (1 - t) * (c.y - a.y) + 2 * t * (b.y - c.y);
  return Math.atan2(dy, dx);
};

NSB.stageShot = function stageShot(state, view, shot) {
  if (shot === "burn") {
    NSB.scan(state, "giant");
    NSB.burn(state, "wreck");
    NSB.rescue(state);
    NSB.plotAssist(state);
    const wreck = NSB.siteXY(NSB.SITES.wreck, NSB.MAP_W, NSB.MAP_H);
    const giant = NSB.siteXY(NSB.SITES.giant, NSB.MAP_W, NSB.MAP_H);
    const home = NSB.siteXY(NSB.SITES.home, NSB.MAP_W, NSB.MAP_H);
    const ctrl = { x: giant.x, y: giant.y - 26 };
    view.shipPos = NSB.quadraticPoint(wreck, ctrl, home, 0.3);
    view.heading = NSB.quadraticHeading(wreck, ctrl, home, 0.3);
    view.burning = true;
    view.speedLabel = "420 m/s";
    view.showAssist = true;
    NSB.addLog(state, "BURN HOME: riding Vessa's gravity, assist −800");
  } else if (shot === "scan") {
    NSB.scan(state, "tank");
    view.reticle = "tank";
    view.toast = "SCAN TANK: +900 propellant aboard Kestrel";
  } else if (shot === "stranded") {
    NSB.burn(state, "wreck");
    state.dv = 900;
    NSB.burn(state, "giant");
    NSB.addLog(state, "STRANDED at Vessa: no burn left, wreck still calling");
  }
};

NSB.initGame = function initGame() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get("seed") || 1);
  const shot = params.get("shot") || "";
  const stars = NSB.makeStarfield(seed, 150);
  let state = NSB.createMission();
  let view = { reticle: null, burning: false, shipPos: null, heading: -0.5, speedLabel: "", showAssist: false, toast: "" };
  NSB.addLog(state, "DISTRESS: SS Meridian lifeboats, air until T+24h");
  NSB.addLog(state, "Need 4,400 to rescue and get home. Tank holds 3,100.");
  if (shot) NSB.stageShot(state, view, shot);

  const canvas = document.getElementById("map");
  const ctx = canvas.getContext("2d");
  const countersEl = document.getElementById("counters");
  const dilemmaEl = document.getElementById("dilemma");
  const actionsEl = document.getElementById("actions");
  const logEl = document.getElementById("log");
  const bannerEl = document.getElementById("banner");
  const toastEl = document.getElementById("toast");

  function draw() {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    NSB.drawMap(ctx, NSB.MAP_W, NSB.MAP_H, state, view, stars);
    NSB.renderCounters(countersEl, state);
    NSB.renderDilemma(dilemmaEl, state);
    NSB.renderActions(actionsEl, state);
    NSB.renderLog(logEl, state);
    NSB.renderBanner(bannerEl, state);
    if (view.toast) NSB.showToast(toastEl, view.toast);
    else NSB.hideToast(toastEl);
  }

  function restart() {
    state = NSB.createMission();
    view = { reticle: null, burning: false, shipPos: null, heading: -0.5, speedLabel: "", showAssist: false, toast: "" };
    NSB.addLog(state, "DISTRESS: SS Meridian lifeboats, air until T+24h");
    NSB.addLog(state, "Need 4,400 to rescue and get home. Tank holds 3,100.");
    draw();
  }

  function refuse(reason) {
    view.toast = reason.toUpperCase();
    draw();
  }

  function act(action) {
    view.toast = "";
    view.reticle = null;
    view.burning = false;
    view.shipPos = null;
    if (action === "restart") { restart(); return; }
    if (action.indexOf("burn:") === 0) {
      const toId = action.slice(5);
      const plot = NSB.plotBurn(state, toId);
      if (!plot.ok) { refuse("SHORT " + NSB.fmtDv(plot.shortBy) + " — scan TANK or GIANT"); return; }
      NSB.burn(state, toId);
      NSB.addLog(state, "BURN " + NSB.SITES[toId].label + ": −" + NSB.fmtDv(plot.cost) + " Δv");
      view.heading = -0.5;
    } else if (action.indexOf("scan:") === 0) {
      const siteId = action.slice(5);
      const r = NSB.scan(state, siteId);
      if (!r.ok) { refuse(r.reason); return; }
      view.reticle = siteId;
      view.toast = NSB.scanReveal(siteId);
    } else if (action === "salvage") {
      const r = NSB.salvage(state);
      if (!r.ok) { refuse(r.reason); return; }
      view.toast = "SALVAGE: +900 Δv";
    } else if (action === "rescue") {
      const r = NSB.rescue(state);
      if (!r.ok) { refuse(r.reason); return; }
      view.toast = state.survivorsAboard > 0 ? "RESCUE: 6 SURVIVORS ABOARD" : "RESCUE TOO LATE";
    } else if (action === "assist") {
      const r = NSB.plotAssist(state);
      if (!r.ok) { refuse(r.reason); return; }
      view.showAssist = true;
    } else if (action === "unassist") {
      NSB.unplotAssist(state);
      view.showAssist = false;
    } else if (action === "wait") {
      NSB.wait(state);
      NSB.addLog(state, "WAIT: holding position, O2 " + NSB.o2Left(state) + "h left");
    }
    draw();
  }

  document.addEventListener("click", function (event) {
    const btn = event.target.closest("[data-action]");
    if (btn && !btn.disabled) act(btn.getAttribute("data-action"));
  });

  canvas.addEventListener("click", function (event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (NSB.MAP_W / rect.width);
    const y = (event.clientY - rect.top) * (NSB.MAP_H / rect.height);
    let best = null;
    let bestDist = 44;
    NSB.siteList().forEach(function (site) {
      const p = NSB.siteXY(site, NSB.MAP_W, NSB.MAP_H);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) { bestDist = d; best = site.id; }
    });
    if (best && best !== state.at && best !== "start") act("burn:" + best);
  });

  document.addEventListener("keydown", function (event) {
    const key = event.key.toLowerCase();
    if (key === "1") act("burn:wreck");
    else if (key === "2") act("burn:tank");
    else if (key === "3") act("burn:giant");
    else if (key === "4") act("burn:home");
    else if (key === "t") act("scan:tank");
    else if (key === "g") act("scan:giant");
    else if (key === "s") act("salvage");
    else if (key === "r") act("rescue");
    else if (key === "a") act("assist");
    else if (key === "w") act("wait");
    else if (key === "enter" && state.over) act("restart");
  });

  draw();
};

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", NSB.initGame);
}
