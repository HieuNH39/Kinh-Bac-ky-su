"""Dựng một di tích bổ sung từ tệp nguồn tools/newsite/src/<ten>.py (v3.9+).

  python3 build.py json  <ten> [...]   ghi data/sites/<id>.json + cập nhật data/index.json
  python3 build.py jobs  <ten> [...]   ghi danh sách việc đọc thuyết minh vào tools/newsite/jobs.json
  python3 build.py check <ten> [...]   kiểm tra độ dài, mã điểm dừng, nguồn, câu hỏi

Dữ liệu nguồn do người viết soạn tay (có dẫn nguồn); tệp này chỉ chuyển sang đúng cấu trúc của ứng dụng.
"""
import importlib, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(os.path.dirname(__file__), "src")
sys.path.insert(0, SRC)


def load(name):
    m = importlib.import_module(name)
    site = m.SITE
    idx = json.load(open(os.path.join(ROOT, "data", "index.json")))
    clash = [x["id"] for x in idx["sites"] if x["prefix"] == site["prefix"] and x["id"] != site["id"]]
    if clash:  # tiền tố trùng sẽ ghi đè tệp âm thanh của di tích khác
        sys.exit(f"!! {site['id']}: trùng tiền tố {site['prefix']} với {clash}; hãy đổi tiền tố")
    return site


def words(paras):
    return sum(len(p.split()) for p in paras)


def stop_id(site, i):
    return f"{site['prefix']}-{i:02d}"


def media_meta(site):
    """Ảnh, bìa đã tải về (tools/newsite/media/<id>.json do fetch_media.py ghi)."""
    p = os.path.join(os.path.dirname(__file__), "media", site["id"] + ".json")
    return json.load(open(p)) if os.path.exists(p) else {}


def timing(path):
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "timing", os.path.basename(path)[:-4] + ".json")
    return json.load(open(p)) if os.path.exists(p) else None


def vtt_from(marks, maxlen=84):
    def ts(t):
        h, r = divmod(t, 3600); m, s = divmod(r, 60)
        return f"{int(h):02d}:{int(m):02d}:{s:06.3f}"
    out = ["WEBVTT", ""]
    for m in marks:
        text = m["text"]; t0, t1 = m["t0"], m["t1"]
        # câu dài: chia thành nhiều đoạn phụ đề theo tỉ lệ số ký tự
        parts = []
        while len(text) > maxlen:
            cut = text.rfind(" ", 0, maxlen)
            cut2 = max(text.rfind(",", 0, maxlen), text.rfind(";", 0, maxlen))
            if cut2 > maxlen * 0.45: cut = cut2 + 1
            parts.append(text[:cut].strip()); text = text[cut:].strip()
        parts.append(text)
        total = sum(len(p) for p in parts) or 1; t = t0
        for p in parts:
            d = (t1 - t0) * len(p) / total
            # tối đa 2 dòng
            if len(p) > 42:
                mid = p.rfind(" ", 0, len(p) // 2 + 6)
                p = p[:mid] + "\n" + p[mid + 1:] if mid > 0 else p
            out += [f"{ts(t)} --> {ts(t + d)}", p, ""]
            t += d
    return "\n".join(out)


def build_json(site):
    mm = media_meta(site)
    stops = []
    for i, st in enumerate(site["stops"]):
        sid = stop_id(site, i); key = f"{i:02d}"
        photos = mm.get("photos", {}).get(key) or site.get("photos", {}).get(key) or []
        stops.append({"id": sid, "kind": st["kind"], "voice": st["voice"], "title": st["title"], "where": st["where"],
                      "text": {"vi": st["vi"], "en": st["en"]}, "photos": photos,
                      "sources": site.get("stop_sources", {}).get(key, []),
                      "audio": {"vi": f"audio/{sid}-vi.mp3", "en": f"audio/{sid}-en.mp3"}})
    intro = stops[0]["id"]
    vtt = {}
    for lg in ("vi", "en"):
        tm = timing(os.path.join(ROOT, f"audio/{intro}-{lg}.mp3"))
        if tm: vtt[lg] = vtt_from(tm["marks"])
    cover = mm.get("cover")
    plan = dict(mode="minh-hoa", vb=site["plan"]["vb"], north=None, georef=None, rms=None, boundary=site["plan"]["boundary"],
                els=site["plan"]["els"], stops=site["plan"]["stops"], measured=[], route=site["plan"]["route"],
                entrance=site["plan"]["entrance"], source=site["plan"]["source"], osm=None)
    gps = {"lat": site["gps"]["lat"], "lng": site["gps"]["lng"]}
    if site.get("gpsApprox"): gps["approx"] = True
    d = {
        "id": site["id"], "prefix": site["prefix"], "route": site["route"], "type": site["type"], "rank": site["rank"],
        "name": site["name"], "alt": site["alt"], "gps": gps, "radius": site["radius"], "address": site["address"],
        "lead": site["lead"], "facts": site["facts"], "quiz": site["quiz"], "travel": site["travel"], "sources": site["sources"],
        "era": site["era"], "stops": stops, "gallery": mm.get("gallery", []),
        "video": {"src": f"video/{site['id']}.mp4", "poster": (cover or {}).get("src"), "vttText": vtt} if os.path.exists(os.path.join(ROOT, f"video/{site['id']}.mp4")) else None,
        "cover": cover, "plan": plan,
    }
    old = os.path.join(ROOT, "data/sites", site["id"] + ".json")
    if site.get("youtube"): d["youtube"] = site["youtube"]
    elif os.path.exists(old):
        prev = json.load(open(old)).get("youtube")
        if prev: d["youtube"] = prev
    if d["video"] is None: del d["video"]
    json.dump(d, open(os.path.join(ROOT, "data/sites", site["id"] + ".json"), "w"), ensure_ascii=False, separators=(",", ":"))
    return d


def index_entry(site, d):
    fest = site["travel"].get("festival")
    return {"id": site["id"], "prefix": site["prefix"], "route": site["route"], "type": site["type"], "rank": site["rank"],
            "name": site["name"], "alt": site["alt"], "era": site["era"], "gps": d["gps"], "radius": site["radius"],
            "lead": site["lead"], "cover": d.get("cover"), "short": site.get("short"), "stopCount": len(site["stops"]),
            "hasPlan": True, "quizCount": len(site["quiz"]),
            "festival": ({k: v for k, v in fest.items() if k != "note"} if fest else None),
            "duration": site["travel"]["duration"], "specialties": site["travel"]["specialties"]}


def update_index(entries):
    p = os.path.join(ROOT, "data/index.json")
    idx = json.load(open(p))
    by = {s["id"]: i for i, s in enumerate(idx["sites"])}
    for e in entries:
        if e["id"] in by: idx["sites"][by[e["id"]]] = e
        else: idx["sites"].append(e)
        r = next(r for r in idx["routes"] if r["id"] == e["route"])
        if e["id"] not in r["sites"]: r["sites"].append(e["id"])
    # thống kê
    st = {"sites": 0, "stops": 0, "photos": 0, "quiz": 0, "sources": 0, "todo_photos": 0, "plans": 0}
    uniq = set()                                   # như cách tính cũ: số ảnh thật khác nhau (điểm dừng + thư viện), không tính tranh minh họa
    for s in idx["sites"]:
        f = os.path.join(ROOT, "data/sites", s["id"] + ".json")
        if not os.path.exists(f): continue
        x = json.load(open(f)); st["sites"] += 1; st["stops"] += len(x["stops"]); st["quiz"] += len(x["quiz"]); st["sources"] += len(x["sources"])
        st["plans"] += 1 if x.get("plan") else 0
        for s2 in x["stops"]:
            for ph in s2["photos"]:
                if ph.get("todo"): st["todo_photos"] += 1
                else: uniq.add(ph["src"])
        for g in x.get("gallery", []):
            if "minh họa" not in (g.get("credit") or ""): uniq.add(g["src"])
    st["photos"] = len(uniq)
    idx["stats"] = st
    json.dump(idx, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
    return st


def check(site):
    ok = True
    ids = {s["id"] for s in site["sources"]}
    n = len(site["stops"])
    for i, st in enumerate(site["stops"]):
        wv, we = words(st["vi"]), words(st["en"])
        flag = "" if 140 <= wv <= 240 else "  <-- độ dài VI"
        print(f"  {stop_id(site, i)} VI {wv:3d} từ, EN {we:3d} từ  {st['title']['vi']}{flag}")
        for s in site.get("stop_sources", {}).get(f"{i:02d}", []):
            if s not in ids: print("   !! nguồn không có:", s); ok = False
        if len(st["vi"]) != len(st["en"]): print("   !! số đoạn VI/EN khác nhau"); ok = False
    valid = {stop_id(site, i) for i in range(n)}
    for q in site["quiz"]:
        if q["stop"] not in valid: print("   !! câu hỏi trỏ sai điểm dừng", q["stop"]); ok = False
        if len(q["a"]["vi"]) != 4 or len(q["a"]["en"]) != 4: print("   !! câu hỏi cần 4 đáp án", q["q"]["vi"]); ok = False
    for k in site["plan"]["stops"]:
        if k not in valid: print("   !! sơ đồ trỏ sai điểm dừng", k); ok = False
    if set(site["plan"]["stops"]) != valid: print("   !! sơ đồ thiếu điểm dừng"); ok = False
    print(f"  {site['id']}: {n} điểm dừng, {len(site['quiz'])} câu hỏi, {len(site['sources'])} nguồn ->", "OK" if ok else "LỖI")
    return ok


def jobs(sites):
    out = []
    for site in sites:
        for i, st in enumerate(site["stops"]):
            sid = stop_id(site, i)
            for lg in ("vi", "en"):
                out.append({"out": os.path.join(ROOT, f"audio/{sid}-{lg}.mp3"), "lang": lg, "voice": st["voice"], "paras": st[lg]})
    return out


if __name__ == "__main__":
    cmd, names = sys.argv[1], sys.argv[2:]
    sites = [load(n) for n in names]
    if cmd == "check":
        all(check(s) for s in sites)
    elif cmd == "jobs":
        p = os.path.join(os.path.dirname(__file__), "jobs.json")
        old = json.load(open(p)) if os.path.exists(p) else []
        by = {j["out"]: j for j in old}
        added = changed = 0
        for j in jobs(sites):
            if j["out"] not in by:
                old.append(j); by[j["out"]] = j; added += 1
            elif by[j["out"]]["paras"] != j["paras"] or by[j["out"]]["voice"] != j["voice"]:
                by[j["out"]].update(j); changed += 1
                tim = os.path.join(os.path.dirname(os.path.abspath(__file__)), "timing", os.path.basename(j["out"])[:-4] + ".json")
                for f in (j["out"], tim):
                    if os.path.exists(f): os.remove(f)
        json.dump(old, open(p, "w"), ensure_ascii=False)
        print(f"thêm {added} việc, đọc lại {changed}, tổng {len(old)}")
    elif cmd == "json":
        entries = []
        for s in sites:
            d = build_json(s); entries.append(index_entry(s, d)); print("ghi", s["id"])
        print(update_index(entries))
