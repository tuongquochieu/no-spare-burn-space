// NO SPARE BURN — render.js
// The star map: sites as places you can read in one frame, the ship with
// its plume and drift arrow, and routes priced in delta-v. Drawn once per
// state change from a seeded starfield, so staged screenshots are stable.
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

NSB.drawSiteGlyph = function drawSiteGlyph(ctx, site, p, state) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (site.id === "home") {
    ctx.strokeStyle = "#7dffb0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#7dffb0";
    ctx.fillRect(-2, -22, 4, 8);
  } else if (site.id === "wreck") {
    ctx.strokeStyle = state.survivorsLost ? "#8a8f9e" : "#ff6b5e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-17, 5);
    ctx.lineTo(-6, -5);
    ctx.lineTo(-2, 4);
    ctx.lineTo(-13, 9);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, -2);
    ctx.lineTo(15, -8);
    ctx.lineTo(17, 1);
    ctx.lineTo(6, 5);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(10, 9, 3.5, 0, Math.PI * 2);
    ctx.stroke();
    if (!state.rescued && !state.survivorsLost) {
      ctx.fillStyle = "#ff6b5e";
      ctx.beginPath();
      ctx.arc(-10, -10, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.id === "tank") {
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 3;
    ctx.strokeRect(-15, -7, 24, 14);
    ctx.beginPath();
    ctx.arc(13, 0, 7, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, -7);
    ctx.lineTo(-7, 7);
    ctx.stroke();
  } else if (site.id === "giant") {
    const grad = ctx.createLinearGradient(0, -18, 0, 18);
    grad.addColorStop(0, "#e8b07d");
    grad.addColorStop(0.5, "#c97e4f");
    grad.addColorStop(1, "#8f4f6e");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,220,170,0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 3, 25, 6, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
};

NSB.drawSiteLabel = function drawSiteLabel(ctx, site, p, state) {
  ctx.font = "bold 21px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(3,6,16,0.9)";
  const label = site.id === "start" ? "YOU" : site.label;
  ctx.strokeText(label, p.x, p.y - 26);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(label, p.x, p.y - 26);
  let sub = "";
  if (site.id === "tank") sub = state.scanned.tank ? "+900" : "+?";
  if (site.id === "giant") sub = state.scanned.giant ? "−800" : "−?";
  if (site.id === "wreck" && !state.rescued) sub = state.survivorsLost ? "silent" : "6 souls";
  if (sub) {
    ctx.font = "bold 15px Arial, sans-serif";
    ctx.strokeText(sub, p.x, p.y + 34);
    ctx.fillStyle = "#ffd166";
    ctx.fillText(sub, p.x, p.y + 34);
  }
};

NSB.drawShip = function drawShip(ctx, p, heading, burning) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(heading);
  if (burning) {
    const plume = ctx.createLinearGradient(-10, 0, -46, 0);
    plume.addColorStop(0, "rgba(255,230,160,0.95)");
    plume.addColorStop(0.4, "rgba(255,150,60,0.75)");
    plume.addColorStop(1, "rgba(255,90,40,0)");
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.moveTo(-9, -5);
    ctx.lineTo(-46, 0);
    ctx.lineTo(-9, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#eef4ff";
  ctx.strokeStyle = "#1b2a4a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-11, -9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-11, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#3d7bff";
  ctx.beginPath();
  ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

NSB.drawVelocityArrow = function drawVelocityArrow(ctx, p, heading, label) {
  const drift = heading - Math.PI / 6; // velocity runs 30° off the nose
  const tip = { x: p.x + Math.cos(drift) * 58, y: p.y + Math.sin(drift) * 58 };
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
  ctx.font = "bold 15px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(3,6,16,0.9)";
  ctx.strokeText(label, tip.x + 8, tip.y - 6);
  ctx.fillStyle = "#bdeaff";
  ctx.fillText(label, tip.x + 8, tip.y - 6);
};

NSB.drawReticle = function drawReticle(ctx, p) {
  ctx.strokeStyle = "#7dffb0";
  ctx.lineWidth = 3;
  const r = 30;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (corner) {
    ctx.beginPath();
    ctx.moveTo(p.x + corner[0] * r, p.y + corner[1] * r - corner[1] * 12);
    ctx.lineTo(p.x + corner[0] * r, p.y + corner[1] * r);
    ctx.lineTo(p.x + corner[0] * r - corner[0] * 12, p.y + corner[1] * r);
    ctx.stroke();
  });
};

NSB.drawMap = function drawMap(ctx, w, h, state, view, stars) {
  NSB.drawBackdrop(ctx, w, h, stars);
  const pos = {};
  NSB.siteList().forEach(function (site) { pos[site.id] = NSB.siteXY(site, w, h); });
  const faint = { color: "rgba(150,180,255,0.28)", width: 1.6, dash: [4, 5] };
  NSB.drawRoute(ctx, pos.start, pos.wreck, faint);
  NSB.drawRoute(ctx, pos.start, pos.home, faint);
  NSB.drawRoute(ctx, pos.wreck, pos.tank, faint);
  NSB.drawRoute(ctx, pos.tank, pos.home, faint);
  NSB.drawRoute(ctx, pos.wreck, pos.home, { color: "rgba(255,209,102,0.5)", width: 2.2, dash: [6, 4] });
  if (state.assistPlotted || view.showAssist) {
    NSB.drawAssistCurve(ctx, pos[state.at === "home" ? "wreck" : state.at], pos.giant, pos.home);
  }
  NSB.siteList().forEach(function (site) {
    if (site.id === "start") return;
    NSB.drawSiteGlyph(ctx, site, pos[site.id], state);
    NSB.drawSiteLabel(ctx, site, pos[site.id], state);
  });
  if (view.reticle) NSB.drawReticle(ctx, pos[view.reticle]);
  const shipPos = view.shipPos || pos[state.at];
  const heading = typeof view.heading === "number" ? view.heading : -0.5;
  NSB.drawShip(ctx, shipPos, heading, Boolean(view.burning));
  if (view.burning) NSB.drawVelocityArrow(ctx, shipPos, heading, view.speedLabel || "420 m/s");
  NSB.drawRouteCost(ctx, pos.start, pos.wreck, "1,800");
  NSB.drawRouteCost(ctx, pos.wreck, pos.home, "2,600");
  NSB.drawRouteCost(ctx, pos.wreck, pos.tank, "700");
  NSB.drawRouteCost(ctx, pos.tank, pos.home, "1,900");
  ctx.font = "bold 12px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(200,220,255,0.8)";
  ctx.fillText("click a site to burn · routes priced in Δv m/s", 10, 16);
};

NSB.drawRouteCost = function drawRouteCost(ctx, a, b, text) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 - 6;
  ctx.font = "bold 12.5px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(3,6,16,0.9)";
  ctx.strokeText(text, mx, my);
  ctx.fillStyle = "#cfe0ff";
  ctx.fillText(text, mx, my);
};
