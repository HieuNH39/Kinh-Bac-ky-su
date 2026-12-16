"""Logo Kinh Bắc Ký Sự (bản 2, 12/2026): trăng vàng mang vân nón quai thao, mái đình hai tầng đỏ son
với đầu đao cong và bờ nóc lưỡng long chầu nguyệt, sóng sông Cầu; nền xanh chàm.
Chữ được dựng thành đường nét (HarfBuzz + fontTools) để không phụ thuộc phông trên máy.

Cách dùng: python3 make_logo_v2.py <thư_mục_phông> <thư_mục_ra>
Phông (SIL OFL): GreatVibes-Regular.ttf, BeVietnamPro-Medium.ttf (github.com/google/fonts).
"""
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

FONT_DIR, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
W = 1024
CHAM, CHAM2 = "#1F3A5C", "#2B4D79"
VANG, VANG2 = "#E8AA2E", "#B97E17"
SON, SON2 = "#B8322A", "#7E1E16"
GIAY = "#F6EEDF"


def mirror(d):
    t = d.replace(",", " ").split()
    o, i = [], 0
    while i < len(t):
        if t[i].isalpha():
            o.append(t[i]); i += 1; continue
        o += [str(round(W - float(t[i]), 1)), t[i + 1]]; i += 2
    return " ".join(o)


def both(d, **kw):
    a = " ".join(f'{k.replace("_", "-")}="{v}"' for k, v in kw.items())
    return f'<path d="{d}" {a}/><path d="{mirror(d)}" {a}/>'


LOWER = "M 506 604 L 640 604 C 720 626 812 650 862 642 C 882 638 896 624 904 600 C 886 650 846 688 780 696 L 506 696 Z"
UPPER = "M 506 506 L 592 506 C 632 530 690 560 728 554 C 746 551 758 538 764 518 C 752 556 728 580 692 586 L 506 586 Z"
EDGE_LOW = "M 506 688 L 780 688 C 840 681 876 650 896 612"
EDGE_UP = "M 506 579 L 690 579 C 722 574 744 556 756 532"
CURL_LOW = "M 903 603 C 916 580 911 553 892 549 C 877 546 870 563 881 570"
CURL_UP = "M 763 521 C 774 504 770 485 755 483 C 744 482 739 494 748 499"
RIDGE_CURL = "M 580 494 C 602 492 611 472 601 459 C 593 449 578 455 582 467"


def emblem(tx=0, ty=0, s=1.0, ring=GIAY, wave=GIAY):
    rings = "".join(f'<circle cx="512" cy="430" r="{r}" fill="none" stroke="{VANG2}" stroke-width="3.5" opacity=".32"/>' for r in (96, 146, 196, 240))
    win = "".join(f'<rect x="{x}" y="589" width="24" height="12" rx="2"/>' for x in (376, 424, 472, 528, 576, 624))
    return f'''<g transform="translate({tx} {ty}) scale({s})">
<circle cx="512" cy="430" r="270" fill="{VANG}"/>{rings}
<circle cx="512" cy="430" r="270" fill="none" stroke="{ring}" stroke-width="7"/>
<rect x="352" y="582" width="320" height="26" fill="{GIAY}"/><g fill="{SON2}">{win}</g>
{both(UPPER, fill=SON)}{both(LOWER, fill=SON)}
{both(EDGE_LOW, fill="none", stroke=VANG, stroke_width=5, stroke_linecap="round")}{both(EDGE_UP, fill="none", stroke=VANG, stroke_width=4, stroke_linecap="round")}
<path d="M 444 494 L 580 494" stroke="{SON}" stroke-width="20" stroke-linecap="round"/>
{both(RIDGE_CURL, fill="none", stroke=SON, stroke_width=13, stroke_linecap="round")}
{both(CURL_LOW, fill="none", stroke=SON, stroke_width=15, stroke_linecap="round")}
{both(CURL_UP, fill="none", stroke=SON, stroke_width=11, stroke_linecap="round")}
<circle cx="512" cy="474" r="13" fill="{SON}"/>
<rect x="300" y="696" width="424" height="12" fill="{SON2}"/>
<rect x="322" y="708" width="380" height="16" rx="3" fill="{GIAY}"/>
<rect x="290" y="728" width="444" height="12" rx="4" fill="{wave}" opacity=".62"/>
<g fill="none" stroke="{wave}" stroke-width="13" stroke-linecap="round">
<path d="M 296 806 q 36 -26 72 0 t 72 0 t 72 0 t 72 0 t 72 0 t 72 0"/>
<path d="M 368 852 q 30 -22 60 0 t 60 0 t 60 0 t 60 0 t 60 0" opacity=".5"/>
</g></g>'''


BG = f'<defs><radialGradient id="bg" cx="50%" cy="40%" r="72%"><stop offset="0" stop-color="{CHAM2}"/><stop offset="1" stop-color="{CHAM}"/></radialGradient></defs>'


def svg(vb, body, label="Kinh Bắc Ký Sự"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{label}"><title>{label}</title>{body}</svg>'


def icon(rx=228, inset=0.0):
    """Biểu tượng vuông. inset: thu nhỏ hình để nằm trong vùng an toàn (biểu tượng maskable)."""
    s = 1 - inset
    return svg(f"0 0 {W} {W}", BG + f'<rect width="{W}" height="{W}" rx="{rx}" fill="url(#bg)"/>' + emblem(W * inset / 2, W * inset / 2 + 10 * s, s))


def text_path(font_file, text, size, x, y, anchor="start", tracking=0):
    blob = hb.Blob.from_file_path(str(font_file))
    face = hb.Face(blob); font = hb.Font(face)
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(font, buf, {"kern": True, "liga": True})
    tt = TTFont(font_file); gs = tt.getGlyphSet(); order = tt.getGlyphOrder()
    upm = face.upem; sc = size / upm
    total = sum(p.x_advance for p in buf.glyph_positions) * sc + tracking * (len(buf.glyph_infos) - 1)
    cx = x - (total / 2 if anchor == "middle" else total if anchor == "end" else 0)
    parts = []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        pen = SVGPathPen(gs)
        gs[order[info.codepoint]].draw(TransformPen(pen, (sc, 0, 0, -sc, cx + pos.x_offset * sc, y - pos.y_offset * sc)))
        if pen.getCommands():
            parts.append(pen.getCommands())
        cx += pos.x_advance * sc + tracking
    return " ".join(parts), total


GV = FONT_DIR / "GreatVibes-Regular.ttf"
BVP = FONT_DIR / "BeVietnamPro-Medium.ttf"


def ngang(dark=False):
    """Logo ngang: biểu tượng + chữ."""
    name_c = "#F4D58A" if dark else SON
    tag_c = "#D9CDB8" if dark else CHAM
    d1, w1 = text_path(GV, "Kinh Bắc Ký Sự", 300, 1130, 560)
    d2, w2 = text_path(BVP, "Thuyết minh di sản xứ Kinh Bắc", 92, 1150, 760, tracking=2)
    width = int(1130 + max(w1, w2) + 60)
    body = BG + f'<rect width="{W}" height="{W}" rx="228" fill="url(#bg)"/>' + emblem() + \
        f'<path d="{d1}" fill="{name_c}"/><path d="{d2}" fill="{tag_c}"/>'
    return svg(f"0 0 {width} {W}", body)


def doc(dark=False):
    """Logo dọc: biểu tượng trên, chữ dưới (dùng cho in ấn, poster, slide)."""
    name_c = "#F4D58A" if dark else SON
    tag_c = "#D9CDB8" if dark else CHAM
    _, w1 = text_path(GV, "Kinh Bắc Ký Sự", 250, 0, 0)
    _, w2 = text_path(BVP, "Thuyết minh di sản xứ Kinh Bắc", 84, 0, 0, tracking=2)
    Wd = int(max(W, w1, w2) + 120)
    ox = (Wd - W) / 2
    d1, _ = text_path(GV, "Kinh Bắc Ký Sự", 250, Wd / 2, 1330, anchor="middle")
    d2, _ = text_path(BVP, "Thuyết minh di sản xứ Kinh Bắc", 84, Wd / 2, 1500, anchor="middle", tracking=2)
    body = BG + f'<g transform="translate({ox} 0)"><rect width="{W}" height="{W}" rx="228" fill="url(#bg)"/>{emblem()}</g>' + \
        f'<path d="{d1}" fill="{name_c}"/><path d="{d2}" fill="{tag_c}"/>'
    return svg(f"0 0 {Wd} 1580", body)


def tron():
    """Ảnh vuông nền xanh chàm, hình nằm giữa, để đặt trong lòng nón quai thao (cắt tròn)."""
    s = 0.8
    return svg(f"0 0 {W} {W}", BG + f'<rect width="{W}" height="{W}" fill="url(#bg)"/>' + emblem(W * (1 - s) / 2, W * (1 - s) / 2 - 2, s))


files = {
    "logo-kbks.svg": icon(),
    "icon-app.svg": icon(),
    "icon-maskable.svg": icon(rx=0, inset=0.2),
    "icon-vuong.svg": icon(rx=0, inset=0.08),
    "logo-ngang.svg": ngang(),
    "logo-ngang-nen-toi.svg": ngang(dark=True),
    "logo-doc.svg": doc(),
    "logo-doc-nen-toi.svg": doc(dark=True),
    "non-logo.svg": tron(),
}
for name, content in files.items():
    (OUT / name).write_text(content, encoding="utf-8")
    print(name, len(content))
