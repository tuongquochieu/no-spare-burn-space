// NO SPARE BURN — ui.js
// Counters, action buttons, the discovery log and the end banner. Every
// button shows its price before you press it: a refused burn explains the
// shortfall instead of silently doing nothing.
globalThis.NSB = globalThis.NSB || {};

NSB.renderCounters = function renderCounters(el, state) {
  const windowText = NSB.windowClosed(state) ? "WINDOW CLOSED +600" : "WINDOW T+" + NSB.NUMBERS.windowCloseHours + "h";
  const souls = state.survivorsAboard > 0
    ? state.survivorsAboard + " ABOARD"
    : state.survivorsLost ? "LOST" : NSB.NUMBERS.survivorCount + " WAITING";
  el.innerHTML =
    '<div class="counter"><span class="counter-label">Δv</span><span class="counter-value">' + NSB.fmtDv(state.dv) + "</span></div>" +
    '<div class="counter"><span class="counter-label">O2</span><span class="counter-value">' + NSB.o2Left(state) + "h</span></div>" +
    '<div class="counter"><span class="counter-label">CLOCK</span><span class="counter-value">T+' + state.t + "h</span></div>" +
    '<div class="counter"><span class="counter-label">SOULS</span><span class="counter-value">' + souls + "</span></div>" +
    '<div class="counter counter-wide"><span class="counter-label">HOME WINDOW</span><span class="counter-value">' + windowText + "</span></div>";
};

NSB.actionButton = function actionButton(action, label, sub, enabled, cls) {
  return '<button type="button" class="action ' + (cls || "") + '" data-action="' + action + '"' +
    (enabled ? "" : " disabled") + '><span class="action-label">' + label + '</span>' +
    (sub ? '<span class="action-sub">' + sub + "</span>" : "") + "</button>";
};

NSB.renderActions = function renderActions(el, state) {
  const parts = [];
  ["wreck", "tank", "giant", "home"].forEach(function (siteId) {
    if (siteId === state.at) return;
    const plot = NSB.plotBurn(state, siteId);
    const sub = plot.ok ? NSB.fmtDv(plot.cost) + " Δv" : "SHORT " + NSB.fmtDv(plot.shortBy);
    parts.push(NSB.actionButton("burn:" + siteId, "BURN " + NSB.SITES[siteId].label, sub, plot.ok, plot.ok ? "action-burn" : "action-blocked"));
  });
  ["tank", "giant", "wreck"].forEach(function (siteId) {
    if (state.scanned[siteId]) return;
    parts.push(NSB.actionButton("scan:" + siteId, "SCAN " + NSB.SITES[siteId].label, NSB.NUMBERS.scanHours + "h O2", !state.over, "action-scan"));
  });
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
    parts.push(NSB.actionButton("unassist", "CLEAR ASSIST", "direct leg", !state.over, "action-assist"));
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
  el.innerHTML = '<div class="banner-title">' + NSB.outcomeText(state) + "</div>" +
    '<div class="banner-detail">Δv ' + NSB.fmtDv(state.dv) + " spare · O2 " + NSB.o2Left(state) + "h · score " + NSB.fmtDv(NSB.score(state)) + "</div>" +
    '<button type="button" class="action action-restart" data-action="restart"><span class="action-label">RESTART</span><span class="action-sub">fly it again</span></button>';
};

NSB.showToast = function showToast(el, text) {
  el.textContent = text;
  el.className = "toast toast-show";
};

NSB.hideToast = function hideToast(el) {
  el.className = "toast";
};
