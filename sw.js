/* Service worker: lưu khung ứng dụng để mở được khi không có mạng.
   - Khung (HTML, CSS, JS, phông chữ, logo, danh mục di tích): lưu sẵn khi cài.
   - Dữ liệu di tích, ảnh, giọng đọc: lưu khi người dùng bấm "Tải về máy" (bộ nhớ hl-site-<mã>) hoặc khi đã mở.
   - Ô bản đồ OpenStreetMap: lưu những ô đã xem, tối đa 400 ô. */
const VERSION = "kb-shell-v3-17";
const SHELL = ["./", "index.html", "css/tokens.css", "css/app.css", "css/arena.css", "js/app.js", "js/core.js", "js/i18n.js", "js/ui.js", "js/views-a.js", "js/views-b.js", "js/sodo.js", "js/shell.js", "js/music.js", "js/i18n-zh.js", "js/i18n-th.js", "js/arena.js", "js/arena-games.js", "js/arena-art.js", "js/arena-i18n.js",
  "vendor/leaflet/leaflet.js", "vendor/leaflet/leaflet.css", "vendor/qrcode.js", "manifest.webmanifest", "data/index.json",
  "img/brand/logo-kbks.svg", "img/brand/kbks-icon.svg", "img/brand/goc-khung.svg", "img/brand/song-nuoc.svg", "img/brand/may-cuon.svg",
  "fonts/cormorant-garamond-vietnamese-700-normal.woff2", "fonts/cormorant-garamond-latin-700-normal.woff2", "fonts/cormorant-garamond-latin-ext-700-normal.woff2", "fonts/cormorant-garamond-vietnamese-600-normal.woff2", "fonts/cormorant-garamond-latin-600-normal.woff2", "fonts/cormorant-garamond-latin-ext-600-normal.woff2", "fonts/cormorant-garamond-vietnamese-600-italic.woff2", "fonts/cormorant-garamond-latin-600-italic.woff2", "fonts/cormorant-garamond-latin-ext-600-italic.woff2",
  "fonts/be-vietnam-pro-400.woff2", "fonts/be-vietnam-pro-500.woff2", "fonts/be-vietnam-pro-600.woff2", "fonts/be-vietnam-pro-700.woff2",
  "favicon.ico", "icons/kbks-16.png", "icons/kbks-32.png", "icons/kbks-180.png", "icons/kbks-192.png", "icons/kbks-512.png", "img/brand/non-logo.webp", "fonts/great-vibes-kbks.woff2", "fonts/dancing-script-vietnamese-600-normal.woff2", "fonts/dancing-script-latin-600-normal.woff2", "img/brand/dh-vien.svg", "img/brand/giay-diep.svg", "img/brand/nen-dinh.svg", "img/brand/nen-may.svg", "fonts/lobster-vietnamese-400-normal.woff2", "fonts/lobster-latin-400-normal.woff2"];
// Khi cài bản mới: tải thẳng từ máy chủ (cache: "reload"), không lấy bản trình duyệt còn giữ tạm, để không lưu nhầm tệp cũ.
// Nếu một tệp tải lỗi (mạng chập chờn, bộ nhớ đầy), vẫn cài xong bản mới với các tệp còn lại: không để trình duyệt kẹt ở bản cũ.
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    try { await c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" }))); }
    catch { await Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {}))); }
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("kb-shell-") && k !== VERSION).map((k) => caches.delete(k)));
    // Bản cũ từng lưu JS/CSS/HTML vào kb-runtime: bỏ hết để không bao giờ chạy mã cũ.
    const rt = await caches.open("kb-runtime");
    // Biểu tượng, logo đã thay ảnh mới nhưng giữ tên cũ: bỏ bản cũ để lấy lại.
    for (const req of await rt.keys()) { const p = new URL(req.url).pathname; if (/\.(js|css|html|webmanifest|ico)$|\/$|\/img\/brand\/|\/icons\//.test(p)) await rt.delete(req); }
    await self.clients.claim();
  })());
});
async function rangeFrom(req, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range);
  const hit = m && (m[1] || m[2]) ? await caches.match(req.url, { ignoreSearch: true }) : null;
  if (!hit || hit.status !== 200) return fetch(req);
  const buf = await hit.arrayBuffer(), size = buf.byteLength;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  return new Response(buf.slice(start, end + 1), { status: 206, headers: {
    "Content-Type": hit.headers.get("Content-Type") || "audio/mpeg", "Content-Length": String(end - start + 1),
    "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes" } });
}
async function trimTiles(cache) { const keys = await cache.keys(); if (keys.length > 400) for (const k of keys.slice(0, keys.length - 400)) await cache.delete(k); }
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.hostname.endsWith("tile.openstreetmap.org")) {
    e.respondWith(caches.open("kb-tiles").then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      try { const r = await fetch(e.request); if (r.ok || r.type === "opaque") { c.put(e.request, r.clone()); trimTiles(c); } return r; } catch { return new Response("", { status: 504 }); }
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // Âm thanh, video: trình duyệt luôn xin từng đoạn (Range). Di tích đã "Tải về máy" thì cắt đoạn từ bản đã lưu (206)
  // để nghe được khi mất mạng; chưa tải thì chuyển thẳng ra mạng như thường.
  const range = e.request.headers.get("range");
  if (range) { e.respondWith(rangeFrom(e.request, range)); return; }
  // Mã nguồn (HTML, JS, CSS) và dữ liệu JSON: lấy mạng trước để luôn có bản mới nhất; mất mạng mới dùng bản đã lưu.
  const isCode = e.request.mode === "navigate" || /\.(js|css|html|json|webmanifest)$|\/$/.test(url.pathname);
  e.respondWith((async () => {
    if (isCode) {
      try {
        const r = await fetch(e.request, { cache: "no-cache" });
        if (r.ok) { const c = await caches.open(VERSION); c.put(e.request, r.clone()); }
        return r;
      } catch {
        const shell = await caches.open(VERSION);
        const hit = (await shell.match(e.request, { ignoreSearch: true })) || (await caches.match(e.request, { ignoreSearch: true }));
        return hit || (e.request.mode === "navigate" ? shell.match("index.html") : new Response("", { status: 504 }));
      }
    }
    // Ảnh, phông chữ: dùng bản đã lưu cho nhanh (ưu tiên bản của phiên bản hiện tại), đồng thời hỏi lại máy chủ
    // ở chế độ nền; nếu ảnh đã được thay thì lần mở sau sẽ thấy ảnh mới. Âm thanh tải về nằm trong hl-site-<mã>.
    const shell = await caches.open(VERSION);
    const hit = (await shell.match(e.request, { ignoreSearch: true })) || (await caches.match(e.request, { ignoreSearch: true }));
    const saveable = /\.(webp|jpg|png|svg|woff2|ico)$/.test(url.pathname);
    const refresh = fetch(e.request).then(async (r) => {
      if (r.ok && saveable) { const c = await caches.open("kb-runtime"); await c.put(e.request, r.clone()); }
      return r;
    });
    if (hit) {
      if (saveable && !/\.woff2$/.test(url.pathname)) { try { e.waitUntil(refresh.catch(() => {})); } catch { refresh.catch(() => {}); } }
      return hit;
    }
    try { return await refresh; } catch { return new Response("", { status: 504 }); }
  })());
});
