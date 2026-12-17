"""Dựng ngân hàng câu hỏi cho Đấu trường Kinh Bắc (data/arena.json) từ dữ liệu các di tích (data/sites/*.json).

Mọi câu hỏi, gợi ý, đoạn văn đều lấy từ nội dung thuyết minh đã duyệt (câu đố, thông tin nhanh, lời giới thiệu, niên đại).
Các dạng được máy ghép lại từ dữ liệu đó (đúng/sai, hỏi năm, gợi ý thám tử, đoạn văn có lỗi sai, ô chữ) được đánh dấu
"auto": true để giáo viên xem lại; trò chơi hiện nhãn "Câu tạo tự động, chờ duyệt" với các câu này.

Cách dùng: python3 tools/build_arena.py
"""
import json
import random
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITES = ROOT / "data" / "sites"
OUT = ROOT / "data" / "arena.json"
rnd = random.Random(2027)

index = json.loads((ROOT / "data" / "index.json").read_text())
order = [s["id"] for r in index["routes"] for s in [{"id": x} for x in r["sites"]]]
sites = {p.stem: json.loads(p.read_text()) for p in SITES.glob("*.json")}
summ = {s["id"]: s for s in index["sites"]}


def plain(s):
    """Bỏ dấu, chỉ giữ chữ cái in hoa (kiểu ô chữ Olympia)."""
    s = s.replace("đ", "d").replace("Đ", "D")
    s = unicodedata.normalize("NFD", s)
    return re.sub(r"[^A-Z]", "", "".join(c for c in s if unicodedata.category(c) != "Mn").upper())


TYPE_WORDS = r"^(Chùa|Đền|Đình|Làng|Lăng|Khu|Thành|Văn Miếu|Núi|Đồi|Địa điểm|Cây|Đình, chùa|Lăng và đền thờ|Đền thờ|Làng cổ|Làng gốm|Làng tranh dân gian|Khu lưu niệm|Khu di tích|Thành cổ)\s+"


def name_tokens(s):
    """Các tên riêng cần che trong câu gợi ý (khớp đúng chữ hoa)."""
    out = set()
    for lang in ("vi", "en"):
        full = s["name"][lang]
        out.add(full)
        for part in re.split(r"[:,–—(]| và | and ", full):
            part = part.strip(" )")
            core = re.sub(TYPE_WORDS, "", part).strip()
            core = re.sub(r"\s+(Pagoda|Temple|Communal House|Village|Citadel|Hill|Mausoleum|Memorial Site)$", "", core)
            if len(core) >= 3:
                out.add(core)
        for a in re.split(r",| hoặc | or ", (s.get("alt") or {}).get(lang) or ""):
            a = a.strip()
            if len(a) >= 3:
                out.add(a)
    sh = summ.get(s["id"], {}).get("short")
    if sh:
        out.add(sh)
        out.add(re.sub(TYPE_WORDS, "", sh))
    return sorted((x for x in out if x and x[0].isupper()), key=len, reverse=True)


def mask(text, toks):
    for t in toks:
        text = re.sub(r"(?<![\wÀ-ỹ])" + re.escape(t) + r"(?![\wÀ-ỹ])", "…", text)
    return re.sub(r"(…\s*){2,}", "… ", text)


def level(q):
    txt = q["q"]["vi"] + " ".join(q["a"]["vi"])
    if re.search(r"\d", " ".join(q["a"]["vi"])) or re.search(r"năm nào|bao nhiêu|thế kỷ", q["q"]["vi"]):
        return 3
    if q.get("stop", "").endswith("-00"):
        return 1
    return 2 if len(txt) < 260 else 3


mcq, years, clues, errors, pool = [], [], [], [], []
for sid in order:
    s = sites.get(sid)
    if not s:
        continue
    route = s.get("route")
    for i, q in enumerate(s.get("quiz", [])):
        mcq.append({"id": f"{sid}~{i}", "site": sid, "route": route, "q": q["q"], "a": q["a"], "c": q["correct"],
                    "why": q.get("why"), "stop": q.get("stop"), "lv": level(q)})
        # Ô chữ: đáp án ngắn là tên riêng, không có số
        ans = q["a"]["vi"][q["correct"]]
        p = plain(ans)
        if not re.search(r"\d", ans) and len(ans.split()) <= 4 and 4 <= len(p) <= 12:
            pool.append({"a": p, "show": ans, "clue": q["q"], "site": sid, "route": route, "auto": True})
    toks = name_tokens(s)
    nm = s["name"]
    # Hỏi năm: chỉ khi niên đại là một năm cụ thể có ghi trong nhãn hoặc sự kiện
    era = s.get("era") or {}
    y = era.get("year")
    lab = (era.get("label") or {}).get("vi", "") + " " + ((era.get("event") or {}).get("vi", "") if era.get("event") else "")
    ev = era.get("event")
    nums = re.findall(r"(?<!\d)\d{3,4}(?!\d)", (ev or {}).get("vi", "") + " " + (era.get("label") or {}).get("vi", ""))
    if y and ev and str(y) in lab and set(nums) <= {str(y)}:
        wrong = set()
        for d in rnd.sample([-300, -200, -150, -100, -50, -30, 30, 50, 100, 150, 200], 8):
            if len(wrong) < 3 and 0 < y + d < 2026:
                wrong.add(y + d)
        opts = [y] + sorted(wrong)
        rnd.shuffle(opts)
        hide = lambda t: re.sub(r"(?<!\d)" + str(y) + r"(?!\d)", "…", t)
        years.append({"id": f"{sid}~y", "site": sid, "route": route, "auto": True,
                      "q": {"vi": f"{nm['vi']} – sự kiện “{hide(ev['vi'])}” diễn ra năm nào?", "en": f"{nm['en']} – in which year: “{hide(ev['en'])}”?"},
                      "a": {"vi": [str(o) for o in opts], "en": [str(o) for o in opts]}, "c": opts.index(y),
                      "why": {"vi": f"{(era.get('label') or {}).get('vi', '')}.", "en": f"{(era.get('label') or {}).get('en', '')}."}})
    # Thám tử: 5 gợi ý từ khó đến dễ, che tên di tích
    cl = []
    if era.get("label"):
        cl.append({"vi": era["label"]["vi"], "en": era["label"]["en"]})
    facts = [f for f in s.get("facts", []) if f["k"]["vi"] not in ("Liên hệ bài học", "Xếp hạng")]
    for f in facts[:2]:
        cl.append({"vi": f"{f['k']['vi']}: {f['v']['vi']}", "en": f"{f['k']['en']}: {f['v']['en']}"})
    fest = (s.get("travel") or {}).get("festival")
    if fest:
        cl.append({"vi": f"Lễ hội: {fest['span']['vi']}", "en": f"Festival: {fest['span']['en']}"})
    if s.get("address"):
        cl.append({"vi": f"Địa chỉ: {s['address']['vi']}", "en": f"Address: {s['address']['en']}"})
    cl.append({"vi": s["lead"]["vi"], "en": s["lead"]["en"]})
    cl = [{k: mask(v, toks) for k, v in c.items()} for c in cl]
    if len(cl) >= 4:
        clues.append({"site": sid, "route": route, "auto": True, "clues": cl[-5:] if len(cl) > 5 else cl})

# Ô chữ: thêm tên di tích, gợi ý là lời giới thiệu đã che tên
CROSS_NAME = {"chua-tieu": "Chùa Tiêu", "den-do": "Đền Đô", "dinh-bang": "Đình Bảng", "dong-ky": "Đồng Kỵ", "nguyen-van-cu": "Nguyễn Văn Cừ",
    "phat-tich": "Phật Tích", "but-thap": "Bút Tháp", "chua-dau": "Chùa Dâu", "dong-ho": "Đông Hồ", "kinh-duong-vuong": "Kinh Dương Vương",
    "luy-lau": "Luy Lâu", "ba-chua-kho": "Bà Chúa Kho", "hoi-lim": "Hội Lim", "lang-diem": "Làng Diềm", "thanh-bac-ninh": "Thành Bắc Ninh",
    "van-mieu-bac-ninh": "Văn Miếu", "atk2-hiep-hoa": "Hiệp Hòa", "bo-da": "Bổ Đà", "tho-ha": "Thổ Hà", "phu-lao": "Phù Lão", "tien-luc": "Tiên Lục",
    "xuong-giang": "Xương Giang", "yen-the": "Yên Thế", "tay-yen-tu": "Tây Yên Tử", "vinh-nghiem": "Vĩnh Nghiêm", "den-xa": "Đền Xà",
    "dinh-huong": "Dinh Hương", "lo-hanh": "Lỗ Hạnh", "le-van-thinh": "Lê Văn Thịnh", "nui-dam": "Núi Dạm", "phu-lang": "Phù Lãng",
    # v3.9
    "chua-to": "Chùa Tổ", "den-rong": "Đền Rồng", "chua-tam-son": "Tam Sơn", "ngo-gia-tu": "Ngô Gia Tự", "cao-lo-vuong": "Cao Lỗ",
    "dai-bai": "Đại Bái", "keo-co-huu-chap": "Hữu Chấp", "than-nhan-trung": "Thân Nhân Trung", "lang-ho-ngo": "Họ Ngọ",
    "chua-dan": "Chùa Dận", "duong-loi": "Dương Lôi", "le-quang-dao": "Lê Quang Đạo", "ho-ngo-vong-nguyet": "Vọng Nguyệt",
    "hoang-ngu-phuc": "Hoàng Ngũ Phúc", "ky-dong": "Kỳ Đồng", "ngo-noi": "Ngô Nội", "phu-luu": "Phù Lưu",
    "trau-lo": "Trâu Lỗ", "kim-doi": "Kim Đôi", "song-khe": "Song Khê", "am-vai": "Am Vãi", "ho-mai-dao-vien": "họ Mai Đào Viên", "chua-cung-kiem": "Cung Kiệm",
    "chua-dai-bi": "Đại Bi", "chua-kem": "chùa Kem", "suoi-mo": "Suối Mỡ", "dinh-hoi-quan": "Hồi Quan", "hoang-quoc-viet": "Hoàng Quốc Việt",
    "giap-hai": "Giáp Hải", "trang-me": "Trạng Me", "song-lieu": "Song Liễu", "dinh-dap-cau": "đình Đáp Cầu", "nguyet-hang": "Nguyệt Hằng",
    "den-nguyen-thu": "đền Nguyễn Thứ", "khan-dai-b": "Khán đài B", "den-tran-thu-do": "Trần Thủ Độ", "bat-nha-huyen-dinh": "Bát Nhã",
    "dinh-thep": "đình Thép", "chua-leo": "chùa Lèo", "dinh-mao-dien": "Mão Điền",
    "den-tu-ha": "đền Hả", "chua-vong-nguyet": "Vọng Nguyệt", "den-thanh-ha-thanh-lam": "Thanh Hà", "den-dam-cong-hieu": "Đàm Công Hiệu", "den-trinh-nguyen": "Trịnh Nguyễn",
    "dinh-ha-tan-trung": "đình Hả", "dinh-dong-bich-dong": "đình Đông", "den-nguyen-cao": "Nguyễn Cao", "qua-cam": "Quả Cảm", "dinh-cao-thuong": "Cao Thượng",
    "chua-thong": "chùa Thông", "dinh-noi-viet-lap": "đình Nội", "noi-due-dinh-ca": "Đình Cả",
    "den-ngoc-lam": "Ngọc Lâm", "den-y-son": "đền Y Sơn", "duong-huc-nguyen-duong-ho": "Dương Húc", "trang-liet-binh-ha": "Trang Liệt",
    "den-nghia-xa": "Nghĩa Xá", "lang-cam-giang": "Cẩm Giang", "chua-tu-giap": "Tứ Giáp", "cum-di-tich-yen-phu": "Yên Phụ",
    "dinh-luong-xa": "Lương Xá", "dong-yen-dong-xa": "Đông Yên",
    "den-han-da": "Hán Đà", "don-ho-chuoi-don-hom": "Hố Chuối", "dinh-tam-tao": "Tam Tảo", "dinh-tu-phong": "Từ Phong",
    "dinh-hoa-dinh": "Hòa Đình", "phu-man-cho": "Phú Mẫn"}
for c in clues:
    s = sites[c["site"]]
    core = CROSS_NAME.get(c["site"]) or s.get("cross_name") or summ.get(c["site"], {}).get("short") or s["name"]["vi"]
    p = plain(core)
    if 4 <= len(p) <= 12:
        pool.append({"a": p, "show": core, "clue": c["clues"][-1], "site": c["site"], "route": c["route"], "auto": True})
seen = set()
pool = [x for x in pool if not (x["a"] in seen or seen.add(x["a"]))]

# ---------- Truy tìm lỗi sai: đoạn văn từ lời giới thiệu + một thông tin nhanh, cài 3 chỗ sai ----------
DYN = {"vi": ["Lý", "Trần", "Lê", "Mạc", "Nguyễn", "Tiền Lê", "Hậu Lê"], "en": ["Lý", "Trần", "Lê", "Mạc", "Nguyễn"]}
PLACES = sorted({w for s in sites.values() for w in re.findall(r"(?:huyện|thị xã|thành phố|phường|xã) ([A-ZĐ][\wÀ-ỹ]+(?: [A-ZĐ][\wÀ-ỹ]+)?)", s.get("address", {}).get("vi", ""))})
RIVERS = ["sông Cầu", "sông Đuống", "sông Thương", "sông Lục Nam", "sông Dâu", "sông Hồng"]
NUM_VI = ["hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"]
ROMAN = ["II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"]


def candidates(text, lang):
    out = []
    for m in re.finditer(r"(?<!\d)(1\d{3}|[2-9]\d{2})(?!\d)", text):
        y = int(m.group(1))
        alts = [str(y + d) for d in rnd.sample([-200, -100, -50, -20, 20, 50, 100], 7) if 0 < y + d < 2026][:3]
        out.append((m.start(1), m.end(1), m.group(1), alts))
    if lang == "vi":
        for m in re.finditer(r"thế kỷ ([IVX]+)", text):
            r = m.group(1)
            if r in ROMAN:
                k = ROMAN.index(r)
                alts = [ROMAN[j] for j in (k - 2, k - 1, k + 1, k + 2) if 0 <= j < len(ROMAN)][:3]
                out.append((m.start(1), m.end(1), r, alts))
        for m in re.finditer(r"(?:thời|nhà|đời|triều) (Tiền Lê|Hậu Lê|Lý|Trần|Lê|Mạc|Nguyễn)(?![\wÀ-ỹ])", text):
            alts = [d for d in DYN["vi"] if d != m.group(1)]
            out.append((m.start(1), m.end(1), m.group(1), rnd.sample(alts, 3)))
        for rv in RIVERS:
            for m in re.finditer(re.escape(rv), text):
                out.append((m.start(), m.end(), rv, rnd.sample([x for x in RIVERS if x != rv], 3)))
        for m in re.finditer(r"(?<![\wÀ-ỹ])(" + "|".join(NUM_VI) + r") (vị|pho|tấm|tầng|gian|toà|tòa|cây|con|đạo|bộ)(?![\wÀ-ỹ])", text):
            alts = rnd.sample([n for n in NUM_VI if n != m.group(1)], 3)
            out.append((m.start(1), m.end(1), m.group(1), alts))
        for pl in PLACES:
            for m in re.finditer(r"(?:huyện|xã|phường|thị xã|thành phố) (" + re.escape(pl) + r")(?![\wÀ-ỹ])", text):
                out.append((m.start(1), m.end(1), pl, rnd.sample([x for x in PLACES if x != pl], 3)))
    else:
        for m in re.finditer(r"(\d{1,2})(st|nd|rd|th) century", text):
            n = int(m.group(1))
            alts = [str(n + d) for d in (-2, -1, 1, 2) if n + d > 0][:3]
            out.append((m.start(1), m.end(1), m.group(1), alts))
        for m in re.finditer(r"(?<![\w])(Lý|Trần|Lê|Mạc|Nguyễn)(?= (?:dynasty|kings?|era|period))", text):
            out.append((m.start(1), m.end(1), m.group(1), rnd.sample([d for d in DYN["en"] if d != m.group(1)], 3)))
        for m in re.finditer(r"(?<![\w])(two|three|four|five|six|seven|eight|nine|ten) (?=\w)", text):
            nums = ["two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]
            out.append((m.start(1), m.end(1), m.group(1), rnd.sample([n for n in nums if n != m.group(1)], 3)))
    # bỏ chồng lấn
    out.sort()
    res, last = [], -1
    for c in out:
        if c[0] >= last:
            res.append(c)
            last = c[1]
    return res


def build_err(text, lang):
    cand = candidates(text, lang)
    if len(cand) < 3:
        return None
    pick = sorted(rnd.sample(cand, 3))
    parts, pos, errs = [], 0, []
    for (a, b, orig, alts) in pick:
        parts.append(text[pos:a])
        wrong = alts[0]
        errs.append({"wrong": wrong, "right": orig, "opts": sorted({orig, *alts[:3]}, key=lambda x: rnd.random())})
        parts.append("\u0001%d\u0001" % (len(errs) - 1))
        pos = b
    parts.append(text[pos:])
    return {"text": "".join(parts), "errs": errs}


for sid in order:
    s = sites.get(sid)
    if not s:
        continue
    item = {"site": s["id"], "route": s.get("route"), "auto": True}
    for lang in ("vi", "en"):
        bits = [s["lead"][lang]]
        for f in s.get("facts", []):
            if f["k"]["vi"] in ("Niên đại", "Lịch sử", "Sự kiện", "Hiện vật", "Bảo vật quốc gia", "Thờ", "Kiến trúc", "Nhân vật"):
                bits.append(f"{f['k'][lang]}: {f['v'][lang]}.")
        e = build_err(" ".join(bits), lang)
        if e:
            item[lang] = e
    if "vi" in item:
        errors.append(item)

# ---------- Ô chữ: từ khóa hàng dọc (giáo viên có thể sửa ở đây) ----------
KEYS = [
    {"key": "KINHBAC", "clue": {"vi": "Tên gọi xưa của vùng đất nay là Bắc Ninh và Bắc Giang", "en": "Old name of the land that is now Bắc Ninh and Bắc Giang"}},
    {"key": "QUANHO", "clue": {"vi": "Lối hát giao duyên của vùng Kinh Bắc, liền anh liền chị đội nón quai thao", "en": "The call-and-response folk singing of Kinh Bắc, with singers in flat quai thao hats"}},
    {"key": "DONGHO", "clue": {"vi": "Làng tranh khắc gỗ dân gian bên sông Đuống", "en": "The woodblock folk-print village on the Đuống River"}},
    {"key": "NHALY", "clue": {"vi": "Vương triều có tám vị vua được thờ ở Đền Đô", "en": "The dynasty whose eight kings are worshipped at Đô Temple"}},
    {"key": "LUYLAU", "clue": {"vi": "Thành cổ ở Thuận Thành, nơi có chùa Dâu", "en": "The ancient citadel in Thuận Thành, home of Dâu Pagoda"}},
    {"key": "TRUCLAM", "clue": {"vi": "Thiền phái thời Trần gắn với chùa Vĩnh Nghiêm", "en": "The Trần-era Zen school linked to Vĩnh Nghiêm Pagoda"}},
    {"key": "MOCBAN", "clue": {"vi": "Những tấm gỗ khắc chữ ngược để in kinh, lưu ở chùa Vĩnh Nghiêm", "en": "Carved wooden printing blocks kept at Vĩnh Nghiêm Pagoda"}},
    {"key": "YENTHE", "clue": {"vi": "Vùng đất của cuộc khởi nghĩa do Hoàng Hoa Thám lãnh đạo", "en": "The land of the uprising led by Hoàng Hoa Thám"}},
    {"key": "THOHA", "clue": {"vi": "Làng cổ làm gốm bên sông Cầu, thuộc Việt Yên", "en": "The old pottery village on the Cầu River in Việt Yên"}},
    {"key": "PHULANG", "clue": {"vi": "Làng gốm bên sông Cầu ở Quế Võ", "en": "The pottery village on the Cầu River in Quế Võ"}},
]

data = {
    "version": 1,
    "note": "Tạo bằng tools/build_arena.py từ data/sites. Mục có auto=true là câu máy ghép từ dữ liệu đã duyệt, chờ giáo viên xem lại.",
    "sites": [{"id": sid, "route": sites[sid].get("route"), "name": sites[sid]["name"], "img": (sites[sid].get("cover") or {}).get("mid") or (sites[sid].get("cover") or {}).get("src")} for sid in order if sid in sites],
    "mcq": mcq, "years": years, "clues": clues, "errors": errors, "cross": {"pool": pool, "keys": KEYS},
}
OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"mcq {len(mcq)} | năm {len(years)} | thám tử {len(clues)} | lỗi sai {len(errors)} | ô chữ {len(pool)} đáp án | {OUT.stat().st_size // 1024} KB")
