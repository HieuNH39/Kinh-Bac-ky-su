// Nhạc quan họ (v3.7). Quản trị viên tải tệp mp3 vào thư mục music/ và ghi bài vào music/playlist.json.
// - Bài "autoplay" (Khách đến chơi nhà) tự phát khi mở ứng dụng. Trình duyệt điện thoại chặn phát âm thanh trước khi người dùng
//   chạm vào trang, nên nếu bị chặn thì nhạc bắt đầu ở lần chạm hoặc bấm phím đầu tiên.
// - Người dùng tạm dừng thì ứng dụng nhớ và lần sau không tự phát nữa; bấm phát lại thì tự phát trở lại.
// - Nhạc tự nhỏ lại khi đang nghe thuyết minh, tạm dừng khi xem video, rồi trở lại như cũ.
import { settings, saveSettings, Player } from "./core.js";
import { t, icon, esc } from "./ui.js";

const btn = document.getElementById("musicBtn");
const pop = document.getElementById("musicPop");
const audio = new Audio();
audio.preload = "none";
let list = [], first = null, i = 0, loaded = false, waitingGesture = false, videoHold = false;
const missing = new Set();
const isOn = () => settings.musicOn !== false;
const vol = () => settings.musicVol ?? 0.55;

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    const r = await fetch("music/playlist.json", { cache: "no-cache" });
    const j = await r.json();
    list = (j.songs || []).filter((s) => s.file);
    first = j.autoplay || list[0]?.id;
    i = Math.max(0, list.findIndex((s) => s.id === first));
  } catch { list = []; }
}

function applyVolume() {
  const narrating = Player.item && !Player.audio.paused;
  audio.volume = narrating ? Math.min(vol(), 0.1) : vol();
}

async function playAt(k, fromUser = false, tries = 0) {
  if (!list.length || tries >= list.length) { stopAll(); return false; }
  i = (k + list.length) % list.length;
  const s = list[i];
  if (missing.has(s.id)) return playAt(i + 1, fromUser, tries + 1);
  const src = new URL(s.file, location.href).href;
  if (audio.src !== src) audio.src = src;
  applyVolume();
  try {
    await audio.play();
    draw();
    return true;
  } catch (e) {
    if (e?.name === "NotAllowedError") { waitForGesture(); return false; }
    missing.add(s.id);
    return playAt(i + 1, fromUser, tries + 1);
  }
}
// Không còn bài nào phát được (chưa tải tệp lên): dừng hẳn để nút nhạc không báo "đang phát"
function stopAll() { audio.pause(); audio.removeAttribute("src"); audio.load(); draw(); }
audio.addEventListener("error", () => {
  const s = list[i];
  if (!s || !audio.getAttribute("src")) return;
  missing.add(s.id);
  if (isOn()) playAt(i + 1); else draw();
});
audio.addEventListener("ended", () => playAt(i + 1));
["play", "pause", "volumechange"].forEach((ev) => audio.addEventListener(ev, draw));

// Chờ lần chạm đầu tiên rồi phát (trừ khi lần chạm đó là vào chính nút nhạc: để nút tự xử lý)
function waitForGesture() {
  if (waitingGesture) return;
  waitingGesture = true;
  const go = (e) => {
    if (e.composedPath().some((el) => el === btn || el === pop)) return;
    ["pointerdown", "keydown"].forEach((x) => removeEventListener(x, go, true));
    waitingGesture = false;
    if (isOn() && audio.paused && !videoHold) playAt(i, true);
  };
  ["pointerdown", "keydown"].forEach((x) => addEventListener(x, go, true));
}

export async function toggleMusic() {
  await load();
  if (audio.paused) { settings.musicOn = true; saveSettings(); videoHold = false; await playAt(i, true); }
  else { settings.musicOn = false; saveSettings(); audio.pause(); }
  draw();
}

function draw() {
  const playing = !audio.paused;
  btn.classList.toggle("is-playing", playing);
  btn.setAttribute("aria-label", `${t("music")}${playing && list[i] ? `: ${list[i].title}` : ""}`);
  if (pop.hidden) return;
  const s = list[i];
  pop.innerHTML = `<p class="pop-t">${esc(t("music"))}</p>
    ${list.length ? `<div class="mu-now"><span class="mu-disc${playing ? " on" : ""}" aria-hidden="true"></span>
      <div><b>${esc(s?.title || "")}</b><span class="tiny muted">${esc([s?.kind, s?.performer ? `${t("musicPerformer")}: ${s.performer}` : ""].filter(Boolean).join(" · "))}</span></div></div>
    <div class="mu-ctl">
      <button type="button" data-mu="prev" aria-label="${esc(t("musicPrev"))}">${icon("skipPrev")}</button>
      <button type="button" data-mu="toggle" class="main" aria-label="${esc(t(playing ? "musicPause" : "musicPlay"))}">${icon(playing ? "pause" : "play")}</button>
      <button type="button" data-mu="next" aria-label="${esc(t("musicNext"))}">${icon("skipNext")}</button>
      <input type="range" min="0" max="100" value="${Math.round(vol() * 100)}" aria-label="${esc(t("musicVol"))}">
    </div>
    ${s && missing.has(s.id) ? `<p class="small mu-warn">${esc(t("musicMissing", s.title))}</p>` : ""}
    <p class="pop-sub">${esc(t("musicList"))}</p>
    <ol class="mu-list">${list.map((x, k) => `<li><button type="button" data-mu-i="${k}" aria-current="${k === i}"${missing.has(x.id) ? ' class="miss"' : ""}><span>${esc(x.title)}</span>${k === i && playing ? icon("volume") : ""}</button></li>`).join("")}</ol>`
    : `<p class="small muted">${esc(t("musicEmpty"))}</p>`}
    <label class="mu-auto"><input type="checkbox" id="muAuto"${isOn() ? " checked" : ""}> ${esc(t("musicAuto"))}</label>
    <p class="tiny muted" style="margin:6px 0 0">${esc(t("musicDuck"))}</p>`;
}

export async function openMusic() {
  await load();
  pop.hidden = false; btn.setAttribute("aria-expanded", "true");
  draw();
  pop.querySelector("[data-mu=toggle], #muAuto")?.focus();
  // Kiểm tra trước những tệp chưa được tải lên (chỉ hỏi phần đầu tệp, không tải cả bài)
  list.forEach((s) => { if (!missing.has(s.id)) fetch(s.file, { method: "HEAD" }).then((r) => { if (!r.ok) { missing.add(s.id); draw(); } }).catch(() => {}); });
}
export function closeMusic() { if (pop.hidden) return; pop.hidden = true; btn.setAttribute("aria-expanded", "false"); }

export async function initMusic() {
  btn.addEventListener("click", (e) => { e.stopPropagation(); pop.hidden ? openMusic() : closeMusic(); });
  pop.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-mu],[data-mu-i]");
    if (!b) return;
    if (b.dataset.mu === "toggle") return toggleMusic();
    if (b.dataset.mu === "prev") { settings.musicOn = true; saveSettings(); return playAt(i - 1, true); }
    if (b.dataset.mu === "next") { settings.musicOn = true; saveSettings(); return playAt(i + 1, true); }
    if (b.dataset.muI) { settings.musicOn = true; saveSettings(); missing.delete(list[+b.dataset.muI]?.id); playAt(+b.dataset.muI, true); }
  });
  pop.addEventListener("input", (e) => { if (e.target.type === "range") { settings.musicVol = e.target.value / 100; saveSettings(); applyVolume(); } });
  pop.addEventListener("change", (e) => { if (e.target.id === "muAuto") { settings.musicOn = e.target.checked; saveSettings(); if (!e.target.checked) audio.pause(); } });
  document.addEventListener("click", (e) => { if (!pop.hidden && !e.composedPath().some((el) => el === pop || el === btn)) closeMusic(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { closeMusic(); btn.focus(); } });
  // Nhỏ lại khi nghe thuyết minh; tạm dừng khi một video trong ứng dụng phát
  Player.on(applyVolume);
  document.addEventListener("play", (e) => { if (e.target.tagName === "VIDEO" && !audio.paused) { videoHold = true; audio.pause(); } }, true);
  document.addEventListener("ended", (e) => { if (e.target.tagName === "VIDEO" && videoHold) { videoHold = false; if (isOn()) playAt(i); } }, true);
  if (!isOn()) { draw(); return; }
  await load();
  if (!list.length) return;
  playAt(i); // máy tính thường cho phép ngay; điện thoại sẽ chờ lần chạm đầu
}

/** Gọi trước khi mở video YouTube: tạm dừng nhạc (không đổi lựa chọn tự phát của người dùng). */
export function holdForVideo() { if (!audio.paused) { videoHold = true; audio.pause(); } }
