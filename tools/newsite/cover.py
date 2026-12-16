"""Vẽ tranh bìa minh họa (phong cách màu tranh Đông Hồ) cho di tích chưa có ảnh tự do bản quyền.

Tranh do ứng dụng tự vẽ bằng hình khối đơn giản, KHÔNG mô tả đúng kiến trúc thật của di tích;
chú thích ảnh luôn ghi rõ là "tranh minh họa".
  python3 cover.py <id> <motif> [phụ...]      motif: chua | den | nha | dong | keo-co | lang
"""
import math, os, random, subprocess, sys
import cairocffi as cairo

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
W, H = 1400, 933
GIAY, SON, SON_DAM, VANG, CHAM, LA, LA_DAM, MUC, KEM, DONG = (
    (0.945, 0.902, 0.812), (0.66, 0.20, 0.16), (0.45, 0.12, 0.09), (0.886, 0.698, 0.247), (0.169, 0.302, 0.475),
    (0.30, 0.49, 0.29), (0.20, 0.34, 0.20), (0.20, 0.13, 0.09), (0.97, 0.93, 0.86), (0.72, 0.53, 0.20))


def rgb(c, a=1.0): return (*c, a)


def paper(cr, rnd):
    cr.set_source_rgb(*GIAY); cr.paint()
    for _ in range(2600):                       # ánh vỏ điệp
        x, y, r = rnd.uniform(0, W), rnd.uniform(0, H), rnd.uniform(0.6, 2.2)
        cr.set_source_rgba(1, 1, 1, rnd.uniform(0.15, 0.55)); cr.arc(x, y, r, 0, 2 * math.pi); cr.fill()
    for _ in range(900):
        x, y, r = rnd.uniform(0, W), rnd.uniform(0, H), rnd.uniform(0.5, 1.4)
        cr.set_source_rgba(0.55, 0.42, 0.25, rnd.uniform(0.05, 0.16)); cr.arc(x, y, r, 0, 2 * math.pi); cr.fill()


def frame(cr):
    cr.set_line_width(10); cr.set_source_rgba(*SON, 0.95); cr.rectangle(26, 26, W - 52, H - 52); cr.stroke()
    cr.set_line_width(2.5); cr.set_source_rgba(*MUC, 0.7); cr.rectangle(44, 44, W - 88, H - 88); cr.stroke()


def sun(cr, x, y, r):
    cr.set_source_rgb(*VANG); cr.arc(x, y, r, 0, 2 * math.pi); cr.fill_preserve()
    cr.set_source_rgba(*SON, 0.8); cr.set_line_width(5); cr.stroke()
    cr.set_source_rgba(*SON, 0.35); cr.set_line_width(2)
    cr.arc(x, y, r * 0.8, 0, 2 * math.pi); cr.stroke()


def cloud(cr, x, y, s, col=CHAM, a=0.55):
    cr.set_source_rgba(*col, a); cr.set_line_width(4 * s)
    for dx, r in ((0, 26), (46, 34), (98, 24)):
        cr.arc(x + dx * s, y, r * s, math.pi, 2 * math.pi); cr.stroke()
    cr.move_to(x - 30 * s, y); cr.line_to(x + 126 * s, y); cr.stroke()
    cr.arc(x + 46 * s, y - 8 * s, 10 * s, 0, 1.6 * math.pi); cr.stroke()


def hills(cr, rnd, base, col=LA, h=110):
    cr.set_source_rgb(*col); cr.move_to(44, H - 44); cr.line_to(44, base)
    x = 44
    while x < W - 44:
        w = rnd.uniform(160, 300); cr.curve_to(x + w * 0.3, base - h * rnd.uniform(0.4, 1), x + w * 0.7, base - h * rnd.uniform(0.4, 1), x + w, base); x += w
    cr.line_to(W - 44, H - 44); cr.close_path(); cr.fill()


def ground(cr, y):
    cr.set_source_rgb(*LA_DAM); cr.rectangle(44, y, W - 88, H - 44 - y); cr.fill()
    cr.set_source_rgba(*VANG, 0.55); cr.set_line_width(3)
    for x in range(60, W - 60, 46):                      # hoa văn sóng nước nhỏ
        cr.arc(x, y + 30, 14, math.pi, 2 * math.pi); cr.stroke()


def roof(cr, cx, y, w, h, col=SON):
    """Mái cong có đầu đao; y là mép dưới (diềm mái)."""
    tip = w * 0.06
    cr.move_to(cx - w / 2 - tip, y - h * 0.55)
    cr.curve_to(cx - w / 2, y - h * 0.1, cx - w / 2 + w * 0.06, y, cx - w / 2 + w * 0.12, y)
    cr.line_to(cx + w / 2 - w * 0.12, y)
    cr.curve_to(cx + w / 2 - w * 0.06, y, cx + w / 2, y - h * 0.1, cx + w / 2 + tip, y - h * 0.55)
    cr.curve_to(cx + w / 2 - w * 0.05, y - h * 0.45, cx + w * 0.38, y - h * 0.85, cx + w * 0.32, y - h)
    cr.line_to(cx - w * 0.32, y - h)
    cr.curve_to(cx - w * 0.38, y - h * 0.85, cx - w / 2 + w * 0.05, y - h * 0.45, cx - w / 2 - tip, y - h * 0.55)
    cr.close_path(); cr.set_source_rgb(*col); cr.fill_preserve(); cr.set_source_rgb(*MUC); cr.set_line_width(4); cr.stroke()
    cr.set_source_rgba(*MUC, 0.5); cr.set_line_width(2)
    for i in range(1, 9):                                  # hàng ngói
        x = cx - w * 0.36 + i * w * 0.08
        cr.move_to(x, y - 4); cr.line_to(x + (x - cx) * 0.08, y - h + 6); cr.stroke()
    cr.set_source_rgb(*MUC); cr.set_line_width(6); cr.move_to(cx - w * 0.33, y - h); cr.line_to(cx + w * 0.33, y - h); cr.stroke()
    for s in (-1, 1):                                      # đầu đao cong vút ở góc mái
        cr.set_line_width(7); ex = cx + s * (w / 2 + tip); ey = y - h * 0.55
        cr.move_to(ex - s * 4, ey + 4); cr.curve_to(ex + s * 7, ey - 6, ex + s * 4, ey - 20, ex - s * 6, ey - 24); cr.stroke()
        cr.set_line_width(6)
    for s in (-1, 1):                                      # đao cong ở hai đầu bờ nóc
        cr.move_to(cx + s * w * 0.33, y - h); cr.curve_to(cx + s * w * 0.35, y - h - 6, cx + s * w * 0.36, y - h - 16, cx + s * w * 0.34, y - h - 22)
        cr.stroke()


def body(cr, cx, y_top, w, h, doors=5):
    cr.set_source_rgb(*KEM); cr.rectangle(cx - w / 2, y_top, w, h); cr.fill_preserve()
    cr.set_source_rgb(*MUC); cr.set_line_width(4); cr.stroke()
    bw = w / doors
    for i in range(doors):
        x = cx - w / 2 + i * bw
        cr.set_source_rgb(*SON_DAM); cr.rectangle(x + bw * 0.18, y_top + h * 0.22, bw * 0.64, h * 0.78); cr.fill()
        cr.set_source_rgba(*VANG, 0.8); cr.set_line_width(2)
        for k in range(1, 4):
            cr.move_to(x + bw * 0.18 + k * bw * 0.16, y_top + h * 0.26); cr.line_to(x + bw * 0.18 + k * bw * 0.16, y_top + h * 0.96); cr.stroke()
        cr.set_source_rgb(*MUC); cr.set_line_width(5); cr.move_to(x, y_top); cr.line_to(x, y_top + h); cr.stroke()
    cr.move_to(cx + w / 2, y_top); cr.line_to(cx + w / 2, y_top + h); cr.stroke()
    cr.set_source_rgb(*CHAM); cr.rectangle(cx - w / 2 - 18, y_top + h, w + 36, 18); cr.fill()


def hall(cr, cx, base, w, tiers=2, doors=5):
    bh = w * 0.2
    body(cr, cx, base - bh, w * 0.86, bh, doors)
    roof(cr, cx, base - bh + 6, w, w * 0.16)
    if tiers == 2:
        body(cr, cx, base - bh - w * 0.16 - w * 0.06, w * 0.5, w * 0.07, 3)
        roof(cr, cx, base - bh - w * 0.16 - w * 0.06 + 4, w * 0.7, w * 0.13)


def tree(cr, x, base, r, col=LA, fruit=None, roots=False):
    cr.set_source_rgb(*MUC); cr.set_line_width(r * 0.18); cr.move_to(x, base); cr.line_to(x, base - r * 1.4); cr.stroke()
    for dx, dy, rr in ((0, -1.9, 1.0), (-0.7, -1.5, 0.75), (0.7, -1.5, 0.75), (-0.35, -2.4, 0.7), (0.4, -2.35, 0.7)):
        cr.set_source_rgb(*col); cr.arc(x + dx * r, base + dy * r, rr * r, 0, 2 * math.pi); cr.fill_preserve()
        cr.set_source_rgba(*LA_DAM, 0.9); cr.set_line_width(3); cr.stroke()
    if fruit:
        rnd = random.Random(int(x))
        for _ in range(14):
            cr.set_source_rgb(*fruit); cr.arc(x + rnd.uniform(-1.2, 1.2) * r, base - rnd.uniform(1.4, 2.6) * r, r * 0.09, 0, 2 * math.pi); cr.fill()
    if roots:
        cr.set_source_rgba(*MUC, 0.7); cr.set_line_width(2)
        for k in range(-3, 4):
            cr.move_to(x + k * r * 0.25, base - r * 1.3); cr.line_to(x + k * r * 0.27, base - r * 0.2); cr.stroke()


def elephant(cr, x, base, s, flip=1):
    """Voi đá quỳ: thân, đầu, tai, vòi cuộn, chân gập."""
    cr.save(); cr.translate(x, base); cr.scale(flip * s, s)
    st = (0.58, 0.60, 0.60)
    def fill_stroke():
        cr.set_source_rgb(*st); cr.fill_preserve(); cr.set_source_rgb(*MUC); cr.set_line_width(3 / s); cr.stroke()
    cr.rectangle(-44, -14, 20, 14); fill_stroke(); cr.rectangle(6, -14, 20, 14); fill_stroke()      # chân gập
    cr.save(); cr.translate(-10, -36); cr.scale(1.0, 0.62); cr.arc(0, 0, 40, 0, 2 * math.pi); cr.restore(); fill_stroke()   # thân
    cr.arc(34, -48, 20, 0, 2 * math.pi); fill_stroke()                                                     # đầu
    cr.save(); cr.translate(26, -46); cr.scale(0.7, 1.0); cr.arc(0, 0, 15, 0, 2 * math.pi); cr.restore(); fill_stroke()   # tai
    cr.set_source_rgb(*st); cr.set_line_width(11); cr.move_to(50, -44); cr.curve_to(62, -30, 60, -12, 50, -6); cr.stroke()   # vòi
    cr.set_source_rgb(*MUC); cr.set_line_width(2.5 / s); cr.move_to(50, -44); cr.curve_to(62, -30, 60, -12, 50, -6); cr.stroke()
    cr.set_source_rgb(*KEM); cr.set_line_width(4); cr.move_to(44, -36); cr.line_to(54, -30); cr.stroke()   # ngà
    cr.set_source_rgb(*MUC); cr.arc(40, -54, 2.6, 0, 2 * math.pi); cr.fill()
    cr.set_source_rgb(*SON); cr.rectangle(-26, -66, 34, 10); cr.fill()                                         # yên
    cr.restore()


def stele(cr, x, base, w, h):
    cr.set_source_rgb(0.62, 0.62, 0.60); cr.rectangle(x - w / 2, base - h, w, h); cr.fill_preserve()
    cr.set_source_rgb(*MUC); cr.set_line_width(3); cr.stroke()
    roof(cr, x, base - h + 4, w * 1.35, h * 0.22, col=(0.50, 0.50, 0.48))
    cr.set_source_rgba(*MUC, 0.55); cr.set_line_width(2)
    for i in range(5):
        xx = x - w / 2 + w * (0.2 + i * 0.15); cr.move_to(xx, base - h * 0.72); cr.line_to(xx, base - h * 0.1); cr.stroke()
    cr.set_source_rgb(0.5, 0.5, 0.48); cr.rectangle(x - w * 0.7, base - 10, w * 1.4, 14); cr.fill()


def figure(cr, x, base, s, col=(0.60, 0.60, 0.58)):
    cr.set_source_rgb(*col)
    cr.move_to(x - 14 * s, base); cr.line_to(x - 11 * s, base - 46 * s); cr.line_to(x + 11 * s, base - 46 * s); cr.line_to(x + 14 * s, base); cr.close_path(); cr.fill_preserve()
    cr.set_source_rgb(*MUC); cr.set_line_width(2); cr.stroke()
    cr.set_source_rgb(*col); cr.arc(x, base - 54 * s, 9 * s, 0, 2 * math.pi); cr.fill_preserve(); cr.set_source_rgb(*MUC); cr.stroke()


def urn(cr, cx, base, s):
    cr.save(); cr.translate(cx, base); cr.scale(s, s)
    cr.set_source_rgb(*DONG)
    for lx in (-70, 0, 70):                               # ba chân
        cr.move_to(lx - 14, -40); cr.line_to(lx - 6, 0); cr.line_to(lx + 6, 0); cr.line_to(lx + 14, -40); cr.close_path(); cr.fill()
    cr.save(); cr.translate(0, -110); cr.scale(1.0, 0.62); cr.arc(0, 0, 118, 0, 2 * math.pi); cr.restore()
    cr.fill_preserve(); cr.set_source_rgb(*MUC); cr.set_line_width(4); cr.stroke()
    cr.set_source_rgba(*VANG, 0.9); cr.set_line_width(3)
    for k in (-1, 0, 1):
        cr.save(); cr.translate(0, -110 + k * 22); cr.scale(1.0, 0.25); cr.arc(0, 0, 112 - abs(k) * 14, 0, math.pi); cr.restore(); cr.stroke()
    for s2 in (-1, 1):                                    # quai
        cr.set_source_rgb(*DONG); cr.set_line_width(14); cr.arc(s2 * 128, -150, 26, 0, 2 * math.pi); cr.stroke()
    cr.set_source_rgb(*DONG); cr.rectangle(-70, -200, 140, 26); cr.fill()      # cổ
    cr.move_to(-90, -200); cr.curve_to(-60, -250, 60, -250, 90, -200); cr.close_path(); cr.fill_preserve()   # nắp
    cr.set_source_rgb(*MUC); cr.set_line_width(4); cr.stroke()
    cr.set_source_rgb(*VANG); cr.arc(0, -246, 16, 0, 2 * math.pi); cr.fill()
    cr.restore()


def drum(cr, x, y, r):
    """Mặt trống đồng: vòng tròn đồng tâm và ngôi sao nhiều cánh ở giữa."""
    cr.save(); cr.translate(x, y); cr.scale(0.62, 1.0)
    cr.set_source_rgb(*DONG); cr.arc(0, 0, r, 0, 2 * math.pi); cr.fill_preserve(); cr.set_source_rgb(*MUC); cr.set_line_width(4); cr.stroke()
    cr.set_source_rgba(*MUC, 0.6); cr.set_line_width(2)
    for k in (0.32, 0.5, 0.68, 0.84): cr.arc(0, 0, r * k, 0, 2 * math.pi); cr.stroke()
    cr.set_source_rgb(*VANG); n = 14
    for i in range(n):
        a = 2 * math.pi * i / n; cr.move_to(0, 0)
        cr.line_to(math.cos(a - 0.09) * r * 0.1, math.sin(a - 0.09) * r * 0.1); cr.line_to(math.cos(a) * r * 0.3, math.sin(a) * r * 0.3)
        cr.line_to(math.cos(a + 0.09) * r * 0.1, math.sin(a + 0.09) * r * 0.1); cr.close_path(); cr.fill()
    cr.restore()


def hammer(cr, x, y, s, ang):
    cr.save(); cr.translate(x, y); cr.rotate(ang); cr.scale(s, s)
    cr.set_source_rgb(0.55, 0.36, 0.18); cr.rectangle(-6, -10, 12, 150); cr.fill()
    cr.set_source_rgb(0.30, 0.30, 0.32); cr.rectangle(-36, -34, 72, 30); cr.fill_preserve(); cr.set_source_rgb(*MUC); cr.set_line_width(3); cr.stroke()
    cr.restore()


def crossbow(cr, x, y, s):
    cr.save(); cr.translate(x, y); cr.scale(s, s); cr.set_source_rgb(*SON_DAM); cr.set_line_width(9)
    cr.arc(0, 40, 70, math.pi * 1.15, math.pi * 1.85); cr.stroke()           # cánh nỏ
    cr.set_line_width(3); cr.move_to(-57, 0); cr.line_to(0, 18); cr.line_to(57, 0); cr.stroke()   # dây
    cr.set_line_width(12); cr.move_to(0, -34); cr.line_to(0, 70); cr.stroke()  # báng
    for dx in (-10, 0, 10):                                                     # ba mũi tên
        cr.set_line_width(3); cr.move_to(dx, 18); cr.line_to(dx * 1.4, -62); cr.stroke()
        cr.move_to(dx * 1.4 - 6, -54); cr.line_to(dx * 1.4, -66); cr.line_to(dx * 1.4 + 6, -54); cr.close_path(); cr.fill()
    cr.restore()


def bamboo_tug(cr, rnd):
    y = 700
    cr.set_line_width(26); cr.set_source_rgb(0.74, 0.66, 0.30); cr.move_to(150, y + 20); cr.line_to(W - 150, y - 20); cr.stroke()
    cr.set_source_rgb(*MUC); cr.set_line_width(3)
    for i in range(1, 22):                                 # đốt tre
        t = i / 22; x = 150 + t * (W - 300); yy = y + 20 - t * 40; cr.move_to(x, yy - 13); cr.line_to(x, yy + 13); cr.stroke()
    for i in range(16):                                    # người kéo hai phe
        t = (i + 0.5) / 16; x = 170 + t * (W - 340); yy = y + 20 - t * 40
        col = CHAM if t < 0.5 else SON
        figure(cr, x + (16 if t < 0.5 else -16), yy + 38, 1.05, col=col)
    for fx, c in ((230, SON), (420, VANG), (980, CHAM), (1170, LA)):           # cờ hội
        cr.set_source_rgb(*MUC); cr.set_line_width(4); cr.move_to(fx, 560); cr.line_to(fx, 330); cr.stroke()
        cr.set_source_rgb(*c); cr.move_to(fx, 335); cr.line_to(fx + 70, 352); cr.line_to(fx, 372); cr.close_path(); cr.fill()
    cr.set_source_rgb(*MUC); cr.set_line_width(6); cr.move_to(W / 2 - 40, 560); cr.line_to(W / 2 - 60, 600); cr.move_to(W / 2 + 40, 560); cr.line_to(W / 2 + 60, 600); cr.stroke()
    cr.set_source_rgb(*SON); cr.arc(W / 2, 500, 64, 0, 2 * math.pi); cr.fill_preserve(); cr.set_source_rgb(*MUC); cr.set_line_width(5); cr.stroke()   # trống trên giá
    cr.set_source_rgb(*VANG); cr.arc(W / 2, 500, 40, 0, 2 * math.pi); cr.fill()


def river(cr, y0):
    cr.set_source_rgb(0.42, 0.58, 0.70); cr.rectangle(44, y0, W - 88, H - 44 - y0); cr.fill()
    cr.set_source_rgba(1, 1, 1, 0.6); cr.set_line_width(3)
    for row in range(3):
        for x in range(70, W - 70, 70):
            cr.arc(x + (row % 2) * 35, y0 + 30 + row * 34, 16, math.pi * 1.1, math.pi * 1.9); cr.stroke()


def draw(site_id, motif, extra):
    rnd = random.Random(site_id)
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); cr = cairo.Context(surf)
    paper(cr, rnd)
    cr.save(); cr.rectangle(44, 44, W - 88, H - 88); cr.clip()
    sun(cr, W - 260, 230, 96)
    if "no" in extra: crossbow(cr, W - 260, 236, 0.85)
    cloud(cr, 140, 210, 1.2); cloud(cr, 560, 150, 0.9, a=0.4); cloud(cr, W - 520, 330, 0.8, a=0.35)
    base = 740
    if motif in ("chua", "den", "nha"):
        if "doi" in extra: hills(cr, rnd, 520, col=(0.52, 0.66, 0.42), h=150)
        else: hills(cr, rnd, 600, col=(0.62, 0.72, 0.50), h=90)
        ground(cr, base + 20); ground_y = base + 20
        if "song" in extra: river(cr, base + 78)
        if motif == "chua":
            hall(cr, 660, ground_y, 600, tiers=2)
            hall(cr, 230, ground_y, 210, tiers=2, doors=1)                     # gác chuông
        elif motif == "den":
            hall(cr, 680, ground_y, 640, tiers=2)
            if "voi" in extra: elephant(cr, 300, ground_y - 2, 1.4, 1); elephant(cr, 1060, ground_y - 2, 1.4, -1)
            if "bia" in extra: stele(cr, 240, ground_y, 90, 220)
        else:
            body(cr, 620, ground_y - 120, 500, 120, 5); roof(cr, 620, ground_y - 114, 600, 120, col=(0.60, 0.30, 0.20))
        if "thi" in extra: tree(cr, 1110, ground_y, 70, fruit=VANG); tree(cr, 1240, ground_y, 56, fruit=VANG)
        if "da" in extra: tree(cr, 1150, ground_y, 92, col=(0.24, 0.45, 0.26), roots=True)
        if "cay" in extra: tree(cr, 1180, ground_y, 66)
    elif motif == "dong":
        hills(cr, rnd, 610, col=(0.62, 0.72, 0.50), h=80); ground(cr, base + 20)
        urn(cr, 640, base + 18, 1.55); hammer(cr, 1040, 600, 1.4, -0.7)
        drum(cr, 270, 600, 150)
    elif motif == "keo-co":
        hills(cr, rnd, 590, col=(0.62, 0.72, 0.50), h=80); ground(cr, base + 40); bamboo_tug(cr, rnd)
    elif motif == "lang":
        hills(cr, rnd, 560, col=(0.55, 0.68, 0.46), h=120); ground(cr, base + 20)
        cr.set_source_rgb(0.66, 0.66, 0.62)                     # tường bao
        cr.rectangle(150, 600, W - 300, 26); cr.fill()
        cr.set_source_rgb(0.56, 0.56, 0.53); cr.save(); cr.translate(700, 560); cr.scale(1, 0.45); cr.arc(0, 0, 170, math.pi, 2 * math.pi); cr.restore(); cr.fill()
        stele(cr, 470, 600, 80, 180); stele(cr, 930, 600, 80, 180)
        for i in range(6):
            figure(cr, 300 + i * 50, base + 18, 1.6); figure(cr, W - 300 - i * 50, base + 18, 1.6)
    cr.restore(); frame(cr)
    out_dir = os.path.join(ROOT, "media", site_id); os.makedirs(out_dir, exist_ok=True)
    png = f"/tmp/cover-{site_id}.png"; surf.write_to_png(png)
    pfx = extra[0] if extra and extra[0].isupper() else site_id[:3]
    from PIL import Image
    im = Image.open(png).convert("RGB")
    for suf, w in (("", 1400), ("-m", 960), ("-t", 480)):
        dst = os.path.join(out_dir, f"{pfx.lower()}-minh-hoa{suf}.webp")
        im.resize((w, round(H * w / W)), Image.LANCZOS).save(dst, "WEBP", quality=80, method=5)
    return png


if __name__ == "__main__":
    print(draw(sys.argv[1], sys.argv[2], sys.argv[3:]))
