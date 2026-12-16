// Các trò chơi của Đấu trường Kinh Bắc (v3.8). Mỗi trò trả về kết quả { score, correct, total, combo, ms, wrongSites, ... }.
import { D, loadSite } from "./app.js";
import { settings } from "./core.js";
import { esc, L, icon, toast } from "./ui.js";
import { a, P, save, pick, shuffle, seeded, mixed, runQuiz, questionHtml, reveal, keys, isRight, noteAnswer, sfx, confetti, flyScore, timerRing, startTimer, flame, FRAMES, coinSvg } from "./arena.js";
import { ART } from "./arena-art.js";

const today = () => new Date().toISOString().slice(0, 10);
const plain = (s) => s.replace(/đ/g, "d").replace(/Đ/g, "D").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, "");
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function widenedFor(id, sc, B) {
  const need = { millionaire: [B.mcq, 15], catch: [shortQs(B), 8], detective: [B.clues, 5], errors: [B.errors, 3], crossword: [B.cross.pool, 10] }[id];
  return need ? pick(need[0], sc, need[1]).widened : null;
}

export async function play(id, stage, sc, B) {
  if (id === "daily") {
    const rnd = seeded(`daily-${today()}`);
    const qs = shuffle(B.mcq, rnd).slice(0, 10).map((q) => ({ ...q, kind: "mcq" }));
    return runQuiz(stage, qs, { sec: 25, title: a("g_daily") });
  }
  return ({ millionaire, crossword, conquest, detective, errors, catch: catchGame })[id]?.(stage, sc, B);
}

// ======================= Ai là triệu phú =======================
const LADDER = [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000];
function millionaire(stage, sc, B) {
  return new Promise((done) => {
    const all = shuffle(pick(B.mcq, sc, 15).items);
    const used = new Set();
    const take = (lv) => {
      const order = lv === 1 ? [1, 2, 3] : lv === 2 ? [2, 1, 3] : [3, 2, 1];
      for (const l of order) { const q = all.find((x) => x.lv === l && !used.has(x.id)); if (q) { used.add(q.id); return { ...q, kind: "mcq" }; } }
      const q = all.find((x) => !used.has(x.id)) || all[0]; used.add(q.id); return { ...q, kind: "mcq" };
    };
    const life = { fifty: true, guide: true, swap: true };
    let step = 0, q = take(1), hide = [], offKeys = null, tm = null, correct = 0;
    const t0 = Date.now(), wrongSites = [];
    const won = () => (step ? LADDER[step - 1] : 0);
    const safe = () => (step >= 10 ? LADDER[9] : step >= 5 ? LADDER[4] : 0);
    const end = (score, note, title) => { offKeys?.(); tm?.stop(); done({ score, correct, total: step + (title ? 0 : 1), combo: correct, ms: Date.now() - t0, wrongSites, note, title, xpBase: correct * 14 }); };
    const ladderHtml = () => `<ol class="mi-ladder" reversed>${LADDER.map((v, i) => `<li class="${i === step ? "cur" : ""}${i < step ? " done" : ""}${i === 4 || i === 9 ? " safe" : ""}"><span>${i + 1}</span><b>${v.toLocaleString("vi-VN")}</b></li>`).reverse().join("")}</ol>`;
    const lifeBtn = (k, label) => { const extra = P.tokens[k] || 0; const can = life[k] || extra > 0; return `<button type="button" class="mi-life" data-life="${k}" ${can ? "" : "disabled"} aria-label="${esc(label)}${can ? "" : ` (${a("lifelineUsed")})`}">${{ fifty: "50:50", guide: icon("info"), swap: icon("route") }[k]}<small>${esc(k === "fifty" ? a("lFiftyHint") : label)}${!life[k] && extra ? ` ×${extra}` : ""}</small></button>`; };
    function draw() {
      const sec = step < 5 ? 30 : step < 10 ? 45 : 60;
      stage.innerHTML = `<div class="mi-stage"><div class="mi-top">
          <span class="ar-chip">${a("qOf", step + 1, 15)}</span><span class="mi-now">${LADDER[step].toLocaleString("vi-VN")} <small>${a("points")}</small></span>${timerRing(sec)}</div>
        <div class="mi-body"><div class="mi-main">${questionHtml(q, { hide })}
          <div class="mi-lifes">${lifeBtn("fifty", a("lFifty"))}${lifeBtn("guide", a("lGuide"))}${lifeBtn("swap", a("lSwap"))}
            <button type="button" class="ar-btn ghost mi-walk" ${step ? "" : "disabled"}>${a("walk")}</button></div></div>
          <details class="mi-ladder-box" ${innerWidth >= 900 ? "open" : ""}><summary>${a("ladder")} · ${a("safe")}: 5, 10</summary>${ladderHtml()}</details></div></div>`;
      tm = startTimer(stage.querySelector(".ar-timer"), sec, () => answer(null));
      stage.querySelectorAll(".ar-opt").forEach((b) => b.addEventListener("click", () => answer(+b.dataset.i)));
      stage.querySelectorAll(".mi-life").forEach((b) => b.addEventListener("click", () => useLife(b.dataset.life)));
      stage.querySelector(".mi-walk").addEventListener("click", walk);
      offKeys?.(); offKeys = keys(stage, (k) => answer(k));
    }
    let lock = false;
    async function answer(ch) {
      if (lock) return; lock = true; tm.stop();
      const r = reveal(stage, q, ch, { timeout: ch == null });
      noteAnswer(q, r.ok); save();
      if (r.ok) {
        correct++; sfx(step === 4 || step === 9 ? "win" : "ok"); flyScore(stage.querySelector(".mi-top"), `+${LADDER[step].toLocaleString("vi-VN")}`);
        await r.next;
        step++;
        if (step === 15) { confetti(); end(LADDER[14], a("million"), a("million")); return; }
        q = take(step < 5 ? 1 : step < 10 ? 2 : 3); hide = []; lock = false; draw();
      } else {
        sfx("bad"); wrongSites.push(q.site);
        await r.next; end(safe(), a("fellTo", safe().toLocaleString("vi-VN")));
      }
    }
    function walk() {
      const dlg = document.createElement("dialog"); dlg.className = "ar-sheet small";
      dlg.innerHTML = `<form method="dialog"><p>${a("walkConfirm", won().toLocaleString("vi-VN"))}</p><div class="ar-row"><button class="ar-btn main" value="y">${a("yes")}</button><button class="ar-btn" value="">${a("no")}</button></div></form>`;
      document.body.append(dlg); dlg.showModal();
      dlg.addEventListener("close", () => { const v = dlg.returnValue; dlg.remove(); if (v) { lock = true; end(won(), a("walked", won().toLocaleString("vi-VN"))); } });
    }
    async function useLife(k) {
      if (lock) return;
      if (life[k]) life[k] = false; else if (P.tokens[k] > 0) { P.tokens[k]--; save(); } else return;
      sfx("tap");
      if (k === "fifty") {
        const wrongs = shuffle([0, 1, 2, 3].filter((i) => i !== q.c && !hide.includes(i))).slice(0, 2);
        hide = hide.concat(wrongs);
        wrongs.forEach((i) => { const b = stage.querySelector(`.ar-opt[data-i="${i}"]`); b.disabled = true; b.dataset.gone = ""; });
        stage.querySelector('[data-life="fifty"]').disabled = !(P.tokens.fifty > 0);
      } else if (k === "swap") {
        tm.stop(); q = take(step < 5 ? 1 : step < 10 ? 2 : 3); hide = []; draw();
      } else if (k === "guide") {
        stage.querySelector('[data-life="guide"]').disabled = true;
        const box = document.createElement("div"); box.className = "mi-guide"; box.innerHTML = `<b>${a("guideSays")}</b> <span>…</span>`;
        stage.querySelector(".ar-q").append(box);
        box.querySelector("span").textContent = await guideHint(q);
      }
    }
    draw();
  });
}
/** Gợi ý của hướng dẫn viên: câu trong lời thuyết minh của điểm dừng khớp nhiều từ nhất với câu hỏi (trích nguyên văn). */
async function guideHint(q) {
  try {
    const s = await loadSite(q.site);
    const st = s.stops.find((x) => x.id === q.stop) || s.stops[0];
    const lang = settings.lang === "vi" ? "vi" : "en";
    const sents = (st.text[lang] || st.text.vi).join(" ").split(/(?<=[.!?…])\s+/);
    const words = new Set((q.q[lang] || q.q.vi).toLowerCase().split(/[^\p{L}\d]+/u).filter((w) => w.length > 2));
    let best = null, sc = 0;
    for (const x of sents) { const n = x.toLowerCase().split(/[^\p{L}\d]+/u).filter((w) => words.has(w)).length; if (n > sc) { sc = n; best = x; } }
    return best && sc >= 2 ? `“${best}”` : a("guideNone");
  } catch { return a("guideNone"); }
}

// ======================= Ô chữ Kinh Bắc =======================
function buildCross(B, sc) {
  // Thử nhiều lần, giữ ô chữ hẹp nhất để vừa màn hình điện thoại
  let best = null;
  for (let k = 0; k < 40 && !(best && best.width <= 10); k++) { const c = buildOnce(B, sc); if (c && (!best || c.width < best.width)) best = c; }
  return best;
}
function buildOnce(B, sc) {
  const { items } = pick(B.cross.pool, sc, 10);
  const all = B.cross.pool;
  for (const key of shuffle(B.cross.keys)) {
    const rows = [], used = new Set();
    let ok = true;
    for (const ch of key.key) {
      const cand = shuffle(items.filter((p) => !used.has(p.a) && p.a.includes(ch) && !p.a.includes(key.key) && !key.key.includes(p.a)))
        .concat(shuffle(all.filter((p) => !used.has(p.a) && p.a.includes(ch) && !p.a.includes(key.key) && !key.key.includes(p.a))));
      const p = cand[0];
      if (!p) { ok = false; break; }
      used.add(p.a);
      const occ = [...p.a].map((c, i) => (c === ch ? i : -1)).filter((i) => i >= 0);
      rows.push({ ...p, pos: occ[Math.floor(Math.random() * occ.length)] });
    }
    if (ok) {
      const col = Math.max(...rows.map((r) => r.pos));
      rows.forEach((r) => { r.off = col - r.pos; });
      const width = Math.max(...rows.map((r) => r.off + r.a.length));
      return { key, rows, col, width };
    }
  }
  return null;
}
function crossword(stage, sc, B) {
  return new Promise((done) => {
    const cw = buildCross(B, sc);
    if (!cw) { toast(a("noCross")); done(null); return; }
    const n = cw.rows.length, st = cw.rows.map(() => "new"); // new | ok | no
    let cur = -1, score = 0, keyLocked = false, keyDone = false, correct = 0;
    const t0 = Date.now(), wrongSites = [];
    const attempted = () => st.filter((x) => x !== "new").length;
    const keyPts = () => Math.max(100, (n + 1 - attempted()) * 100 + 100);
    const finish = (note) => { tm.stop(); done({ score, correct, total: n + 1, combo: correct, ms: Date.now() - t0, wrongSites, note }); };
    stage.innerHTML = `<div class="cw-stage"><div class="ar-hud"><span class="ar-chip">${a("g_crossword")}</span><span class="ar-score">${score}</span>${timerRing(300)}</div>
      <div class="cw-board" role="grid" aria-label="${esc(a("g_crossword"))}"></div>
      <div class="cw-panel" aria-live="polite"></div>
      <div class="cw-key"><p><b>${a("keyword")}</b> · ${a("keyClue")}: <span>${esc(L(cw.key.clue))}</span></p>
        <form class="cw-form" id="cwKey"><input autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${esc(a("guessKey"))}" placeholder="${esc(a("guessKey"))}"><button class="ar-btn main">${a("guessKey")}</button></form></div></div>`;
    const tm = startTimer(stage.querySelector(".ar-timer"), 300, () => { reveal_key(false); finish(a("keyWas", cw.key.key)); });
    const board = stage.querySelector(".cw-board"), panel = stage.querySelector(".cw-panel");
    function drawBoard() {
      board.style.setProperty("--w", cw.width);
      board.innerHTML = cw.rows.map((r, i) => `<button type="button" class="cw-row ${st[i]}${i === cur ? " cur" : ""}" data-r="${i}" aria-label="${esc(a("rowN", i + 1, r.a.length))}">
        <span class="cw-n">${i + 1}</span>${"<i></i>".repeat(r.off)}${[...r.a].map((c, k) => `<b class="${k === r.pos ? "kc" : ""}">${st[i] !== "new" && (st[i] === "ok" || k !== r.pos) ? c : ""}</b>`).join("")}</button>`).join("");
      board.querySelectorAll(".cw-row").forEach((b) => b.addEventListener("click", () => { if (st[+b.dataset.r] === "new") { cur = +b.dataset.r; drawBoard(); drawPanel(); } }));
      stage.querySelector(".ar-score").textContent = score;
    }
    function drawPanel(msg = "") {
      if (cur < 0) { panel.innerHTML = `<p class="muted">${msg || a("pickRow")}</p>`; return; }
      const r = cw.rows[cur];
      panel.innerHTML = `${msg ? `<p class="cw-msg">${msg}</p>` : ""}<p class="small muted">${a("rowN", cur + 1, r.a.length)}</p><p class="cw-clue">${esc(L(r.clue))}</p>
        ${r.auto ? `<p class="ar-auto">${icon("info")}${a("autoNote")}</p>` : ""}
        <form class="cw-form" id="cwRow"><input autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="${r.a.length + 8}" aria-label="${esc(a("typeAnswer"))}" placeholder="${esc(a("typeAnswer"))}"><button class="ar-btn main">${a("check")}</button></form>`;
      const f = panel.querySelector("#cwRow");
      f.querySelector("input").focus({ preventScroll: true });
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        const v = plain(f.querySelector("input").value);
        if (!v) return;
        const ok = v === r.a;
        st[cur] = ok ? "ok" : "no";
        if (ok) { score += 100; correct++; sfx("ok"); flyScore(stage.querySelector(".ar-hud"), "+100"); } else { sfx("bad"); wrongSites.push(r.site); }
        const was = cur; cur = -1; drawBoard();
        drawPanel(ok ? a("rowRight") : a("rowWrong", r.show));
        if (attempted() === n && (keyLocked || keyDone)) finish(keyDone ? "" : a("keyWas", cw.key.key));
        else if (attempted() === n) panel.insertAdjacentHTML("beforeend", `<p class="muted">${a("guessKey")}…</p>`);
        board.querySelector(`[data-r="${was}"]`)?.focus({ preventScroll: true });
      });
    }
    function reveal_key(win) {
      keyDone = win;
      board.querySelectorAll(".kc").forEach((b, i) => { b.textContent = cw.key.key[i]; b.classList.add(win ? "won" : "shown"); });
    }
    stage.querySelector("#cwKey").addEventListener("submit", (e) => {
      e.preventDefault();
      if (keyLocked || keyDone) return;
      const inp = e.currentTarget.querySelector("input"), v = plain(inp.value);
      if (!v) return;
      if (v === cw.key.key) { const p = keyPts(); score += p; correct++; sfx("win"); confetti(); reveal_key(true); drawBoard(); reveal_key(true); finish(a("keyRight", p)); }
      else { keyLocked = true; sfx("bad"); inp.disabled = true; e.currentTarget.querySelector("button").disabled = true; drawPanel(a("keyLocked")); if (attempted() === n) { reveal_key(false); finish(a("keyWas", cw.key.key)); } }
    });
    drawBoard(); drawPanel();
  });
}

// ======================= Bản đồ chinh phục + ải Nghê đá =======================
function conquest(stage, sc, B) {
  return new Promise((done) => {
    const session = { score: 0, correct: 0, total: 0, combo: 0, wrongSites: [], t0: Date.now(), levels: 0, bonusCoins: 0 };
    const routes = D.index.routes;
    const sitesOf = (r) => r.sites.filter((id) => B.site[id]);
    const unlocked = (r, i) => i === 0 || (P.conq[sitesOf(r)[i - 1]] || 0) >= 1;
    const bossOpen = (r) => sitesOf(r).every((id) => (P.conq[id] || 0) >= 1);
    const star = (n) => `<span class="cq-stars" aria-label="${a("stars", n)}">${[0, 1, 2].map((k) => `<i class="${k < n ? "on" : ""}"></i>`).join("")}</span>`;
    function map() {
      stage.innerHTML = `<div class="cq-map"><div class="cq-head"><h1>${a("mapTitle")}</h1><button type="button" class="ar-btn" id="cqEnd">${a("quit")}</button></div>
        ${routes.map((r) => `<section class="cq-ch" id="cq-${r.id}" style="--rc:${r.color}"><h2><span>${a("chapter", r.num)}</span>${esc(L(r.name))}</h2>
          <ol class="cq-path">${sitesOf(r).map((id, i) => { const s = B.site[id], st = P.conq[id] || 0, open = unlocked(r, i);
            return `<li class="cq-node ${open ? "open" : "lock"} ${st ? "done" : ""}"><button type="button" data-site="${id}" ${open ? "" : `disabled title="${esc(a("needStar"))}"`}>
              <span class="cq-img">${s.img ? `<img src="${esc(s.img.replace("-m.webp", "-t.webp"))}" alt="" loading="lazy" onerror="this.src='${esc(s.img)}'">` : ""}</span><b>${esc(L(s.name))}</b>${star(st)}</button></li>`; }).join("")}
            <li class="cq-node boss ${bossOpen(r) ? "open" : "lock"} ${P.boss[r.id] ? "done" : ""}"><button type="button" data-boss="${r.id}" ${bossOpen(r) ? "" : `disabled title="${esc(a("bossLocked"))}"`}>
              <span class="cq-img nghe">${ART.nghe(r.color)}</span><b>${a("boss")}</b>${P.boss[r.id] ? `<span class="ar-tag rec">${icon("check")}</span>` : ""}</button></li></ol></section>`).join("")}</div>`;
      if (sc.kind !== "all") document.getElementById(`cq-${sc.kind === "route" ? sc.id : D.byId[sc.id]?.route}`)?.scrollIntoView({ block: "start" });
      stage.querySelectorAll("[data-site]").forEach((b) => b.addEventListener("click", () => level(b.dataset.site)));
      stage.querySelectorAll("[data-boss]").forEach((b) => b.addEventListener("click", () => boss(routes.find((r) => r.id === b.dataset.boss))));
      stage.querySelector("#cqEnd").addEventListener("click", () => done(session.levels ? { score: session.score, correct: session.correct, total: session.total, combo: session.combo, ms: Date.now() - session.t0, wrongSites: session.wrongSites, bonusCoins: session.bonusCoins } : null));
    }
    async function level(id) {
      const s = B.site[id];
      const qs = mixed(B, { kind: "site", id }, 8);
      const res = await runQuiz(stage, qs, { sec: 25, title: L(s.name) });
      const pct = res.correct / Math.max(1, res.total), stars = pct >= 1 ? 3 : pct >= 0.8 ? 2 : pct >= 0.6 ? 1 : 0;
      P.conq[id] = Math.max(P.conq[id] || 0, stars); save();
      Object.assign(session, { score: session.score + res.score, correct: session.correct + res.correct, total: session.total + res.total, combo: Math.max(session.combo, res.combo), levels: session.levels + 1 });
      session.wrongSites.push(...res.wrongSites);
      map();
      toast(`${L(s.name)}: ${a("stars", stars)}${stars ? "" : ` · ${a("needStar")}`}`);
      if (stars === 3) confetti();
    }
    async function boss(r) {
      let bh = 100, ph = 100, combo = 0, i = 0, offKeys = null;
      const qs = mixed(B, { kind: "route", id: r.id }, 24);
      const fight = () => new Promise((res) => {
        const drawQ = () => {
          if (bh <= 0 || ph <= 0 || i >= qs.length) { offKeys?.(); res(bh <= 0); return; }
          const q = qs[i];
          stage.innerHTML = `<div class="bs-stage" style="--rc:${r.color}"><div class="bs-top">
              <div class="bs-boss">${ART.nghe(r.color)}<span class="bs-name">${a("boss")} · ${esc(L(r.name))}</span>
                <span class="bs-bar"><i style="width:${bh}%"></i></span><small>${a("bossHp")}</small></div>
              <div class="bs-me"><span class="bs-bar me"><i style="width:${ph}%"></i></span><small>${a("yourHp")}</small>${combo >= 2 ? `<span class="ar-combo">${flame()}${combo}</span>` : ""}${timerRing(20)}</div></div>
            ${questionHtml(q)}</div>`;
          const tm = startTimer(stage.querySelector(".ar-timer"), 20, () => answer(null));
          let lock = false;
          async function answer(ch) {
            if (lock) return; lock = true; tm.stop();
            const rv = reveal(stage, q, ch, { timeout: ch == null });
            noteAnswer(q, rv.ok); session.total++;
            const bossEl = stage.querySelector(".bs-boss");
            if (rv.ok) {
              combo++; session.correct++;
              const special = combo % 3 === 0, dmg = special ? 35 : 15;
              bh = Math.max(0, bh - dmg); session.score += special ? 200 : 100;
              bossEl.classList.add(special ? "crit" : "hit"); sfx(special ? "combo" : "hit");
              flyScore(bossEl, special ? `${a("special")} −${dmg}` : `−${dmg}`);
            } else {
              combo = 0; ph = Math.max(0, ph - 25); sfx("bad"); session.wrongSites.push(q.site);
              stage.querySelector(".bs-me").classList.add("hurt");
            }
            stage.querySelector(".bs-boss .bs-bar i").style.width = `${bh}%`;
            stage.querySelector(".bs-me .bs-bar i").style.width = `${ph}%`;
            save();
            await rv.next; i++; drawQ();
          }
          stage.querySelectorAll(".ar-opt").forEach((b) => b.addEventListener("click", () => answer(+b.dataset.i)));
          offKeys?.(); offKeys = keys(stage, (k) => answer(k));
        };
        stage.innerHTML = `<div class="bs-stage intro" style="--rc:${r.color}"><div class="bs-boss big">${ART.nghe(r.color)}</div><p class="ar-lead">${a("bossIntro", esc(L(r.name)))}</p>
          <button type="button" class="ar-btn main big" id="bsGo">${icon("play")}${a("start")}</button></div>`;
        stage.querySelector("#bsGo").addEventListener("click", drawQ);
      });
      const win = await fight();
      session.levels++; session.combo = Math.max(session.combo, combo);
      if (win) {
        const first = !P.boss[r.id];
        P.boss[r.id] = true;
        const coins = 50 + Math.floor(Math.random() * 101);
        const nf = first ? Object.keys(FRAMES).find((k) => !P.frames.includes(k)) : null;
        if (nf) P.frames.push(nf);
        P.coins += coins; session.bonusCoins += 0; save();
        confetti(); sfx("win");
        stage.innerHTML = `<div class="bs-stage intro won" style="--rc:${r.color}">${ART.chest()}<h2>${a("bossWon")}</h2><p class="ar-lead">${coinSvg()} ${a("chestGot", coins, nf ? a(`fr_${nf}`) : "")}</p>
          <button type="button" class="ar-btn main" id="bsBack">${a("backMap")}</button></div>`;
      } else {
        stage.innerHTML = `<div class="bs-stage intro" style="--rc:${r.color}"><div class="bs-boss big">${ART.nghe(r.color)}</div><h2>${a("bossLost")}</h2>
          <button type="button" class="ar-btn main" id="bsBack">${a("backMap")}</button></div>`;
      }
      stage.querySelector("#bsBack").addEventListener("click", map);
    }
    map();
  });
}

// ======================= Thám tử di sản =======================
function detective(stage, sc, B) {
  return new Promise((done) => {
    const cases = shuffle(pick(B.clues, sc, 5).items).slice(0, 5);
    let ci = 0, score = 0, correct = 0;
    const t0 = Date.now(), wrongSites = [];
    function next() {
      if (ci >= cases.length) { done({ score, correct, total: cases.length, combo: correct, ms: Date.now() - t0, wrongSites }); return; }
      const c = cases[ci], truth = B.site[c.site];
      const opts = shuffle([truth, ...shuffle(B.sites.filter((s) => s.id !== c.site)).slice(0, 5)]);
      let shown = 1, out = false;
      const draw = (msg = "") => {
        const worth = 500 - 100 * (shown - 1);
        stage.innerHTML = `<div class="dt-stage"><div class="ar-hud"><span class="ar-chip">${a("caseN", ci + 1, cases.length)}</span><span class="ar-score">${score}</span></div>
          <div class="dt-file"><ol class="dt-clues">${c.clues.slice(0, shown).map((x, k) => `<li class="${k === shown - 1 ? "new" : ""}"><span>${a("clueN", k + 1)}</span>${esc(L(x))}</li>`).join("")}</ol>
            <p class="ar-auto">${icon("info")}${a("autoNote")}</p>
            ${shown < c.clues.length && !out ? `<button type="button" class="ar-btn" id="dtMore">${a("moreClue")}</button>` : ""}</div>
          ${msg ? `<p class="dt-msg">${msg}</p>` : ""}
          <p class="dt-worth">${out ? "" : a("worth", worth)}</p>
          <h2 class="ar-h3">${a("guess")}</h2>
          <div class="dt-opts">${opts.map((s) => `<button type="button" class="dt-opt" data-s="${s.id}" ${out ? "disabled" : ""}>${s.img ? `<img src="${esc(s.img)}" alt="" loading="lazy">` : ""}<span>${esc(L(s.name))}</span></button>`).join("")}</div></div>`;
        stage.querySelector("#dtMore")?.addEventListener("click", () => { shown++; sfx("tap"); draw(); });
        stage.querySelectorAll(".dt-opt").forEach((b) => b.addEventListener("click", () => guess(b)));
      };
      const tried = new Set();
      function guess(b) {
        const id = b.dataset.s;
        if (id === c.site) {
          const p = 500 - 100 * (shown - 1); score += p; correct++; out = true; sfx("ok"); if (shown === 1) confetti();
          end(a("solved", p));
        } else {
          tried.add(id); sfx("bad");
          if (shown < c.clues.length) { shown++; draw(); tried.forEach((t) => { const x = stage.querySelector(`[data-s="${t}"]`); if (x) { x.disabled = true; x.classList.add("no"); } }); }
          else { out = true; wrongSites.push(c.site); end(a("failed")); }
        }
      }
      function end(msg) {
        draw(msg);
        stage.querySelectorAll(".dt-opt").forEach((x) => { x.disabled = true; if (x.dataset.s === c.site) x.classList.add("ok"); else if (tried.has(x.dataset.s)) x.classList.add("no"); });
        const box = document.createElement("div"); box.className = "ar-why is-ok";
        box.innerHTML = `<p><b>${a("wasSite", esc(L(truth.name)))}</b></p><p class="small"><a href="#/site/${truth.id}">${a("openSite")}</a></p><button type="button" class="ar-btn main ar-next">${a("next")}</button>`;
        stage.querySelector(".dt-stage").append(box);
        box.querySelector(".ar-next").focus({ preventScroll: true });
        box.querySelector(".ar-next").addEventListener("click", () => { ci++; next(); });
      }
      draw();
    }
    next();
  });
}

// ======================= Truy tìm lỗi sai =======================
function errors(stage, sc, B) {
  return new Promise((done) => {
    const lang = settings.lang === "vi" ? "vi" : "en";
    const list = B.errors.filter((e) => e[lang] || e.vi);
    const items = shuffle(pick(list, sc, 3).items).slice(0, 3);
    if (!items.length) { toast(a("noErrors")); done(null); return; }
    let pi = 0, score = 0, correct = 0, total = 0;
    const t0 = Date.now(), wrongSites = [];
    function passage() {
      if (pi >= items.length) { done({ score, correct, total, combo: correct, ms: Date.now() - t0, wrongSites }); return; }
      const it = items[pi], e = it[lang] || it.vi, fixed = new Set();
      let deadline = performance.now() + 90000, stop = false;
      total += e.errs.length;
      const parts = e.text.split(/\u0001(\d+)\u0001/);
      const tok = (s) => s.split(/(\s+)/).map((w) => (/^\s+$/.test(w) || !w ? w : `<button type="button" class="er-w" data-w>${esc(w)}</button>`)).join("");
      stage.innerHTML = `<div class="er-stage"><div class="ar-hud"><span class="ar-chip">${a("passageN", pi + 1, items.length)}</span><span class="ar-chip ghost er-left">${a("findErr", e.errs.length)}</span><span class="ar-score">${score}</span>${timerRing(90)}</div>
        <p class="small muted">${a("tapWord")} · <b>${esc(L(D.byId[it.site]?.name) || "")}</b></p>
        <div class="er-paper">${parts.map((p, k) => (k % 2 ? `<button type="button" class="er-w" data-e="${p}">${esc(e.errs[+p].wrong)}</button>` : tok(p))).join("")}</div>
        <p class="ar-auto">${icon("info")}${a("autoNote")}</p><div class="er-pop" hidden></div></div>`;
      const ring = stage.querySelector(".ar-timer"), pop = stage.querySelector(".er-pop");
      (function tick() {
        if (stop || !ring.isConnected) return;
        const left = Math.max(0, (deadline - performance.now()) / 1000);
        ring.style.setProperty("--p", (left / 90).toFixed(3)); ring.dataset.lvl = left < 22 ? "red" : left < 45 ? "amber" : ""; ring.querySelector("b").textContent = Math.ceil(left);
        if (left <= 0) { finishP(); return; }
        requestAnimationFrame(tick);
      })();
      function finishP() {
        stop = true;
        stage.querySelectorAll("[data-e]").forEach((b) => { const k = +b.dataset.e; if (!fixed.has(k)) { b.textContent = e.errs[k].right; b.classList.add("missed"); wrongSites.push(it.site); } b.disabled = true; });
        stage.querySelectorAll("[data-w]").forEach((b) => { b.disabled = true; });
        const bonus = Math.round(Math.max(0, (deadline - performance.now()) / 1000) * 2);
        if (fixed.size === e.errs.length && bonus) { score += bonus; flyScore(stage.querySelector(".ar-hud"), `+${bonus}`); }
        pop.hidden = true;
        const box = document.createElement("div"); box.className = `ar-why ${fixed.size === e.errs.length ? "is-ok" : "is-no"}`;
        box.innerHTML = `<p><b>${fixed.size}/${e.errs.length}</b> · <a href="#/site/${it.site}">${a("openSite")}</a></p><button type="button" class="ar-btn main ar-next">${a("next")}</button>`;
        stage.querySelector(".er-stage").append(box); box.querySelector(".ar-next").focus({ preventScroll: true });
        box.querySelector(".ar-next").addEventListener("click", () => { pi++; passage(); });
      }
      stage.querySelector(".er-paper").addEventListener("click", (ev) => {
        const b = ev.target.closest("button"); if (!b || stop) return;
        if (b.dataset.w !== undefined) { deadline -= 5000; sfx("bad"); b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 400); toast(a("notErr")); return; }
        const k = +b.dataset.e; if (fixed.has(k)) return;
        const r = b.getBoundingClientRect(), host = stage.querySelector(".er-stage").getBoundingClientRect();
        pop.hidden = false; pop.style.left = `${Math.max(0, Math.min(r.left - host.left, host.width - 220))}px`; pop.style.top = `${r.bottom - host.top + 6}px`;
        pop.innerHTML = `<p class="small">${a("fixWith")}</p>${e.errs[k].opts.filter((o) => o !== e.errs[k].wrong).map((o) => `<button type="button" class="ar-btn" data-o="${esc(o)}">${esc(o)}</button>`).join("")}`;
        pop.querySelector("button")?.focus();
        pop.onclick = (pe) => {
          const ob = pe.target.closest("[data-o]"); if (!ob) return;
          if (ob.dataset.o === e.errs[k].right) {
            fixed.add(k); correct++; score += 100; sfx("ok"); flyScore(stage.querySelector(".ar-hud"), "+100");
            b.textContent = e.errs[k].right; b.classList.add("fixed"); b.disabled = true; pop.hidden = true;
            stage.querySelector(".er-left").textContent = a("findErr", e.errs.length - fixed.size);
            if (fixed.size === e.errs.length) finishP();
          } else { score = Math.max(0, score - 20); sfx("bad"); ob.disabled = true; ob.classList.add("no"); toast(a("fixWrong")); }
          stage.querySelector(".ar-score").textContent = score;
        };
      });
    }
    passage();
  });
}

// ======================= Hứng đáp án (đèn lồng rơi) =======================
function shortQs(B) {
  return [...B.mcq, ...B.years].filter((q) => q.a.vi.every((x) => x.length <= 30) && q.a.en.every((x) => x.length <= 34));
}
function catchGame(stage, sc, B) {
  return new Promise((done) => {
    const qs = shuffle(pick(shortQs(B), sc, 8).items).map((q) => ({ ...q, kind: "mcq" }));
    let qi = 0, lives = 3, score = 0, correct = 0, combo = 0, best = 0, speed = 1, paused = false, over = false;
    const t0 = Date.now(), wrongSites = [];
    stage.innerHTML = `<div class="ct-stage"><div class="ar-hud"><span class="ar-hearts">${"♥".repeat(3)}</span><span class="ar-score">0</span><span class="ct-combo"></span>
        <button type="button" class="ar-icon" id="ctPause" aria-label="${esc(a("pause"))}">${icon("pause")}</button></div>
      <div class="ct-q" aria-live="polite"></div><div class="ct-box"><canvas class="ct-cv" role="img" aria-label="${esc(a("catchHint"))}"></canvas><p class="ct-msg" hidden></p></div>
      <p class="tiny muted ct-hint">${a("catchHint")}</p>
      <div class="ct-pad"><button type="button" class="ar-btn" data-dir="-1" aria-label="←">←</button><button type="button" class="ar-btn" data-dir="1" aria-label="→">→</button></div></div>`;
    const cv = stage.querySelector("canvas"), ctx = cv.getContext("2d"), qEl = stage.querySelector(".ct-q"), msg = stage.querySelector(".ct-msg");
    let W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1);
    const size = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener("resize", size);
    const basket = { x: W / 2, w: Math.min(130, W * 0.3), target: W / 2, v: 0 };
    let drops = [], q = null;
    const lw = () => Math.min(150, (W - 30) / 2.3);
    function newQ() {
      if (qi >= qs.length || lives <= 0) { end(); return; }
      q = qs[qi++];
      qEl.textContent = L(q.q);
      const opts = L(q.a) || q.a.vi, n = opts.length, w = lw();
      const lanes = shuffle([...Array(n)].map((_, i) => 12 + (i * (W - 24 - w)) / Math.max(1, n - 1)));
      drops = opts.map((t, i) => ({ t, i, x: lanes[i], y: -70 - i * (H * 0.22), w, h: 54, ok: i === q.c }));
    }
    const lines = (t, w) => { ctx.font = "600 13px 'Be Vietnam Pro', system-ui, sans-serif"; const out = []; let cur = ""; for (const word of t.split(" ")) { const tst = cur ? `${cur} ${word}` : word; if (ctx.measureText(tst).width > w - 22 && cur) { out.push(cur); cur = word; } else cur = tst; } out.push(cur); return out.slice(0, 2); };
    function drawLantern(d) {
      const { x, y, w, h } = d;
      ctx.save();
      ctx.fillStyle = "#e8aa2e"; ctx.fillRect(x + w / 2 - 14, y - 6, 28, 6); ctx.fillRect(x + w / 2 - 14, y + h, 28, 6);
      ctx.strokeStyle = "#9a6f2a"; ctx.beginPath(); ctx.moveTo(x + w / 2, y - 16); ctx.lineTo(x + w / 2, y - 6); ctx.stroke();
      ctx.fillStyle = "#b93a26"; ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.beginPath(); ctx.roundRect(x + 6, y + 4, w - 12, h / 2 - 4, 16); ctx.fill();
      ctx.fillStyle = "#fff6e5"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const ls = lines(d.t, w); ls.forEach((l, k) => ctx.fillText(l, x + w / 2, y + h / 2 + (k - (ls.length - 1) / 2) * 16));
      ctx.strokeStyle = "#e8aa2e"; ctx.beginPath(); ctx.moveTo(x + w / 2, y + h + 6); ctx.lineTo(x + w / 2, y + h + 16); ctx.stroke();
      ctx.restore();
    }
    function drawBasket() {
      const bx = basket.x - basket.w / 2, by = H - 46;
      ctx.fillStyle = "#c79a5a"; ctx.strokeStyle = "#7a4b2a"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + basket.w, by); ctx.lineTo(bx + basket.w - 12, by + 34); ctx.lineTo(bx + 12, by + 34); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(bx + 4 + k * 3, by + k * 11); ctx.lineTo(bx + basket.w - 4 - k * 3, by + k * 11); ctx.stroke(); }
    }
    function flash(text, good) { msg.hidden = false; msg.textContent = text; msg.className = `ct-msg ${good ? "ok" : "no"}`; setTimeout(() => { msg.hidden = true; }, 900); }
    function hud() {
      stage.querySelector(".ar-hearts").innerHTML = `${"♥".repeat(lives)}<s>${"♥".repeat(3 - lives)}</s>`;
      stage.querySelector(".ar-score").textContent = score;
      stage.querySelector(".ct-combo").innerHTML = combo >= 2 ? `<span class="ar-combo">${flame()}${combo}</span>` : "";
    }
    function resolve(d) {
      noteAnswer(q, !!d?.ok);
      if (d?.ok) { correct++; combo++; best = Math.max(best, combo); const p = Math.round(100 * speed) + (combo >= 3 ? 20 * (combo - 2) : 0); score += p; speed *= 1.08; sfx(combo >= 3 ? "combo" : "ok"); flash(`+${p}`, true); }
      else { lives--; combo = 0; wrongSites.push(q.site); sfx("bad"); flash(d ? `${a("wrong")}: ${(L(q.a) || q.a.vi)[q.c]}` : `${a("missed")} ${(L(q.a) || q.a.vi)[q.c]}`, false); }
      save(); hud(); newQ();
    }
    let last = performance.now();
    function loop(now) {
      if (over || !cv.isConnected) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!paused && q) {
        basket.x += (basket.target - basket.x) * Math.min(1, dt * 14) + basket.v * dt;
        basket.x = Math.max(basket.w / 2, Math.min(W - basket.w / 2, basket.x)); basket.target = Math.max(basket.w / 2, Math.min(W - basket.w / 2, basket.target));
        const v = (H / 9) * speed;
        for (const d of drops) d.y += v * dt;
        const by = H - 46;
        const hit = drops.find((d) => d.y + d.h + 6 >= by && d.y + d.h <= by + 30 && d.x + d.w > basket.x - basket.w / 2 + 8 && d.x < basket.x + basket.w / 2 - 8);
        if (hit) resolve(hit);
        else if (drops.find((d) => d.ok && d.y > H)) resolve(null);
      }
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(246,238,223,.08)"; for (let k = 0; k < 24; k++) ctx.fillRect((k * 97) % W, (k * 61 + now / 40) % H, 2, 2);
      drops.forEach(drawLantern); drawBasket();
      if (paused) { ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#fff"; ctx.font = "700 22px 'Baloo 2', sans-serif"; ctx.textAlign = "center"; ctx.fillText(a("pause"), W / 2, H / 2); }
      requestAnimationFrame(loop);
    }
    const toX = (e) => { const r = cv.getBoundingClientRect(); basket.target = e.clientX - r.left; };
    cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture(e.pointerId); toX(e); });
    cv.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "mouse") toX(e); });
    const kd = (e) => { if (e.key === "ArrowLeft") { basket.v = -W * 1.1; e.preventDefault(); } if (e.key === "ArrowRight") { basket.v = W * 1.1; e.preventDefault(); } if (e.key === " " || e.key === "p") { paused = !paused; e.preventDefault(); } };
    const ku = (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") basket.v = 0; };
    addEventListener("keydown", kd); addEventListener("keyup", ku);
    stage.querySelectorAll("[data-dir]").forEach((b) => {
      b.addEventListener("pointerdown", () => { basket.v = +b.dataset.dir * W * 1.1; });
      ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, () => { basket.v = 0; }));
    });
    stage.querySelector("#ctPause").addEventListener("click", (e) => { paused = !paused; e.currentTarget.innerHTML = icon(paused ? "play" : "pause"); e.currentTarget.setAttribute("aria-label", a(paused ? "resume" : "pause")); });
    function end() {
      if (over) return; over = true;
      removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("resize", size);
      if (lives <= 0) flash(a("gameOver"), false);
      setTimeout(() => done({ score, correct, total: qi, combo: best, ms: Date.now() - t0, wrongSites }), 700);
    }
    newQ(); requestAnimationFrame(loop);
  });
}
