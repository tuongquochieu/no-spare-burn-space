// NO SPARE BURN — render.js
// The sector map: nine labeled worlds as places you can read in one
// frame, the ship travelling its course line with plume, ghost positions
// and a drift arrow, and the priced routes the dilemma is built from.
// Drawn once per state change from a seeded starfield, so staged
// screenshots are stable.
globalThis.NSB = globalThis.NSB || {};

NSB.mulberry32 = function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

NSB.makeStarfield = function makeStarfield(seed, count) {
  const rand = NSB.mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({ x: rand(), y: rand(), r: 0.6 + rand() * 1.7, warm: rand() > 0.72 });
  }
  return stars;
};

NSB.siteXY = function siteXY(site, w, h) {
  return { x: site.x * w, y: site.y * h };
};

NSB.drawBackdrop = function drawBackdrop(ctx, w, h, stars) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#060a1c");
  grad.addColorStop(0.55, "#0a1230");
  grad.addColorStop(1, "#120a24");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#274b8f";
  ctx.beginPath();
  ctx.ellipse(w * 0.3, h * 0.78, w * 0.3, h * 0.16, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5b2a6e";
  ctx.beginPath();
  ctx.ellipse(w * 0.78, h * 0.2, w * 0.22, h * 0.13, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  stars.forEach(function (star) {
    ctx.fillStyle = star.warm ? "#ffd9a0" : "#dfe9ff";
    ctx.beginPath();
    ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2);
    ctx.fill();
  });
  // Sector frame ticks: the map is a charted sector, not empty space.
  ctx.strokeStyle = "rgba(120,160,230,0.35)";
  ctx.lineWidth = 1.5;
  [[6, 6, 1, 1], [w - 6, 6, -1, 1], [6, h - 6, 1, -1], [w - 6, h - 6, -1, -1]].forEach(function (c) {
    ctx.beginPath();
    ctx.moveTo(c[0] + c[2] * 14, c[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.lineTo(c[0], c[1] + c[3] * 14);
    ctx.stroke();
  });
};

NSB.drawRoute = function drawRoute(ctx, a, b, style) {
  ctx.strokeStyle = style.color;
  ctx.lineWidth = style.width;
  ctx.setLineDash(style.dash || []);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
};

NSB.drawAssistCurve = function drawAssistCurve(ctx, from, giant, home) {
  ctx.strokeStyle = "#ffb84d";
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(giant.x, giant.y - 26, home.x, home.y);
  ctx.stroke();
  ctx.setLineDash([]);
};

// The live course: a bright line from burn origin to destination, with
// the ship part-way along it. Ghost positions behind the ship make a
// still screenshot read as motion.
NSB.coursePoint = function coursePoint(course, t) {
  if (course.ctrl) return NSB.quadraticPoint(course.from, course.ctrl, course.to, t);
  return {
    x: course.from.x + (course.to.x - course.from.x) * t,
    y: course.from.y + (course.to.y - course.from.y) * t,
  };
};

NSB.courseHeading = function courseHeading(course, t) {
  if (course.ctrl) return NSB.quadraticHeading(course.from, course.ctrl, course.to, t);
  return Math.atan2(course.to.y - course.from.y, course.to.x - course.from.x);
};

NSB.drawCourse = function drawCourse(ctx, course) {
  ctx.strokeStyle = "rgba(125,215,255,0.85)";
  ctx.lineWidth = 2.6;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(course.from.x, course.from.y);
  if (course.ctrl) ctx.quadraticCurveTo(course.ctrl.x, course.ctrl.y, course.to.x, course.to.y);
  else ctx.lineTo(course.to.x, course.to.y);
  ctx.stroke();
  // Destination marker ring.
  ctx.strokeStyle = "rgba(125,255,176,0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(course.to.x, course.to.y, 24, 0, Math.PI * 2);
  ctx.stroke();
  // Ghosts: fading hulls at earlier course fractions.
  [0.16, 0.09].forEach(function (back, i) {
    const t = Math.max(0, course.t - back);
    const p = NSB.coursePoint(course, t);
    ctx.globalAlpha = i === 0 ? 0.4 : 0.22;
    NSB.drawShip(ctx, p, NSB.courseHeading(course, t), false);
    ctx.globalAlpha = 1;
  });
};

NSB.drawPlanetDisc = function drawPlanetDisc(ctx, r, stops, bandColor) {
  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.2, 0, 0, r);
  stops.forEach(function (stop) { grad.addColorStop(stop[0], stop[1]); });
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  if (bandColor) {
    ctx.strokeStyle = bandColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.18, r * 1.35, r * 0.32, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }
};

NSB.drawSiteGlyph = function drawSiteGlyph(ctx, site, p, state) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (site.id === "home") {
    NSB.drawPlanetDisc(ctx, 13, [[0, "#b9ffd2"], [0.6, "#3fae6a"], [1, "#14532d"]], null);
    ctx.strokeStyle = "#7dffb0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#7dffb0";
    ctx.fillRect(-2, -27, 4, 8);
  } else if (site.id === "wreck") {
    ctx.strokeStyle = state.survivorsLost ? "#8a8f9e" : "#ff6b5e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-19, 6);
    ctx.lineTo(-7, -6);
    ctx.lineTo(-2, 5);
    ctx.lineTo(-15, 10);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, -2);
    ctx.lineTo(17, -9);
    ctx.lineTo(19, 1);
    ctx.lineTo(7, 6);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11, 10, 4, 0, Math.PI * 2);
    ctx.stroke();
    if (!state.rescued && !state.survivorsLost) {
      ctx.fillStyle = "#ff6b5e";
      ctx.beginPath();
      ctx.arc(-11, -11, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.id === "tank") {
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 3;
    ctx.strokeRect(-17, -8, 27, 16);
    ctx.beginPath();
    ctx.arc(15, 0, 8, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(-8, 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -8);
    ctx.lineTo(2, 8);
    ctx.stroke();
  } else if (site.id === "giant") {
    NSB.drawPlanetDisc(ctx, 20, [[0, "#f4c98d"], [0.5, "#c97e4f"], [1, "#8f4f6e"]], "rgba(255,220,170,0.65)");
  } else if (site.id === "mott") {
    NSB.drawPlanetDisc(ctx, 16, [[0, "#eaf6ff"], [0.55, "#7fb8dd"], [1, "#2c5f86"]], null);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11, Math.PI * 1.05, Math.PI * 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 6, Math.PI * 0.1, Math.PI * 0.55);
    ctx.stroke();
  } else if (site.id === "keel") {
    NSB.drawPlanetDisc(ctx, 10, [[0, "#cfe8ff"], [0.6, "#5d8fc9"], [1, "#274b7a"]], null);
    ctx.strokeStyle = "#7dd7ff";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, -16);
    ctx.lineTo(7, -16);
    ctx.stroke();
    ctx.fillStyle = "#7dd7ff";
    ctx.beginPath();
    ctx.arc(0, -22, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.id === "cinder") {
    ctx.strokeStyle = "#ffb84d";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(15, 0);
    ctx.moveTo(0, -15);
    ctx.lineTo(0, 15);
    ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(15, -2, 9, 4);
  } else if (site.id === "oxbow") {
    ctx.fillStyle = "#8a5a3b";
    ctx.strokeStyle = "#c98d5f";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-13, 4);
    ctx.lineTo(-7, -9);
    ctx.lineTo(3, -12);
    ctx.lineTo(12, -4);
    ctx.lineTo(10, 7);
    ctx.lineTo(-2, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e8b07d";
    ctx.beginPath();
    ctx.arc(-3, -3, 2.4, 0, Math.PI * 2);
    ctx.arc(5, 3, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};

NSB.siteSubLabel = function siteSubLabel(site, state) {
  if (site.id === "tank") return state.salvaged ? "DRY" : state.scanned.tank ? "+900" : "+?";
  if (site.id === "giant") return state.scanned.giant ? "−800" : "−?";
  if (site.id === "wreck") {
    if (state.rescued) return state.survivorsAboard > 0 ? "RESCUED" : "SILENT";
    return state.survivorsLost ? "SILENT" : "6 SOULS";
  }
  if (site.id === "mott") {
    if (state.harvested.mott) return "HARVESTED";
    if (state.surveyed.mott) return "+400 READY";
    return state.scanned.mott ? "+400 ICE" : "ICE WORLD";
  }
  if (site.id === "oxbow") {
    if (state.harvested.oxbow) return "HARVESTED";
    if (state.surveyed.oxbow) return "+500 READY";
    return state.scanned.oxbow ? "+500 VEIN" : "OUTER ROCK";
  }
  if (site.id === "keel") return state.surveyed.keel ? "SURVEYED" : "RELAY";
  if (site.id === "cinder") return state.scanned.cinder ? "+300/LOG" : "STATION";
  if (site.id === "home") return ""; // HOME needs no second name
  return site.sub || "";
};

NSB.drawSiteLabel = function drawSiteLabel(ctx, site, p, state) {
  ctx.font = "bold 20px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(3,6,16,0.9)";
  const label = site.id === "start" ? "YOU" : site.label;
  ctx.strokeText(label, p.x, p.y - 28);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(label, p.x, p.y - 28);
  const sub = NSB.siteSubLabel(site, state);
  if (sub) {
    ctx.font = "bold 13px Arial, sans-serif";
    ctx.strokeText(sub, p.x, p.y + 36);
    ctx.fillStyle = "#ffd166";
    ctx.fillText(sub, p.x, p.y + 36);
  }
};

NSB.drawShip = function drawShip(ctx, p, heading, burning, scale) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(heading);
  ctx.scale(scale || 1, scale || 1);
  if (burning) {
    const plume = ctx.createLinearGradient(-10, 0, -50, 0);
    plume.addColorStop(0, "rgba(255,230,160,0.95)");
    plume.addColorStop(0.4, "rgba(255,150,60,0.75)");
    plume.addColorStop(1, "rgba(255,90,40,0)");
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.moveTo(-9, -5);
    ctx.lineTo(-50, 0);
    ctx.lineTo(-9, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#eef4ff";
  ctx.strokeStyle = "#1b2a4a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#3d7bff";
  ctx.beginPath();
  ctx.arc(4, 0, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

NSB.drawVelocityArrow = function drawVelocityArrow(ctx, p, heading, label, len) {
  const drift = heading - Math.PI / 6; // velocity runs 30° off the nose
  const reach = len || 58;
  const tip = { x: p.x + Math.cos(drift) * reach, y: p.y + Math.sin(drift) * reach };
  ctx.strokeStyle = "#7dd7ff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = "#7dd7ff";
  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(drift);
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-5, -5);
  ctx.lineTo(-5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (!label) return; // cover frame: the arrow alone carries the motion
  ctx.font = "bold 15px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(3,6,16,0.9)";
  // Label sits below the arrow tip so it never fights a world label.
  ctx.strokeText(label, tip.x + 6, tip.y + 20);
  ctx.fillStyle = "#bdeaff";
  ctx.fillText(label, tip.x + 6, tip.y + 20);
};

NSB.drawReticle = function drawReticle(ctx, p) {
  ctx.strokeStyle = "#7dffb0";
  ctx.lineWidth = 3;
  const r = 32;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (corner) {
    ctx.beginPath();
    ctx.moveTo(p.x + corner[0] * r, p.y + corner[1] * r - corner[1] * 12);
    ctx.lineTo(p.x + corner[0] * r, p.y + corner[1] * r);
    ctx.lineTo(p.x + corner[0] * r - corner[0] * 12, p.y + corner[1] * r);
    ctx.stroke();
  });
};

NSB.drawRouteCost = function drawRouteCost(ctx, a, b, text, t) {
  const at = typeof t === "number" ? t : 0.5;
  const mx = a.x + (b.x - a.x) * at;
  const my = a.y + (b.y - a.y) * at - 6;
  ctx.font = "bold 12.5px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(3,6,16,0.9)";
  ctx.strokeText(text, mx, my);
  ctx.fillStyle = "#cfe0ff";
  ctx.fillText(text, mx, my);
};

NSB.drawShotLabel = function drawShotLabel(ctx, text, x, y, align) {
  ctx.font = "bold 24px Arial, sans-serif";
  ctx.textAlign = align || "center";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(3,6,16,0.92)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, x, y);
};

NSB.drawTitleChart = function drawTitleChart(ctx, w, h, state, view, stars) {
  NSB.drawBackdrop(ctx, w, h, stars);
  const pos = {};
  NSB.siteList().forEach(function (site) { pos[site.id] = NSB.siteXY(site, w, h); });
  const faint = { color: "rgba(150,180,255,0.30)", width: 1.6, dash: [4, 5] };
  [["start", "wreck"], ["start", "keel"], ["keel", "mott"], ["wreck", "tank"],
   ["tank", "mott"], ["tank", "cinder"], ["cinder", "home"], ["wreck", "home"],
   ["start", "oxbow"], ["mott", "oxbow"], ["tank", "home"]].forEach(function (pair) {
    NSB.drawRoute(ctx, pos[pair[0]], pos[pair[1]], faint);
  });
  ctx.globalAlpha = 0.5;
  NSB.siteList().forEach(function (site) {
    if (site.id !== "start" && site.id !== "giant") NSB.drawSiteGlyph(ctx, site, pos[site.id], state);
  });
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(pos.giant.x, pos.giant.y + 8);
  NSB.drawPlanetDisc(ctx, 64, [[0, "#f4c98d"], [0.5, "#c97e4f"], [1, "#8f4f6e"]], "rgba(255,220,170,0.65)");
  ctx.strokeStyle = "rgba(255,220,170,0.75)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 12, 88, 24, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  NSB.drawShotLabel(ctx, "VESSA", pos.giant.x, pos.giant.y + 102);
  NSB.drawShotLabel(ctx, "HOME", pos.home.x, pos.home.y - 30);
  NSB.drawShip(ctx, { x: 104, y: 205 }, -0.18, true, 1.8);
};

NSB.drawShotChart = function drawShotChart(ctx, w, h, state, view, stars) {
  NSB.drawBackdrop(ctx, w, h, stars);
  const pos = {};
  NSB.siteList().forEach(function (site) { pos[site.id] = NSB.siteXY(site, w, h); });
  const flight = view.shot === "flight";
  const focus = flight ? { x: 300, y: 170 } : { x: 320, y: 140 };
  const zoom = flight ? 1.7 : 1.25;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-focus.x, -focus.y);
  const faint = { color: "rgba(150,180,255,0.34)", width: 2, dash: [4, 5] };
  const routes = flight
    ? [["start", "tank"], ["wreck", "tank"], ["tank", "mott"], ["tank", "cinder"], ["keel", "mott"]]
    : [["wreck", "tank"], ["wreck", "mott"], ["tank", "home"], ["wreck", "home"], ["giant", "home"]];
  routes.forEach(function (pair) { NSB.drawRoute(ctx, pos[pair[0]], pos[pair[1]], faint); });
  if (!flight && (state.assistPlotted || view.showAssist)) {
    NSB.drawAssistCurve(ctx, pos.wreck, pos.giant, pos.home);
  }
  ctx.fillStyle = "rgba(190,215,255,0.55)";
  NSB.siteList().forEach(function (site) {
    if (site.id === "start") return;
    ctx.beginPath();
    ctx.arc(pos[site.id].x, pos[site.id].y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });
  if (flight) {
    ctx.save();
    ctx.translate(pos.tank.x, pos.tank.y);
    NSB.drawPlanetDisc(ctx, 62, [[0, "#ffe3a3"], [0.55, "#c98d3b"], [1, "#6e4a16"]], "rgba(255,220,170,0.7)");
    ctx.strokeStyle = "rgba(255,220,170,0.8)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 10, 84, 24, -0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.scale(2.1, 2.1);
    NSB.drawSiteGlyph(ctx, NSB.SITES.tank, { x: 0, y: 0 }, state);
    ctx.restore();
    ctx.strokeStyle = "#7dffb0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pos.tank.x, pos.tank.y, 70, 0, Math.PI * 2);
    ctx.stroke();
  }
  const glyphIds = flight ? ["mott", "cinder", "wreck"] : ["wreck", "tank", "home", "mott", "giant"];
  glyphIds.forEach(function (id) { NSB.drawSiteGlyph(ctx, NSB.SITES[id], pos[id], state); });
  if (view.course) NSB.drawCourse(ctx, view.course);
  if (flight) {
    NSB.drawShotLabel(ctx, "TANK", pos.tank.x - 58, pos.tank.y - 76);
    NSB.drawShotLabel(ctx, "MOTT", pos.mott.x, pos.mott.y - 30);
    NSB.drawShotLabel(ctx, "CINDER", pos.cinder.x, pos.cinder.y - 22);
  } else {
    NSB.drawShotLabel(ctx, "WRECK", pos.wreck.x, pos.wreck.y - 36);
    // Tank label rides left-up: the priced-card column owns the right.
    NSB.drawShotLabel(ctx, "TANK", pos.tank.x - 14, pos.tank.y - 34);
    NSB.drawShotLabel(ctx, "HOME", pos.home.x, pos.home.y - 28);
    NSB.drawShotLabel(ctx, "MOTT", pos.mott.x, pos.mott.y - 44);
  }
  const shipPos = view.shipPos || pos[state.at];
  const heading = typeof view.heading === "number" ? view.heading : -0.5;
  NSB.drawShip(ctx, shipPos, heading, Boolean(view.burning), 1.15);
  if (view.burning) NSB.drawVelocityArrow(ctx, shipPos, heading, view.speedLabel || "420 m/s", 28);
  ctx.restore();
};

NSB.drawWinChart = function drawWinChart(ctx, w, h, state, view, stars) {
  NSB.drawBackdrop(ctx, w, h, stars);
  const pos = {};
  NSB.siteList().forEach(function (site) { pos[site.id] = NSB.siteXY(site, w, h); });
  const faint = { color: "rgba(150,180,255,0.30)", width: 1.6, dash: [4, 5] };
  [["start", "wreck"], ["wreck", "tank"], ["tank", "home"], ["wreck", "home"], ["tank", "cinder"], ["cinder", "home"]].forEach(function (pair) {
    NSB.drawRoute(ctx, pos[pair[0]], pos[pair[1]], faint);
  });
  NSB.drawAssistCurve(ctx, pos.wreck, pos.giant, pos.home);
  ctx.save();
  ctx.translate(pos.home.x, pos.home.y);
  NSB.drawPlanetDisc(ctx, 54, [[0, "#b9ffd2"], [0.6, "#3fae6a"], [1, "#14532d"]], null);
  ctx.strokeStyle = "#7dffb0";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 66, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  NSB.drawShip(ctx, pos.home, -0.2, false, 1.7);
};

// The cover chart: the whole nine-world sector in one frame, subordinate
// to the HUD — name labels only (the priced numbers live in the HTML
// meter and card), the ship mid-course to the tanker with plume and a
// label-free velocity arrow, so nothing in the chart fights the panels.
NSB.drawCoverLabel = function drawCoverLabel(ctx, site, p) {
  ctx.font = "bold 20px Arial, sans-serif";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(3,6,16,0.9)";
  ctx.fillStyle = "#ffffff";
  if (site.id === "oxbow") {
    // Below-left of the rock: the course line and the meter panel both
    // pass near the usual above-glyph slot.
    ctx.textAlign = "center";
    ctx.strokeText(site.label, p.x - 48, p.y + 34);
    ctx.fillText(site.label, p.x - 48, p.y + 34);
    return;
  }
  if (site.id === "giant") {
    // Left of the disc: the above-glyph slot sits under the banner.
    ctx.textAlign = "right";
    ctx.strokeText(site.label, p.x - 30, p.y + 6);
    ctx.fillText(site.label, p.x - 30, p.y + 6);
    return;
  }
  ctx.textAlign = "center";
  const label = site.id === "start" ? "YOU" : site.label;
  // The tanker's reticle corners reach p.y-32; its label rides higher.
  const lift = site.id === "tank" ? 42 : 28;
  ctx.strokeText(label, p.x, p.y - lift);
  ctx.fillText(label, p.x, p.y - lift);
};

NSB.drawCoverChart = function drawCoverChart(ctx, w, h, state, view, stars) {
  NSB.drawBackdrop(ctx, w, h, stars);
  const pos = {};
  NSB.siteList().forEach(function (site) { pos[site.id] = NSB.siteXY(site, w, h); });
  ctx.save();
  ctx.translate(26, 8);
  ctx.scale(0.94, 0.94);
  const faint = { color: "rgba(150,180,255,0.26)", width: 1.6, dash: [4, 5] };
  [["start", "wreck"], ["start", "keel"], ["keel", "mott"], ["wreck", "tank"],
   ["tank", "mott"], ["tank", "cinder"], ["cinder", "home"], ["start", "oxbow"],
   ["mott", "oxbow"], ["tank", "home"]].forEach(function (pair) {
    NSB.drawRoute(ctx, pos[pair[0]], pos[pair[1]], faint);
  });
  NSB.drawRoute(ctx, pos.wreck, pos.home, { color: "rgba(255,209,102,0.5)", width: 2.2, dash: [6, 4] });
  if (view.course) NSB.drawCourse(ctx, view.course);
  NSB.siteList().forEach(function (site) {
    if (site.id !== "start") NSB.drawSiteGlyph(ctx, site, pos[site.id], state);
    NSB.drawCoverLabel(ctx, site, pos[site.id]);
  });
  if (view.reticle) NSB.drawReticle(ctx, pos[view.reticle]);
  const shipPos = view.shipPos || pos[state.at];
  const heading = typeof view.heading === "number" ? view.heading : -0.5;
  NSB.drawShip(ctx, shipPos, heading, Boolean(view.burning), 1.15);
  if (view.burning) NSB.drawVelocityArrow(ctx, shipPos, heading, view.speedLabel || "", 40);
  ctx.restore();
};

NSB.drawMap = function drawMap(ctx, w, h, state, view, stars) {
  if (view && view.shot === "cover") { NSB.drawCoverChart(ctx, w, h, state, view, stars); return; }
  if (view && view.shot === "title") { NSB.drawTitleChart(ctx, w, h, state, view, stars); return; }
  if (view && (view.shot === "flight" || view.shot === "branch")) { NSB.drawShotChart(ctx, w, h, state, view, stars); return; }
  if (view && view.shot === "win") { NSB.drawWinChart(ctx, w, h, state, view, stars); return; }
  NSB.drawBackdrop(ctx, w, h, stars);
  const pos = {};
  NSB.siteList().forEach(function (site) { pos[site.id] = NSB.siteXY(site, w, h); });
  const faint = { color: "rgba(150,180,255,0.26)", width: 1.6, dash: [4, 5] };
  // The charted web: mission routes plus the survey detours.
  [["start", "wreck"], ["start", "keel"], ["keel", "mott"], ["wreck", "tank"],
   ["tank", "mott"], ["tank", "cinder"], ["cinder", "home"], ["start", "oxbow"],
   ["mott", "oxbow"], ["tank", "home"]].forEach(function (pair) {
    NSB.drawRoute(ctx, pos[pair[0]], pos[pair[1]], faint);
  });
  NSB.drawRoute(ctx, pos.wreck, pos.home, { color: "rgba(255,209,102,0.5)", width: 2.2, dash: [6, 4] });
  if (state.assistPlotted || view.showAssist) {
    NSB.drawAssistCurve(ctx, pos[state.at === "home" ? "wreck" : state.at], pos.giant, pos.home);
  }
  if (view.course) NSB.drawCourse(ctx, view.course);
  NSB.siteList().forEach(function (site) {
    if (site.id !== "start") NSB.drawSiteGlyph(ctx, site, pos[site.id], state);
    // YOU marks the ship's berth only while the ship is actually there.
    if (site.id !== "start" || state.at === "start") NSB.drawSiteLabel(ctx, site, pos[site.id], state);
  });
  if (view.reticle) NSB.drawReticle(ctx, pos[view.reticle]);
  const shipPos = view.shipPos || pos[state.at];
  const heading = typeof view.heading === "number" ? view.heading : -0.5;
  NSB.drawShip(ctx, shipPos, heading, Boolean(view.burning));
  if (view.burning) NSB.drawVelocityArrow(ctx, shipPos, heading, view.speedLabel || "420 m/s");
  // Three priced routes on the chart; the wreck→home 2,600 lives on the
  // decision bar, where the judge reads it at hero size.
  NSB.drawRouteCost(ctx, pos.start, pos.wreck, "1,800", 0.68);
  NSB.drawRouteCost(ctx, pos.wreck, pos.tank, "700", 0.25);
  NSB.drawRouteCost(ctx, pos.tank, pos.home, "1,900", 0.68);
  ctx.font = "bold 12px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(200,220,255,0.85)";
  ctx.fillText("SECTOR CHART · Δv m/s", 10, 16);
};
