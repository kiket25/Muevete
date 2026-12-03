(function () {
  "use strict";

  /* ======================================================================
     Muévete — lógica de la app. Todo se guarda en este dispositivo.
     ====================================================================== */

  var B = window.__BRAND__ || {};
  var EXS = B.exercises || [];
  var EX = {};
  EXS.forEach(function (e) { EX[e.id] = e; });
  var ROUT = B.routines || {};
  var GROUPS = B.groups || {};
  var KEY = "muevete.v1";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safe(fn, name) { try { return fn(); } catch (e) { console.warn("[Muévete] " + (name || "") + " falló:", e); } }

  var ICO = {
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    swap: '<svg viewBox="0 0 24 24"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/></svg>',
    video: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor"/></svg>'
  };

  /* ---------------------------------------------------------------------
     Estado y guardado
     --------------------------------------------------------------------- */
  var DEFAULTS = {
    settings: { duration: 40, rest: 90, goal: 2, nextDay: "A", sound: true, onboarded: false },
    sessions: [],
    active: null
  };
  var S = load();
  var storageOK = true;

  function load() {
    var base = JSON.parse(JSON.stringify(DEFAULTS));
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        base.settings = Object.assign(base.settings, d.settings || {});
        base.sessions = Array.isArray(d.sessions) ? d.sessions : [];
        base.active = d.active || null;
      }
    } catch (e) { storageOK = false; }
    return base;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); storageOK = true; }
    catch (e) { storageOK = false; }
  }

  /* ---------------------------------------------------------------------
     Utilidades
     --------------------------------------------------------------------- */
  function num(v) {
    if (v == null || v === "") return null;
    var n = parseFloat(String(v).replace(",", "."));
    return isFinite(n) ? n : null;
  }
  function fmt(n) {
    if (n == null) return "";
    var r = Math.round(n * 100) / 100;
    return String(r).replace(".", ",");
  }
  function roundW(n) { return Math.max(0, Math.round(n * 4) / 4); }
  function unitLabel(ex) { return ex.unit === "seg" ? "seg" : ex.unit === "min" ? "min" : "reps"; }
  function rangeText(ex) {
    var u = ex.unit === "reps" ? "" : " " + unitLabel(ex);
    return ex.min + "–" + ex.max + u + (ex.perSide ? " por lado" : "");
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function mmss(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ":" + pad2(sec % 60); }
  function hhmmss(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? h + ":" + pad2(m) : m) + ":" + pad2(s);
  }
  var MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var DAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  function dShort(iso) { var d = new Date(iso); return d.getDate() + " " + MONTHS[d.getMonth()]; }
  function dLong(iso) { var d = new Date(iso); return DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear(); }
  function weekStart(date) {
    var x = new Date(date); x.setHours(0, 0, 0, 0);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  }
  function weekKey(date) { var w = weekStart(date); return w.getFullYear() + "-" + pad2(w.getMonth() + 1) + "-" + pad2(w.getDate()); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function doneSets(entry) {
    return (entry.sets || []).filter(function (s) { return s.done && s.r != null && s.r > 0; });
  }
  // Puntuación de una sesión para un ejercicio: kg → peso máximo; si no → reps/tiempo máximo
  function sessionScore(ex, entry) {
    var ds = doneSets(entry);
    if (!ds.length) return null;
    if (ex.kg) {
      var w = Math.max.apply(null, ds.map(function (s) { return s.w || 0; }));
      var rAtW = Math.max.apply(null, ds.filter(function (s) { return (s.w || 0) === w; }).map(function (s) { return s.r; }));
      // pequeño desempate por repeticiones para detectar récords con el mismo peso
      return { v: w, r: rAtW, score: w + rAtW / 1000 };
    }
    var r = Math.max.apply(null, ds.map(function (s) { return s.r; }));
    return { v: r, r: r, score: r };
  }

  function lastEntry(exId) {
    for (var i = S.sessions.length - 1; i >= 0; i--) {
      var es = S.sessions[i].entries || [];
      for (var j = 0; j < es.length; j++) {
        if (es[j].exId === exId && doneSets(es[j]).length) return { entry: es[j], date: S.sessions[i].date };
      }
    }
    return null;
  }

  /* ---------------------------------------------------------------------
     Sugerencia de peso: sube / mantén / baja
     --------------------------------------------------------------------- */
  function suggest(exId, setsPlanned) {
    var ex = EX[exId];
    var last = lastEntry(exId);
    if (!last) return { kind: "new", w: null, label: "Primera vez", text: ex.start || "Elige un peso cómodo." };
    var ds = doneSets(last.entry);
    var allTop = ds.length >= setsPlanned && ds.every(function (s) { return s.r >= ex.max; });
    var fails = ds.filter(function (s) { return s.r < ex.min; }).length;
    var u = unitLabel(ex);

    if (ex.kg) {
      var w = Math.max.apply(null, ds.map(function (s) { return s.w || 0; }));
      if (allTop && ex.inc) {
        var up = roundW(w + ex.inc);
        return { kind: "up", w: up, label: "↑ Sube a " + fmt(up) + " kg", text: "La última vez hiciste todas las series a tope con " + fmt(w) + " kg. ¡Toca subir!" };
      }
      if (fails > ds.length / 2 && w > 0) {
        var dn = roundW(w - ex.inc);
        return { kind: "down", w: dn, label: "↓ Baja a " + fmt(dn) + " kg", text: "La última vez costó llegar a " + ex.min + " " + u + ". Baja un poco y céntrate en la técnica." };
      }
      return { kind: "keep", w: w, label: "= " + fmt(w) + " kg", text: "Mantén " + fmt(w) + " kg e intenta hacer 1 repetición más que la última vez." };
    }
    var best = Math.max.apply(null, ds.map(function (s) { return s.r; }));
    if (allTop) {
      var alt = (ex.alts || []).map(function (id) { return EX[id]; }).filter(function (a) { return a && a.kg; })[0];
      return { kind: "up", w: null, label: "↑ Nivel superado", text: "Ya llegas a " + ex.max + " " + u + ". Añade un poco más" + (alt ? " o prueba " + alt.name.toLowerCase() : "") + "." };
    }
    return { kind: "keep", w: null, label: "Récord: " + best + " " + u, text: "Intenta superar tu mejor marca: " + best + " " + u + "." };
  }

  /* ---------------------------------------------------------------------
     Historial: récords, ranking y logros
     --------------------------------------------------------------------- */
  function analyze(sessions) {
    sessions = sessions || S.sessions;
    var per = {}; var prCount = 0; var totalVol = 0;
    var sorted = sessions.slice().sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
    sorted.forEach(function (ses) {
      (ses.entries || []).forEach(function (en) {
        var ex = EX[en.exId]; if (!ex) return;
        var sc = sessionScore(ex, en); if (!sc) return;
        doneSets(en).forEach(function (s) { if (ex.kg && ex.unit === "reps") totalVol += (s.w || 0) * s.r; });
        var p = per[en.exId];
        if (!p) {
          p = per[en.exId] = { exId: en.exId, first: sc, best: sc, bestDate: ses.date, points: [], prs: 0 };
        } else if (sc.score > p.best.score + 1e-9) {
          p.best = sc; p.bestDate = ses.date; p.prs++; prCount++;
        }
        p.points.push({ d: ses.date, v: sc.v });
      });
    });
    return { per: per, prCount: prCount, totalVol: totalVol };
  }

  function weekCounts() {
    var c = {};
    S.sessions.forEach(function (s) { var k = weekKey(s.date); c[k] = (c[k] || 0) + 1; });
    return c;
  }
  function streaks() {
    var c = weekCounts(); var goal = S.settings.goal;
    var w = weekStart(new Date()); var cur = 0;
    if ((c[weekKey(w)] || 0) >= goal) cur++;
    w.setDate(w.getDate() - 7);
    while ((c[weekKey(w)] || 0) >= goal) { cur++; w.setDate(w.getDate() - 7); }
    // racha más larga
    var keys = Object.keys(c).sort(); var longest = 0;
    if (keys.length) {
      var start = new Date(keys[0] + "T00:00:00"); var end = weekStart(new Date()); var run = 0;
      for (var d = new Date(start); d <= end; d.setDate(d.getDate() + 7)) {
        if ((c[weekKey(d)] || 0) >= goal) { run++; longest = Math.max(longest, run); } else run = 0;
      }
    }
    return { current: cur, longest: longest, counts: c };
  }

  function achievements() {
    var n = S.sessions.length; var a = analyze(); var st = streaks();
    var days = {}; S.sessions.forEach(function (s) { days[s.day] = 1; });
    var early = S.sessions.some(function (s) { return new Date(s.date).getHours() < 9; });
    var weekDone = Object.keys(st.counts).some(function (k) { return st.counts[k] >= S.settings.goal; });
    return [
      { ico: "🎉", t: "Primer entreno", d: "Completa 1 sesión", ok: n >= 1 },
      { ico: "📅", t: "Semana cumplida", d: "Llega a tu objetivo semanal", ok: weekDone },
      { ico: "🔄", t: "A y B", d: "Haz los dos días", ok: days.A && days.B },
      { ico: "🏅", t: "Primer récord", d: "Supera una marca", ok: a.prCount >= 1 },
      { ico: "💪", t: "5 entrenos", d: "5 sesiones", ok: n >= 5 },
      { ico: "🔥", t: "Racha de 4", d: "4 semanas seguidas", ok: st.longest >= 4 },
      { ico: "⭐", t: "10 entrenos", d: "10 sesiones", ok: n >= 10 },
      { ico: "📈", t: "10 récords", d: "Supera 10 marcas", ok: a.prCount >= 10 },
      { ico: "🏋️", t: "10 toneladas", d: "10.000 kg movidos", ok: a.totalVol >= 10000 },
      { ico: "🌅", t: "Madrugador", d: "Entrena antes de las 9", ok: early },
      { ico: "🏆", t: "25 entrenos", d: "25 sesiones", ok: n >= 25 },
      { ico: "👑", t: "50 entrenos", d: "50 sesiones", ok: n >= 50 }
    ];
  }

  function level() {
    var n = S.sessions.length;
    var lv = [[0, "Empezando"], [4, "Constante"], [12, "En forma"], [30, "Deportista"], [60, "Imparable"]];
    var cur = lv[0], next = null;
    for (var i = 0; i < lv.length; i++) { if (n >= lv[i][0]) { cur = lv[i]; next = lv[i + 1] || null; } }
    return { name: cur[1], next: next, n: n };
  }

  /* ---------------------------------------------------------------------
     Plan del día
     --------------------------------------------------------------------- */
  function planFor(day, duration) {
    var r = ROUT[day]; if (!r) return [];
    return r.items.filter(function (it) { return duration >= 60 || !it.extra; }).filter(function (it) { return EX[it.id]; });
  }
  function estMinutes(items) {
    var m = 8; // calentamiento + vuelta a la calma
    items.forEach(function (it) {
      var ex = EX[it.id];
      if (ex.unit === "min") m += ex.max;
      else m += it.sets * (ex.perSide ? 2.4 : 2);
    });
    return Math.round(m / 5) * 5;
  }

  /* ---------------------------------------------------------------------
     Navegación
     --------------------------------------------------------------------- */
  var currentView = "today";
  function show(view) {
    currentView = view;
    $$(".view").forEach(function (v) {
      var on = v.id === "v-" + view;
      v.hidden = !on; v.classList.toggle("is-active", on);
    });
    $$(".tab").forEach(function (t) {
      var on = t.getAttribute("data-view") === view;
      t.classList.toggle("is-active", on);
      if (on) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current");
    });
    if (view === "today") renderToday();
    if (view === "library") renderLibrary();
    if (view === "progress") renderProgress();
    if (view === "settings") renderSettings();
    window.scrollTo(0, 0);
  }
  function initNav() {
    $$(".tab").forEach(function (t) {
      t.addEventListener("click", function () { show(t.getAttribute("data-view")); });
    });
  }
  function updateLive() {
    var on = !!S.active;
    $("#live-dot").hidden = !on;
    $("#tab-today-label").textContent = on ? "Entreno" : "Hoy";
  }

  /* ---------------------------------------------------------------------
     Hoja inferior, confirmaciones y avisos
     --------------------------------------------------------------------- */
  var lastFocus = null;
  function openSheet(html, onMount) {
    lastFocus = document.activeElement;
    $("#sheet-body").innerHTML = html;
    $("#sheet").hidden = false;
    document.body.style.overflow = "hidden";
    if (onMount) safe(function () { onMount($("#sheet-body")); }, "sheet");
    var f = $("#sheet-body button, #sheet-body a, #sheet-body input");
    if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 30);
  }
  function closeSheet() {
    $("#sheet").hidden = true;
    $("#sheet-body").innerHTML = "";
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  function initSheet() {
    $("#sheet").addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) closeSheet();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("#sheet").hidden) closeSheet(); });
  }
  function confirmSheet(title, text, okLabel, danger, cb) {
    openSheet(
      '<h2 id="sheet-title">' + esc(title) + '</h2><p class="muted">' + esc(text) + '</p>' +
      '<div class="btn-row"><button type="button" class="btn" data-close>Cancelar</button>' +
      '<button type="button" class="btn ' + (danger ? "btn-danger" : "btn-primary") + '" id="cf-ok">' + esc(okLabel) + '</button></div>',
      function (root) { $("#cf-ok", root).addEventListener("click", function () { closeSheet(); cb(); }); }
    );
  }
  var toastT = null;
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ---------------------------------------------------------------------
     Detalle de un ejercicio (cómo se hace)
     --------------------------------------------------------------------- */
  function exerciseDetailHTML(ex) {
    var a = analyze().per[ex.id];
    var rec = "";
    if (a) {
      rec = '<div class="tipbox" style="background:var(--surface-2)">🏅 <b style="color:var(--text)">Tu récord:</b> ' +
        (ex.kg ? fmt(a.best.v) + " kg × " + a.best.r + " " + unitLabel(ex) : a.best.v + " " + unitLabel(ex)) +
        ' <span class="muted small">· ' + dShort(a.bestDate) + "</span></div>";
    }
    var alts = (ex.alts || []).map(function (id) { return EX[id]; }).filter(Boolean);
    var q = encodeURIComponent(ex.name + " técnica correcta ejercicio");
    return '<div class="detail">' +
      '<div class="row"><span class="gdot g-' + ex.group + '"></span><span class="muted small">' + esc(GROUPS[ex.group] || "") + '</span></div>' +
      '<h2 id="sheet-title" style="margin-top:4px">' + esc(ex.name) + '</h2>' +
      '<div class="detail-tags"><span class="tag">🎯 ' + esc(ex.muscles) + '</span><span class="tag">🧰 ' + esc(ex.equip) + '</span><span class="tag">🔁 ' + esc(rangeText(ex)) + '</span></div>' +
      '<h4>Cómo se hace</h4><ol class="how">' + ex.steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" +
      '<h4>Errores típicos</h4><ul class="bad">' + ex.mistakes.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" +
      '<div class="tipbox"><b>Consejo:</b> ' + esc(ex.tip) + "</div>" +
      '<div class="tipbox" style="background:var(--surface-2)"><b style="color:var(--text)">Peso para empezar:</b> ' + esc(ex.start) + "</div>" +
      rec +
      (alts.length ? '<h4>Alternativas</h4><div class="alt-list">' + alts.map(function (x) {
        return '<button type="button" class="chip" data-open-ex="' + x.id + '"><span class="gdot g-' + x.group + '"></span>' + esc(x.name) + "</button>";
      }).join("") + "</div>" : "") +
      '<div class="btn-row"><a class="btn btn-block" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + q + '">' + ICO.video + ' Ver vídeos de ejemplo</a></div>' +
      '<div class="btn-row" style="margin-top:8px"><button type="button" class="btn btn-ghost btn-block" data-close>Cerrar</button></div>' +
      "</div>";
  }
  function openExercise(id) {
    var ex = EX[id]; if (!ex) return;
    openSheet(exerciseDetailHTML(ex), function (root) {
      $$("[data-open-ex]", root).forEach(function (b) {
        b.addEventListener("click", function () { openExercise(b.getAttribute("data-open-ex")); });
      });
      root.parentNode.scrollTop = 0;
    });
  }

  /* ---------------------------------------------------------------------
     HOY
     --------------------------------------------------------------------- */
  var todayDay = null;
  function greeting() {
    var h = new Date().getHours();
    return h < 13 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches";
  }

  function renderToday() {
    $("#greet").textContent = greeting();
    updateLive();
    var head = $("#v-today .top");
    if (S.active) { head.hidden = true; renderWorkout(); return; }
    head.hidden = false;
    stopClock();

    var st = S.settings;
    var day = todayDay || st.nextDay;
    var items = planFor(day, st.duration);
    var stk = streaks();
    var thisWeek = stk.counts[weekKey(new Date())] || 0;
    var pct = Math.min(1, thisWeek / st.goal);
    var C = 2 * Math.PI * 31;
    var lv = level();

    var html = "";
    html += '<div class="card card-hero"><div class="row">' +
      '<div class="ring" aria-label="' + thisWeek + " de " + st.goal + ' entrenos esta semana"><svg viewBox="0 0 74 74"><circle class="ring-bg" cx="37" cy="37" r="31"/><circle class="ring-fg" cx="37" cy="37" r="31" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - pct)).toFixed(1) + '"/></svg>' +
      '<div class="ring-label"><div>' + thisWeek + "/" + st.goal + "<small>semana</small></div></div></div>" +
      '<div class="grow"><b>' + (thisWeek >= st.goal ? "¡Semana cumplida! 🎉" : thisWeek ? "¡Vas bien! Te falta " + (st.goal - thisWeek) : "Tu objetivo: " + st.goal + " entrenos") + "</b>" +
      '<div class="muted small">' + (stk.current ? "🔥 Racha: " + stk.current + (stk.current === 1 ? " semana" : " semanas") + " · " : "") + "Nivel: " + esc(lv.name) + "</div></div></div></div>";

    html += '<div class="seg" role="tablist" aria-label="Elige el día" style="margin:14px 0 8px">' +
      ["A", "B"].map(function (d) {
        return '<button type="button" role="tab" data-day="' + d + '" class="' + (d === day ? "is-on" : "") + '" aria-selected="' + (d === day) + '">' + esc(ROUT[d].name) + (d === st.nextDay ? " · toca" : "") + "</button>";
      }).join("") + "</div>";
    html += '<div class="seg" aria-label="Duración" style="margin-bottom:14px">' +
      [40, 60].map(function (m) {
        return '<button type="button" data-dur="' + m + '" class="' + (m === st.duration ? "is-on" : "") + '">⏱ ' + m + " min</button>";
      }).join("") + "</div>";

    html += '<div class="card"><div class="row-between"><div><h3>' + esc(ROUT[day].name) + '</h3><div class="muted small">' + esc(ROUT[day].subtitle) + "</div></div>" +
      '<span class="tag">≈ ' + estMinutes(items) + " min</span></div><div style='margin-top:8px'>";
    items.forEach(function (it) {
      var ex = EX[it.id]; var sg = suggest(it.id, it.sets);
      html += '<button type="button" class="plan-item" data-open-ex="' + ex.id + '"><span class="gdot g-' + ex.group + '"></span>' +
        '<span class="grow"><span class="plan-name">' + esc(ex.name) + '</span><span class="plan-meta">' + it.sets + " × " + esc(rangeText(ex)) + "</span></span>" +
        (sg.kind === "new" ? '<span class="tag">Nuevo</span>' : '<span class="tag tag-' + sg.kind + '">' + esc(sg.label) + "</span>") + ICO.chev + "</button>";
    });
    html += "</div></div>";

    html += '<button type="button" class="btn btn-primary btn-block btn-big" id="start-btn">' + ICO.play + " Empezar entreno</button>";

    html += '<p class="section-title">Antes y después</p>';
    html += '<details class="card"><summary>🔥 Calentamiento (5 min)</summary><ol class="steps-list">' +
      (B.warmup || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol></details>";
    html += '<details class="card"><summary>🧘 Vuelta a la calma (3 min)</summary><ol class="steps-list">' +
      (B.cooldown || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol></details>";
    html += '<details class="card"><summary>💡 ¿Qué peso elijo?</summary><p class="muted">Elige un peso con el que termines cada serie sintiendo que <b>podrías hacer 2 o 3 repeticiones más</b>. No hace falta acabar reventado.</p>' +
      '<p class="muted">Cuando completes todas las series llegando al número alto del rango, la app te dirá <span class="tag tag-up">↑ Sube</span>. Si te cuesta mucho, te dirá <span class="tag tag-down">↓ Baja</span>. Así progresas sin pensar.</p>' +
      '<p class="muted small">Si notas dolor (no confundir con cansancio), para y consulta a un profesional.</p></details>';

    if (!storageOK) html += '<p class="footer-note">⚠️ Tu navegador no deja guardar datos (¿modo incógnito?). Lo que registres se perderá al cerrar.</p>';

    $("#today-body").innerHTML = html;

    $$("[data-day]").forEach(function (b) { b.addEventListener("click", function () { todayDay = b.getAttribute("data-day"); renderToday(); }); });
    $$("[data-dur]").forEach(function (b) { b.addEventListener("click", function () { S.settings.duration = +b.getAttribute("data-dur"); save(); renderToday(); }); });
    $$("#today-body [data-open-ex]").forEach(function (b) { b.addEventListener("click", function () { openExercise(b.getAttribute("data-open-ex")); }); });
    $("#start-btn").addEventListener("click", function () { startWorkout(day); });
  }

  /* ---------------------------------------------------------------------
     ENTRENO ACTIVO
     --------------------------------------------------------------------- */
  function makeEntry(exId, sets) {
    var sg = suggest(exId, sets);
    var arr = [];
    for (var i = 0; i < sets; i++) arr.push({ w: sg.w, r: null, done: false });
    return { exId: exId, planned: sets, sug: { kind: sg.kind, label: sg.label, text: sg.text }, sets: arr };
  }
  function startWorkout(day) {
    var items = planFor(day, S.settings.duration);
    S.active = { id: uid(), day: day, start: Date.now(), duration: S.settings.duration, entries: items.map(function (it) { return makeEntry(it.id, it.sets); }) };
    save();
    todayDay = null;
    unlockAudio();
    requestWake();
    renderToday();
    window.scrollTo(0, 0);
    toast("¡A por ello! Empieza calentando 5 min 🔥");
  }

  var clockIv = null;
  function startClock() {
    stopClock();
    clockIv = setInterval(function () {
      var el = $("#wk-time"); if (!el || !S.active) return stopClock();
      el.textContent = hhmmss((Date.now() - S.active.start) / 1000);
    }, 1000);
  }
  function stopClock() { if (clockIv) { clearInterval(clockIv); clockIv = null; } }

  function progressPct() {
    var tot = 0, d = 0;
    S.active.entries.forEach(function (en) { en.sets.forEach(function (s) { tot++; if (s.done) d++; }); });
    return { tot: tot, done: d, pct: tot ? d / tot : 0 };
  }

  function setRowHTML(ex, en, ei, si) {
    var s = en.sets[si];
    var prev = null;
    var last = lastEntry(en.exId);
    if (last && last.entry.sets[si] && last.entry.sets[si].done) prev = last.entry.sets[si];
    var rPh = prev ? String(prev.r) : ex.min + "–" + ex.max;
    return '<div class="set' + (ex.kg ? "" : " no-kg") + (s.done ? " done" : "") + '" data-e="' + ei + '" data-s="' + si + '">' +
      '<span class="n">' + (si + 1) + "</span>" +
      (ex.kg ? '<input class="in-w" inputmode="decimal" enterkeyhint="next" aria-label="Kilos serie ' + (si + 1) + '" placeholder="kg" value="' + (s.w != null ? fmt(s.w) : "") + '">' : "") +
      '<input class="in-r" inputmode="numeric" enterkeyhint="done" aria-label="' + unitLabel(ex) + " serie " + (si + 1) + '" placeholder="' + esc(rPh) + '" value="' + (s.r != null ? s.r : "") + '">' +
      '<button type="button" class="chk" aria-label="Marcar serie ' + (si + 1) + ' como hecha" aria-pressed="' + !!s.done + '">' + ICO.check + "</button></div>";
  }

  function exCardHTML(en, ei) {
    var ex = EX[en.exId];
    var complete = en.sets.length && en.sets.every(function (s) { return s.done; });
    var tagCls = en.sug.kind === "new" ? "" : " tag-" + en.sug.kind;
    var h = '<div class="card ex-card' + (complete ? " is-complete" : "") + '" id="ex-' + ei + '">' +
      '<div class="ex-title"><span class="gdot g-' + ex.group + '"></span><div class="grow"><h3>' + esc(ex.name) + "</h3>" +
      '<div class="muted small">' + en.sets.length + " series · " + esc(rangeText(ex)) + "</div></div>" +
      '<button type="button" class="icon-btn" data-act="info" data-e="' + ei + '" aria-label="Cómo se hace ' + esc(ex.name) + '">' + ICO.info + "</button>" +
      '<button type="button" class="icon-btn" data-act="swap" data-e="' + ei + '" aria-label="Cambiar ejercicio">' + ICO.swap + "</button></div>" +
      '<div class="ex-sug"><span class="tag' + tagCls + '">' + esc(en.sug.kind === "new" ? "Primera vez" : en.sug.label) + '</span><span class="ex-sug-text">' + esc(en.sug.text) + "</span></div>" +
      '<div class="sets-head' + (ex.kg ? "" : " no-kg") + '"><span>#</span>' + (ex.kg ? "<span>kg</span>" : "") + "<span>" + unitLabel(ex) + (ex.perSide ? "/lado" : "") + "</span><span></span></div>";
    for (var si = 0; si < en.sets.length; si++) h += setRowHTML(ex, en, ei, si);
    h += '<div class="set-actions"><button type="button" class="pill" data-act="add" data-e="' + ei + '">+ Serie</button>' +
      (en.sets.length > 1 ? '<button type="button" class="pill" data-act="del" data-e="' + ei + '">− Serie</button>' : "") + "</div></div>";
    return h;
  }

  function renderWorkout() {
    var a = S.active;
    var p = progressPct();
    var html = '<div class="wk-head"><div class="row-between"><div><div class="muted small">' + esc(ROUT[a.day] ? ROUT[a.day].name : "Entreno") + " · " + a.duration + ' min</div>' +
      '<div class="wk-time" id="wk-time">' + hhmmss((Date.now() - a.start) / 1000) + "</div></div>" +
      '<button type="button" class="btn btn-primary" id="finish-btn">Terminar</button></div>' +
      '<div class="progress-line"><i id="wk-prog" style="width:' + (p.pct * 100).toFixed(1) + '%"></i></div>' +
      '<div class="muted small" style="margin-top:6px" id="wk-count">' + p.done + " de " + p.tot + " series hechas</div></div>";

    html += '<details class="card"><summary>🔥 Calentamiento</summary><ol class="steps-list">' +
      (B.warmup || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol></details>";
    a.entries.forEach(function (en, ei) { if (EX[en.exId]) html += exCardHTML(en, ei); });
    html += '<details class="card"><summary>🧘 Vuelta a la calma</summary><ol class="steps-list">' +
      (B.cooldown || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol></details>";
    html += '<button type="button" class="btn btn-primary btn-block btn-big" id="finish-btn-2">Terminar entreno</button>' +
      '<button type="button" class="btn btn-ghost btn-block btn-danger" id="discard-btn" style="margin-top:8px">Descartar entreno</button>';

    $("#today-body").innerHTML = html;
    startClock();
  }

  function refreshProgress() {
    var p = progressPct();
    var bar = $("#wk-prog"); if (bar) bar.style.width = (p.pct * 100).toFixed(1) + "%";
    var c = $("#wk-count"); if (c) c.textContent = p.done + " de " + p.tot + " series hechas";
  }

  function rerenderCard(ei) {
    var old = $("#ex-" + ei); if (!old) return renderWorkout();
    var tmp = document.createElement("div"); tmp.innerHTML = exCardHTML(S.active.entries[ei], ei);
    old.parentNode.replaceChild(tmp.firstChild, old);
    refreshProgress();
  }

  function initWorkoutEvents() {
    var body = $("#today-body");
    body.addEventListener("input", function (e) {
      if (!S.active) return;
      var row = e.target.closest(".set"); if (!row) return;
      var en = S.active.entries[+row.getAttribute("data-e")]; var s = en.sets[+row.getAttribute("data-s")];
      if (e.target.classList.contains("in-w")) s.w = num(e.target.value);
      if (e.target.classList.contains("in-r")) { var v = num(e.target.value); s.r = v == null ? null : Math.round(v); }
      save();
    });
    body.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || !e.target.closest || !e.target.closest(".set")) return;
      e.preventDefault();
      if (e.target.classList.contains("in-w")) { var r = e.target.parentNode.querySelector(".in-r"); if (r) r.focus(); }
      else e.target.blur();
    });
    body.addEventListener("click", function (e) {
      if (!S.active) return;
      if (e.target.closest("#finish-btn") || e.target.closest("#finish-btn-2")) return finishWorkout();
      if (e.target.closest("#discard-btn")) {
        return confirmSheet("¿Descartar este entreno?", "Se borrará lo que has apuntado hoy. Esta acción no se puede deshacer.", "Descartar", true, function () {
          S.active = null; save(); stopRest(false); releaseWake(); renderToday(); toast("Entreno descartado");
        });
      }
      var chk = e.target.closest(".chk");
      if (chk) {
        var row = chk.closest(".set");
        var ei = +row.getAttribute("data-e"), si = +row.getAttribute("data-s");
        var en = S.active.entries[ei]; var ex = EX[en.exId]; var s = en.sets[si];
        unlockAudio();
        if (!s.done) {
          if (s.r == null) {
            var ph = row.querySelector(".in-r").getAttribute("placeholder");
            var guess = num(ph && ph.indexOf("–") === -1 ? ph : ex.min);
            s.r = guess != null ? Math.round(guess) : ex.min;
          }
          if (ex.kg && s.w == null) s.w = 0;
          s.done = true;
          // la siguiente serie hereda el peso si está vacía
          var nx = en.sets[si + 1]; if (nx && nx.w == null && ex.kg) nx.w = s.w;
          save(); rerenderCard(ei);
          var isLast = ei === S.active.entries.length - 1 && en.sets.every(function (x) { return x.done; });
          if (!isLast) startRest(ex.unit === "min" ? 60 : S.settings.rest);
          if (en.sets.every(function (x) { return x.done; })) toast("✅ " + ex.name + " completado");
        } else {
          s.done = false; save(); rerenderCard(ei);
        }
        return;
      }
      var act = e.target.closest("[data-act]");
      if (!act) return;
      var i = +act.getAttribute("data-e"); var entry = S.active.entries[i];
      var a = act.getAttribute("data-act");
      if (a === "info") openExercise(entry.exId);
      if (a === "add") {
        var lastSet = entry.sets[entry.sets.length - 1];
        entry.sets.push({ w: lastSet ? lastSet.w : null, r: null, done: false }); save(); rerenderCard(i);
      }
      if (a === "del" && entry.sets.length > 1) { entry.sets.pop(); save(); rerenderCard(i); }
      if (a === "swap") openSwap(i);
    });
  }

  function openSwap(i) {
    var en = S.active.entries[i]; var ex = EX[en.exId];
    var ids = (ex.alts || []).slice();
    EXS.forEach(function (x) { if (x.group === ex.group && x.id !== ex.id && ids.indexOf(x.id) === -1) ids.push(x.id); });
    var html = '<h2 id="sheet-title">Cambiar ejercicio</h2><p class="muted">¿Máquina ocupada? Elige otro que trabaje lo mismo.</p><div class="list">' +
      ids.map(function (id) {
        var x = EX[id]; if (!x) return "";
        var rec = (ex.alts || []).indexOf(id) !== -1;
        return '<button type="button" class="lib-item" data-swap="' + id + '"><span class="gdot g-' + x.group + '"></span><span class="grow"><b>' + esc(x.name) + '</b><br><span class="muted small">' + esc(x.equip) + "</span></span>" + (rec ? '<span class="tag tag-keep">Recomendado</span>' : "") + "</button>";
      }).join("") + '</div><div class="btn-row"><button type="button" class="btn btn-ghost btn-block" data-close>Cancelar</button></div>';
    openSheet(html, function (root) {
      $$("[data-swap]", root).forEach(function (b) {
        b.addEventListener("click", function () {
          var doSwap = function () {
            S.active.entries[i] = makeEntry(b.getAttribute("data-swap"), en.planned || en.sets.length);
            save(); closeSheet(); rerenderCard(i); toast("Cambiado a " + EX[b.getAttribute("data-swap")].name);
          };
          if (en.sets.some(function (s) { return s.done; })) {
            closeSheet();
            confirmSheet("¿Cambiar el ejercicio?", "Ya tienes series hechas en " + ex.name + ". Se perderán.", "Cambiar", true, doSwap);
          } else doSwap();
        });
      });
    });
  }

  function finishWorkout() {
    var a = S.active;
    var p = progressPct();
    if (!p.done) {
      return confirmSheet("Aún no hay series hechas", "Marca con ✓ las series que completes. ¿Quieres descartar el entreno?", "Descartar", true, function () {
        S.active = null; save(); stopRest(false); releaseWake(); renderToday();
      });
    }
    var doFinish = function () {
      var before = analyze();
      var entries = a.entries.map(function (en) {
        return { exId: en.exId, sets: en.sets.filter(function (s) { return s.done; }).map(function (s) { return { w: s.w, r: s.r, done: true }; }) };
      }).filter(function (en) { return en.sets.length; });
      var minutes = Math.max(1, Math.round((Date.now() - a.start) / 60000));
      var ses = { id: a.id, date: new Date(a.start).toISOString(), day: a.day, minutes: minutes, entries: entries };

      var prs = [];
      var vol = 0;
      entries.forEach(function (en) {
        var ex = EX[en.exId]; if (!ex) return;
        en.sets.forEach(function (s) { if (ex.kg && ex.unit === "reps") vol += (s.w || 0) * s.r; });
        var sc = sessionScore(ex, en); var prev = before.per[en.exId];
        if (sc && prev && sc.score > prev.best.score + 1e-9) {
          prs.push(ex.name + ": " + (ex.kg ? fmt(sc.v) + " kg × " + sc.r : sc.v + " " + unitLabel(ex)));
        }
      });

      S.sessions.push(ses);
      S.settings.nextDay = a.day === "A" ? "B" : "A";
      S.active = null; save();
      stopRest(false); releaseWake(); stopClock();
      renderToday();
      window.scrollTo(0, 0);

      var html = '<div class="celebrate"><div class="big">' + (prs.length ? "🏆" : "🎉") + '</div><h2 id="sheet-title" style="margin-top:8px">¡Entreno completado!</h2>' +
        '<p class="muted">' + (prs.length ? "Y encima has batido récords. ¡Crack!" : "Un día más cuidándote. Así se hace.") + "</p></div>" +
        '<div class="summary-grid"><div class="stat"><b>' + minutes + '</b><span>' + (minutes === 1 ? "minuto" : "minutos") + '</span></div><div class="stat"><b>' + p.done + '</b><span>series</span></div><div class="stat"><b>' + (vol >= 1000 ? fmt(Math.round(vol / 100) / 10) + "t" : Math.round(vol)) + '</b><span>' + (vol >= 1000 ? "toneladas" : "kg movidos") + "</span></div></div>" +
        (prs.length ? '<h4 style="margin:16px 0 6px">🏅 Nuevos récords</h4><ul class="steps-list" style="margin-top:0">' + prs.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
        '<p class="muted small" style="margin-top:14px">La próxima vez toca el <b>' + esc(ROUT[S.settings.nextDay].name) + "</b>. Ya te he dejado los pesos sugeridos.</p>" +
        '<div class="btn-row"><button type="button" class="btn btn-primary btn-block" data-close>Genial</button></div>';
      openSheet(html);
      celebrateVibe();
    };
    if (p.done < p.tot) {
      confirmSheet("¿Terminar el entreno?", "Has hecho " + p.done + " de " + p.tot + " series. Se guardarán solo las marcadas con ✓. ¡Cada entreno cuenta!", "Terminar y guardar", false, doFinish);
    } else doFinish();
  }

  /* ---------------------------------------------------------------------
     Temporizador de descanso, sonido, vibración y pantalla encendida
     --------------------------------------------------------------------- */
  var rest = { end: 0, total: 0, iv: null };
  function startRest(sec) {
    rest.total = sec; rest.end = Date.now() + sec * 1000;
    $("#restbar").hidden = false; document.querySelector(".app").classList.add("has-rest");
    tickRest();
    clearInterval(rest.iv); rest.iv = setInterval(tickRest, 250);
  }
  function tickRest() {
    var left = (rest.end - Date.now()) / 1000;
    if (left <= 0) return stopRest(true);
    $("#rest-time").textContent = mmss(Math.ceil(left));
    $("#rest-fill").style.width = Math.max(0, Math.min(100, (left / rest.total) * 100)) + "%";
  }
  function stopRest(finished) {
    clearInterval(rest.iv); rest.iv = null;
    $("#restbar").hidden = true; document.querySelector(".app").classList.remove("has-rest");
    if (finished) {
      if (S.settings.sound) { beep(); try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {} }
      toast("⏰ ¡Descanso terminado! Siguiente serie");
    }
  }
  function initRestBar() {
    $("#restbar").addEventListener("click", function (e) {
      var b = e.target.closest("[data-rest]"); if (!b) return;
      var v = b.getAttribute("data-rest");
      if (v === "skip") return stopRest(false);
      rest.end += (+v) * 1000; rest.total = Math.max(rest.total + (+v), 1);
      tickRest();
    });
  }
  var actx = null;
  function unlockAudio() {
    try {
      if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
      if (actx && actx.state === "suspended") actx.resume();
    } catch (e) { actx = null; }
  }
  function beep() {
    if (!actx) return;
    try {
      [0, 0.22].forEach(function (t) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = "sine"; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, actx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.3, actx.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + t + 0.18);
        o.connect(g); g.connect(actx.destination);
        o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.2);
      });
    } catch (e) {}
  }
  function celebrateVibe() { if (S.settings.sound) try { if (navigator.vibrate) navigator.vibrate([80, 60, 80, 60, 160]); } catch (e) {} }

  var wake = null;
  function requestWake() {
    try {
      if (!("wakeLock" in navigator) || !S.active) return;
      navigator.wakeLock.request("screen").then(function (w) { wake = w; }).catch(function () {});
    } catch (e) {}
  }
  function releaseWake() { try { if (wake) wake.release(); } catch (e) {} wake = null; }
  function initVisibility() {
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") {
        if (S.active) requestWake();
        if (rest.iv) tickRest();
      }
    });
  }

  /* ---------------------------------------------------------------------
     EJERCICIOS (biblioteca)
     --------------------------------------------------------------------- */
  var libFilter = "all";
  function renderLibrary() {
    var f = $("#lib-filters");
    if (!f.children.length) {
      var opts = [["all", "Todos"]].concat(Object.keys(GROUPS).map(function (k) { return [k, GROUPS[k]]; }));
      f.innerHTML = opts.map(function (o) {
        return '<button type="button" class="chip" role="tab" data-f="' + o[0] + '">' + (o[0] !== "all" ? '<span class="gdot g-' + o[0] + '"></span>' : "") + esc(o[1]) + "</button>";
      }).join("");
      f.addEventListener("click", function (e) {
        var b = e.target.closest("[data-f]"); if (!b) return;
        libFilter = b.getAttribute("data-f"); renderLibraryList();
      });
      $("#lib-q").addEventListener("input", renderLibraryList);
      $("#lib-list").addEventListener("click", function (e) {
        var b = e.target.closest("[data-open-ex]"); if (b) openExercise(b.getAttribute("data-open-ex"));
      });
    }
    renderLibraryList();
  }
  function norm(s) { return String(s).toLowerCase().normalize ? String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") : String(s).toLowerCase(); }
  function renderLibraryList() {
    $$("#lib-filters .chip").forEach(function (c) {
      var on = c.getAttribute("data-f") === libFilter; c.classList.toggle("is-on", on); c.setAttribute("aria-selected", on);
    });
    var q = norm($("#lib-q").value.trim());
    var per = analyze().per;
    var list = EXS.filter(function (x) {
      return (libFilter === "all" || x.group === libFilter) && (!q || norm(x.name + " " + x.muscles + " " + x.equip).indexOf(q) !== -1);
    });
    $("#lib-list").innerHTML = list.length ? list.map(function (x) {
      var p = per[x.id];
      return '<button type="button" class="lib-item" data-open-ex="' + x.id + '"><span class="gdot g-' + x.group + '"></span>' +
        '<span class="grow"><b>' + esc(x.name) + '</b><br><span class="muted small">' + esc(x.muscles) + "</span></span>" +
        (p ? '<span class="tag">🏅 ' + (x.kg ? fmt(p.best.v) + " kg" : p.best.v + " " + unitLabel(x)) + "</span>" : "") + ICO.chev + "</button>";
    }).join("") : '<div class="empty">No hay ejercicios con ese nombre.</div>';
  }

  /* ---------------------------------------------------------------------
     PROGRESO
     --------------------------------------------------------------------- */
  var chartEx = null;
  function chartSVG(points, ex) {
    if (points.length < 2) return '<p class="muted small">Haz este ejercicio al menos 2 veces para ver tu gráfica.</p>';
    var W = 340, H = 170, pl = 34, pr = 12, pt = 14, pb = 26;
    var vs = points.map(function (p) { return p.v; });
    var mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs);
    if (mn === mx) { mn = mn - 1; mx = mx + 1; }
    var padv = (mx - mn) * 0.15; mn = Math.max(0, mn - padv); mx = mx + padv;
    var x = function (i) { return pl + (i * (W - pl - pr)) / (points.length - 1); };
    var y = function (v) { return pt + (1 - (v - mn) / (mx - mn)) * (H - pt - pb); };
    var d = points.map(function (p, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.v).toFixed(1); }).join(" ");
    var area = d + " L" + x(points.length - 1).toFixed(1) + " " + (H - pb) + " L" + pl + " " + (H - pb) + " Z";
    var g = "";
    for (var k = 0; k <= 2; k++) {
      var gv = mn + ((mx - mn) * k) / 2; var gy = y(gv);
      g += '<line class="c-grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '"/><text x="' + (pl - 6) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end">' + fmt(Math.round(gv * 10) / 10) + "</text>";
    }
    var dots = points.map(function (p, i) { return '<circle class="c-dot" r="4" cx="' + x(i).toFixed(1) + '" cy="' + y(p.v).toFixed(1) + '"><title>' + dShort(p.d) + ": " + fmt(p.v) + "</title></circle>"; }).join("");
    var lbl = '<text x="' + pl + '" y="' + (H - 6) + '">' + dShort(points[0].d) + '</text><text x="' + (W - pr) + '" y="' + (H - 6) + '" text-anchor="end">' + dShort(points[points.length - 1].d) + "</text>";
    return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Evolución de ' + esc(ex.name) + '">' + g + '<path class="c-area" d="' + area + '"/><path class="c-line" d="' + d + '"/>' + dots + lbl + "</svg>";
  }

  function renderProgress() {
    var a = analyze(); var st = streaks(); var lv = level();
    var n = S.sessions.length;
    var monthN = S.sessions.filter(function (s) { var d = new Date(s.date), t = new Date(); return d.getMonth() === t.getMonth() && d.getFullYear() === t.getFullYear(); }).length;
    var html = '<div class="stats"><div class="stat"><b>' + n + '</b><span>entrenos</span></div><div class="stat"><b>' + monthN + '</b><span>este mes</span></div><div class="stat"><b>' + st.current + '</b><span>semanas racha</span></div></div>';

    html += '<div class="card card-hero" style="margin-top:12px"><div class="row-between"><div><div class="muted small">Tu nivel</div><h3 style="font-size:1.3rem">' + esc(lv.name) + "</h3></div>" +
      '<span class="tag tag-keep">' + a.prCount + " récords</span></div>" +
      (lv.next ? '<div class="progress-line"><i style="width:' + Math.min(100, (n / lv.next[0]) * 100).toFixed(0) + '%"></i></div><div class="muted small" style="margin-top:6px">' + (lv.next[0] - n) + " entrenos para «" + esc(lv.next[1]) + "»</div>" : '<div class="muted small">¡Nivel máximo! Eres un ejemplo.</div>') + "</div>";

    var ids = Object.keys(a.per);
    if (!ids.length) {
      html += '<div class="card empty"><div class="big">📈</div><p><b>Aquí verás tu progreso</b></p><p class="small">Completa tu primer entreno y empezarán a aparecer tus récords, tu ranking y tus gráficas.</p></div>';
    } else {
      // Ranking de mejora
      var rk = ids.map(function (id) {
        var p = a.per[id]; var f = p.first.v, b = p.best.v;
        return { id: id, imp: f > 0 ? ((b - f) / f) * 100 : (b > 0 ? 100 : 0), p: p };
      }).filter(function (r) { return r.p.points.length >= 2; }).sort(function (x, y) { return y.imp - x.imp; });
      html += '<p class="section-title">🏆 Ranking: dónde más has mejorado</p><div class="card">';
      if (!rk.length) html += '<p class="muted small" style="margin:0">Repite ejercicios en varios entrenos y aquí aparecerá tu podio de mejora.</p>';
      else {
        var top = rk.slice(0, 3); var medals = ["🥇", "🥈", "🥉"];
        var order = top.length === 3 ? [1, 0, 2] : top.length === 2 ? [1, 0] : [0];
        html += '<div class="podium" style="grid-template-columns:' + (top.length === 3 ? "1fr 1.15fr 1fr" : top.length === 2 ? "1fr 1.15fr" : "1fr") + '">' + order.map(function (i) {
          var r = top[i]; return '<div class="pod' + (i === 0 ? " pod-1" : "") + '"><div class="medal">' + medals[i] + "</div><b>+" + Math.round(r.imp) + "%</b><span>" + esc(EX[r.id].name) + "</span></div>";
        }).join("") + "</div>";
        var rest3 = rk.slice(3, 10).filter(function (r) { return r.imp > 0; });
        if (rest3.length) html += '<div style="margin-top:10px">' + rest3.map(function (r, i) {
          return '<div class="rank-row"><span class="rank-n">' + (i + 4) + '</span><span class="grow">' + esc(EX[r.id].name) + '</span><span class="rec-val" style="color:var(--up)">+' + Math.round(r.imp) + "%</span></div>";
        }).join("") + "</div>";
      }
      html += "</div>";

      // Gráfica
      if (!chartEx || !a.per[chartEx]) chartEx = ids.sort(function (x, y) { return a.per[y].points.length - a.per[x].points.length; })[0];
      var cex = EX[chartEx];
      html += '<p class="section-title">📈 Evolución</p><div class="card"><select class="select" id="chart-sel" aria-label="Elige ejercicio">' +
        ids.map(function (id) { return '<option value="' + id + '"' + (id === chartEx ? " selected" : "") + ">" + esc(EX[id].name) + "</option>"; }).join("") +
        '</select><div class="muted small" style="margin:10px 0 4px">' + (cex.kg ? "Peso máximo (kg)" : "Mejor marca (" + unitLabel(cex) + ")") + ' por entreno</div><div class="chart-wrap">' + chartSVG(a.per[chartEx].points, cex) + "</div></div>";

      // Récords
      html += '<p class="section-title">🏅 Récords personales</p><div class="card">' + ids.map(function (id) {
        var p = a.per[id], x = EX[id];
        return '<div class="rec-row"><span class="gdot g-' + x.group + '"></span><span class="grow">' + esc(x.name) + '<br><span class="muted small">' + dShort(p.bestDate) + "</span></span>" +
          '<span class="rec-val">' + (x.kg ? fmt(p.best.v) + " kg × " + p.best.r : p.best.v + " " + unitLabel(x)) + "</span></div>";
      }).join("") + "</div>";
    }

    // Logros
    var ach = achievements(); var got = ach.filter(function (x) { return x.ok; }).length;
    html += '<p class="section-title">🎖️ Logros · ' + got + "/" + ach.length + '</p><div class="badges">' + ach.map(function (x) {
      return '<div class="badge' + (x.ok ? "" : " locked") + '"><div class="b-ico">' + x.ico + "</div><b>" + esc(x.t) + "</b><span>" + esc(x.d) + "</span></div>";
    }).join("") + "</div>";

    // Historial
    if (n) {
      html += '<p class="section-title">🗓️ Historial</p><div class="card">' + S.sessions.slice().reverse().slice(0, 30).map(function (s) {
        var sets = 0; (s.entries || []).forEach(function (e) { sets += e.sets.length; });
        return '<button type="button" class="hist-row" data-ses="' + s.id + '"><span class="tag tag-keep">' + esc(s.day) + '</span><span class="grow"><b>' + dLong(s.date) + '</b><br><span class="muted small">' + s.minutes + " min · " + sets + " series</span></span>" + ICO.chev + "</button>";
      }).join("") + "</div>";
    }

    $("#progress-body").innerHTML = html;
    var sel = $("#chart-sel");
    if (sel) sel.addEventListener("change", function () { chartEx = sel.value; renderProgress(); });
    $$("[data-ses]").forEach(function (b) { b.addEventListener("click", function () { openSession(b.getAttribute("data-ses")); }); });
  }

  function openSession(id) {
    var s = S.sessions.filter(function (x) { return x.id === id; })[0]; if (!s) return;
    var html = '<h2 id="sheet-title">' + esc(ROUT[s.day] ? ROUT[s.day].name : "Entreno") + '</h2><p class="muted">' + dLong(s.date) + " · " + s.minutes + " min</p>" +
      (s.entries || []).map(function (en) {
        var ex = EX[en.exId]; if (!ex) return "";
        return '<div class="rec-row"><span class="gdot g-' + ex.group + '"></span><span class="grow"><b>' + esc(ex.name) + '</b><br><span class="muted small">' +
          en.sets.map(function (st) { return ex.kg ? fmt(st.w || 0) + "×" + st.r : st.r + " " + unitLabel(ex); }).join(" · ") + "</span></span></div>";
      }).join("") +
      '<div class="btn-row"><button type="button" class="btn btn-danger" id="del-ses">Borrar</button><button type="button" class="btn btn-primary" data-close>Cerrar</button></div>';
    openSheet(html, function (root) {
      $("#del-ses", root).addEventListener("click", function () {
        closeSheet();
        confirmSheet("¿Borrar este entreno?", "Desaparecerá del historial y de tus récords.", "Borrar", true, function () {
          S.sessions = S.sessions.filter(function (x) { return x.id !== id; }); save(); renderProgress(); toast("Entreno borrado");
        });
      });
    });
  }

  /* ---------------------------------------------------------------------
     AJUSTES
     --------------------------------------------------------------------- */
  var installEvt = null;
  function renderSettings() {
    var st = S.settings;
    var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
    var html = '<div class="card">' +
      '<div class="set-row"><div><b>Duración del entreno</b><div class="muted small">40 min: lo esencial · 60 min: con extras</div></div><div class="seg" style="width:150px">' +
      [40, 60].map(function (m) { return '<button type="button" data-sdur="' + m + '" class="' + (st.duration === m ? "is-on" : "") + '">' + m + "</button>"; }).join("") + "</div></div>" +
      '<div class="set-row"><div><b>Objetivo semanal</b><div class="muted small">Días que quieres entrenar</div></div><div class="stepper"><button type="button" data-goal="-1" aria-label="Menos">−</button><span>' + st.goal + '</span><button type="button" data-goal="1" aria-label="Más">+</button></div></div>' +
      '<div class="set-row"><div><b>Descanso entre series</b><div class="muted small">Se activa al marcar ✓</div></div><select class="select" style="width:110px" id="s-rest">' +
      [45, 60, 75, 90, 120, 150].map(function (v) { return '<option value="' + v + '"' + (st.rest === v ? " selected" : "") + ">" + mmss(v) + "</option>"; }).join("") + "</select></div>" +
      '<div class="set-row"><div><b>Próximo entreno</b><div class="muted small">Se alterna solo al terminar</div></div><div class="seg" style="width:150px">' +
      ["A", "B"].map(function (d) { return '<button type="button" data-snext="' + d + '" class="' + (st.nextDay === d ? "is-on" : "") + '">' + d + "</button>"; }).join("") + "</div></div>" +
      '<div class="set-row"><div><b>Sonido y vibración</b><div class="muted small">Aviso al acabar el descanso</div></div><label class="switch"><input type="checkbox" id="s-sound"' + (st.sound ? " checked" : "") + ' aria-label="Sonido y vibración"><span></span></label></div>' +
      "</div>";

    html += '<p class="section-title">📱 Tenerla en el móvil como una app</p><div class="card">' +
      (standalone ? '<p style="margin:0">✅ Ya la tienes instalada. ¡Perfecto!</p>' :
        (installEvt ? '<button type="button" class="btn btn-primary btn-block" id="install-btn">Instalar en mi móvil</button>' : "") +
        '<p class="muted small" style="margin:' + (installEvt ? "12px" : "0") + ' 0 0"><b>iPhone:</b> abre esta página en Safari → botón <b>Compartir</b> (cuadrado con flecha) → <b>Añadir a pantalla de inicio</b>.</p>' +
        '<p class="muted small" style="margin:8px 0 0"><b>Android:</b> en Chrome, menú <b>⋮</b> → <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>.</p>' +
        (isIOS ? '<p class="muted small" style="margin:8px 0 0">Te aparecerá un icono como cualquier otra app y funciona sin internet.</p>' : "")) +
      "</div>";

    html += '<p class="section-title">💾 Tus datos</p><div class="card"><p class="muted small" style="margin-top:0">Todo se guarda solo en este móvil: nada se sube a internet. Haz una copia de vez en cuando por si cambias de teléfono.</p>' +
      '<div class="btn-row"><button type="button" class="btn" id="exp-btn">Guardar copia</button><label class="btn" for="imp-file" style="cursor:pointer">Recuperar copia</label></div>' +
      '<input type="file" id="imp-file" accept="application/json,.json" hidden>' +
      '<button type="button" class="btn btn-ghost btn-danger btn-block" id="reset-btn" style="margin-top:8px">Borrar todos mis datos</button></div>';

    html += '<p class="footer-note">Muévete · Rutinas full body para estar en forma y hacer deporte.<br>Si tienes alguna lesión o molestia, consulta con un profesional antes de entrenar.</p>';

    $("#settings-body").innerHTML = html;

    $$("[data-sdur]").forEach(function (b) { b.addEventListener("click", function () { st.duration = +b.getAttribute("data-sdur"); save(); renderSettings(); }); });
    $$("[data-snext]").forEach(function (b) { b.addEventListener("click", function () { st.nextDay = b.getAttribute("data-snext"); save(); renderSettings(); }); });
    $$("[data-goal]").forEach(function (b) { b.addEventListener("click", function () { st.goal = Math.max(1, Math.min(6, st.goal + +b.getAttribute("data-goal"))); save(); renderSettings(); }); });
    $("#s-rest").addEventListener("change", function (e) { st.rest = +e.target.value; save(); toast("Descanso: " + mmss(st.rest)); });
    $("#s-sound").addEventListener("change", function (e) { st.sound = e.target.checked; save(); if (st.sound) { unlockAudio(); beep(); } });
    var ib = $("#install-btn");
    if (ib) ib.addEventListener("click", function () { try { installEvt.prompt(); installEvt = null; } catch (e) {} });
    $("#exp-btn").addEventListener("click", exportData);
    $("#imp-file").addEventListener("change", importData);
    $("#reset-btn").addEventListener("click", function () {
      confirmSheet("¿Borrar todo?", "Se eliminarán tus entrenos, récords y ajustes de este móvil. Haz antes una copia si quieres conservarlos.", "Borrar todo", true, function () {
        S = JSON.parse(JSON.stringify(DEFAULTS)); S.settings.onboarded = true; save(); stopRest(false); renderSettings(); updateLive(); toast("Datos borrados");
      });
    });
  }

  function exportData() {
    try {
      var blob = new Blob([JSON.stringify({ app: "muevete", version: 1, exported: new Date().toISOString(), data: S }, null, 2)], { type: "application/json" });
      var a = document.createElement("a");
      var d = new Date();
      a.href = URL.createObjectURL(blob);
      a.download = "muevete-copia-" + d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + ".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      toast("✅ Copia guardada en tus descargas");
    } catch (e) { toast("No se pudo crear la copia en este navegador"); }
  }
  function importData(e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var j = JSON.parse(rd.result); var d = j.data || j;
        if (!d || !Array.isArray(d.sessions)) throw new Error("formato");
        confirmSheet("¿Recuperar esta copia?", "Tiene " + d.sessions.length + " entrenos. Sustituirá lo que hay ahora en este móvil.", "Recuperar", false, function () {
          S.settings = Object.assign(JSON.parse(JSON.stringify(DEFAULTS.settings)), d.settings || {}, { onboarded: true });
          S.sessions = d.sessions; S.active = d.active || null; save(); renderSettings(); updateLive(); toast("✅ Copia recuperada");
        });
      } catch (err) { toast("Ese archivo no es una copia de Muévete"); }
      e.target.value = "";
    };
    rd.readAsText(f);
  }

  /* ---------------------------------------------------------------------
     Bienvenida (solo la primera vez)
     --------------------------------------------------------------------- */
  function onboarding() {
    if (S.settings.onboarded) return;
    var dur = S.settings.duration;
    openSheet(
      '<div class="celebrate"><div class="big">👋</div><h2 id="sheet-title" style="margin-top:8px">Bienvenido a Muévete</h2>' +
      '<p class="muted">Entrenos full body sencillos para estar en forma y rendir en tu deporte. Sin complicaciones.</p></div>' +
      '<ol class="how" style="margin-top:14px"><li>Elige <b>Día A</b> o <b>Día B</b> (se alternan solos).</li><li>Apunta el peso y marca ✓ en cada serie. El descanso se cuenta solo.</li><li>La app te dice cuándo <b>subir</b> o <b>bajar</b> peso y guarda tus récords.</li></ol>' +
      '<p style="font-weight:700;margin:6px 0 8px">¿Cuánto tiempo sueles tener?</p>' +
      '<div class="seg" id="ob-dur"><button type="button" data-v="40" class="' + (dur === 40 ? "is-on" : "") + '">⏱ 40 min</button><button type="button" data-v="60" class="' + (dur === 60 ? "is-on" : "") + '">⏱ 60 min</button></div>' +
      '<div class="btn-row"><button type="button" class="btn btn-primary btn-block btn-big" id="ob-go">¡Vamos!</button></div>',
      function (root) {
        $$("#ob-dur button", root).forEach(function (b) {
          b.addEventListener("click", function () {
            S.settings.duration = +b.getAttribute("data-v");
            $$("#ob-dur button", root).forEach(function (x) { x.classList.toggle("is-on", x === b); });
          });
        });
        $("#ob-go", root).addEventListener("click", function () {
          S.settings.onboarded = true; save(); closeSheet(); renderToday();
        });
      }
    );
  }

  /* ---------------------------------------------------------------------
     Funciona sin internet (si el navegador lo permite)
     --------------------------------------------------------------------- */
  function initOffline() {
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvt = e; if (currentView === "settings") renderSettings(); });
    if (!("serviceWorker" in navigator)) return;
    var ok = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if (!ok) return;
    window.addEventListener("load", function () {
      try { navigator.serviceWorker.register("sw.js?v=20261203").catch(function () {}); } catch (e) {}
    });
  }

  /* ---------------------------------------------------------------------
     Arranque
     --------------------------------------------------------------------- */
  function boot() {
    if (!EXS.length) { $("#today-body").innerHTML = '<p class="card">No se han podido cargar los ejercicios. Recarga la página.</p>'; return; }
    safe(initNav, "nav");
    safe(initSheet, "sheet");
    safe(initRestBar, "restbar");
    safe(initWorkoutEvents, "workout");
    safe(initVisibility, "visibility");
    safe(initOffline, "offline");
    safe(renderToday, "today");
    if (S.active) safe(requestWake, "wake");
    safe(onboarding, "onboarding");
    document.documentElement.classList.add("is-ready");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
