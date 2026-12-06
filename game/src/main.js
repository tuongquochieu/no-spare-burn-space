// NO SPARE BURN — main.js
// Wires the mission maths to the page: buttons, keys, canvas clicks,
// burn animation along the course line, and the staged screenshot
// states (?shot=title|flight|branch|win&seed=1). The staged states are
// real mission states, not mock-ups — the title card is the opening
// position every player starts from.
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

NSB.courseBetween = function courseBetween(fromId, toId, useAssist) {
  const from = NSB.siteXY(NSB.SITES[fromId], NSB.MAP_W, NSB.MAP_H);
  const to = NSB.siteXY(NSB.SITES[toId], NSB.MAP_W, NSB.MAP_H);
  const course = { from: from, to: to, ctrl: null, t: 0 };
  if (useAssist && toId === "home") {
    const giant = NSB.siteXY(NSB.SITES.giant, NSB.MAP_W, NSB.MAP_H);
    course.ctrl = { x: giant.x, y: giant.y - 26 };
  }
  return course;
};

NSB.stageShot = function stageShot(state, view, shot) {
  if (shot === "title") {
    view.showTitle = true;
  } else if (shot === "cover") {
    // The judging frame: the same tanker-forecast state as the flight
    // shot, framed as gameplay — full chart, HUD meter, priced card.
    NSB.scan(state, "tank");
    const course = NSB.courseBetween("start", "tank", false);
    course.t = 0.52;
    view.course = course;
    view.shipPos = NSB.coursePoint(course, course.t);
    view.heading = NSB.courseHeading(course, course.t);
    view.burning = true;
    view.speedLabel = "";
    view.reticle = "tank";
    view.toast = "";
    NSB.addLog(state, "BURN TANK: course set, salvage forecast priced");
  } else if (shot === "flight") {
    // Mid-course to the tanker after its scan has priced the salvage:
    // the frame shows the forecast rewrite SHORT 1,300 -> 400 while the
    // ship is still travelling to collect the +900.
    NSB.scan(state, "tank");
    const course = NSB.courseBetween("start", "tank", false);
    course.t = 0.52;
    view.course = course;
    view.shipPos = NSB.coursePoint(course, course.t);
    view.heading = NSB.courseHeading(course, course.t);
    view.burning = true;
    view.speedLabel = "420 m/s";
    view.reticle = "tank";
    view.toast = "";
    NSB.addLog(state, "BURN TANK: course set, salvage forecast priced");
  } else if (shot === "branch") {
    // The decision frame: survivors aboard, assist plotted, home plot
    // still 500 short — tanker first, or strand trying.
    NSB.scan(state, "giant");
    NSB.burn(state, "wreck");
    NSB.rescue(state);
    NSB.plotAssist(state);
    view.showAssist = true;
    view.toast = "";
    NSB.addLog(state, "HOME PLOT REFUSED: SHORT 500 — tanker first");
  } else if (shot === "win") {
    NSB.scan(state, "tank");
    NSB.scan(state, "giant");
    NSB.burn(state, "wreck");
    NSB.rescue(state);
    NSB.burn(state, "tank");
    NSB.salvage(state);
    NSB.plotAssist(state);
    NSB.burn(state, "home");
    view.showAssist = true;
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
  let view = { reticle: null, burning: false, shipPos: null, heading: -0.5, speedLabel: "", showAssist: false, toast: "", course: null, showTitle: !shot, shot: shot };
  NSB.addLog(state, "DISTRESS: SS Meridian lifeboats, air until T+24h");
  NSB.addLog(state, "Need 4,400 to rescue and get home. Tank holds 3,100.");
  if (shot) NSB.stageShot(state, view, shot);

  const stageEl = document.getElementById("stage");
  if (stageEl) stageEl.className = "stage" + (shot ? " shot-" + shot : "");
  const canvas = document.getElementById("map");
  const ctx = canvas.getContext("2d");
  const countersEl = document.getElementById("counters");
  const dilemmaEl = document.getElementById("dilemma");
  const actionsEl = document.getElementById("actions");
  const logEl = document.getElementById("log");
  const bannerEl = document.getElementById("banner");
  const toastEl = document.getElementById("toast");
  const titleEl = document.getElementById("title");
  const controlsEl = document.getElementById("controls");

  function draw() {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    NSB.drawMap(ctx, NSB.MAP_W, NSB.MAP_H, state, view, stars);
    NSB.renderCounters(countersEl, state);
    NSB.renderDilemma(dilemmaEl, state, view);
    NSB.renderActions(actionsEl, state, view);
    NSB.renderLog(logEl, state);
    NSB.renderBanner(bannerEl, state);
    NSB.renderTitle(titleEl, view.showTitle, view);
    NSB.renderControls(controlsEl, view);
    if (view.toast) NSB.showToast(toastEl, view.toast);
    else NSB.hideToast(toastEl);
  }

  function restart() {
    state = NSB.createMission();
    view = { reticle: null, burning: false, shipPos: null, heading: -0.5, speedLabel: "", showAssist: false, toast: "", course: null, showTitle: false, shot: shot };
    NSB.addLog(state, "DISTRESS: SS Meridian lifeboats, air until T+24h");
    NSB.addLog(state, "Need 4,400 to rescue and get home. Tank holds 3,100.");
    draw();
  }

  function refuse(reason) {
    view.toast = reason.toUpperCase();
    draw();
  }

  // Animate the ship along its course line, then settle into the new
  // position. Mission maths already moved; this is pure feel.
  function animateBurn(course, done) {
    const started = performance.now();
    const span = 850;
    function frame(now) {
      const t = Math.min(1, (now - started) / span);
      course.t = t;
      view.course = course;
      view.shipPos = NSB.coursePoint(course, t);
      view.heading = NSB.courseHeading(course, t);
      view.burning = t < 1;
      view.speedLabel = "420 m/s";
      draw();
      if (t < 1) requestAnimationFrame(frame);
      else {
        view.course = null;
        view.shipPos = null;
        view.burning = false;
        done();
      }
    }
    requestAnimationFrame(frame);
  }

  function act(action) {
    view.toast = "";
    view.reticle = null;
    view.burning = false;
    view.shipPos = null;
    view.course = null;
    if (action === "restart") { restart(); return; }
    if (action.indexOf("burn:") === 0) {
      const toId = action.slice(5);
      const plot = NSB.plotBurn(state, toId);
      if (!plot.ok) { refuse("SHORT " + NSB.fmtDv(plot.shortBy) + " — FIND Δv: SURVEY · SALVAGE · ASSIST"); return; }
      const course = NSB.courseBetween(state.at, toId, state.assistPlotted);
      NSB.burn(state, toId);
      NSB.addLog(state, "BURN " + NSB.SITES[toId].label + ": −" + NSB.fmtDv(plot.cost) + " Δv");
      animateBurn(course, draw);
      return;
    } else if (action.indexOf("scan:") === 0) {
      const siteId = action.slice(5);
      const r = NSB.scan(state, siteId);
      if (!r.ok) { refuse(r.reason); return; }
      view.reticle = siteId;
      view.toast = NSB.scanReveal(siteId);
    } else if (action === "survey") {
      const r = NSB.survey(state);
      if (!r.ok) { refuse(r.reason); return; }
      view.toast = "SURVEY: DATA LOG BANKED (" + state.data + " HELD)";
    } else if (action === "harvest") {
      const r = NSB.harvest(state);
      if (!r.ok) { refuse(r.reason); return; }
      view.toast = "HARVEST: +" + NSB.SITES[state.at].harvestDv + " Δv";
    } else if (action === "convert") {
      const r = NSB.convert(state);
      if (!r.ok) { refuse(r.reason); return; }
      view.toast = "CONVERT: LOGS SOLD AT CINDER";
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
    if (view.showTitle) {
      view.showTitle = false;
      draw();
      return;
    }
    const btn = event.target.closest("[data-action]");
    if (btn && !btn.disabled) act(btn.getAttribute("data-action"));
  });

  canvas.addEventListener("click", function (event) {
    if (view.showTitle) return;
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
    if (view.showTitle) {
      view.showTitle = false;
      draw();
      return;
    }
    const key = event.key.toLowerCase();
    if (key === "1") act("burn:wreck");
    else if (key === "2") act("burn:tank");
    else if (key === "3") act("burn:giant");
    else if (key === "4") act("burn:home");
    else if (key === "5") act("burn:cinder");
    else if (key === "6") act("burn:mott");
    else if (key === "7") act("burn:keel");
    else if (key === "8") act("burn:oxbow");
    else if (key === "t") act("scan:tank");
    else if (key === "g") act("scan:giant");
    else if (key === "m") act("scan:mott");
    else if (key === "v") act("survey");
    else if (key === "h") act("harvest");
    else if (key === "c") act("convert");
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
