"""Gắn video YouTube giới thiệu (đã kiểm tra bằng oEmbed: còn tồn tại, cho nhúng) vào data/sites/<mã>.json.
Ưu tiên kênh của đài truyền hình, báo, cơ quan nhà nước. Tiêu đề và tên kênh lấy đúng như trên YouTube.
Cách dùng: python3 tools/youtube_data.py   (chạy lại sẽ hỏi oEmbed để cập nhật tiêu đề, tên kênh)"""
import json
import subprocess
import time
from pathlib import Path

PICKS = {
    "phat-tich": ["rEY23LNNZW4"], "but-thap": ["r0ZCNG4ACRE"], "chua-dau": ["KCWmuv8rDYc"],
    "dong-ho": ["9WvJY28LTBs", "rXgk-v0XLWE"], "dong-ky": ["UPFa1bGXxdU", "lnf0pDgO1d8"], "nguyen-van-cu": ["R5MsG5cDWsY"],
    "dinh-bang": ["ZoRyZ9xtlno"], "den-do": ["pq2YcA-q2dY", "nJy-RY7ZUac"], "chua-tieu": ["GbcBfa8COD4"],
    "hoi-lim": ["43Q3Pdduy6U"], "lang-diem": ["7Fd9UHe1BeQ", "FbjhqtW4iqk"], "vinh-nghiem": ["SjO_5AB0ZQo"],
    "bo-da": ["kzPb1ozYYw8", "-wts-gwbM1s"], "ba-chua-kho": ["AnWGKfQpx4M"], "yen-the": ["FpiFMjI9yVE"],
    "luy-lau": ["6tWSb87TNfQ"], "tho-ha": ["NOkpPr_c8ec"], "tay-yen-tu": ["R7MNOIa9KVc", "O7bB44robZs"],
    "phu-lang": ["3Mjatwce4FA", "0pA2AHfU19k"], "kinh-duong-vuong": ["SPVE5aco0xc"], "xuong-giang": ["90Le588Lh0Q"],
    "atk2-hiep-hoa": ["h40whYHr67M"], "den-xa": ["5JMxbGa8tLk"], "le-van-thinh": ["8B6suQrF13w"],
    "tien-luc": ["kqLOSsyhK8c", "WxLBAFLkrw0"],
    # v3.9 – di tích bổ sung đợt 1
    "chua-to": ["bxPmzdEopBs"], "den-rong": ["MFGh0HvjX4Q"], "chua-tam-son": ["-7z1dl7T7lw"], "ngo-gia-tu": ["J-N0ulU0H7o"],
    "cao-lo-vuong": ["CQXhmkR5cK8"], "dai-bai": ["d95sTwXWz8w", "wWnCrmMHSPc"], "than-nhan-trung": ["M98C8_Wsfzk", "a4ikm_4rI0Q"],
}
CACHE = Path(__file__).with_name("youtube_cache.json")


def oembed(vid):
    url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={vid}&format=json"
    out = subprocess.run(["curl", "-s", "-m", "15", url], capture_output=True, text=True).stdout
    return json.loads(out) if out.startswith("{") else None


def main(only=None):
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    for site, ids in PICKS.items():
        if only and site not in only:
            continue
        p = Path("data/sites") / f"{site}.json"
        d = json.loads(p.read_text())
        vids = []
        for vid in ids:
            if vid not in cache:
                info = oembed(vid)
                time.sleep(1)
                if not info:
                    print("BỎ (không nhúng được):", site, vid)
                    continue
                cache[vid] = {"title": info["title"], "channel": info["author_name"], "checked": time.strftime("%Y-%m-%d")}
            vids.append({"id": vid, **cache[vid]})
        d["youtube"] = vids
        p.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(site, len(vids))
    CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    import sys
    main(set(sys.argv[1:]) or None)
