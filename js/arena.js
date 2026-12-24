// Đấu trường Kinh Bắc (v3.8): trò chơi đố vui về di sản. Mọi câu hỏi lấy từ data/arena.json (dựng bằng tools/build_arena.py
// từ nội dung thuyết minh đã duyệt). Tiến độ, kỉ lục, xu, sổ lỗi sai lưu trên máy (localStorage); chưa gửi đi đâu.
// Phần chơi cùng nhau (thách đấu 1–1, phòng chơi cả lớp, bảng xếp hạng chung) chờ máy chủ.
import { D, onLeave } from "./app.js";
import { settings, store, logEvent } from "./core.js";
import { esc, L, icon, toast } from "./ui.js";
import { AD } from "./arena-i18n.js";
import { ART } from "./arena-art.js";

export const a = (k, ...x) => { const v = AD[settings.lang]?.[k] ?? AD.en[k] ?? AD.vi[k] ?? k; return typeof v === "function" ? v(...x) : v; };

// ---------- Hồ sơ người chơi (trên máy này) ----------
const DEF = { nick: "", xp: 0, coins: 0, frame: "go", frames: ["go"], tokens: { fifty: 0, guide: 0, swap: 0 }, x2Until: 0, rec: {}, boards: {}, log: [],
  miss: {}, daily: {}, spin: "", conq: {}, boss: {}, sound: true, played: {} };
export const P = Object.assign(JSON.parse(JSON.stringify(DEF)), store.get("arena", {}));
for (const k of Object.keys(DEF)) if (P[k] === undefined) P[k] = JSON.parse(JSON.stringify(DEF[k]));
export const save = () => store.set("arena", P);
export const levelOf = (xp) => Math.floor(Math.sqrt(xp / 60)) + 1;
export const xpFor = (lv) => 60 * (lv - 1) ** 2;
export const tierOf = (lv) => Math.min(4, Math.floor((lv - 1) / 5));
export const FRAMES = { go: "#9a6f2a", son: "#b93a26", cham: "#2d4c7a", la: "#2e6e52", vang: "#e0a52a", hong: "#cf5a6e", ngoc: "#2fa39a", kimcuong: "#8fb8de" };
const today = () => new Date().toISOString().slice(0, 10);

// ---------- Ngân hàng câu hỏi ----------
let BANK = null;
export async function bank() {
  if (BANK) return BANK;
  const r = await fetch("data/arena.json");
  BANK = await r.json();
  BANK.site = Object.fromEntries(BANK.sites.map((s) => [s.id, s]));
  BANK.byId = Object.fromEntries([...BANK.mcq, ...BANK.years].map((q) => [q.id, q]));
  return BANK;
}

// ---------- Phạm vi: tổng hợp / tuyến / di tích (lưu trên đường dẫn ?pv=route:dat-nha-ly) ----------
export function parseScope(qs) {
  const m = /(?:^|&)pv=([\w-]+)(?::([\w-]+))?/.exec(qs || "");
  if (!m || m[1] === "all") return { kind: "all" };
  return { kind: m[1] === "site" ? "site" : "route", id: m[2] };
}
export const scopeQs = (sc) => (sc.kind === "all" ? "pv=all" : `pv=${sc.kind}:${sc.id}`);
export function scopeLabel(sc) {
  if (sc.kind === "route") { const r = D.routes[sc.id]; return r ? `${a("scopeRoute")} ${r.num}: ${L(r.name)}` : a("scopeAll"); }
  if (sc.kind === "site") { const s = D.byId[sc.id]; return s ? L(s.name) : a("scopeAll"); }
  return a("scopeAll");
}
const inScope = (it, sc) => sc.kind === "all" || (sc.kind === "route" ? it.route === sc.id : it.site === sc.id);
/** Lấy câu trong phạm vi; ít quá thì mở rộng di tích → tuyến → tổng hợp và báo cho người chơi. */
export function pick(list, sc, min) {
  let s = sc, items = list.filter((x) => inScope(x, s)), widened = null;
  if (items.length < min && s.kind === "site") { const r = D.byId[s.id]?.route; s = { kind: "route", id: r }; items = list.filter((x) => inScope(x, s)); widened = s; }
  if (items.length < min && s.kind !== "all") { s = { kind: "all" }; items = list.slice(); widened = s; }
  return { items, widened };
}
export const shuffle = (arr, rnd = Math.random) => { const x = arr.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
export function seeded(seed) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Dạng câu hỗn hợp cho bản đồ chinh phục, đánh trùm: trắc nghiệm, đúng/sai, hỏi năm, nhìn ảnh đoán di tích. */
export function mixed(B, sc, n, rnd = Math.random) {
  const mcq = pick(B.mcq, sc, 4).items, yrs = B.years.filter((q) => inScope(q, sc));
  const out = [];
  for (const q of shuffle(mcq, rnd)) {
    if (out.length >= n) break;
    const r = rnd();
    if (r < 0.25) { const k = rnd() < 0.5 ? q.c : Math.floor(rnd() * q.a.vi.length); out.push({ ...q, kind: "tf", claim: k, truth: k === q.c }); }
    else out.push({ ...q, kind: "mcq" });
  }
  yrs.slice(0, 1).forEach((y) => out.splice(Math.floor(rnd() * out.length), 0, { ...y, kind: "mcq" }));
  const sites = B.sites.filter((s) => s.img), here = sites.filter((s) => inScope({ site: s.id, route: s.route }, sc));
  if (here.length) {
    const s = here[Math.floor(rnd() * here.length)], others = shuffle(sites.filter((x) => x.id !== s.id), rnd).slice(0, 3);
    const opts = shuffle([s, ...others], rnd);
    out.splice(Math.floor(rnd() * out.length), 0, { id: `pic~${s.id}`, kind: "pic", site: s.id, route: s.route, img: s.img,
      q: { vi: a("picQ"), en: a("picQ") }, a: { vi: opts.map((o) => o.name.vi), en: opts.map((o) => o.name.en) }, c: opts.indexOf(s), why: { vi: s.name.vi, en: s.name.en } });
  }
  return out.slice(0, n);
}

// ---------- Âm thanh tổng hợp (không cần tệp) ----------
let ac = null;
export function sfx(name) {
  if (!P.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    const notes = { ok: [[660, 0], [880, 0.09]], bad: [[220, 0], [170, 0.12]], combo: [[660, 0], [880, 0.07], [1175, 0.14]], tick: [[1200, 0]], win: [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36]],
      up: [[784, 0], [988, 0.1], [1319, 0.2]], hit: [[180, 0], [120, 0.05]], tap: [[900, 0]], coin: [[1319, 0], [1760, 0.06]] }[name] || [];
    const t0 = ac.currentTime;
    for (const [f, dt] of notes) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = name === "bad" || name === "hit" ? "sawtooth" : "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.18, t0 + dt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + (name === "tick" ? 0.05 : 0.22));
      o.connect(g).connect(ac.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.25);
    }
  } catch { /* trình duyệt không hỗ trợ âm thanh */ }
}
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function confetti() {
  if (calm()) return;
  const c = document.createElement("canvas"); c.className = "ar-confetti"; document.body.append(c);
  const dpr = devicePixelRatio || 1; c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const x = c.getContext("2d"); x.scale(dpr, dpr);
  const cols = ["#e8aa2e", "#b93a26", "#2e6e52", "#2d4c7a", "#cf5a6e", "#f6eedf"];
  const ps = Array.from({ length: 140 }, () => ({ x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 12 - 4, s: 4 + Math.random() * 6, r: Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)] }));
  let f = 0;
  (function step() {
    x.clearRect(0, 0, innerWidth, innerHeight);
    ps.forEach((p) => { p.vy += 0.32; p.x += p.vx; p.y += p.vy; p.r += 0.1; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
    if (++f < 150) requestAnimationFrame(step); else c.remove();
  })();
}
export function flyScore(el, txt, good = true) {
  if (!el) return;
  const s = document.createElement("span"); s.className = `ar-fly${good ? "" : " bad"}`; s.textContent = txt;
  el.append(s); setTimeout(() => s.remove(), 900);
}

// ---------- Vòng đồng hồ đếm ngược ----------
export function timerRing(sec) {
  return `<div class="ar-timer" style="--p:1"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="bg"/><circle cx="22" cy="22" r="19" class="fg" pathLength="100"/></svg><b>${sec}</b></div>`;
}
export function startTimer(el, sec, onEnd) {
  const t0 = performance.now(); let last = sec, stop = false;
  const b = el.querySelector("b");
  (function tick() {
    if (stop) return;
    const left = Math.max(0, sec - (performance.now() - t0) / 1000), p = left / sec;
    el.style.setProperty("--p", p.toFixed(3));
    el.dataset.lvl = p < 0.25 ? "red" : p < 0.5 ? "amber" : "";
    const s = Math.ceil(left);
    if (s !== last) { b.textContent = s; last = s; if (s <= 5 && s > 0) sfx("tick"); }
    if (left <= 0) { stop = true; onEnd(); return; }
    requestAnimationFrame(tick);
  })();
  return { stop() { stop = true; return Math.max(0, sec - (performance.now() - t0) / 1000); } };
}

// ---------- Sổ lỗi sai ----------
export function noteAnswer(q, ok) {
  if (!q?.id || q.kind === "pic") return;
  const base = q.id;
  const m = P.miss[base];
  if (!ok) P.miss[base] = { n: (m?.n || 0) + 1, streak: 0, at: Date.now() };
  else if (m) { m.streak = (m.streak || 0) + 1; if (m.streak >= 2) delete P.miss[base]; }
}

// ---------- Khung câu hỏi dùng chung (trắc nghiệm, đúng/sai, nhìn ảnh) ----------
const KEYS = ["A", "B", "C", "D"];
export function questionHtml(q, { hide = [] } = {}) {
  const opts = q.kind === "tf" ? [a("tfTrue"), a("tfFalse")] : (L(q.a) || q.a.vi);
  return `<div class="ar-q">
    ${q.kind === "pic" ? `<img class="ar-pic" src="${esc(q.img)}" alt="${esc(a("picQ"))}">` : ""}
    <h2 class="ar-qt">${esc(L(q.q))}</h2>
    ${q.kind === "tf" ? `<p class="ar-claim"><span>${a("tfClaim")}</span> ${esc((L(q.a) || q.a.vi)[q.claim])}</p>` : ""}
    ${q.auto ? `<p class="ar-auto">${icon("info")}${a("autoNote")}</p>` : ""}
    <div class="ar-opts${q.kind === "tf" ? " tf" : ""}">${opts.map((o, i) => `<button type="button" class="ar-opt" data-i="${i}"${hide.includes(i) ? " disabled data-gone" : ""}><kbd>${KEYS[i]}</kbd><span>${esc(o)}</span></button>`).join("")}</div>
  </div>`;
}
export const isRight = (q, i) => (q.kind === "tf" ? (i === 0) === q.truth : i === q.c);
export const rightIndex = (q) => (q.kind === "tf" ? (q.truth ? 0 : 1) : q.c);
/** Sau mỗi câu: dừng giờ, tô đáp án, hiện giải thích và nguồn, chờ bấm Tiếp tục. */
export function reveal(root, q, chosen, { timeout = false } = {}) {
  const ok = chosen != null && isRight(q, chosen);
  root.querySelectorAll(".ar-opt").forEach((b) => {
    b.disabled = true; const i = +b.dataset.i;
    if (i === rightIndex(q)) b.classList.add("ok");
    else if (i === chosen) b.classList.add("no");
  });
  const s = D.byId[q.site], stop = q.stop && !q.stop.endsWith("-00") ? `#/stop/${q.stop}` : `#/site/${q.site}`;
  const right = q.kind === "tf" ? `${q.truth ? a("tfTrue") : a("tfFalse")} – ${(L(q.a) || q.a.vi)[q.c]}` : (L(q.a) || q.a.vi)[q.c];
  const box = document.createElement("div");
  box.className = `ar-why ${ok ? "is-ok" : "is-no"}`;
  box.setAttribute("role", "status");
  box.innerHTML = `<b class="ar-verdict">${timeout ? a("timeout") : ok ? a("right") : a("wrong")}</b>
    ${ok ? "" : `<p><span class="muted">${a("answerIs")}</span> <b>${esc(right)}</b></p>`}
    ${q.why ? `<p>${esc(L(q.why))}</p>` : ""}
    ${s ? `<p class="small"><span class="muted">${a("source")}</span> <a href="${stop}">${esc(L(s.name))}</a></p>` : ""}
    <button type="button" class="ar-btn main ar-next">${a("next")} <kbd>Enter</kbd></button>`;
  root.querySelector(".ar-q")?.append(box);
  if (!calm()) root.querySelector(".ar-q")?.classList.add(ok ? "flash-ok" : "shake");
  box.querySelector(".ar-next").focus({ preventScroll: true });
  box.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
  return { ok, next: new Promise((res) => box.querySelector(".ar-next").addEventListener("click", res, { once: true })) };
}
/** Bàn phím: 1–4 hoặc A–D chọn đáp án; Enter/Space bấm Tiếp tục. */
export function keys(root, onPick) {
  const h = (e) => {
    if (e.target.closest("input,textarea")) return;
    const k = e.key.toUpperCase(), i = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : KEYS.indexOf(k);
    if (i >= 0) { const b = root.querySelector(`.ar-opt[data-i="${i}"]:not([disabled])`); if (b) { e.preventDefault(); onPick(i); } }
    else if (e.key === "Enter" || e.key === " ") { const n = root.querySelector(".ar-next"); if (n) { e.preventDefault(); n.click(); } }
  };
  addEventListener("keydown", h);
  return () => removeEventListener("keydown", h);
}

/** Chạy một loạt câu hỏi (thử thách ngày, luyện lại, màn của bản đồ chinh phục). */
export function runQuiz(stage, qs, { sec = 25, lives = 0, title = "", onEach } = {}) {
  return new Promise((done) => {
    let i = 0, score = 0, correct = 0, combo = 0, best = 0, hearts = lives, offKeys = null;
    const wrongSites = [];
    const t0 = Date.now();
    const draw = () => {
      if (i >= qs.length || (lives && hearts <= 0)) { offKeys?.(); done({ score, correct, total: i, combo: best, ms: Date.now() - t0, wrongSites }); return; }
      const q = qs[i];
      stage.innerHTML = `<div class="ar-hud"><span class="ar-prog"><i style="width:${(i / qs.length) * 100}%"></i></span>
        <span class="ar-chip">${a("qOf", i + 1, qs.length)}</span>${title ? `<span class="ar-chip ghost">${esc(title)}</span>` : ""}
        ${lives ? `<span class="ar-hearts" aria-label="${a("lives")}: ${hearts}">${"♥".repeat(hearts)}<s>${"♥".repeat(Math.max(0, lives - hearts))}</s></span>` : ""}
        <span class="ar-score" aria-live="polite">${score}</span>${combo >= 2 ? `<span class="ar-combo">${flame()}${combo}</span>` : ""}${timerRing(sec)}</div>${questionHtml(q)}`;
      const tm = startTimer(stage.querySelector(".ar-timer"), sec, () => answer(null, 0));
      let lock = false;
      async function answer(ch, left) {
        if (lock) return; lock = true;
        const r = reveal(stage, q, ch, { timeout: ch == null });
        noteAnswer(q, r.ok);
        if (r.ok) { combo++; best = Math.max(best, combo); correct++; const pts = 100 + Math.round(50 * (left / sec)) + (combo >= 3 ? 20 * (combo - 2) : 0); score += pts; flyScore(stage.querySelector(".ar-hud"), `+${pts}`); sfx(combo >= 3 ? "combo" : "ok"); }
        else { combo = 0; if (lives) hearts--; wrongSites.push(q.site); sfx("bad"); }
        onEach?.(r.ok, q);
        save();
        await r.next; i++; draw();
      }
      stage.querySelectorAll(".ar-opt").forEach((b) => b.addEventListener("click", () => answer(+b.dataset.i, tm.stop())));
      offKeys?.(); offKeys = keys(stage, (k) => answer(k, tm.stop()));
    };
    draw();
  });
}
export const flame = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.4 1.2-4 2.6-5.3-.1 1.7.5 3 1.9 3.6C10.6 8.6 11.3 5 12 2z"/></svg>`;

// ---------- Danh sách trò chơi ----------
export const GAMES = [
  { id: "daily", group: "gQuick", color: "#d4962a", badge: "hot" },
  { id: "catch", group: "gQuick", color: "#b93a26", badge: "new" },
  { id: "millionaire", group: "gShow", color: "#2d4c7a", badge: "hot" },
  { id: "crossword", group: "gShow", color: "#1f6f6a", badge: "new" },
  { id: "conquest", group: "gAdv", color: "#2e6e52", badge: "new" },
  { id: "detective", group: "gLogic", color: "#5a3a22", badge: "new" },
  { id: "errors", group: "gLogic", color: "#9b2f22", badge: "new" },
  { id: "duel", group: "gVs", color: "#6e655b", locked: true },
  { id: "room", group: "gVs", color: "#6e655b", locked: true },
];
const GROUPS = ["gQuick", "gShow", "gAdv", "gLogic", "gVs"];

function header() {
  const lv = levelOf(P.xp), tier = tierOf(lv), nextXp = xpFor(lv + 1), curXp = xpFor(lv);
  const pct = Math.round(((P.xp - curXp) / (nextXp - curXp)) * 100);
  return `<div class="ar-me">
    <a class="ar-avatar" href="#/arena/ho-so" style="--fr:${FRAMES[P.frame] || FRAMES.go}" aria-label="${a("profile")}"><span>${esc((P.nick || a("me")).slice(0, 1).toUpperCase())}</span></a>
    <div class="ar-me-t"><b>${esc(P.nick || a("me"))}</b><span class="tiny">${a("level", lv)} · ${a("tiers")[tier]}</span>
      <span class="ar-xp" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${a("xp")}"><i style="width:${pct}%"></i></span></div>
    <span class="ar-coins" aria-label="${a("coins")}">${coinSvg()}${P.coins}</span>
    <button class="ar-icon" type="button" id="arSound" aria-pressed="${P.sound}" aria-label="${a("sound")}">${icon(P.sound ? "volume" : "volumeOff")}</button>
  </div>`;
}
export const coinSvg = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#e8aa2e" stroke="#9a6f2a" stroke-width="1.5"/><rect x="9.5" y="9.5" width="5" height="5" fill="none" stroke="#9a6f2a" stroke-width="1.5"/></svg>`;

function lobby() {
  const d = P.daily[today()];
  const scope = P.lastScope ? parseScope(P.lastScope) : { kind: "all" };
  const misses = Object.keys(P.miss).length;
  return `<div class="ar ar-lobby">
    ${header()}
    <section class="ar-banner">
      <div class="ar-banner-art" aria-hidden="true">${ART.banner()}</div>
      <div class="ar-banner-t">
        <p class="ar-kicker">${a("dailyKicker")} · ${new Date().toLocaleDateString(settings.lang === "vi" ? "vi-VN" : undefined, { day: "numeric", month: "numeric" })}</p>
        <h1>${a("title")}</h1>
        <p>${d ? a("dailyDone", d.score) : a("sub")}</p>
        <div class="ar-row">${d ? "" : `<a class="ar-btn main" href="#/arena/daily">${icon("play")}${a("dailyCta")}</a>`}
          <button class="ar-btn" type="button" id="arSpin"${P.spin === today() ? " disabled" : ""}>${ART.wheelMini()}${P.spin === today() ? a("spinDone") : a("spin")}</button></div>
      </div>
    </section>
    <div class="ar-scope-row"><span class="muted small">${a("scope")}</span><button type="button" class="ar-chipbtn" id="arScope">${esc(scopeLabel(scope))} ${icon("next")}</button>
      <a class="ar-chipbtn ghost" href="#/arena/so-loi">${icon("book")}${a("mistakes")}${misses ? ` <span class="ar-badge">${misses}</span>` : ""}</a></div>
    ${GROUPS.map((g) => `<section class="ar-group"><h2>${a(g)}</h2><div class="ar-cards">${GAMES.filter((x) => x.group === g).map((x) => card(x, scope)).join("")}</div></section>`).join("")}
    <p class="tiny muted ar-foot">${a("localNote")}</p>
  </div>`;
}
function card(g, scope) {
  const rec = P.rec[`${g.id}|${scopeQs(scope)}`] || P.rec[`${g.id}|pv=all`];
  const href = g.locked ? "" : `#/arena/${g.id}?${scopeQs(scope)}`;
  const inner = `<span class="ar-card-art" aria-hidden="true">${ART[g.id]?.() || ""}</span>
    <span class="ar-card-t"><b>${a(`g_${g.id}`)}</b><span>${a(`d_${g.id}`)}</span></span>
    <span class="ar-tags">${g.locked ? `<span class="ar-tag lock">${icon("clock")}${a("soon")}</span>` : g.badge && !P.played[g.id] ? `<span class="ar-tag ${g.badge}">${a(g.badge)}</span>` : ""}${rec ? `<span class="ar-tag rec">${a("record", rec)}</span>` : ""}</span>`;
  return g.locked ? `<div class="ar-card locked" style="--c:${g.color}" title="${esc(a("soonText"))}">${inner}</div>`
    : `<a class="ar-card${g.id === "daily" ? " on-light" : ""}" href="${href}" style="--c:${g.color}">${inner}</a>`;
}

// Nghiêng thẻ 3D theo con trỏ hoặc ngón tay (tắt khi máy đặt giảm chuyển động)
function tilt(root) {
  if (calm()) return;
  root.querySelectorAll(".ar-card:not(.locked)").forEach((c) => {
    c.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; c.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-3px)`; });
    c.addEventListener("pointerleave", () => { c.style.transform = ""; });
  });
}

// ---------- Bảng chọn phạm vi ----------
function scopeSheet(cur, onPick) {
  const dlg = document.createElement("dialog");
  dlg.className = "ar-sheet";
  dlg.innerHTML = `<form method="dialog"><h2>${a("scope")}</h2>
    <button value="all" class="${cur.kind === "all" ? "on" : ""}">${a("scopeAll")}</button>
    <p class="ar-sub">${a("scopeRoute")}</p>${D.index.routes.map((r) => `<button value="route:${r.id}" class="${cur.kind === "route" && cur.id === r.id ? "on" : ""}"><i style="background:${r.color}">${r.num}</i>${esc(L(r.name))}</button>`).join("")}
    <p class="ar-sub">${a("scopeSite")}</p>${D.index.routes.flatMap((r) => r.sites).map((id) => D.byId[id]).filter(Boolean).map((s) => `<button value="site:${s.id}" class="${cur.kind === "site" && cur.id === s.id ? "on" : ""}">${esc(L(s.name))}</button>`).join("")}
    <button value="" class="ar-btn">${a("close")}</button></form>`;
  document.body.append(dlg);
  dlg.addEventListener("close", () => { const v = dlg.returnValue; dlg.remove(); if (v) onPick(v === "all" ? { kind: "all" } : { kind: v.split(":")[0], id: v.split(":")[1] }); });
  dlg.showModal();
}

// ---------- Vòng quay may mắn: mỗi ngày một lượt ----------
const PRIZES = [{ k: "coins", n: 20 }, { k: "fifty", n: 1 }, { k: "coins", n: 50 }, { k: "x2", n: 15 }, { k: "coins", n: 30 }, { k: "guide", n: 1 }, { k: "coins", n: 100 }, { k: "swap", n: 1 }];
const prizeLabel = (p) => (p.k === "coins" ? a("rCoins", p.n) : a(`r_${p.k}`));
function spinDialog() {
  const dlg = document.createElement("dialog");
  dlg.className = "ar-sheet ar-spin";
  const seg = 360 / PRIZES.length;
  dlg.innerHTML = `<h2>${a("spin")}</h2><p class="small muted">${a("spinOnce")}</p>
    <div class="ar-wheel"><svg viewBox="-110 -110 220 220" class="wh">${PRIZES.map((p, i) => {
      const a0 = (i * seg - 90 - seg / 2) * Math.PI / 180, a1 = ((i + 1) * seg - 90 - seg / 2) * Math.PI / 180;
      const col = ["#b93a26", "#e8aa2e", "#2e6e52", "#2d4c7a"][i % 4];
      const mid = (i * seg - 90) * Math.PI / 180;
      return `<path d="M0 0L${100 * Math.cos(a0)} ${100 * Math.sin(a0)}A100 100 0 0 1 ${100 * Math.cos(a1)} ${100 * Math.sin(a1)}Z" fill="${col}" stroke="#f6eedf" stroke-width="2"/>
        <text x="${66 * Math.cos(mid)}" y="${66 * Math.sin(mid)}" transform="rotate(${i * seg} ${66 * Math.cos(mid)} ${66 * Math.sin(mid)})" text-anchor="middle" dominant-baseline="middle">${p.k === "coins" ? p.n : p.k === "x2" ? "×2" : p.k === "fifty" ? "50:50" : p.k === "guide" ? "?" : "⇄"}</text>`;
    }).join("")}<circle r="16" fill="#f6eedf" stroke="#9a6f2a" stroke-width="3"/></svg><i class="ptr" aria-hidden="true"></i></div>
    <p class="ar-spin-msg" aria-live="polite"></p>
    <div class="ar-row" style="justify-content:center"><button class="ar-btn main" type="button" id="spinGo">${a("spinBtn")}</button><button class="ar-btn" type="button" id="spinClose">${a("close")}</button></div>`;
  document.body.append(dlg);
  dlg.showModal();
  dlg.querySelector("#spinClose").onclick = () => { dlg.close(); dlg.remove(); draw(); };
  dlg.querySelector("#spinGo").onclick = (e) => {
    if (P.spin === today()) return;
    e.currentTarget.disabled = true;
    const k = Math.floor(Math.random() * PRIZES.length), p = PRIZES[k];
    const turns = 5 * 360 + (360 - k * seg);
    const wh = dlg.querySelector(".wh");
    wh.style.transition = calm() ? "none" : "transform 3.6s cubic-bezier(.17,.67,.2,1)";
    wh.style.transform = `rotate(${turns}deg)`;
    P.spin = today();
    if (p.k === "coins") P.coins += p.n; else if (p.k === "x2") P.x2Until = Date.now() + 15 * 60000; else P.tokens[p.k] = (P.tokens[p.k] || 0) + 1;
    save();
    setTimeout(() => { dlg.querySelector(".ar-spin-msg").textContent = a("spinWon", prizeLabel(p)); sfx("coin"); confetti(); }, calm() ? 50 : 3700);
  };
}

// ---------- Màn mở đầu của mỗi trò ----------
function intro(g, sc, widened) {
  const rec = P.rec[`${g}|${scopeQs(sc)}`];
  const rules = a(`r_${g}`);
  return `<div class="ar ar-intro" style="--c:${GAMES.find((x) => x.id === g)?.color}">
    <a class="ar-back" href="#/arena">${icon("back")}${a("lobby")}</a>
    <div class="ar-intro-art" aria-hidden="true">${ART[g]?.() || ""}</div>
    <h1>${a(`g_${g}`)}</h1><p class="ar-lead">${a(`d_${g}`)}</p>
    <h2 class="ar-h3">${a("rules")}</h2>
    <ol class="ar-rules">${(Array.isArray(rules) ? rules : []).map((r, i) => `<li><span class="ar-rule-ic">${ART.ruleIcon(i)}</span>${esc(r)}</li>`).join("")}</ol>
    ${widened ? `<p class="ar-note">${a("scopeWiden", scopeLabel(widened))}</p>` : ""}
    <div class="ar-intro-bar"><button type="button" class="ar-chipbtn" id="arScope">${a("scope")}: ${esc(scopeLabel(sc))} ${icon("next")}</button>
      ${rec ? `<span class="ar-tag rec">${a("record", rec)}</span>` : ""}</div>
    <button type="button" class="ar-btn main big" id="arStart">${icon("play")}${a("start")}</button>
  </div>`;
}

// ---------- Màn kết quả ----------
export function finish(g, sc, res) {
  const key = `${g}|${scopeQs(sc)}`;
  const isRec = res.score > (P.rec[key] || 0);
  if (isRec) P.rec[key] = res.score;
  const x2 = P.x2Until > Date.now() ? 2 : 1;
  const xp = Math.round(((res.xpBase ?? res.score / 10) + res.correct * 5) * x2), coins = res.correct * 2 + (res.bonusCoins || 0);
  const lvBefore = levelOf(P.xp);
  P.xp += xp; P.coins += coins; P.played[g] = (P.played[g] || 0) + 1;
  const b = (P.boards[key] ||= []);
  b.push({ s: res.score, n: P.nick || a("me"), d: today() }); b.sort((x, y) => y.s - x.s); b.splice(10);
  P.log.unshift({ g, sc: scopeQs(sc), s: res.score, ok: res.correct, n: res.total, c: res.combo, ms: res.ms, t: Date.now() }); P.log.splice(50);
  save();
  logEvent("arena", { game: g, scope: scopeQs(sc), score: res.score, correct: res.correct, total: res.total });
  const up = levelOf(P.xp) > lvBefore;
  if (isRec || up) { confetti(); sfx(up ? "up" : "win"); } else sfx("win");
  const worst = Object.entries((res.wrongSites || []).reduce((m, s) => ((m[s] = (m[s] || 0) + 1), m), {})).sort((x, y) => y[1] - x[1])[0];
  const ws = worst && D.byId[worst[0]];
  return `<div class="ar ar-result" style="--c:${GAMES.find((x) => x.id === g)?.color || "#b93a26"}">
    <p class="ar-kicker">${a(`g_${g}`)} · ${esc(scopeLabel(sc))}</p>
    <h1>${res.title ? esc(res.title) : a("resTitle")}</h1>
    <div class="ar-podium"><div class="ar-big">${res.score}<small>${a("points")}</small></div>
      ${isRec ? `<span class="ar-tag rec glow">${a("newRecord")}</span>` : ""}${up ? `<span class="ar-tag hot">${a("levelUp", levelOf(P.xp))}</span>` : ""}</div>
    <ul class="ar-stats"><li><b>${res.correct}/${res.total}</b>${a("correctShort")}</li><li><b>${res.combo}</b>${a("bestCombo")}</li><li><b>+${xp}</b>XP${x2 > 1 ? " ×2" : ""}</li><li><b>+${coins}</b>${a("coins")}</li></ul>
    ${res.note ? `<p class="ar-note">${esc(res.note)}</p>` : ""}
    <section class="ar-learn"><h2 class="ar-h3">${a("learnNext")}</h2>
      <p>${ws ? `${a("learnNextText", esc(L(ws.name)))} <a href="#/site/${ws.id}">${a("openSite")}</a>` : a("allGood")}</p></section>
    <section><h2 class="ar-h3">${a("top10")}</h2><ol class="ar-board">${b.map((r) => `<li${r.s === res.score && r.d === today() ? ' class="me"' : ""}><span>${esc(r.n)}</span><b>${r.s}</b><span class="tiny muted">${r.d.split("-").reverse().slice(0, 2).join("/")}</span></li>`).join("")}</ol></section>
    <div class="ar-row"><a class="ar-btn main" href="#/arena/${g}?${scopeQs(sc)}&go=1">${icon("play")}${a("again")}</a><button class="ar-btn" type="button" id="arScope">${a("changeScope")}</button>
      <a class="ar-btn" href="#/arena">${a("lobby")}</a><span class="ar-btn ghost" title="${esc(a("soonText"))}" aria-disabled="true">${a("challengeFriend")} · ${a("soon")}</span></div>
  </div>`;
}

// ---------- Hồ sơ ----------
function profile() {
  const lv = levelOf(P.xp);
  return `<div class="ar ar-profile">${header()}
    <a class="ar-back" href="#/arena">${icon("back")}${a("lobby")}</a>
    <h1>${a("profile")}</h1>
    <label class="ar-field">${a("nick")}<input id="arNick" maxlength="20" value="${esc(P.nick)}" placeholder="${esc(a("nickPh"))}" autocomplete="nickname"></label>
    <ul class="ar-stats"><li><b>${a("level", lv)}</b>${a("tiers")[tierOf(lv)]}</li><li><b>${P.xp}</b>XP</li><li><b>${P.coins}</b>${a("coins")}</li><li><b>${Object.values(P.played).reduce((x, y) => x + y, 0)}</b>${a("games")}</li></ul>
    <h2 class="ar-h3">${a("frames")}</h2>
    <div class="ar-frames">${Object.entries(FRAMES).map(([k, c]) => { const own = P.frames.includes(k); return `<button type="button" class="ar-frame${P.frame === k ? " on" : ""}" data-fr="${k}" style="--fr:${c}" ${own ? "" : "disabled"} aria-pressed="${P.frame === k}"><span>${esc((P.nick || a("me")).slice(0, 1).toUpperCase())}</span><small>${own ? a(`fr_${k}`) : a("locked")}</small></button>`; }).join("")}</div>
    <p class="tiny muted">${a("framesHint")}</p>
    <h2 class="ar-h3">${a("tokens")}</h2>
    <ul class="ar-tokens"><li>50:50 <b>×${P.tokens.fifty}</b></li><li>${a("lGuide")} <b>×${P.tokens.guide}</b></li><li>${a("lSwap")} <b>×${P.tokens.swap}</b></li>${P.x2Until > Date.now() ? `<li>${a("r_x2")}</li>` : ""}</ul>
    <h2 class="ar-h3">${a("history")}</h2>
    <ol class="ar-board">${P.log.slice(0, 10).map((r) => `<li><span>${a(`g_${r.g}`)}</span><b>${r.s}</b><span class="tiny muted">${r.ok}/${r.n} · ${new Date(r.t).toLocaleDateString()}</span></li>`).join("") || `<li class="muted">${a("noGames")}</li>`}</ol>
  </div>`;
}

// ---------- Sổ lỗi sai ----------
async function mistakes() {
  const B = await bank();
  const ids = Object.keys(P.miss).filter((id) => B.byId[id]).sort((x, y) => P.miss[y].at - P.miss[x].at);
  return `<div class="ar ar-miss">${header()}
    <a class="ar-back" href="#/arena">${icon("back")}${a("lobby")}</a>
    <h1>${a("mistakes")}</h1><p class="ar-lead">${a("mistakesText")}</p>
    ${ids.length ? `<button type="button" class="ar-btn main" id="arPractice">${icon("play")}${a("practice")} (${Math.min(10, ids.length)})</button>
      <ol class="ar-misslist">${ids.map((id) => { const q = B.byId[id]; return `<li><b>${esc(L(q.q))}</b><span class="small">${a("answerIs")} ${esc((L(q.a) || q.a.vi)[q.c])}</span><span class="tiny muted">${esc(L(D.byId[q.site]?.name) || "")} · ${a("wrongTimes", P.miss[id].n)}</span></li>`; }).join("")}</ol>`
      : `<p class="ar-empty">${ART.empty()}${a("mistakesEmpty")}</p>`}
  </div>`;
}

// ---------- Điều hướng trong Đấu trường ----------
let root = null;
function draw() { if (root?.isConnected) { root.innerHTML = lobby(); wireLobby(); } }
function wireCommon() {
  root.querySelector("#arSound")?.addEventListener("click", (e) => { P.sound = !P.sound; save(); e.currentTarget.setAttribute("aria-pressed", P.sound); e.currentTarget.innerHTML = icon(P.sound ? "volume" : "volumeOff"); sfx("tap"); });
}
function wireLobby() {
  wireCommon(); tilt(root);
  root.querySelector("#arSpin")?.addEventListener("click", spinDialog);
  root.querySelector("#arScope")?.addEventListener("click", () => scopeSheet(P.lastScope ? parseScope(P.lastScope) : { kind: "all" }, (sc) => { P.lastScope = scopeQs(sc); save(); draw(); }));
}

function ensureCss() {
  if (document.getElementById("arenaCss")) return;
  const l = document.createElement("link"); l.id = "arenaCss"; l.rel = "stylesheet"; l.href = "css/arena.css"; document.head.append(l);
}

export async function arena(sub, qs) {
  ensureCss();
  const B = await bank();
  setTimeout(async () => {
    root = document.getElementById("arenaRoot");
    if (!root) return;
    if (!sub) { draw(); return; }
    if (sub === "ho-so") {
      root.innerHTML = profile(); wireCommon();
      root.querySelector("#arNick").addEventListener("change", (e) => { P.nick = e.target.value.trim().slice(0, 20); save(); toast(a("saved")); });
      root.querySelectorAll("[data-fr]").forEach((b) => b.addEventListener("click", () => { P.frame = b.dataset.fr; save(); root.innerHTML = profile(); wireCommon(); }));
      return;
    }
    if (sub === "so-loi") {
      root.innerHTML = await mistakes(); wireCommon();
      root.querySelector("#arPractice")?.addEventListener("click", async () => {
        const qs2 = shuffle(Object.keys(P.miss).map((id) => B.byId[id]).filter(Boolean)).slice(0, 10).map((q) => ({ ...q, kind: "mcq" }));
        const stage = document.createElement("div"); stage.className = "ar ar-play"; root.replaceChildren(stage);
        const res = await runQuiz(stage, qs2, { sec: 30, title: a("mistakes") });
        root.innerHTML = finish("mistakes", { kind: "all" }, res); wireResult("mistakes", { kind: "all" });
      });
      return;
    }
    const g = GAMES.find((x) => x.id === sub && !x.locked);
    if (!g) { draw(); return; }
    const sc = parseScope(qs);
    P.lastScope = scopeQs(sc); save();
    if (g.id === "daily" && P.daily[today()]) { draw(); toast(a("dailyDone", P.daily[today()].score)); return; }
    const go = async () => {
      const G = await import("./arena-games.js");
      const stage = document.createElement("div"); stage.className = `ar ar-play w-${g.id}`; root.replaceChildren(stage);
      scrollTo(0, 0);
      const res = await G.play(g.id, stage, sc, B);
      if (!res) { draw(); return; }
      if (g.id === "daily") { P.daily[today()] = { score: res.score, ok: res.correct }; save(); }
      root.innerHTML = finish(g.id, sc, res); wireResult(g.id, sc);
    };
    if (/(?:^|&)go=1/.test(qs || "")) { go(); return; }
    const G0 = await import("./arena-games.js");
    root.innerHTML = intro(g.id, sc, G0.widenedFor?.(g.id, sc, B));
    root.querySelector("#arStart").addEventListener("click", go);
    root.querySelector("#arScope").addEventListener("click", () => scopeSheet(sc, (n) => { location.hash = `#/arena/${g.id}?${scopeQs(n)}`; }));
  }, 0);
  onLeave(() => { root = null; document.querySelectorAll("dialog.ar-sheet").forEach((d) => d.remove()); });
  return `<div id="arenaRoot" class="ar-root"><div class="ar"><p class="muted">${esc(a("loading"))}</p></div></div>`;
}
function wireResult(g, sc) {
  wireCommon();
  root.querySelector("#arScope")?.addEventListener("click", () => scopeSheet(sc, (n) => { location.hash = `#/arena/${g === "mistakes" ? "" : g}?${scopeQs(n)}`; }));
}
