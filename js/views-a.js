// Các trang chính: trang chủ, bản đồ, tuyến, di tích, điểm dừng.
import { D, loadSite, audioItem, onLeave, findStop } from "./app.js";
import { settings, progress, Geo, Player, logEvent, markArrived, store, nextFest, PASS } from "./core.js";
import { esc, t, L, icon, gm, gmTerms, distLabel, stampSvg, stampState, gallery, wireGallery, toast, rankLabel, fmtDate, nonSvg, searchScore, inkOn } from "./ui.js";
import { planCard, wireCard } from "./sodo.js";
import { holdForVideo } from "./music.js";

let post = [];
export function afterRender() { const f = post; post = []; f.forEach((fn) => fn()); }
const after = (fn) => post.push(fn);
let geoHook = null;
export function onGeo() { geoHook?.(); }

const coverOf = (s) => s.cover?.thumb || s.cover?.src || "img/brand/kbks-icon.svg";
const routeCover = (r) => coverOf(r.sites.map((id) => D.byId[id]).find((x) => x && x.cover) || D.byId[r.sites[0]] || {});
const routeOf = (s) => D.routes[s.route];
const ordered = () => D.index.routes.flatMap((r) => r.sites.map((id) => D.byId[id]).filter(Boolean)).concat(D.index.sites.filter((s) => s.draft));

function siteItem(s) {
  const r = routeOf(s);
  return `<a class="card site-item" href="#/site/${s.id}">
    <img src="${esc(coverOf(s))}" alt="" loading="lazy">
    <div class="meta">
      <div class="row" style="gap:6px">${r ? `<span class="tag" style="background:${r.color};color:${inkOn(r.color)}">${r.num}</span>` : ""}${s.draft ? '<span class="tag vang">Bản nháp</span>' : ""}<span class="tiny muted">${esc(L(s.era?.label) || "")}</span></div>
      <h3>${esc(L(s.name))}</h3>
      <span class="lead">${esc(L(s.lead))}</span>
      <span class="tiny muted">${t("stops", s.stopCount)}${Geo.position ? ` · ${distLabel(s)}` : ""}</span>
    </div>
    <div class="stamp-mini" style="margin-left:auto">${stampSvg(s, stampState(s.id), 26)}</div>
  </a>`;
}

// ---------- Trang chủ ----------
export function home() {
  const p = Geo.position;
  const sites = ordered();
  const near = p ? [...sites].sort((a, b) => Geo.distance(p, a.gps) - Geo.distance(p, b.gps))[0] : null;
  const upcoming = D.index.sites.filter((s) => s.festival).map((s) => ({ s, d: nextFest(s.festival) }))
    .filter((x) => x.d).sort((a, b) => a.d - b.d)[0];
  // Ảnh trong lòng nón (v3.7): mặc định là logo Kinh Bắc Ký Sự; quản trị đổi ảnh chung qua data/index.json (hero.img),
  // mỗi người có thể đổi ảnh riêng trên máy mình (lưu trong bộ nhớ trình duyệt).
  const ownImg = store.get("heroImg", null);
  const heroImg = ownImg || D.index.hero?.img || "img/brand/non-logo.webp";
  const quick = [
    ["#/routes", "route", "quickRoutes"], ["#/plan", "clock", "quickPlan"], ["#/food", "food", "quickFood"], ["#/festivals", "lantern", "quickFest"],
    ["#/timeline", "timeline", "quickTimeline"], ["#/passport", "passport", "quickPassport"], ["#/class", "class", "quickClass"], ["#/so-do", "plan", "quickPlans"],
  ];
  geoHook = () => { if (location.hash === "" || location.hash === "#/") { document.getElementById("view").innerHTML = home(); afterRender(); } };
  onLeave(() => { geoHook = null; });
  after(() => {
    document.getElementById("gpsBtn")?.addEventListener("click", () => { store.set("gpsWanted", true); Geo.start(); toast(t("gpsOn")); });
    wireHeroImg();
    document.querySelector("[data-home-search]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = new FormData(e.currentTarget).get("q")?.toString().trim();
      location.hash = q ? `#/sites?q=${encodeURIComponent(q)}` : "#/sites";
    });
    drawContinue();
  });
  return `<section class="stage">
    <div class="stage-in">
      <div class="stage-text">
        <p class="loi">${t("heroLyric")}</p>
        <h1 class="ten"><span class="ten-1">Kinh Bắc Ký Sự</span>${tenNet()}<span class="ten-2">${t("heroSub")}</span></h1>
        <p class="moi">${t("heroText")}</p>
        <div class="row">
        ${Geo.watching || settings.sim ? `<span class="tag cham">${icon("gps")} ${t("gpsOn")}${Geo.accuracy ? ` ±${Math.round(Geo.accuracy)} m` : ""}</span>`
          : `<button class="btn primary" id="gpsBtn" type="button">${icon("gps")}${t("startGps")}</button>`}
          <a class="btn kinh" href="#/routes">${t("quickRoutes")}</a>
        </div>
      </div>
      <figure class="non" style="margin-bottom:0">${nonSvg(heroImg)}
        <div class="non-doi"><label class="icon-btn" title="${t("heroChange")}"><input type="file" accept="image/*" id="heroFile" class="sr-only"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3zm3 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg><span class="sr-only">${t("heroChange")}</span></label>
        ${ownImg ? `<button class="icon-btn" type="button" id="heroReset" title="${t("heroReset")}" aria-label="${t("heroReset")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/></svg></button>` : ""}</div>
        <figcaption class="dem" style="text-align:center">${t("heroLabel", D.index.sites.filter((x) => !x.draft).length, D.index.routes.length)}${ownImg ? ` · ${t("heroOwn")}` : D.index.hero?.credit ? ` · ${esc(L(D.index.hero.credit))}` : ""}</figcaption></figure>
    </div>
  </section>
  <div class="wrap">
    <div id="continue"></div>
    ${near ? `<div class="section"><h2>${Geo.distance(p, near.gps) <= (near.radius || 300) ? t("nearHere") : t("nearest")}</h2></div>
      <a class="card near" href="#/site/${near.id}" style="text-decoration:none;color:inherit"><img src="${esc(coverOf(near))}" alt="">
        <div><h3 style="margin:0">${esc(L(near.name))}</h3><span class="small muted">${distLabel(near)}</span></div>
        <span class="btn small primary" style="margin-left:auto">${icon("play")}${t("open")}</span></a>` : ""}
    <nav class="quick" aria-label="${t("more")}">${quick.map(([h, ic, k]) => `<a href="${h}"><span class="ic">${icon(ic)}</span>${t(k)}</a>`).join("")}</nav>
    <a class="arena-promo" href="#/arena"><span class="ap-art" aria-hidden="true"><svg viewBox="0 0 120 80"><circle cx="86" cy="30" r="22" fill="#e8aa2e"/><g fill="#b93a26"><ellipse cx="30" cy="34" rx="12" ry="11"/><ellipse cx="56" cy="22" rx="9" ry="8"/></g><g fill="#e8aa2e"><rect x="24" y="21" width="12" height="3"/><rect x="24" y="44" width="12" height="3"/><rect x="51" y="12" width="10" height="3"/><rect x="51" y="29" width="10" height="3"/></g><path d="M8 70q26-12 52 0t52 0" stroke="#f6eedf" stroke-width="3" fill="none" opacity=".6"/></svg></span>
      <span class="ap-t"><b>${t("arena")}</b><span>${t("arenaText")}</span></span><span class="btn small primary">${icon("play")}${t("play")}</span></a>
    ${upcoming ? `<a class="card fest" href="#/festivals" style="margin-top:14px"><div class="cal"><b>${upcoming.d.getMonth() + 1}/${upcoming.d.getFullYear()}</b><span>${upcoming.d.getDate()}</span></div>
      <div><span class="label">${t("festival")} · ${t("daysLeft", Math.round((upcoming.d - new Date().setHours(0, 0, 0, 0)) / 864e5))}</span><h2 class="fest-t">${esc(L(upcoming.s.festival.name))}</h2>
      <span class="small muted">${esc(L(upcoming.s.festival.span))}</span></div></a>` : ""}
    <div class="section"><h2>${t("routes")}</h2><a href="#/routes">${t("seeAll")}</a></div>
    <div class="hscroll">${D.index.routes.map(routeCard).join("")}</div>
    <div class="section"><h2>${p ? t("nearest") : t("featured")}</h2><a href="#/sites">${t("seeAll")}</a></div>
    <form class="search home-search" role="search" action="#/sites" data-home-search>
      ${icon("search")}<input type="search" name="q" placeholder="${esc(t("searchSites"))}" aria-label="${esc(t("searchLabel"))}" autocomplete="off" enterkeyhint="search">
    </form>
    <div class="site-list">${featured(sites, p).map(siteItem).join("")}</div>
    <a class="btn block more-sites" href="#/sites">${t("seeAllSites", sites.filter((x) => !x.draft).length)}</a>
    <footer class="foot"><img src="img/brand/logo-kbks.svg" alt=""><p>Kinh Bắc Ký Sự · Heritage Lens · v${esc(D.index.about?.app_version || "")}<br>STEMPETITION 2027 · <a href="#/about">${t("about")}</a></p></footer>
  </div>`;
}
// v3.16: trang chủ không còn liệt kê cả 100 di tích. Có định vị: 6 nơi gần nhất; chưa có: mỗi tuyến một di tích tiêu biểu
// (ưu tiên di sản UNESCO, di tích quốc gia đặc biệt). Danh sách đầy đủ, có tìm kiếm và bộ lọc, ở #/sites.
const RANK_W = { unesco: 3, "dac-biet": 2, "quoc-gia": 1 };
function featured(sites, p) {
  const real = sites.filter((x) => !x.draft);
  if (p) return [...real].sort((a, b) => Geo.distance(p, a.gps) - Geo.distance(p, b.gps)).slice(0, 6);
  return D.index.routes.map((r) => r.sites.map((id) => D.byId[id]).filter(Boolean).sort((a, b) => (RANK_W[b.rank] || 0) - (RANK_W[a.rank] || 0))[0]).filter(Boolean);
}
// "Nghe tiếp": điểm dừng ngay sau điểm vừa nghe gần nhất (nếu di tích đó còn điểm chưa nghe)
async function drawContinue() {
  const box = document.getElementById("continue");
  const last = Object.entries(progress.listened).sort((a, b) => b[1] - a[1])[0];
  if (!box || !last) return;
  const siteId = findStop(last[0]);
  if (!siteId) return;
  try {
    const s = await loadSite(siteId);
    const i = s.stops.findIndex((x) => x.id === last[0]);
    const next = s.stops.slice(i + 1).find((x) => !progress.listened[x.id]);
    if (!next || !document.body.contains(box)) return;
    const ph = next.photos?.find((x) => !x.todo)?.thumb || coverOf(D.byId[siteId] || s);
    box.innerHTML = `<a class="card continue" href="#/stop/${esc(next.id)}"><img src="${esc(ph)}" alt="" loading="lazy">
      <span class="continue-t"><span class="label">${t("continueTitle")}</span><b>${esc(L(next.title))}</b><span class="small muted">${esc(t("continueAt", L(s.name)))}</span></span>
      <span class="btn small primary" aria-hidden="true">${icon("play")}</span></a>`;
  } catch { /* chưa có dữ liệu khi mất mạng: không hiện thẻ */ }
}

// ---------- Tất cả di tích: tìm theo tên (không cần gõ dấu), lọc theo tuyến và xếp hạng, sắp xếp ----------
const nameText = (s) => [s.name?.vi, s.name?.en, L(s.name), s.short, s.alt?.vi, L(s.alt)].join(" ");
const extraText = (s) => [L(s.lead), L(s.era?.label), L(routeOf(s)?.name)].join(" ");
const RANKS = [["dac-biet", "rankDB"], ["quoc-gia", "rankQG"], ["tinh", "rankTinh"], ["unesco", "rankUnesco"]];
export function sitesPage(qs = "") {
  const prm = new URLSearchParams(qs || "");
  const st = { q: prm.get("q") || "", r: prm.get("r") || "", k: prm.get("k") || "", o: prm.get("o") || (Geo.position ? "near" : "route") };
  const all = ordered().filter((x) => !x.draft);
  const txt = new Map(all.map((s) => [s.id, [nameText(s), extraText(s)]]));
  const list = () => {
    const sc = new Map();
    let r = all.filter((s) => {
      if ((st.r && s.route !== st.r) || (st.k && s.rank !== st.k)) return false;
      const v = searchScore(st.q, ...txt.get(s.id)); sc.set(s.id, v); return v > 0;
    });
    if (st.q.trim() && st.o === "route") r = [...r].sort((a, b) => sc.get(b.id) - sc.get(a.id));
    if (st.o === "name") r = [...r].sort((a, b) => L(a.name).localeCompare(L(b.name), settings.lang));
    if (st.o === "near" && Geo.position) r = [...r].sort((a, b) => Geo.distance(Geo.position, a.gps) - Geo.distance(Geo.position, b.gps));
    return r;
  };
  const draw = () => {
    const r = list(), box = document.getElementById("siteResults");
    if (!box) return;
    box.innerHTML = r.map(siteItem).join("");
    box.hidden = !r.length;
    document.getElementById("siteEmpty").hidden = !!r.length;
    document.getElementById("siteCount").textContent = t("resultsN", r.length);
    document.querySelectorAll("[data-f-r]").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.fR === st.r)));
    document.querySelectorAll("[data-f-k]").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.fK === st.k)));
    const clear = document.getElementById("qClear"); if (clear) clear.hidden = !st.q;
    const q = new URLSearchParams(Object.entries(st).filter(([k, v]) => v && !(k === "o" && v === (Geo.position ? "near" : "route"))));
    history.replaceState(null, "", `#/sites${q.toString() ? `?${q}` : ""}`);
  };
  after(() => {
    const v = document.getElementById("view"), inp = document.getElementById("siteQ");
    let tm = null;
    inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { st.q = inp.value; draw(); }, 120); });
    v.querySelector(".finder").addEventListener("submit", (e) => { e.preventDefault(); inp.blur(); });
    v.addEventListener("click", (e) => {
      const r = e.target.closest("[data-f-r]"), k = e.target.closest("[data-f-k]");
      if (r) { st.r = r.dataset.fR; draw(); }
      if (k) { st.k = k.dataset.fK; draw(); }
      if (e.target.closest("#qClear")) { st.q = ""; inp.value = ""; draw(); inp.focus(); }
      if (e.target.closest("[data-f-reset]")) { Object.assign(st, { q: "", r: "", k: "" }); inp.value = ""; draw(); }
    });
    document.getElementById("siteSort").addEventListener("change", (e) => { st.o = e.target.value; draw(); });
    draw();
    if (!st.q && matchMedia("(min-width: 900px)").matches) inp.focus({ preventScroll: true });
  });
  const ranks = RANKS.filter(([k]) => all.some((s) => s.rank === k));
  return `<div class="wrap page">
    <header class="page-head"><h1>${t("allSites")}</h1><p class="muted">${t("heroLabel", all.length, D.index.routes.length)}</p></header>
    <form class="finder" role="search">
      <label class="search">${icon("search")}<span class="sr-only">${t("searchLabel")}</span>
        <input type="search" id="siteQ" value="${esc(st.q)}" placeholder="${esc(t("searchSites"))}" autocomplete="off" enterkeyhint="search">
        <button type="button" class="search-clear" id="qClear" aria-label="${esc(t("clearFilters"))}" hidden>${icon("close")}</button></label>
      <div class="chips" role="group" aria-label="${esc(t("routes"))}">
        <button type="button" class="chip" data-f-r="" aria-pressed="${!st.r}">${t("mapAll")}</button>
        ${D.index.routes.map((r) => `<button type="button" class="chip" data-f-r="${r.id}" aria-pressed="${st.r === r.id}"><i class="dot" style="background:${r.color}" aria-hidden="true"></i>${r.num}. ${esc(L(r.name))}</button>`).join("")}
      </div>
      <div class="finder-row">
        <div class="chips" role="group" aria-label="${esc(t("filterRank"))}">
          <button type="button" class="chip" data-f-k="" aria-pressed="${!st.k}">${t("rankAll")}</button>
          ${ranks.map(([k, lab]) => `<button type="button" class="chip" data-f-k="${k}" aria-pressed="${st.k === k}">${t(lab)}</button>`).join("")}
        </div>
        <label class="sort"><span>${t("sortBy")}</span><select id="siteSort" aria-label="${esc(t("sortBy"))}">
          <option value="route"${st.o === "route" ? " selected" : ""}>${t("sortRoute")}</option>
          <option value="name"${st.o === "name" ? " selected" : ""}>${t("sortName")}</option>
          ${Geo.position ? `<option value="near"${st.o === "near" ? " selected" : ""}>${t("sortNear")}</option>` : ""}</select></label>
      </div>
    </form>
    <h2 class="sr-only">${t("mapList")}</h2><p class="result-count" id="siteCount" role="status" aria-live="polite"></p>
    <div class="site-list" id="siteResults"></div>
    <div class="empty-state" id="siteEmpty" hidden>${icon("search")}<p>${t("noResults")}</p><button class="btn" type="button" data-f-reset>${t("clearFilters")}</button></div>
  </div>`;
}

// ---------- Video giới thiệu có sẵn trên YouTube (v3.7) ----------
// Không tải gì từ YouTube cho tới khi người dùng bấm xem: ô video là một tấm bìa vẽ sẵn; bấm thì mới nhúng
// trình phát youtube-nocookie.com. Luôn có nút mở thẳng trên YouTube và đường dẫn tìm thêm video.
function ytSection(s) {
  const vids = s.youtube || [];
  const q = encodeURIComponent(`${s.name?.vi || ""} ${/bắc giang|hiệp hòa|yên thế|lạng giang|việt yên|yên dũng|lục nam|sơn động/i.test(JSON.stringify(s.address || "")) ? "Bắc Giang" : "Bắc Ninh"}`);
  return `<div class="section"><h2>${t("ytTitle")}</h2></div>
    ${vids.length ? `<div class="yt-list">${vids.map((v) => `<figure class="yt">
      <div class="yt-frame" data-yt="${esc(v.id)}"><button class="yt-cover" type="button" data-yt-play="${esc(v.id)}" data-yt-title="${esc(v.title)}">
        <span class="yt-btn">${icon("play")}</span><span class="yt-t">${esc(v.title)}</span><span class="sr-only">${t("ytPlay")}</span></button></div>
      <figcaption><span class="tiny muted">${t("ytChannel")}: ${esc(v.channel)}</span>
        <a class="small yt-open" href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">${icon("youtube")}${t("ytOpen")}</a></figcaption></figure>`).join("")}</div>` : ""}
    <p class="small muted yt-note">${vids.length ? `${t("ytNote")} ` : ""}<a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">${icon("youtube")}${t("ytMore")}</a></p>`;
}
function wireYt(root) {
  root.querySelectorAll("[data-yt-play]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.ytPlay, f = b.parentElement;
    holdForVideo(); Player.audio.pause?.();
    f.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1" title="${esc(b.dataset.ytTitle)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    logEvent("youtube", { video: id });
  }));
}
// Nét hoa văn dưới tên ứng dụng: hai đường cong như nét bút lông chụm về một bông sen nhỏ, vẽ dần khi mở trang
function tenNet() {
  return `<svg class="ten-net" viewBox="0 0 600 40" aria-hidden="true" focusable="false">
    <path class="n1" d="M14 24C92 31 176 11 250 19c14 2 24 0 34-6"/><path class="n1" d="M586 24C508 31 424 11 350 19c-14 2-24 0-34-6"/>
    <path class="sen" d="M300 4c7 6 10 12 10 17s-4 10-10 13c-6-3-10-8-10-13s3-11 10-17z"/><circle class="cham" cx="276" cy="24" r="3"/><circle class="cham" cx="324" cy="24" r="3"/></svg>`;
}
// Đổi ảnh trong lòng nón: cắt vuông giữa ảnh, thu về 600 px, lưu trên máy này
function wireHeroImg() {
  const f = document.getElementById("heroFile");
  f?.addEventListener("change", async () => {
    const file = f.files?.[0];
    if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const side = Math.min(bmp.width, bmp.height), c = document.createElement("canvas");
      c.width = c.height = Math.min(600, side);
      c.getContext("2d").drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, c.width, c.height);
      store.set("heroImg", c.toDataURL("image/jpeg", 0.86));
      toast(t("heroChanged")); document.getElementById("view").innerHTML = home(); afterRender();
    } catch { toast(t("heroFail")); }
  });
  document.getElementById("heroReset")?.addEventListener("click", () => { store.del("heroImg"); document.getElementById("view").innerHTML = home(); afterRender(); });
}
// Tóm tắt tuyến: 3 di tích đầu, phần còn lại xem trong trang tuyến (tuyến dài tới hơn 20 di tích)
const routeSum = (r, sep = " · ") => r.sites.slice(0, 3).map((id) => esc(L(D.byId[id]?.short || D.byId[id]?.name) || id)).join(sep) + (r.sites.length > 3 ? " …" : "");
function routeCard(r) {
  const first = D.byId[r.sites[0]];
  return `<a class="card route-card" href="#/route/${r.id}">
    <div class="top"><img src="${esc(routeCover(r))}" alt="" loading="lazy"><span class="no" style="background:${r.color};color:${inkOn(r.color)}">${r.num}</span></div>
    <div class="card-body"><h3 style="margin:0 0 4px">${esc(L(r.name))}</h3>
    <p class="small muted route-sum"><span class="tag">${t("sites", r.sites.length)}</span> ${routeSum(r)}</p></div></a>`;
}

// ---------- Bản đồ (OpenStreetMap, dùng được khi đã lưu; kèm nút mở Google Maps) ----------
// v3.16: ô tìm di tích ngay trên bản đồ; nhìn xa (cả vùng Kinh Bắc) thì mỗi di tích là một chấm màu tuyến cho đỡ chồng chéo,
// phóng gần mới hiện số thứ tự; bảng nhỏ có ảnh; nút "Danh sách" sang trang tìm kiếm.
export function map(routeFilter) {
  let filter = routeFilter || "";
  after(() => {
    const L_ = window.L;
    const el = document.getElementById("map");
    const m = L_.map(el, { zoomControl: false, attributionControl: true, zoomSnap: 0.5 }).setView([21.15, 106.1], 9);
    L_.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap" }).addTo(m);
    L_.control.zoom({ position: "bottomleft" }).addTo(m);
    const layer = L_.layerGroup().addTo(m);
    const markers = {};
    let me = null;
    const zoomClass = () => el.classList.toggle("zoom-far", m.getZoom() < 11);
    m.on("zoomend", zoomClass);
    const popup = (s, r) => {
      const name = L(s.name), done = progress.stamped[s.id];
      return `<div class="pop-site">${s.cover?.thumb ? `<img src="${esc(s.cover.thumb)}" alt="" loading="lazy">` : ""}
        <div><span class="pop-route" style="--rc:${r.color};color:${inkOn(r.color)}">${t("navRoutes")} ${r.num}</span><h3>${esc(name)}</h3>
        <div class="small muted">${esc(L(s.era?.label) || "")}${Geo.position ? ` · ${distLabel(s)}` : ""}${done ? ` · ${icon("check")} ${t("visited")}` : ""}</div></div></div>
        <div class="popup-actions">
          <a class="main" href="#/site/${s.id}">${t("mapView")}</a>
          <a href="${gm.dir(s.gps)}" target="_blank" rel="noopener">${t("gmDir")}</a>
          <a href="${gm.near(L(gmTerms.food), s.gps)}" target="_blank" rel="noopener">${t("gmFood")}</a>
          <a href="${gm.near(L(gmTerms.hotel), s.gps, 14)}" target="_blank" rel="noopener">${t("gmHotel")}</a>
        </div>`;
    };
    const draw = (fit = true) => {
      layer.clearLayers();
      const shown = [];
      for (const r of D.index.routes) {
        if (filter && r.id !== filter) continue;
        const pts = r.sites.map((id) => D.byId[id]).filter(Boolean);
        L_.polyline(pts.map((s) => [s.gps.lat, s.gps.lng]), { color: r.color, weight: 3, opacity: 0.6, dashArray: "6 6" }).addTo(layer);
        pts.forEach((s) => {
          const i = r.sites.indexOf(s.id);
          shown.push([s.gps.lat, s.gps.lng]);
          const done = progress.stamped[s.id];
          const ic = L_.divIcon({ className: "pin-wrap", html: `<div class="pin${done ? " done" : ""}" style="--rc:${r.color}${done ? "" : `;color:${inkOn(r.color)}`}">${r.num}.${i + 1}</div>`, iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -12] });
          markers[s.id] = L_.marker([s.gps.lat, s.gps.lng], { icon: ic, title: L(s.name), alt: L(s.name), riseOnHover: true }).addTo(layer).bindPopup(popup(s, r), { maxWidth: 300, minWidth: 240 });
        });
      }
      if (fit && shown.length) { m.invalidateSize(); m.fitBounds(shown, { padding: [28, 28], maxZoom: 14 }); }
      zoomClass();
    };
    requestAnimationFrame(() => draw());
    const showMe = () => {
      if (!Geo.position) return;
      const ll = [Geo.position.lat, Geo.position.lng];
      if (!me) me = L_.marker(ll, { icon: L_.divIcon({ className: "", html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), zIndexOffset: 1000, keyboard: false }).addTo(m);
      else me.setLatLng(ll);
    };
    showMe();
    geoHook = showMe;
    const tools = document.querySelector(".map-tools");
    tools.addEventListener("click", (e) => {
      const c = e.target.closest("[data-route]");
      if (c) {
        filter = c.dataset.route;
        tools.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
        document.getElementById("mapListBtn").href = filter ? `#/sites?r=${filter}` : "#/sites";
        draw();
      }
      const g = e.target.closest("[data-goto]");
      if (g) goTo(g.dataset.goto);
    });
    // Tìm nhanh: gõ tên (không cần dấu), chọn trong danh sách gợi ý để bay tới di tích và mở bảng thông tin
    const inp = document.getElementById("mapQ"), sug = document.getElementById("mapSug");
    const goTo = (id) => {
      const s = D.byId[id];
      if (!s) return;
      if (filter && s.route !== filter) { filter = ""; tools.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.route === ""))); draw(false); }
      sug.hidden = true; inp.value = L(s.name); inp.setAttribute("aria-expanded", "false");
      m.setView([s.gps.lat, s.gps.lng], 15);
      setTimeout(() => markers[id]?.openPopup(), 300);
    };
    inp.addEventListener("input", () => {
      const w = inp.value.trim();
      const hits = w ? D.index.sites.filter((s) => !s.draft).map((s) => [s, searchScore(w, nameText(s))]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x[0]) : [];
      sug.innerHTML = hits.map((s) => `<li><button type="button" data-goto="${s.id}" role="option"><i class="dot" style="background:${D.routes[s.route]?.color || "var(--color-primary)"}"></i><span>${esc(L(s.name))}</span></button></li>`).join("")
        || (w ? `<li class="none">${t("noResults")}</li>` : "");
      sug.hidden = !w;
      inp.setAttribute("aria-expanded", String(!sug.hidden));
    });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); sug.querySelector("[data-goto]")?.click(); } if (e.key === "Escape") { sug.hidden = true; inp.setAttribute("aria-expanded", "false"); } });
    document.getElementById("meBtn").addEventListener("click", () => {
      store.set("gpsWanted", true); Geo.start();
      if (Geo.position) m.setView([Geo.position.lat, Geo.position.lng], 14); else toast(t("gpsOn"));
    });
    onLeave(() => { geoHook = null; m.remove(); });
  });
  return `<div class="map-page"><h1 class="sr-only">${t("navMap")}</h1><div id="map" role="application" aria-label="${t("navMap")}"></div>
    <div class="map-tools">
      <div class="map-search">
        <label class="search glass">${icon("search")}<span class="sr-only">${t("mapSearch")}</span>
          <input type="search" id="mapQ" placeholder="${esc(t("mapSearch"))}" autocomplete="off" role="combobox" aria-controls="mapSug" aria-expanded="false" enterkeyhint="search"></label>
        <a class="btn kinh map-list" id="mapListBtn" aria-label="${esc(t("mapList"))}" href="${filter ? `#/sites?r=${filter}` : "#/sites"}">${icon("list")}<span>${t("mapList")}</span></a>
        <ul class="map-sug" id="mapSug" role="listbox" hidden></ul>
      </div>
      <div class="chips">
        <button class="chip" type="button" data-route="" aria-pressed="${!filter}">${t("mapAll")}</button>
        ${D.index.routes.map((r) => `<button class="chip" type="button" data-route="${r.id}" aria-pressed="${filter === r.id}"><i class="dot" style="background:${r.color}" aria-hidden="true"></i>${r.num}. ${esc(L(r.name))}</button>`).join("")}
      </div></div>
    <div class="map-fab"><button class="icon-btn" id="meBtn" type="button" aria-label="${t("mapMe")}" title="${t("mapMe")}">${icon("gps")}</button></div></div>`;
}

// ---------- Tuyến ----------
export function routesPage() {
  return `<div class="wrap page"><header class="page-head"><h1>${t("routes")}</h1><h2 class="sr-only">${t("mapList")}</h2></header>
    <div class="route-grid">${D.index.routes.map((r) => `<a class="card route-card" href="#/route/${r.id}">
      <div class="top" style="height:150px"><img src="${esc(routeCover(r))}" alt="" loading="lazy"><span class="no" style="background:${r.color};color:${inkOn(r.color)}">${r.num}</span></div>
      <div class="card-body"><h3 style="margin:0 0 4px">${esc(L(r.name))}</h3><p class="small" style="margin:0 0 6px">${esc(L(r.theme))}</p>
      <span class="small muted route-sum"><span class="tag">${t("sites", r.sites.length)}</span> ${routeSum(r, " → ")}</span></div></a>`).join("")}</div></div>`;
}
export function routePage(id) {
  const r = D.routes[id];
  if (!r) throw new Error("route");
  const sites = r.sites.map((x) => D.byId[x]).filter(Boolean);
  const done = sites.filter((s) => progress.stamped[s.id]).length;
  return `<div class="wrap"><a class="crumb" href="#/routes">${t("routes")}</a>
    <div class="card framed"><div class="card-body">
      <div class="row"><span class="tag" style="background:${r.color};color:${inkOn(r.color)}">${t("navRoutes")} ${r.num}</span><span class="tag">${t("sites", sites.length)}</span><span class="tag cham">${t("stampsCount", done, sites.length)}</span></div>
      <h1 style="margin:10px 0 6px">${esc(L(r.name))}</h1><p>${esc(L(r.theme))}</p>
      <p class="small muted" style="margin:0"><b>${t("lessonLink")}:</b> ${esc(L(r.lesson))}</p></div></div>
    <div class="actions"><a class="btn primary route-go" href="#/plan/${r.id}">${icon("clock")}${t("plan")}</a></div>
    <div class="toolbar">
      <a class="btn" href="#/class/${r.id}">${icon("class")}${t("classMode")}</a>
      <a class="btn" href="#/map?route=${r.id}">${icon("map")}${t("navMap")}</a>
      <a class="btn" href="${gm.route(sites.map((s) => s.gps))}" target="_blank" rel="noopener">${icon("dir")}${t("openRouteGm")}</a>
      <a class="btn" href="#/route/${r.id}" data-jump="routeFood">${icon("food")}${t("routeFood")}</a>
    </div>
    <ol class="stack" style="list-style:none;padding:0;margin:0">${sites.map((s, i) => `<li>
      ${i ? `<div class="tiny muted" style="padding:2px 0 8px 44px">↓ ${Geo.fmt(Geo.distance(sites[i - 1].gps, s.gps) * 1.3)}</div>` : ""}
      ${siteItem(s)}</li>`).join("")}</ol>
    ${routeFood(sites)}</div>`;
}
// v3.4: gợi ý ăn gì, mua gì làm quà theo tuyến – gom đặc sản của các di tích trong tuyến, giữ thứ tự xuất hiện
function routeFood(sites) {
  const near = {};
  sites.forEach((s) => (s.specialties || []).forEach((f) => { if (D.food[f]) (near[f] ||= []).push(s); }));
  const ids = Object.keys(near);
  if (!ids.length) return "";
  after(() => {
    document.querySelector("[data-jump=routeFood]")?.addEventListener("click", (e) => { e.preventDefault(); document.getElementById("routeFood")?.scrollIntoView({ behavior: "smooth" }); });
  });
  const card = (id) => foodCard(D.food[id]).replace(/<\/div><\/div>$/, `<div class="tiny muted" style="margin-top:8px">${t("nearSites")}: ${near[id].map((s) => `<a href="#/site/${s.id}/travel">${esc(L(s.name))}</a>`).join(", ")}</div></div></div>`);
  const eat = ids.filter((id) => D.food[id].kind === "mon"), gift = ids.filter((id) => D.food[id].kind !== "mon");
  return `<section id="routeFood" style="scroll-margin-top:80px">
    <div class="section"><h2>${t("routeFood")}</h2></div>
    <p class="muted small" style="margin-top:-4px">${t("routeFoodText")}</p>
    ${eat.length ? `<h3 style="margin-top:16px">${t("eatHere")}</h3><div class="food">${eat.map(card).join("")}</div>` : ""}
    ${gift.length ? `<h3 style="margin-top:18px">${t("buyGift")}</h3><div class="food">${gift.map(card).join("")}</div>` : ""}
    <p class="small" style="margin-top:14px"><a href="#/food">${t("food")}</a></p>
  </section>`;
}

// ---------- Di tích ----------
const KIND = { goc: { vi: "Tư liệu gốc", en: "Primary sources", ko: "1차 자료" }, "chinh-thuc": { vi: "Văn bản chính thức", en: "Official documents", ko: "공식 문서" },
  "nghien-cuu": { vi: "Nghiên cứu", en: "Research", ko: "연구" }, "bao-chi": { vi: "Báo chí, giới thiệu", en: "Press and guides", ko: "언론" } };

export async function sitePage(id, tab = "tour") {
  const s = await loadSite(id);
  const sum = D.byId[id] || s;
  const r = routeOf(sum);
  logEvent("open_site", { site: id });
  const intro = s.stops[0];
  const introItem = audioItem(s, intro);
  const fest = s.travel?.festival;
  const festDate = nextFest(fest);
  const q = progress.quiz[id];
  const allItems = s.stops.map((st) => audioItem(s, st)).filter(Boolean);
  after(() => {
    wireGallery(document.getElementById("view"), s.gallery || []);
    document.getElementById("introBtn")?.addEventListener("click", () => introItem && Player.toggle(introItem));
    document.getElementById("allBtn")?.addEventListener("click", () => allItems.length && Player.playQueue(allItems, 0, "site-all"));
    document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => { history.replaceState(null, "", `#/site/${id}/${b.dataset.tab}`); showTab(b.dataset.tab); }));
    document.getElementById("dlBtn")?.addEventListener("click", (e) => cacheSite(s, e.currentTarget));
    const card = document.querySelector(".sodo-card");
    if (card) onLeave(wireCard(card, s));
    showTab(tab === "plan" ? "tour" : tab);
    // Mở thẳng mục Du lịch / Tư liệu (từ trang Ẩm thực, Lễ hội): cuộn tới tab, không để người dùng thấy lại ảnh bìa
    if (tab === "travel" || tab === "docs") requestAnimationFrame(() => document.querySelector(".tabs")?.scrollIntoView({ block: "start" }));
    markCached(s);
    wireYt(document.getElementById("view"));
  });
  const nearby = D.index.sites.filter((x) => x.id !== id).map((x) => ({ x, d: Geo.distance(s.gps, x.gps) })).sort((a, b) => a.d - b.d).slice(0, 3);
  const byKind = {};
  (s.sources || []).forEach((src) => { (byKind[src.kind] ||= []).push(src); });
  return `<div class="wrap">
    <div class="cover">${s.cover ? `<img src="${esc(s.cover.mid || s.cover.src)}" alt="${esc(L(s.name))}" fetchpriority="high">` : `<div class="nocover"></div>`}
      <span class="count">${stampSvg(sum, stampState(id), 44)}</span>
      <div class="inner">${r ? `<span class="label" style="color:var(--vang-500)">${t("navRoutes")} ${r.num} · ${esc(L(r.name))}</span>` : ""}
        <h1>${esc(L(s.name))}</h1><div class="alt">${esc(L(s.alt) || "")}</div>
        <div class="row" style="margin-top:8px">${s.rank ? `<span class="tag son">${rankLabel(s.rank)}</span>` : ""}<span class="tag">${esc(L(s.era?.label) || "")}</span>${Geo.position ? `<span class="tag">${distLabel(s)}</span>` : ""}</div></div></div>
    <p class="lead-text">${esc(L(s.lead))}</p>
    <ul class="meta-strip" aria-label="${esc(t("facts"))}">
      <li>${icon("pin")}${t("stops", s.stops.length)}</li>
      ${sum.duration ? `<li>${icon("clock")}${esc(L(sum.duration))}</li>` : ""}
      ${s.quiz?.length ? `<li>${icon("quiz")}${t("quizN", s.quiz.length)}</li>` : ""}
      ${s.gallery?.length ? `<li>${icon("book")}${s.gallery.length} ${t("photos")}</li>` : ""}
    </ul>
    <div class="actions">
      ${introItem ? `<button class="btn primary" id="introBtn" data-play="${intro.id}" data-label="${t("listenIntro")}" type="button">${icon(Player.isPlaying(intro.id) ? "pause" : "play")}<span>${t("listenIntro")}</span></button>` : ""}
      ${allItems.length > 1 ? `<button class="btn" id="allBtn" type="button">${icon("skipNext")}${t("listenAll")}</button>` : ""}
    </div>
    ${planCard(s)}
    <div class="toolbar">
      <a class="btn" href="${gm.dir(s.gps)}" target="_blank" rel="noopener">${icon("dir")}${t("directions")}</a>
      ${s.quiz?.length ? `<a class="btn" href="#/quiz/${id}">${icon("quiz")}${t("quizN", s.quiz.length)}${q ? ` · ${q.score}/${q.total}` : ""}</a>` : ""}
      <button class="btn" id="dlBtn" type="button">${icon("download")}<span>${t("download")}</span></button>
      <button class="btn" type="button" data-share="#/site/${id}" data-share-title="${esc(L(s.name))}">${icon("share")}${t("share")}</button>
    </div>
    <div class="tabs" role="tablist" aria-label="${esc(L(s.name))}">
      ${[["tour", "tabTour"], ["travel", "tabTravel"], ["docs", "tabDocs"]].map(([k, lab]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="panel-${k}" data-tab="${k}">${t(lab)}</button>`).join("")}
    </div>
    <section data-panel="tour" id="panel-tour" role="tabpanel" aria-labelledby="tab-tour">
      <div class="stops">${s.stops.map((st, i) => `<a class="card stop-item${progress.listened[st.id] ? " done" : ""}" href="${st.kind === "intro" ? `#/stop/${st.id}` : `#/stop/${st.id}`}">
        <span class="num">${progress.listened[st.id] ? icon("check") : i}</span>
        ${st.photos?.[0] && !st.photos[0].todo ? `<img src="${esc(st.photos[0].thumb)}" alt="" loading="lazy">` : ""}
        <div><h3>${esc(L(st.title))}</h3><div class="where">${esc(L(st.where) || "")}${st.photos?.some((p) => !p.todo) ? ` · ${st.photos.filter((p) => !p.todo).length} ${t("photos")}` : ""}</div></div></a>`).join("")}</div>
      ${s.video ? `<div class="section"><h2>${t("video")}</h2></div>
        <video controls preload="none" playsinline poster="${esc(s.video.poster || s.cover?.src || "")}"><source src="${esc(s.video.src)}" type="video/mp4">${s.video.vttText ? Object.entries(s.video.vttText).map(([lg, txt]) => `<track kind="subtitles" srclang="${lg}" src="data:text/vtt;charset=utf-8,${encodeURIComponent(txt)}" label="${lg === "vi" ? "Tiếng Việt" : lg.toUpperCase()}" default>`).join("") : ""}</video>` : ""}
      ${ytSection(s)}
      ${s.gallery?.length ? `<div class="section"><h2>${t("photoBy")}</h2></div>${gallery(s.gallery, "site")}` : ""}
      <div class="section"><h2>${t("facts")}</h2></div>
      <div class="card"><div class="card-body"><dl class="facts">${(s.facts || []).map((f) => `<dt>${esc(L(f.k))}</dt><dd>${esc(L(f.v))}</dd>`).join("")}</dl></div></div>
    </section>
    <section data-panel="travel" id="panel-travel" role="tabpanel" aria-labelledby="tab-travel" hidden>
      ${fest ? `<div class="card fest"><div class="cal"><b>${festDate ? `${festDate.getMonth() + 1}/${festDate.getFullYear()}` : ""}</b><span>${festDate ? festDate.getDate() : ""}</span></div>
        <div><span class="label">${t("festival")}${festDate ? ` · ${t("daysLeft", Math.round((festDate - new Date().setHours(0, 0, 0, 0)) / 864e5))}` : ""}</span><h3 style="margin:2px 0">${esc(L(fest.name))}</h3>
        <div class="small">${esc(L(fest.span))}${festDate ? ` · ${fmtDate(festDate)}` : ""}</div><div class="small muted">${esc(L(fest.note) || "")}</div></div></div>` : ""}
      <div class="card" style="margin-top:10px"><div class="card-body"><dl class="facts">
        ${s.travel?.duration ? `<dt>${t("duration")}</dt><dd>${esc(L(s.travel.duration))}</dd>` : ""}
        ${s.travel?.best_time ? `<dt>${t("bestTime")}</dt><dd>${esc(L(s.travel.best_time))}</dd>` : ""}
        <dt>${t("where")}</dt><dd>${esc(L(s.address) || "")}</dd></dl></div></div>
      <div class="section"><h2>${t("gmTitle")}</h2></div>
      <div class="gm-grid">
        <a class="card" href="${gm.dir(s.gps)}" target="_blank" rel="noopener">${icon("dir")}${t("gmDir")}</a>
        <a class="card" href="${gm.place(s.travel?.maps?.place || L(s.name))}" target="_blank" rel="noopener">${icon("pin")}${t("gmPlace")}</a>
        <a class="card" href="${gm.near(L(gmTerms.food), s.gps)}" target="_blank" rel="noopener">${icon("food")}${t("gmFood")}</a>
        <a class="card" href="${gm.near(L(gmTerms.cafe), s.gps)}" target="_blank" rel="noopener">${icon("cafe")}${t("gmCafe")}</a>
        <a class="card" href="${gm.near(L(gmTerms.hotel), s.gps, 13)}" target="_blank" rel="noopener">${icon("bed")}${t("gmHotel")}</a>
        <a class="card" href="${gm.near(L(gmTerms.stay), s.gps, 13)}" target="_blank" rel="noopener">${icon("bed")}${t("gmStay")}</a>
      </div>
      ${s.travel?.specialties?.length ? `<div class="section"><h2>${t("specialties")}</h2><a href="#/food">${t("seeAll")}</a></div>
        <div class="food">${s.travel.specialties.map((fid) => foodCard(D.food[fid])).join("")}</div>` : ""}
      ${s.travel?.experiences?.length ? `<div class="section"><h2>${t("experiences")}</h2></div><ul class="exp">${s.travel.experiences.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul>` : ""}
      ${s.travel?.tips ? `<div class="note cham">${icon("info")} ${esc(L(s.travel.tips))}</div>` : ""}
      <div class="section"><h2>${t("nearbySites")}</h2></div>
      <div class="site-list">${nearby.map(({ x }) => siteItem(x)).join("")}</div>
    </section>
    <section data-panel="docs" id="panel-docs" role="tabpanel" aria-labelledby="tab-docs" hidden>
      ${Object.keys(KIND).filter((k) => byKind[k]).map((k) => `<h3 style="margin-top:16px">${esc(L(KIND[k]))}</h3><ol class="sources">${byKind[k].map((src) => `<li id="src-${esc(src.id)}"><a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.title)}</a>${src.publisher ? ` <span class="muted">– ${esc(src.publisher)}</span>` : ""}</li>`).join("")}</ol>`).join("")}
      <div class="note" style="margin-top:14px">${t("howMade")}: <a href="#/about">${t("about")}</a> · <a href="#/qr/${id}">${t("qrSheet")}</a></div>
    </section>
  </div>`;
}
function showTab(tab) {
  document.querySelectorAll(".tabs button").forEach((b) => { const on = b.dataset.tab === tab; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
  document.querySelectorAll("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== tab; });
}
// Phím mũi tên trái/phải chuyển tab (chuẩn tablist)
document.addEventListener("keydown", (e) => {
  const b = e.target.closest?.(".tabs [role=tab]");
  if (!b || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
  const all = [...b.parentElement.querySelectorAll("[role=tab]")], i = all.indexOf(b);
  const j = e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + all.length) % all.length;
  e.preventDefault(); all[j].click(); all[j].focus();
});
export function foodCard(f) {
  if (!f) return "";
  const kind = { mon: t("kindMon"), qua: t("kindQua"), "thu-cong": t("kindCraft") }[f.kind] || "";
  return `<div class="card"><div class="card-body"><span class="label">${esc(kind)}</span><h3>${esc(L(f.name))}</h3>
    <div class="small muted" style="margin-bottom:6px">${icon("pin", "")} ${esc(L(f.where))}</div><p class="small" style="margin:0 0 8px">${esc(L(f.desc))}</p>
    <a class="btn small" href="${gm.place(f.q)}" target="_blank" rel="noopener">${icon("food")}${t("findFood")}</a></div></div>`;
}

// ---------- Tải về để dùng khi không có mạng ----------
function siteUrls(s) {
  const urls = new Set([`data/sites/${s.id}.json`]);
  const addP = (p) => { if (p && !p.todo) { urls.add(p.src); if (p.thumb) urls.add(p.thumb); } };
  if (s.cover) addP(s.cover);
  (s.gallery || []).forEach(addP);
  s.stops.forEach((st) => { (st.photos || []).forEach(addP); const a = st.audio?.[settings.lang] || st.audio?.vi; if (a) urls.add(a); });
  return [...urls];
}
async function cacheSite(s, btn) {
  if (!("caches" in window)) return;
  const urls = siteUrls(s);
  const cache = await caches.open(`hl-site-${s.id}`);
  let n = 0, failed = 0;
  const lab = btn.querySelector("span");
  for (const u of urls) {
    try { if (!(await cache.match(u))) await cache.add(u); } catch { failed++; }
    n++; lab.textContent = t("downloading", Math.round((n / urls.length) * 100));
  }
  // Thiếu tệp thì không báo "đã sẵn sàng": lần bấm sau chỉ tải phần còn thiếu
  if (failed) { lab.textContent = t("download"); toast(t("dlPartial")); return; }
  store.set(`cached-${s.id}`, { t: Date.now(), lang: settings.lang });
  logEvent("download", { site: s.id });
  markCached(s);
  toast(t("offlineReady"));
}
function markCached(s) {
  const c = store.get(`cached-${s.id}`, null);
  const btn = document.getElementById("dlBtn");
  if (c && btn) { btn.classList.add("is-on"); btn.querySelector("span").textContent = t("downloaded"); }
}

// ---------- Điểm dừng ----------
export async function stopPage(stopId, fromQr) {
  const siteId = findStop(stopId);
  if (!siteId) throw new Error("stop");
  const s = await loadSite(siteId);
  const i = s.stops.findIndex((x) => x.id === stopId);
  if (i < 0) throw new Error("stop");
  const st = s.stops[i];
  const prev = s.stops[i - 1], next = s.stops[i + 1];
  const item = audioItem(s, st);
  if (fromQr) { const stamped = markArrived(siteId, "qr", null); if (stamped) setTimeout(() => toast(t("stampEarned")), 400); }
  logEvent("open_stop", { stop: stopId, site: siteId, source: fromQr ? "qr" : "tap" });
  const text = st.text[settings.lang] || (!["vi", "en"].includes(settings.lang) ? st.text.en : null) || st.text.vi;
  const srcMap = Object.fromEntries((s.sources || []).map((x) => [x.id, x]));
  const allDone = () => s.stops.every((x) => progress.listened[x.id]);
  after(() => {
    wireGallery(document.getElementById("view"), st.photos);
    document.getElementById("playBtn")?.addEventListener("click", () => item && Player.toggle(item));
    document.getElementById("qrBtn")?.addEventListener("click", () => showQr(st, s));
    const tn = document.querySelector(".thennow input");
    tn?.addEventListener("input", () => {
      const v = tn.value;
      tn.parentElement.querySelector(".old").style.clipPath = `inset(0 ${100 - v}% 0 0)`;
      tn.parentElement.querySelector(".bar").style.left = `${v}%`;
    });
    const off = Player.onEnded((done) => {
      if (done?.id === st.id && allDone() && s.quiz?.length && !progress.quiz[siteId]) {
        import("./app.js").then(({ showBanner }) => showBanner(t("quizBanner", L(s.name)), [{ label: t("play"), fn: () => { location.hash = `#/quiz/${siteId}`; } }, { label: t("later") }]));
      }
    });
    const card = document.querySelector(".sodo-card"), offCard = card ? wireCard(card, s) : null;
    onLeave(() => { off(); offCard?.(); });
    if (fromQr && item && !Player.isPlaying(st.id)) Player.play(item, "qr");
  });
  return `<div class="wrap">
    <a class="crumb" href="#/site/${siteId}">${esc(L(s.name))}</a>
    <span class="label">${t("stopOf", i, s.stops.length - 1)}</span>
    <h1 style="margin-top:6px">${esc(L(st.title))}</h1>
    ${st.where ? `<div class="small muted">${icon("pin", "")} ${esc(L(st.where))}</div>` : ""}
    <div class="card listen-box">
      ${item ? `<div class="listen-main"><button class="play-big${Player.isPlaying(st.id) ? " is-on" : ""}" id="playBtn" data-play="${st.id}" type="button" aria-label="${t("listen")}">${icon(Player.isPlaying(st.id) ? "pause" : "play")}</button>
        <div style="flex:1"><b>${esc(L(st.title))}</b><div class="progress" style="margin-top:8px"><i data-prog="${st.id}"></i></div>
        <div class="tiny muted" style="margin-top:6px">${t("speed")}: ${String(settings.speed).replace(".", ",")}× · ${st.voice === "nam" ? "♂" : "♀"} ${esc(D.index.voice?.[st.voice] || "")}</div></div>
        <button class="icon-btn" type="button" data-share="#/stop/${st.id}" data-share-title="${esc(L(st.title))} – ${esc(L(s.name))}" aria-label="${t("share")}">${icon("share")}</button></div>`
        : `<p class="small muted" style="margin:0">${t("noAudio")}</p>`}
    </div>
    ${gallery(st.photos, st.id)}
    ${planCard(s, { focus: st.id })}
    ${!["vi", "en"].includes(settings.lang) && !st.text[settings.lang] ? `<p class="note" style="margin-top:12px">${t("koNote")}</p>` : ""}
    ${st.thenNow ? `<div class="section"><h2>${t("thenNow")}</h2></div><div class="thennow"><img src="${esc(st.thenNow.now.src)}" alt="${t("now")}"><img class="old" src="${esc(st.thenNow.then.src)}" alt="${t("then")}"><span class="bar"></span>
      <span class="lbl" style="left:10px">${t("then")} · ${esc(st.thenNow.then.year || "")}</span><span class="lbl" style="right:10px">${t("now")}</span><input type="range" min="0" max="100" value="50" aria-label="${t("thenNow")}"></div>
      <p class="tiny muted">${esc(st.thenNow.then.credit || "")}</p>` : ""}
    <div class="section"><h2>${t("transcript")}</h2></div>
    <div class="script">${text.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
    ${st.sources?.length ? `<details class="card" style="margin-top:12px"><summary class="card-body" style="cursor:pointer;font-weight:600">${t("sources")} (${st.sources.length})</summary>
      <ol class="sources" style="margin:0 16px 14px">${st.sources.map((id) => srcMap[id]).filter(Boolean).map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a> <span class="muted">– ${esc(x.publisher || "")}</span></li>`).join("")}</ol></details>` : ""}
    <div class="row" style="margin-top:12px"><button class="btn small" id="qrBtn" type="button">${icon("qr")}${t("showQr")}</button>
      ${s.quiz?.length ? `<a class="btn small" href="#/quiz/${siteId}">${icon("quiz")}${t("quiz")}</a>` : ""}</div>
    <nav class="pager">
      ${prev ? `<a class="card" href="#/stop/${prev.id}"><small>← ${t("prev")}</small>${esc(L(prev.title))}</a>` : "<span></span>"}
      ${next ? `<a class="card next" href="#/stop/${next.id}"><small>${t("next")} →</small>${esc(L(next.title))}</a>` : s.quiz?.length ? `<a class="card next" href="#/quiz/${siteId}"><small>${t("quiz")} →</small>${t("quizN", s.quiz.length)}</a>` : "<span></span>"}
    </nav>
  </div>`;
}
export function stopUrl(stopId) { return `${location.origin}${location.pathname}#/stop/${stopId}?qr`; }
export function qrSvg(text, cell = 4) {
  const q = window.qrcode(0, "M");
  q.addData(text); q.make();
  return q.createSvgTag({ cellSize: cell, margin: 2, scalable: true });
}
function showQr(st, s) {
  const box = document.createElement("div");
  box.className = "lightbox";
  box.innerHTML = `<div class="card" style="padding:20px;text-align:center;max-width:320px;background:#fff;color:#26211c">
    <b>${esc(L(s.name))}</b><div class="small">${esc(st.id)} · ${esc(L(st.title))}</div>
    <div class="qr-box" style="width:220px;margin:12px auto">${qrSvg(stopUrl(st.id))}</div><div class="tiny" style="word-break:break-all">${esc(stopUrl(st.id))}</div></div>
    <button class="icon-btn" type="button" aria-label="Đóng">${icon("close")}</button>`;
  box.addEventListener("click", () => box.remove());
  document.body.append(box);
}
export { PASS };
