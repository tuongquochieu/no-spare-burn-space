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

NSB.pricedCard = function pricedCard(action, label, sub, enabled, cls) {
  return '<button type="button" class="priced-card ' + (cls || "") + '" data-action="' + action + '"' +
    (enabled ? "" : " disabled") + '><span class="priced-label">' + label + '</span>' +
    (sub ? '<span class="priced-sub">' + sub + "</span>" : "") + "</button>";
};

// Shot frames carry only the priced choices the state actually offers:
// the next legal move large, finished work marked done, and one priced
// alternative route. Every card is a real button wired to an NSB action.
NSB.renderPricedCards = function renderPricedCards(el, state, view) {
  const cards = [];
  if (!state.salvaged) {
    const ready = state.at === "tank" && state.scanned.tank;
    const plot = NSB.plotBurn(state, "tank");
    cards.push({
      action: ready ? "salvage" : "burn:tank",
      label: "SALVAGE +" + NSB.NUMBERS.salvageDv,
      sub: ready ? "AT TANK" : state.scanned.tank ? "BURN TO TANK" : "VIA TANK",
      enabled: !state.over && (ready || plot.ok),
      cls: "priced-salvage",
    });
  }
  if (state.assistPlotted) {
    cards.push({ action: "unassist", label: "ASSIST −" + NSB.NUMBERS.assistDv, sub: "PLOTTED", enabled: false, cls: "priced-done" });
  } else if (state.scanned.giant && state.at !== "home") {
    cards.push({ action: "assist", label: "ASSIST −" + NSB.NUMBERS.assistDv, sub: "PLOT", enabled: !state.over, cls: "priced-assist" });
  }
  if (state.at === "wreck" && !state.rescued) {
    cards.push({ action: "rescue", label: "RESCUE", sub: "LIFEBOATS", enabled: !state.over, cls: "priced-rescue" });
  } else if (state.at === "mott" && !state.harvested.mott) {
    if (state.surveyed.mott) {
      cards.push({ action: "harvest", label: "HARVEST +" + NSB.SITES.mott.harvestDv, sub: "AT MOTT", enabled: !state.over, cls: "priced-harvest" });
    } else {
      cards.push({ action: "survey", label: "SURVEY", sub: "AT MOTT · +1 LOG", enabled: !state.over, cls: "priced-survey" });
    }
  } else if (!state.harvested.mott) {
    const plot = NSB.plotBurn(state, "mott");
    cards.push({
      action: "burn:mott",
      label: "HARVEST +" + NSB.SITES.mott.harvestDv,
      sub: state.surveyed.mott ? "AT MOTT" : "AT MOTT · SURVEY",
      enabled: !state.over && plot.ok,
      cls: "priced-harvest",
    });
  }
  const limit = view && (view.shot === "flight" || view.shot === "cover") ? 1 : 3;
  el.innerHTML = cards.slice(0, limit).map(function (card) {
    return NSB.pricedCard(card.action, card.label, card.sub, card.enabled, card.cls);
  }).join("");
};

NSB.renderActions = function renderActions(el, state, view) {
  if (view && (view.shot === "flight" || view.shot === "branch" || view.shot === "cover")) {
    NSB.renderPricedCards(el, state, view);
    return;
  }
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
  if (state.over === "full-win") {
    el.className += " banner-ledger";
    const discoveries = [];
    if (state.salvaged) discoveries.push("TANKER SALVAGE +" + NSB.NUMBERS.salvageDv);
    const assistUsed = state.lastBurn && state.lastBurn.to === "home" &&
      state.lastBurn.cost === NSB.homeLegGross(state, state.lastBurn.from) - NSB.NUMBERS.assistDv;
    if (assistUsed) discoveries.push("VESSA ASSIST −" + NSB.NUMBERS.assistDv);
    if (state.harvested.mott) discoveries.push("MOTT HARVEST +" + NSB.SITES.mott.harvestDv);
    if (state.converted > 0) discoveries.push("CINDER LOGS +" + state.converted * NSB.NUMBERS.dataDvEach);
    discoveries.push("RESCUE " + state.survivorsAboard + " ABOARD");
    el.innerHTML = '<div class="banner-title">ALL SIX HOME</div>' +
      '<div class="ledger">' +
      '<div class="ledger-row"><span>SOULS</span><strong>' + state.survivorsAboard + "/" + NSB.NUMBERS.survivorCount + "</strong></div>" +
      '<div class="ledger-row"><span>Δv SPARE</span><strong>' + NSB.fmtDv(state.dv) + "</strong></div>" +
      '<div class="ledger-row"><span>O2 LEFT</span><strong>' + NSB.o2Left(state) + "h</strong></div>" +
      '<div class="ledger-row"><span>SCORE</span><strong>' + NSB.fmtDv(NSB.score(state)) + "</strong></div>" +
      "</div>" +
      '<div class="discoveries">' + discoveries.join(" · ") + "</div>" +
      '<button type="button" class="fly-again" data-action="restart">FLY AGAIN</button>';
    return;
  }
  const close = win
    ? "home safe — but the Meridian's lifeboats are still out there"
    : "the equation beat the tank this time";
  el.innerHTML = '<div class="banner-title">' + NSB.outcomeText(state) + "</div>" +
    '<div class="banner-detail">Δv ' + NSB.fmtDv(state.dv) + " spare · O2 " + NSB.o2Left(state) + "h · score " + NSB.fmtDv(NSB.score(state)) + "</div>" +
    '<div class="banner-close">' + close + "</div>" +
    '<button type="button" class="action action-restart" data-action="restart"><span class="action-label">RESTART</span><span class="action-sub">fly it again</span></button>';
};

// The cover banner: a slim name strip over the gameplay frame — the
// title, the one-line dilemma and the objective, none of it eating the
// HUD below. The controls line names only keys main.js actually binds.
NSB.renderCoverBanner = function renderCoverBanner(el) {
  el.className = "cover-banner";
  el.innerHTML =
    '<span class="cover-name">NO SPARE BURN</span>' +
    '<span class="cover-goal">SIX SOULS. ONE WAY HOME.</span>' +
    '<span class="cover-objective">RESCUE THE SIX · BRING THEM HOME</span>';
};

NSB.renderControls = function renderControls(el, view) {
  if (!el) return;
  if (!view || view.shot !== "cover") {
    el.innerHTML = "";
    el.className = "controls-line controls-hidden";
    return;
  }
  el.className = "controls-line";
  el.textContent = "1–8 BURN · T/G/M SCAN · V SURVEY · H HARVEST · C CONVERT · S SALVAGE · R RESCUE · A ASSIST · W WAIT · CLICK = BURN";
};

// The title card: the game's name and its one-line dilemma over the
// sector chart, dismissed by the first click.
NSB.renderTitle = function renderTitle(el, show, view) {
  if (view && view.shot === "cover") {
    NSB.renderCoverBanner(el);
    return;
  }
  if (!show) {
    el.innerHTML = "";
    el.className = "title-card title-hidden";
    return;
  }
  el.className = "title-card";
  el.innerHTML =
    '<div class="title-name">NO SPARE BURN</div>' +
    '<div class="title-goal">SIX SOULS. ONE WAY HOME.</div>' +
    '<div class="title-verbs">BURN · SCAN · SURVEY · HARVEST · SALVAGE · RESCUE · ASSIST · CONVERT</div>' +
    '<div class="title-launch">CLICK TO LAUNCH · LIFEBOATS T+' + NSB.NUMBERS.survivorDeadlineHours + "h</div>";
};

NSB.showToast = function showToast(el, text) {
  el.textContent = text;
  el.className = "toast toast-show";
};

NSB.hideToast = function hideToast(el) {
  el.className = "toast";
};
