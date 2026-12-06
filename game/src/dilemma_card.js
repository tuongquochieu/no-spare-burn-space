// NO SPARE BURN — dilemma_card.js
// The equation stack on the decision bar: rescue plus home against the
// tank you actually have. SHORT is the largest text on the cover because
// it is the game — every scan, survey and burn exists to erase that
// number. Banked survey logs join the equation once a Cinder scan has
// priced the dock; before that they show as potential, not credit.
globalThis.NSB = globalThis.NSB || {};

NSB.fmtDv = function fmtDv(value) {
  return value.toLocaleString("en-US");
};

NSB.dilemmaRows = function dilemmaRows(state) {
  const b = NSB.needBreakdown(state);
  const rows = [];
  if (b.rescue > 0) rows.push({ label: "RESCUE", value: NSB.fmtDv(b.rescue), cls: "row-rescue" });
  if (b.home > 0) {
    const late = NSB.windowClosed(state);
    rows.push({ label: late ? "HOME +600" : "HOME", value: NSB.fmtDv(b.home), cls: late ? "row-late" : "row-home" });
  }
  if (b.salvage > 0) {
    rows.push({ label: "SALVAGE", value: "−" + NSB.fmtDv(b.salvage), cls: "row-credit" });
  } else if (!state.scanned.tank && !state.salvaged) {
    rows.push({ label: "TANK", value: "+?", cls: "row-unknown" });
  }
  if (b.assist > 0) {
    rows.push({ label: "ASSIST", value: "−" + NSB.fmtDv(b.assist), cls: "row-credit" });
  } else if (!state.scanned.giant) {
    rows.push({ label: "VESSA", value: "−?", cls: "row-unknown" });
  }
  if (b.data > 0) {
    rows.push({ label: "DATA→CINDER", value: "−" + NSB.fmtDv(b.data), cls: "row-credit" });
  } else if (state.data > 0 && NSB.dataPayable(state) > 0) {
    // Logs aboard but Cinder unscanned: potential, not credit — the
    // scan is what prices them, exactly like the tanker's +?.
    rows.push({ label: "DATA ×" + state.data, value: "+?", cls: "row-unknown" });
  }
  rows.push({ label: "NEED", value: NSB.fmtDv(b.need), cls: "row-need" });
  rows.push({ label: "HAVE", value: NSB.fmtDv(b.have), cls: "row-have" });
  return { rows: rows, breakdown: b };
};

NSB.renderDilemma = function renderDilemma(el, state, view) {
  if (view && view.shot === "cover") {
    // The cover meter: tank against the gross need as a bar, the priced
    // forecast rewrite under it, and the three clocks that make the
    // route a decision. Every number comes from the staged state.
    const b = NSB.needBreakdown(state);
    const grossNeed = b.need + b.salvage;
    const before = b.short + b.salvage;
    const fillPct = Math.round((b.have / grossNeed) * 1000) / 10;
    el.innerHTML =
      '<div class="meter-head"><span class="meter-have">Δv HAVE <strong>' + NSB.fmtDv(b.have) + '</strong></span>' +
      '<span class="meter-need">NEED <strong>' + NSB.fmtDv(grossNeed) + "</strong></span></div>" +
      '<div class="meter-bar"><div class="meter-fill" style="width:' + fillPct + '%"></div></div>' +
      '<div class="meter-short">SHORT ' + NSB.fmtDv(before) + ' <span class="meter-after">→ ' + NSB.fmtDv(b.short) + "</span></div>" +
      '<div class="meter-sub">AFTER TANKER SALVAGE</div>' +
      '<div class="clock-strip"><span>O2 ' + NSB.o2Left(state) + 'h</span><span>LIFEBOATS T+' + NSB.NUMBERS.survivorDeadlineHours + 'h</span><span>WINDOW T+' + NSB.NUMBERS.windowCloseHours + "h</span></div>";
    return;
  }
  if (view && view.shot === "flight") {
    const b = NSB.needBreakdown(state);
    const before = b.short + b.salvage;
    el.innerHTML =
      '<div class="forecast-label">FORECAST</div>' +
      '<div class="forecast-main">SHORT ' + NSB.fmtDv(before) + " → " + NSB.fmtDv(b.short) + "</div>" +
      '<div class="forecast-sub">AFTER TANKER SALVAGE</div>';
    return;
  }
  if (view && view.shot === "branch") {
    const b = NSB.needBreakdown(state);
    el.innerHTML =
      '<div class="refusal-title">HOME PLOT REFUSED</div>' +
      '<div class="refusal-main">SHORT ' + NSB.fmtDv(b.short) + "</div>" +
      '<div class="refusal-sub">HAVE ' + NSB.fmtDv(b.have) + " — TANKER FIRST</div>" +
      '<div class="clock-strip"><span>O2 ' + NSB.o2Left(state) + 'h</span><span>' + state.survivorsAboard + ' ABOARD</span><span>WINDOW T+' + NSB.NUMBERS.windowCloseHours + "h</span></div>";
    return;
  }
  const data = NSB.dilemmaRows(state);
  const b = data.breakdown;
  let html = '<div class="eq-rows">';
  data.rows.forEach(function (row) {
    html += '<div class="eq-row ' + row.cls + '"><span class="eq-label">' + row.label +
      '</span><span class="eq-value">' + row.value + "</span></div>";
  });
  html += "</div>";
  if (state.over === "full-win" || state.over === "cold-win") {
    html += '<div class="eq-verdict verdict-win"><span class="verdict-word">HOME</span>' +
      '<span class="verdict-sub">Δv ' + NSB.fmtDv(state.dv) + " SPARE</span></div>";
  } else if (state.over) {
    html += '<div class="eq-verdict verdict-loss"><span class="verdict-word">' +
      (state.over === "stranded" ? "STRANDED" : "O2 GONE") +
      '</span><span class="verdict-sub">Δv ' + NSB.fmtDv(state.dv) + "</span></div>";
  } else if (b.short > 0) {
    html += '<div class="eq-verdict verdict-short"><span class="verdict-word">SHORT</span>' +
      '<span class="verdict-number">' + NSB.fmtDv(b.short) + "</span></div>";
  } else {
    html += '<div class="eq-verdict verdict-enough"><span class="verdict-word">ENOUGH</span>' +
      '<span class="verdict-sub">BURN HOME</span></div>';
  }
  el.innerHTML = html;
};
