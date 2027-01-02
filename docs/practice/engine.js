/* Practice engine. Shared by every question set; new topics only need a file in sets/. */
(function () {
  "use strict";
  var C = window.PRACTICE_CONFIG, SETS = {}, RUBRICS = {};
  var TEST = /[?&]test=1/.test(location.search);           // ?test=1 logs under "<course>-test"
  var COURSE = C.course + (TEST ? "-test" : "");
  var app = document.getElementById("app"), who = document.getElementById("who");

  /* ---------- small helpers ---------- */
  function rid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function rngFrom(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function esc(s) { var d = document.createElement("div"); d.textContent = s; return d.innerHTML; }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; }
  function math(node) { if (window.renderMathInElement) renderMathInElement(node, { delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }], throwOnError: false }); }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function $(s, n) { return (n || app).querySelector(s); }

  /* ---------- saved state (this browser only) ---------- */
  var KEY = "practice:" + COURSE, S = { handle: "", queue: [], marks: {} };
  try { var saved = JSON.parse(localStorage.getItem(KEY)); if (saved) S = Object.assign(S, saved); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- sending to the instructor's sheet ---------- */
  var sending = false;
  function post(body, ms) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, ms);
    return fetch(C.endpoint, { method: "POST", body: JSON.stringify(body), signal: ctl.signal })
      .then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); });
  }
  function log(ev) {
    if (!C.endpoint) return;
    ev.id = ev.id || rid(); ev.course = COURSE; ev.handle = S.handle;
    S.queue.push(ev); if (S.queue.length > 400) S.queue.shift();
    save(); flush();
  }
  function flush() {
    if (!C.endpoint || sending || !S.queue.length) return;
    sending = true; var batch = S.queue.slice(0, 40), ids = batch.map(function (e) { return e.id; }), ok = false;
    post({ kind: "log", events: batch }, 20000).then(function (r) {
      if (r && r.ok) { ok = true; S.queue = S.queue.filter(function (e) { return ids.indexOf(e.id) < 0; }); save(); }
    }).catch(function () {}).finally(function () { sending = false; if (ok && S.queue.length) flush(); });
  }
  window.addEventListener("online", flush);
  setInterval(flush, 60000);

  /* ---------- number answers: 0.048, 4.8%, 2/41, 1e-3 ---------- */
  function parseNum(s) {
    s = s.trim().replace(/−/g, "-").replace(/\s+/g, "");
    if (/,/.test(s)) s = /^-?\d{1,3}(,\d{3})+(\.\d+)?%?$/.test(s) ? s.replace(/,/g, "") : "x";
    var pct = /%$/.test(s); if (pct) s = s.slice(0, -1);
    var num = "-?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][-+]?\\d+)?", m = s.match(new RegExp("^(" + num + ")(?:/(" + num + "))?$"));
    if (!m) return null;
    var v = parseFloat(m[1]); if (m[2] !== undefined) v /= parseFloat(m[2]);
    if (!isFinite(v)) return null;
    return { v: pct ? v / 100 : v, pct: pct };
  }
  function close(x, y, q) { return Math.abs(x - y) <= Math.max((q.rel === undefined ? 0.006 : q.rel) * Math.abs(y), q.abs || 0) + 1e-12; }

  /* ---------- screens ---------- */
  function show(html) { app.innerHTML = html; math(app); window.scrollTo(0, 0); app.focus({ preventScroll: true }); }
  function header() {
    var a = document.getElementById("course"); a.textContent = "← " + C.courseName; a.href = C.home;
    who.innerHTML = S.handle ? esc(S.handle) + ' · <button class="link">change</button>' : "";
    var b = who.querySelector("button"); if (b) b.onclick = function () { askHandle(route); };
  }
  function askHandle(next) {
    show('<h1>Pick a handle</h1><p>This lets your instructor see which ideas are giving the class trouble, without knowing who you are.</p>' +
      '<form id="f"><label for="h">A word plus two digits you’ll remember, like <i>otter47</i>.</label><div class="row"><input type="text" id="h" maxlength="15" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="main">Continue</button></div><p id="err" role="alert"></p></form>' +
      '<div class="note"><p><b>Please don’t use your real name or student ID.</b></p><p>We save your handle, your answers and the time. None of it counts toward your grade. If you want individual help, tell your instructor your handle.</p><p>This browser will remember your handle. On another device, or if you’ve used this before, enter the same one again.</p></div>' +
      '<p><button class="link" id="skip">Skip, and use a random one</button></p>');
    function set(h) { S.handle = h; save(); header(); next(); }
    $("#f").onsubmit = function (e) {
      e.preventDefault(); var v = $("#h").value.trim().toLowerCase().replace(/-/g, "");
      if (/^[a-z]{3,12}\d{2}$/.test(v)) return set(v);
      if (/^[a-z]{3,12}$/.test(v)) { $("#err").textContent = "Add two digits to the end, so you aren’t mixed up with someone who picked the same word."; return; }
      $("#err").textContent = "Use 3 to 12 letters and then two digits, with no spaces.";
    };
    $("#skip").onclick = function () { set("guest" + (1000 + Math.floor(Math.random() * 9000))); };
    $("#h").focus();
  }
  function mark(k) { return S.marks[k] || 0; }               // 0 not done, 1 done with help, 2 right first time
  function tally(set, part) { var n = part.questions.filter(function (q) { return mark(set.id + "/" + part.id + "/" + q.id) === 2; }).length; return n + " of " + part.questions.length + " right on a first try"; }

  function home() {
    document.title = "Practice · " + C.courseName;
    var h = '<h1>Practice</h1><p>Ungraded practice you can repeat as often as you like. What we do in class will build on these ideas.</p>';
    C.sets.forEach(function (id) {
      var s = SETS[id]; if (!s) return;
      h += "<h2>" + s.title + "</h2><p class='soft'>" + s.intro + "</p>";
      s.parts.forEach(function (p) { h += '<a class="card" href="#/' + s.id + "/" + p.id + '"><b>' + p.title + "</b><p>" + p.blurb + "</p><p class='soft'>" + tally(s, p) + "</p></a>"; });
    });
    show(h);
  }

  function run(set, part) {
    document.title = part.title + " · Practice";
    var seed = Math.floor(Math.random() * 1e9), ctx = part.context ? part.context(rngFrom(seed)) : {}, round = rid(), results = [], i = 0;
    step();
    function step() {
      if (i >= part.questions.length) return summary();
      var def = part.questions[i], key = set.id + "/" + part.id + "/" + def.id, r = rngFrom(seed + 7919 * (i + 1));
      var q = def.type === "written" ? Object.assign({ type: "written" }, RUBRICS[key]) : def.make(r, ctx);
      var tries = 0, hinted = false, done = false, ready = false;
      show('<p class="soft">' + part.title + " · question " + (i + 1) + " of " + part.questions.length + "</p>" +
        (q.type !== "written" && ctx.html ? '<div class="scenario">' + ctx.html + "</div>" : "") +
        '<div id="q"></div><div id="out" aria-live="polite"></div><div class="row" id="nav"></div>');
      var box = $("#q"), out = $("#out"), nav = $("#nav");
      function say(cls, html) { var n = el('<div class="note ' + cls + '">' + html + "</div>"); out.appendChild(n); math(n); return n; }
      function ev(extra) { return Object.assign({ set: set.id, part: part.id, question: def.id, round: round, problem: q.type === "written" ? "" : q.label || ctx.label || "" }, extra); }
      function finish(level) {
        done = true; S.marks[key] = Math.max(mark(key), level); save(); results.push([def.label, level]);
        box.querySelectorAll("input,textarea,button").forEach(function (n) { if (!n.closest("#fig")) n.disabled = true; });
        nav.innerHTML = '<button class="main">' + (i + 1 < part.questions.length ? "Next question" : "Finish") + "</button>";
        nav.firstChild.onclick = function () { i++; step(); };
      }
      function solution() {
        var steps = q.type === "order" ? "<ol>" + q.steps.slice(0, q.n).map(function (x) { return "<li>" + x.html + '<br><span class="soft">' + x.why + "</span></li>"; }).join("") + "</ol>" : "";
        say("", "<p><b>Worked solution</b></p>" + steps + q.solution);
      }
      function offer() { var b = el("<p><button class=\"link\">See the worked solution</button></p>"); b.firstChild.onclick = function () { b.remove(); solution(); }; out.appendChild(b); }
      function helpers() {
        nav.innerHTML = (hinted ? "" : '<button id="hint">Hint</button>') + '<button id="sol">Show the solution</button>';
        if (!hinted) $("#hint").onclick = function () { hinted = true; say("", "<p><b>Hint.</b> " + q.hint + "</p>"); helpers(); };
        $("#sol").onclick = function () { log(ev({ type: "answer", attempt: tries + 1, hint: hinted, correct: false, answer: "", mistake: "asked for solution" })); solution(); finish(1); };
      }
      function grade(right, answer, tag, msg) {
        tries++; out.innerHTML = "";
        log(ev({ type: "answer", attempt: tries, hint: hinted, correct: right, answer: answer, mistake: right ? "" : tag }));
        if (right) { say("good", "<b>Right.</b> " + (q.after || "")); if (tries > 1 || hinted) solution(); else offer(); finish(tries === 1 && !hinted ? 2 : 1); return; }
        if (tries === 1) { say("warn", "<b>Not quite.</b> " + (msg || "")); if (!hinted) { hinted = true; say("", "<p><b>Hint.</b> " + q.hint + "</p>"); } helpers(); return; }
        say("warn", "<b>Not quite.</b> " + (msg || "")); solution(); finish(1);
      }

      if (q.type === "number") {
        box.innerHTML = q.prompt + '<form class="row"><input type="text" id="a" aria-label="Your answer" autocomplete="off" spellcheck="false" placeholder="' + (q.prob ? "e.g. 0.048 or 4.8%" : "") + '"><button class="main">Check</button></form><p class="soft" id="fmt">' + (q.format || "Decimal, percent or fraction. Keep three significant digits.") + "</p>";
        $("form", box).onsubmit = function (e) {
          e.preventDefault(); if (done) return;
          var raw = $("#a").value, p = parseNum(raw), f = $("#fmt");
          if (!p) { f.textContent = "I couldn’t read that as a number. Try something like 0.048, 4.8% or 2/41."; return; }
          if (q.prob && (p.v > 1 || p.v < 0)) { f.textContent = "A probability is between 0 and 1. If you meant a percent, add the % sign. This didn’t count as a try."; return; }
          var right = close(p.v, q.answer, q), m = null;
          if (!right) m = (q.mistakes || []).filter(function (x) { return close(p.v, x.value, q); })[0];
          if (!right && !m && !q.exact && close(p.v, q.answer, { rel: 0.03 })) { f.textContent = "Very close. Check your rounding and give three significant digits. This didn’t count as a try."; return; }
          grade(right, raw.trim(), m ? m.tag : "other", m ? m.msg : "");
        };
        $("#a").focus({ preventScroll: true }); helpers();
      } else if (q.type === "choice") {
        var opts = shuffle(q.options, r);
        box.innerHTML = q.prompt + (q.mount ? '<div id="fig"></div>' : "") + "<form>" + opts.map(function (o, j) { return '<label class="opt"><input type="radio" name="o" value="' + j + '"><span>' + o.html + "</span></label>"; }).join("") + '<div class="row"><button class="main">Check</button></div></form>';
        $("form", box).onsubmit = function (e) {
          e.preventDefault(); var c = $("input[name=o]:checked", box); if (!c || done) return;
          if (q.needs && !ready) { out.innerHTML = ""; say("warn", "<b>" + q.needs + "</b>"); return; }
          var o = opts[+c.value]; if (!o.correct) { c.disabled = true; c.checked = false; c.parentNode.classList.add("out"); }
          grade(!!o.correct, o.tag, o.tag, o.msg);
        };
        if (q.mount) q.mount($("#fig", box), function (m) { if (!q.needsMode || q.needsMode === m) ready = true; });
        helpers();
      } else if (q.type === "order") {
        order(); helpers();
      } else written();
      math(box);

      // Tap the steps of a derivation into order. Steps past q.n are decoys.
      function order() {
        var pool = shuffle(q.steps.map(function (s, j) { return j; }), r), picked = [], locked = 0;
        box.innerHTML = q.prompt + '<p class="soft">Tap the steps in order. Tap a chosen step to take it back. ' + (q.steps.length - q.n === 1 ? "One step doesn’t belong." : "") + '</p><ol class="steps" id="chosen"></ol><div id="pool"></div><div class="row"><button class="main" id="ck">Check</button></div>';
        function card(j) { return '<button type="button" class="step" data-j="' + j + '">' + q.steps[j].html + (q.steps[j].why ? '<span class="soft">' + q.steps[j].why + "</span>" : "") + "</button>"; }
        function draw(focusSel) {
          $("#chosen").innerHTML = picked.map(function (j, k) { return "<li>" + card(j) + "</li>"; }).join("") || '<li class="empty soft">Your steps will appear here.</li>';
          $("#pool").innerHTML = pool.filter(function (j) { return picked.indexOf(j) < 0; }).map(card).join("");
          math($("#chosen")); math($("#pool"));
          $("#chosen").querySelectorAll("button").forEach(function (b, k) { if (k < locked) { b.disabled = true; b.classList.add("ok"); } b.onclick = function () { picked.splice(k, 1); draw("#pool .step"); }; });
          $("#pool").querySelectorAll("button").forEach(function (b) { b.onclick = function () { if (picked.length < q.n) { picked.push(+b.dataset.j); draw("#pool .step"); } }; });
          $("#ck").disabled = picked.length < q.n;
          if (focusSel) { var f = picked.length < q.n ? $(focusSel) : $("#ck"); if (f) f.focus({ preventScroll: true }); }
        }
        $("#ck").onclick = function () {
          if (done) return;
          var k = 0; while (k < q.n && picked[k] === k) k++;
          var ans = picked.map(function (j) { return j < q.n ? j + 1 : "decoy"; }).join(" > ");
          if (k === q.n) return grade(true, ans);
          var tag = picked[k] >= q.n ? "used the step that doesn't belong" : "out of order at step " + (k + 1), msg = picked[k] >= q.n && q.steps[picked[k]].msg || "";
          grade(false, ans, tag, (k ? "Your first " + (k === 1 ? "step is" : k + " steps are") + " right. " : "The first step isn’t right yet. ") + msg);
          if (!done) { locked = k; picked = picked.slice(0, k); draw(); }
        };
        draw();
      }

      function written() {
        box.innerHTML = q.question + '<form><textarea id="w" maxlength="2000" aria-label="Your answer"></textarea><div class="row"><button class="main">Submit</button></div></form><p class="soft">' + (C.endpoint && C.aiFeedback ? "An AI model may read your answer and give feedback. It can be wrong, and it isn’t a grade. Don’t include personal information." : "Write your answer, then compare it with a model answer.") + "</p>";
        $("form", box).onsubmit = function (e) {
          e.preventDefault(); var text = $("#w").value.trim(), btn = $("form button", box);
          if (done || btn.disabled) return;
          if (text.length < 15) { out.innerHTML = ""; say("warn", "<b>Write a sentence or two first.</b>"); return; }
          tries++; out.innerHTML = ""; nav.innerHTML = "";
          if (!C.endpoint || !C.aiFeedback) { log(ev({ type: "written", attempt: tries, answer: text })); return compare(); }
          btn.disabled = true; var wait = say("", "<p>Reading your answer…</p>"), id = rid(), n = tries;
          post({ kind: "written", id: id, course: COURSE, handle: S.handle, key: key, round: round, attempt: n, answer: text }, 45000).then(function (r) {
            if (!r || !r.ok) throw 0; wait.remove();
            if (!r.feedback) return compare();
            var good = r.verdict === "got it", b = say(good ? "good" : "warn", "<b>" + (good ? "You’ve got it." : r.verdict === "partly" ? "Partly there." : "Not there yet.") + "</b> <span></span>");
            b.querySelector("span").textContent = r.feedback;
            if (good) { model(); return finish(n === 1 ? 2 : 1); }
            if (n >= 3) { model(); return finish(1); }
            btn.disabled = false; btn.textContent = "Resubmit";
            nav.innerHTML = '<button id="m">Show a model answer</button>'; $("#m").onclick = function () { model(); finish(1); };
          }).catch(function () {
            wait.remove(); log(ev({ type: "written", id: id, attempt: n, answer: text })); compare();
          });
        };
      }
      function model() { say("", "<p><b>A model answer</b></p><p>" + q.model + "</p>"); }
      function compare() {
        model(); say("", "<p><b>Check yours against these points</b></p><ul>" + q.points.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ul>");
        box.querySelectorAll("textarea,button").forEach(function (n) { n.disabled = true; });
        nav.innerHTML = '<button class="main" id="y">I covered these</button><button id="n">I missed something</button>';
        $("#y").onclick = function () { finish(2); }; $("#n").onclick = function () { finish(1); };
      }
    }
    function summary() {
      var n = results.filter(function (x) { return x[1] === 2; }).length;
      show("<h1>" + n + " of " + results.length + " right on the first try</h1><ul class='sum'>" + results.map(function (x) { return "<li><span>" + x[0] + "</span><span class='soft'>" + (x[1] === 2 ? "First try" : "Needed help") + "</span></li>"; }).join("") + "</ul>" +
        '<div class="row"><button class="main" id="again">' + (part.fixed ? "Try again" : "Try again with new numbers") + '</button><button id="back">All practice</button></div>');
      $("#again").onclick = function () { run(set, part); }; $("#back").onclick = function () { location.hash = "#/"; };
    }
  }

  function route() {
    header();
    var m = location.hash.match(/^#\/([\w-]+)\/([\w-]+)$/), s = m && SETS[m[1]], p = s && s.parts.filter(function (x) { return x.id === m[2]; })[0];
    if (!p) return home();
    if (!S.handle && C.endpoint) return askHandle(route);
    run(s, p);
  }

  /* ---------- start ---------- */
  window.Practice = { add: function (s) { SETS[s.id] = s; }, parseNum: parseNum, close: close, sets: SETS, rngFrom: rngFrom };
  function load(src) { return new Promise(function (ok, no) { var t = document.createElement("script"); t.src = src; t.onload = ok; t.onerror = no; document.head.appendChild(t); }); }
  Promise.all(C.sets.map(function (s) { return load("sets/" + s + ".js"); }).concat(fetch("sets/written.json").then(function (r) { return r.json(); }).then(function (j) { RUBRICS = j; })))
    .then(function () { window.addEventListener("hashchange", route); route(); flush(); })
    .catch(function () { app.innerHTML = "<p>The practice questions didn’t load. Please refresh the page.</p>"; });
})();
