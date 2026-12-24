// Khung v3.7: danh mục tính năng dọc bên trái (máy tính màn rộng: luôn hiện; điện thoại, máy tính bảng: ngăn kéo trượt từ trái)
// v3.12: màn rộng từ 1100px có thể ẩn/hiện danh mục bằng nút ☰ (máy nhớ lựa chọn); đầu danh mục đứng yên khi cuộn.
// và bảng chọn ngôn ngữ. Các trang vẫn giữ nguyên thanh dưới và thanh trên như trước.
import { LANGS } from "./i18n.js";
import { settings } from "./core.js";
import { t, icon, esc } from "./ui.js";

// [đường dẫn hoặc hành động, biểu tượng, nhãn, màu ô biểu tượng]
const GROUPS = () => [
  ["sideExplore", [["#/", "home", "navHome", "var(--dh-son)"], ["#/map", "map", "navMap", "var(--dh-la)"], ["#/routes", "route", "routes", "var(--dh-son-dam)"], ["#/sites", "search", "allSites", "var(--dh-cham)"],
    ["#/so-do", "plan", "plansAll", "var(--rom-dam)"], ["#/timeline", "timeline", "timeline", "var(--dh-cham)"], ["#/festivals", "lantern", "festivals", "var(--qh-hong)"]]],
  ["sideTrip", [["#/plan", "clock", "plan", "var(--dh-hoe-dam)"], ["#/food", "food", "food", "var(--dh-la)"], ["#/passport", "passport", "passport", "var(--dh-go)"], ["#/qr", "qr", "qrSheet", "var(--dh-muc)"]]],
  ["sideLearn", [["#/arena", "trophy", "arena", "var(--dh-son)"], ["#/class", "class", "classMode", "var(--dh-cham)"], ["#/teacher", "pen", "teacher", "var(--qh-tim)"]]],
  ["sideApp", [["act:music", "music", "music", "var(--qh-hong)"], ["act:lang", "globe", "langPick", "var(--dh-cham)"], ["#/settings", "settings", "settings", "var(--qh-tim)"], ["#/about", "info", "about", "var(--rom-dam)"]]],
];

const side = document.getElementById("side");
const scrim = document.getElementById("sideScrim");
const menuBtn = document.getElementById("menuBtn");
const wide = matchMedia("(min-width: 1100px)");
const HIDE_KEY = "kb:sideHidden";
const root = document.documentElement;
const readHidden = () => { try { return localStorage.getItem(HIDE_KEY) === "1"; } catch { return false; } };
let hooks = {};

export function drawSide() {
  const h = location.hash || "#/";
  side.innerHTML = `<div class="side-head"><a href="#/" class="side-logo"><img src="img/brand/logo-kbks.svg" alt=""><span>Kinh Bắc Ký Sự</span></a>
      <button class="icon-btn side-close" type="button" data-side="close" aria-label="${esc(wide.matches ? t("sideHide") : t("close"))}" title="${esc(wide.matches ? t("sideHide") : t("close"))}">${icon("close")}</button></div>
    <nav class="side-nav" aria-label="${esc(t("menu"))}">${GROUPS().map(([g, items]) => `<p class="side-g">${esc(t(g))}</p>
      <ul>${items.map(([href, ic, k, c]) => {
        const act = href.startsWith("act:");
        const cur = !act && (href === "#/" ? /^#?\/?$/.test(h) : h === href || h.startsWith(href + "/") || h.startsWith(href + "?"));
        const inner = `<span class="ic" style="--c:${c}">${icon(ic)}</span><span class="lb">${esc(t(k))}</span>${act && k === "langPick" ? `<span class="tag">${esc(LANGS.find((l) => l.id === settings.lang)?.label || "")}</span>` : ""}`;
        return `<li>${act ? `<button type="button" data-side="${href.slice(4)}">${inner}</button>` : `<a href="${href}"${cur ? ' aria-current="page"' : ""}>${inner}</a>`}</li>`;
      }).join("")}</ul>`).join("")}</nav>
    <p class="side-foot">STEMPETITION 2027</p>`;
  syncMenuBtn();
}

const isOpen = () => root.classList.contains("side-open");
// Màn rộng: danh mục gắn cố định bên trái, có thể ẩn đi; ghi nhớ lựa chọn trên máy này.
function syncMenuBtn() {
  const shown = wide.matches ? !root.classList.contains("side-hidden") : isOpen();
  menuBtn.setAttribute("aria-expanded", String(shown));
  const lb = wide.matches ? t(shown ? "sideHide" : "sideShow") : t("menuOpen");
  menuBtn.setAttribute("aria-label", lb); menuBtn.title = lb;
}
export function setSideHidden(hide) {
  root.classList.toggle("side-hidden", hide);
  try { localStorage.setItem(HIDE_KEY, hide ? "1" : "0"); } catch {}
  syncMenuBtn();
}
export function openSide() {
  if (wide.matches) return;
  document.documentElement.classList.add("side-open");
  side.setAttribute("role", "dialog"); side.setAttribute("aria-modal", "true");
  scrim.hidden = false; syncMenuBtn();
  requestAnimationFrame(() => side.querySelector("a,button")?.focus());
}
export function closeSide(returnFocus = true) {
  if (!isOpen()) return;
  document.documentElement.classList.remove("side-open");
  side.removeAttribute("role"); side.removeAttribute("aria-modal");
  scrim.hidden = true; syncMenuBtn();
  if (returnFocus) menuBtn.focus();
}

// ---------- Bảng chọn ngôn ngữ (5 thứ tiếng: bấm nút ngôn ngữ để mở danh sách) ----------
const langBtn = document.getElementById("langBtn");
const langPop = document.getElementById("langPop");
export function openLang(anchor = langBtn) {
  langPop.innerHTML = `<p class="pop-t">${esc(t("langPick"))}</p>${LANGS.map((l) => `<button type="button" role="menuitemradio" aria-checked="${l.id === settings.lang}" data-lang="${l.id}" lang="${l.id}"><b>${esc(l.label)}</b><span>${esc(l.name)}</span>${l.id === settings.lang ? icon("check") : ""}</button>`).join("")}`;
  langPop.setAttribute("role", "menu");
  langPop.hidden = false; langBtn.setAttribute("aria-expanded", "true");
  langPop.classList.toggle("from-side", anchor !== langBtn);
  langPop.querySelector('[aria-checked="true"]')?.focus();
}
export function closeLang() { if (langPop.hidden) return; langPop.hidden = true; langBtn.setAttribute("aria-expanded", "false"); }

export function initShell(h) {
  hooks = h;
  menuBtn.addEventListener("click", () => {
    if (wide.matches) return setSideHidden(!root.classList.contains("side-hidden"));
    isOpen() ? closeSide() : openSide();
  });
  scrim.addEventListener("click", () => closeSide());
  side.addEventListener("click", (e) => {
    const b = e.target.closest("[data-side]");
    if (b) {
      const a = b.dataset.side;
      if (a === "close") { if (wide.matches) { setSideHidden(true); menuBtn.focus(); return; } return closeSide(); }
      closeSide(false);
      if (a === "music") hooks.openMusic?.();
      if (a === "lang") openLang(b);
      return;
    }
    if (e.target.closest("a") && !wide.matches) closeSide(false);
  });
  langBtn.addEventListener("click", (e) => { e.stopPropagation(); langPop.hidden ? openLang() : closeLang(); });
  langPop.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (!b) return;
    closeLang(); hooks.setLang?.(b.dataset.lang); langBtn.focus();
  });
  document.addEventListener("click", (e) => { if (!langPop.hidden && !e.composedPath().includes(langPop)) closeLang(); });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!langPop.hidden) { closeLang(); langBtn.focus(); }
    else if (isOpen()) closeSide();
  });
  wide.addEventListener("change", () => { closeSide(false); root.classList.toggle("side-wide", wide.matches); drawSide(); syncMenuBtn(); });
  root.classList.toggle("side-wide", wide.matches);
  root.classList.toggle("side-hidden", readHidden());
  addEventListener("hashchange", drawSide);
  drawSide(); syncMenuBtn();
}
