"""Kiểm tra: mọi điểm dừng có đủ mp3 VI/EN và nội dung đã đọc khớp văn bản hiện tại (nếu lệch thì xóa để đọc lại)."""
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__))
jobs = json.load(open(os.path.join(H, "jobs.json")))
norm = lambda s: re.sub(r"\s+", " ", s).strip()
missing, stale = [], []
for j in jobs:
    t = os.path.join(H, "timing", os.path.basename(j["out"])[:-4] + ".json")
    if not (os.path.exists(j["out"]) and os.path.exists(t)): missing.append(os.path.basename(j["out"])); continue
    said = norm(" ".join(m["text"] for m in json.load(open(t))["marks"]))
    if said != norm(" ".join(j["paras"])):
        stale.append(os.path.basename(j["out"]))
        if "--fix" in sys.argv:
            os.remove(j["out"]); os.remove(t)
print("thiếu:", len(missing), missing[:8]); print("lệch văn bản:", stale)
