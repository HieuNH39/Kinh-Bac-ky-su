// Minh họa SVG tự vẽ cho Đấu trường (màu tranh Đông Hồ). Không dùng hình ảnh có bản quyền.
const svg = (vb, body, cls = "", par = "") => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" class="${cls}"${par ? ` preserveAspectRatio="${par}"` : ""} aria-hidden="true" focusable="false">${body}</svg>`;
const roof = (x, y, w, c = "#b93a26") => `<path d="M${x} ${y}h${w}l${w * 0.18} ${w * 0.16}c${w * 0.06} 0 ${w * 0.1}-${w * 0.04} ${w * 0.12}-${w * 0.12}c0 ${w * 0.14}-${w * 0.06} ${w * 0.22}-${w * 0.16} ${w * 0.22}H${x - w * 0.04}c-${w * 0.1} 0-${w * 0.16}-${w * 0.08}-${w * 0.16}-${w * 0.22}c${w * 0.02} ${w * 0.08} ${w * 0.06} ${w * 0.12} ${w * 0.12} ${w * 0.12}z" fill="${c}"/>`;
const lantern = (x, y, s = 1, c = "#b93a26") => `<g transform="translate(${x} ${y}) scale(${s})"><line x1="0" y1="-16" x2="0" y2="-9" stroke="#9a6f2a" stroke-width="1.5"/><rect x="-6" y="-10" width="12" height="3" rx="1" fill="#e8aa2e"/><ellipse cx="0" cy="0" rx="10" ry="9" fill="${c}"/><path d="M-10 0h20M0 -9v18" stroke="rgba(255,255,255,.25)" stroke-width="1"/><rect x="-6" y="7" width="12" height="3" rx="1" fill="#e8aa2e"/><path d="M0 10v7" stroke="#e8aa2e" stroke-width="2"/></g>`;

export const ART = {
  banner: () => svg("0 0 600 220", `
    <defs><linearGradient id="arSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16283f"/><stop offset="1" stop-color="#2b4d79"/></linearGradient></defs>
    <rect width="600" height="220" fill="url(#arSky)"/>
    ${[...Array(28)].map((_, i) => `<circle cx="${(i * 97) % 600}" cy="${(i * 53) % 120 + 8}" r="${i % 3 ? 1 : 1.6}" fill="#f6eedf" opacity=".6"/>`).join("")}
    <circle cx="455" cy="92" r="62" fill="#e8aa2e"/>${[22, 38, 52].map((r) => `<circle cx="455" cy="92" r="${r}" fill="none" stroke="#b97e17" stroke-width="2" opacity=".35"/>`).join("")}
    <path d="M0 190q90-26 180-8t180-6 240 10V220H0z" fill="#1f3a5c"/>
    ${roof(380, 150, 150)}<rect x="392" y="173" width="126" height="22" fill="#7e1e16"/>${[400, 425, 450, 475, 500].map((x) => `<rect x="${x}" y="176" width="8" height="19" fill="#f6eedf" opacity=".85"/>`).join("")}
    <path d="M330 205q30-10 60 0t60 0 60 0 60 0" fill="none" stroke="#f6eedf" stroke-width="3" opacity=".6"/>
    ${lantern(70, 52, 1.4)}${lantern(130, 36, 1.1, "#d4962a")}${lantern(190, 60, 1.25)}`, "ar-svg-banner", "xMaxYMid slice"),
  wheelMini: () => svg("0 0 24 24", `<circle cx="12" cy="12" r="10" fill="#e8aa2e"/><path d="M12 12V2a10 10 0 0 1 8.7 5zM12 12l8.7 5A10 10 0 0 1 12 22zM12 12v10a10 10 0 0 1-8.7-5zM12 12 3.3 7A10 10 0 0 1 12 2z" fill="#b93a26"/><circle cx="12" cy="12" r="2.5" fill="#f6eedf"/>`, "ar-ic"),
  daily: () => svg("0 0 200 120", `<rect width="200" height="120" fill="#f3d27a"/>
    <circle cx="150" cy="30" r="40" fill="#e8aa2e"/>${[16, 28].map((r) => `<circle cx="150" cy="30" r="${r}" fill="none" stroke="#b97e17" stroke-width="2" opacity=".4"/>`).join("")}
    <rect x="38" y="28" width="74" height="78" rx="8" fill="#fbf7ef" stroke="#7a4b2a" stroke-width="3"/><rect x="38" y="28" width="74" height="20" rx="8" fill="#b93a26"/>
    <rect x="50" y="20" width="6" height="16" rx="3" fill="#7a4b2a"/><rect x="94" y="20" width="6" height="16" rx="3" fill="#7a4b2a"/>
    <text x="75" y="91" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="38" fill="#2d4c7a">10</text>`),
  catch: () => svg("0 0 200 120", `<rect width="200" height="120" fill="#1f2f4a"/>${lantern(48, 30, 1.2)}${lantern(102, 52, 1.4, "#d4962a")}${lantern(156, 24, 1.1, "#2e6e52")}
    <path d="M70 98h64l-8 18H78z" fill="#c79a5a" stroke="#7a4b2a" stroke-width="2"/><path d="M74 104h56M78 110h48" stroke="#7a4b2a" stroke-width="1.5"/>
    <path d="M66 98q36-14 72 0" fill="none" stroke="#7a4b2a" stroke-width="3"/>`),
  millionaire: () => svg("0 0 200 120", `<rect width="200" height="120" fill="#13243b"/>
    <path d="M100 0 40 120h120z" fill="#2b4d79" opacity=".55"/><path d="M100 0 70 120h60z" fill="#e8aa2e" opacity=".15"/>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="138" y="${18 + i * 18}" width="${44 - i * 4}" height="11" rx="5" fill="${i === 0 ? "#e8aa2e" : i === 2 ? "#f6eedf" : "#2d4c7a"}" opacity="${i === 0 ? 1 : 0.9}"/>`).join("")}
    <circle cx="74" cy="70" r="30" fill="#e8aa2e" stroke="#9a6f2a" stroke-width="4"/><rect x="64" y="60" width="20" height="20" fill="#13243b" stroke="#9a6f2a" stroke-width="3"/>
    <circle cx="74" cy="70" r="22" fill="none" stroke="#9a6f2a" stroke-width="1.5" opacity=".7"/>`),
  crossword: () => svg("0 0 200 120", `<rect width="200" height="120" fill="#10302f"/>
    ${[[1, 5], [0, 6], [2, 4], [1, 6]].map(([s, n], r) => [...Array(n)].map((_, k) => `<rect x="${40 + (s + k) * 18}" y="${18 + r * 22}" width="15" height="17" rx="3" fill="${s + k === 3 ? "#e8aa2e" : "#1f6f6a"}" stroke="#4fd1c5" stroke-width="${s + k === 3 ? 0 : 1}" opacity="${s + k === 3 ? 1 : 0.85}"/>`).join("")).join("")}
    <rect x="92" y="12" width="21" height="96" rx="5" fill="none" stroke="#f3d27a" stroke-width="2.5"/>`),
  conquest: () => svg("0 0 200 120", `<rect width="200" height="120" fill="#efe1bd"/>
    <path d="M0 96q50-20 100-4t100-20" fill="none" stroke="#8fbf9f" stroke-width="10" opacity=".6"/>
    <path d="M22 100C50 70 70 98 96 70s50-30 80-50" fill="none" stroke="#7a4b2a" stroke-width="3" stroke-dasharray="5 6"/>
    ${[[22, 100], [96, 70], [150, 36]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9" fill="${i < 2 ? "#2e6e52" : "#b93a26"}" stroke="#fbf7ef" stroke-width="3"/>`).join("")}
    <path d="M176 20v-16l14 6-14 6" fill="#b93a26" stroke="#7a4b2a" stroke-width="1.5"/><line x1="176" y1="4" x2="176" y2="30" stroke="#7a4b2a" stroke-width="2"/>
    <path d="M40 30l6-12 6 12zM56 30l8-16 8 16z" fill="#8a6a2e" opacity=".55"/>`),
  detective: () => svg("0 0 200 120", `<rect width="200" height="120" fill="#e9dcc3"/>
    <rect x="40" y="22" width="70" height="86" rx="6" fill="#cdb894" stroke="#5a3a22" stroke-width="3"/>${[36, 48, 60, 72, 84].map((y) => `<line x1="52" y1="${y}" x2="98" y2="${y}" stroke="#5a3a22" stroke-width="2" opacity=".5"/>`).join("")}
    <circle cx="128" cy="56" r="28" fill="rgba(255,255,255,.35)" stroke="#5a3a22" stroke-width="6"/><line x1="148" y1="76" x2="176" y2="104" stroke="#5a3a22" stroke-width="9" stroke-linecap="round"/>
    <text x="128" y="66" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="30" fill="#b93a26">?</text>`),
  errors: () => svg("0 0 200 120", `<rect width="200" height="120" fill="#fbf7ef"/>${[24, 42, 60, 78, 96].map((y) => `<line x1="26" y1="${y}" x2="174" y2="${y}" stroke="#2d4c7a" stroke-width="3" opacity=".25" stroke-linecap="round"/>`).join("")}
    <ellipse cx="88" cy="60" rx="26" ry="11" fill="none" stroke="#b93a26" stroke-width="3"/><line x1="122" y1="80" x2="158" y2="76" stroke="#b93a26" stroke-width="3"/>
    <path d="M150 14l22 22-40 40-12 4 4-12z" fill="#b93a26"/><path d="M128 80l4-12 8 8z" fill="#2b1d14"/>`),
  duel: () => svg("0 0 200 120", `<rect width="200" height="120" fill="#dcd3c6"/><circle cx="64" cy="60" r="28" fill="#b93a26" opacity=".8"/><circle cx="136" cy="60" r="28" fill="#2d4c7a" opacity=".8"/>
    <text x="100" y="70" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="26" fill="#1e1b18">VS</text>`),
  room: () => svg("0 0 200 120", `<rect width="200" height="120" fill="#dcd3c6"/><rect x="40" y="16" width="120" height="64" rx="6" fill="#1e1b18"/>
    ${["#b93a26", "#2d4c7a", "#d4962a", "#2e6e52"].map((c, i) => `<rect x="${52 + (i % 2) * 50}" y="${26 + Math.floor(i / 2) * 26}" width="46" height="20" rx="4" fill="${c}"/>`).join("")}
    <rect x="96" y="80" width="8" height="22" fill="#6e655b"/>`),
  ruleIcon: (i) => svg("0 0 24 24", [
    `<path d="M4 4h16v12H9l-5 4z" fill="currentColor"/>`,
    `<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7-6.2-3.6L5.8 21l1.4-7L2 9.3l7-.8z" fill="currentColor"/>`,
    `<path d="M7 3h10v2h4v3a5 5 0 0 1-4.6 5A6 6 0 0 1 13 16.9V19h4v2H7v-2h4v-2.1A6 6 0 0 1 7.6 13 5 5 0 0 1 3 8V5h4z" fill="currentColor"/>`][i % 3]),
  empty: () => svg("0 0 120 80", `<path d="M60 70c-20 0-34-10-34-24 10 6 22 4 34-6 12 10 24 12 34 6 0 14-14 24-34 24z" fill="#cf5a6e"/><path d="M60 40c-8-8-10-18-6-28 10 6 12 18 6 28zM60 40c8-8 10-18 6-28-10 6-12 18-6 28z" fill="#e98597"/>`, "ar-empty-art"),
  // Nghê đá: con vật linh canh giữ đình chùa, vẽ cách điệu (thân đá, bờm cuộn mây). tint: màu tuyến
  nghe: (tint = "#8a8f98") => svg("0 0 200 200", `
    <ellipse cx="100" cy="182" rx="70" ry="10" fill="rgba(0,0,0,.25)"/>
    <rect x="44" y="150" width="112" height="26" rx="6" fill="#6e655b"/><rect x="36" y="168" width="128" height="12" rx="4" fill="#5a524a"/>
    <path d="M60 152c-6-40 4-70 40-74s48 30 42 74z" fill="${tint}"/>
    <path d="M70 96c-14-6-22-22-14-36 6 10 14 12 20 10-8-14-4-30 10-36 0 12 6 18 14 20 0-14 8-24 22-24-4 10 0 18 8 22 10-8 24-6 30 4-12 2-16 10-14 20 10 0 18 8 16 20-10-6-20-4-26 4z" fill="#5b616b"/>
    <circle cx="100" cy="104" r="34" fill="${tint}" stroke="#4a4f57" stroke-width="3"/>
    <path d="M78 96q8-8 16 0M106 96q8-8 16 0" stroke="#2b2f35" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="86" cy="100" r="4" fill="#e8aa2e"/><circle cx="114" cy="100" r="4" fill="#e8aa2e"/>
    <path d="M88 118q12 10 24 0" stroke="#2b2f35" stroke-width="4" fill="#b93a26"/><path d="M92 118l3 6 3-6M104 118l3 6 3-6" fill="#f6eedf"/>
    <path d="M96 108h8l-4 5z" fill="#2b2f35"/>
    <path d="M70 150q6-18 2-30M130 150q-6-18-2-30" stroke="#4a4f57" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M148 120c16-4 26 6 22 18-6-6-14-6-18 0" fill="#5b616b"/>`, "ar-nghe"),
  chest: () => svg("0 0 120 100", `<rect x="14" y="40" width="92" height="50" rx="6" fill="#7a4b2a" stroke="#4a2c16" stroke-width="3"/><path d="M14 46c0-22 18-34 46-34s46 12 46 34z" fill="#9a6f2a" stroke="#4a2c16" stroke-width="3"/>
    <rect x="52" y="40" width="16" height="22" rx="3" fill="#e8aa2e" stroke="#4a2c16" stroke-width="2"/><path d="M14 58h92" stroke="#e8aa2e" stroke-width="4"/>`, "ar-chest"),
};
