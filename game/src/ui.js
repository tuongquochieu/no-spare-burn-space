// NO SPARE BURN — ui.js
// Counters, action buttons, the discovery log, the title card and the
// end banner. Every button shows its price before you press it: a
// refused burn explains the shortfall instead of silently doing nothing.
globalThis.NSB = globalThis.NSB || {};

NSB.renderCounters = function renderCounters(el, state) {
  const windowText = NSB.windowClosed(state) ? "WINDOW CLOSED +600" : "WINDOW T+" + NSB.NUMBERS.windowCloseHours + "h";
  const souls = state.survivorsAboard > 0
    ? state.survivorsAboard + " ABOARD"
    : state.survivorsLost ? "LOST" : NSB.NUMBERS.survivorCount + " WAITING";
  const surveyed = NSB.surveyedCount(state) + "/" + NSB.surveyWorlds().length;
  el.innerHTML =
    '<div class="counter"><span class="counter-label">Δv</span><span class="counter-value">' + NSB.fmtDv(state.dv) + "</span></div>" +
    '<div class="counter"><span class="counter-label">O2</span><span class="counter-value">' + NSB.o2Left(state) + "h</span></div>" +
    '<div class="counter"><span class="counter-label">CLOCK</span><span class="counter-value">T+' + state.t + "h</span></div>" +
    '<div class="counter"><span class="counter-label">SOULS</span><span class="counter-value">' + souls + "</span></div>" +
    '<div class="counter"><span class="counter-label">DATA</span><span class="counter-value">' + state.data + " · " + surveyed + "</span></div>" +
    '<div class="counter counter-wide"><span class="counter-label">HOME WINDOW</span><span class="counter-value">' + windowText + "</span></div>";
};

NSB.actionButton = function actionButton(action, label, sub, enabled, cls) {
  return '<button type="button" class="action ' + (cls || "") + '" data-action="' + action + '"' +
    (enabled ? "" : " disabled") + '><span class="action-label">' + label + '</span>' +
    (sub ? '<span class="action-sub">' + sub + "</span>" : "") + "</button>";
};

NSB.renderActions = function renderActions(el, state) {
  const parts = [];
  // Burns: every world except where the ship already is. Prices on the
  // button; unaffordable burns stay visible but refuse with a shortfall.
  NSB.siteList().forEach(function (site) {
    if (site.id === "start" || site.id === state.at) return;
    const plot = NSB.plotBurn(state, site.id);
    const sub = state.over ? "—" : plot.ok ? NSB.fmtDv(plot.cost) + " Δv" : "SHORT " + NSB.fmtDv(plot.shortBy);
    parts.push(NSB.actionButton("burn:" + site.id, site.label, sub, plot.ok, plot.ok ? "action-burn" : "action-blocked"));
  });
  // Telescope scans: remote, 8h of oxygen each, one answer per world.
  ["wreck", "tank", "giant", "mott", "keel", "cinder", "oxbow"].forEach(function (siteId) {
    if (state.scanned[siteId]) return;
    parts.push(NSB.actionButton("scan:" + siteId, "SCAN", NSB.SITES[siteId].label + " · " + NSB.NUMBERS.scanHours + "h", !state.over, "action-scan"));
  });
  // On-site work: survey, harvest, convert, rescue, salvage, assist.
  const here = NSB.SITES[state.at];
  if (here && here.survey && !state.surveyed[state.at]) {
    parts.push(NSB.actionButton("survey", "SURVEY", NSB.NUMBERS.surveyHours + "h · +1 log", !state.over, "action-survey"));
  }
  if (here && here.harvestDv && !state.harvested[state.at]) {
    const ready = Boolean(state.surveyed[state.at]);
    parts.push(NSB.actionButton("harvest", "HARVEST", ready ? "+" + here.harvestDv + " Δv" : "survey first", ready && !state.over, "action-harvest"));
  }
  if (state.at === "cinder") {
    const payable = NSB.dataPayable(state);
    const sub = payable > 0 ? "+" + payable * NSB.NUMBERS.dataDvEach + " Δv" : state.data > 0 ? "quota full" : "no logs";
    parts.push(NSB.actionButton("convert", "CONVERT", sub, payable > 0 && !state.over, "action-convert"));
  }
  if (state.at === "wreck" && !state.rescued) {
    parts.push(NSB.actionButton("rescue", "RESCUE", "lifeboats", !state.over, "action-rescue"));
  }
  if (state.at === "tank" && !state.salvaged) {
    const ready = Boolean(state.scanned.tank);
    parts.push(NSB.actionButton("salvage", "SALVAGE", ready ? "+" + NSB.NUMBERS.salvageDv + " Δv" : "scan first", ready && !state.over, "action-salvage"));
  }
  if (state.scanned.giant && !state.assistPlotted && state.at !== "home") {
    parts.push(NSB.actionButton("assist", "PLOT ASSIST", "−" + NSB.NUMBERS.assistDv + " home", !state.over, "action-assist"));
  }
  if (state.assistPlotted) {
    parts.push(NSB.actionButton("unassist", "CLEAR", "assist −800 off", !state.over, "action-assist"));
  }
  parts.push(NSB.actionButton("wait", "WAIT", NSB.NUMBERS.waitStepHours + "h", !state.over, "action-wait"));
  parts.push(NSB.actionButton("restart", "RESTART", "new mission", true, "action-restart"));
  el.innerHTML = parts.join("");
};

NSB.renderLog = function renderLog(el, state) {
  const lines = state.log.slice(-5).map(function (entry) {
    return '<div class="log-line"><span class="log-hour">T+' + entry.hour + 'h</span> ' + entry.text + "</div>";
  });
  el.innerHTML = '<div class="log-title">DISCOVERY LOG</div>' + (lines.join("") || '<div class="log-line">No discoveries yet. Scan something.</div>');
};

NSB.renderBanner = function renderBanner(el, state) {
  if (!state.over) {
    el.innerHTML = "";
    el.className = "banner banner-hidden";
    return;
  }
  const win = state.over === "full-win" || state.over === "cold-win";
  el.className = "banner " + (win ? "banner-win" : "banner-loss");
  const close = state.over === "full-win"
    ? "rescue 1,800 + home 2,600 = 4,400 paid from a 3,100 tank"
    : win
      ? "home safe — but the Meridian's lifeboats are still out there"
      : "the equation beat the tank this time";
  el.innerHTML = '<div class="banner-title">' + NSB.outcomeText(state) + "</div>" +
    '<div class="banner-detail">Δv ' + NSB.fmtDv(state.dv) + " spare · O2 " + NSB.o2Left(state) + "h · score " + NSB.fmtDv(NSB.score(state)) + "</div>" +
    '<div class="banner-close">' + close + "</div>" +
    '<button type="button" class="action action-restart" data-action="restart"><span class="action-label">RESTART</span><span class="action-sub">fly it again</span></button>';
};

// The title card: the game's name and its one-line dilemma over the
// sector chart, dismissed by the first click. The cover screenshot is
// this state — a game that exists, with sites worth reaching.
NSB.renderTitle = function renderTitle(el, show) {
  if (!show) {
    el.innerHTML = "";
    el.className = "title-card title-hidden";
    return;
  }
  el.className = "title-card";
  el.innerHTML =
    '<div class="title-name">NO SPARE BURN</div>' +
    '<div class="title-sub">4,400 needed · 3,100 in the tank · SHORT 1,300</div>' +
    '<div class="title-launch">CLICK TO LAUNCH</div>';
};

NSB.showToast = function showToast(el, text) {
  el.textContent = text;
  el.className = "toast toast-show";
};

NSB.hideToast = function hideToast(el) {
  el.className = "toast";
};
