"""Đọc thuyết minh thành MP3 cho các di tích bổ sung (v3.9+).

- Tiếng Việt: VieNeu-TTS v3 Turbo (ONNX, giọng "Quỳnh Anh" – nữ, "Phạm Tuyên" – nam), giống các di tích cũ.
- Tiếng Anh: Kokoro-82M (ONNX, giọng af_heart – nữ, am_michael – nam). Tên riêng tiếng Việt được bỏ dấu
  CHỈ trong văn bản đưa vào máy đọc (chữ hiển thị giữ nguyên dấu).
Đọc từng câu, ghép lại với khoảng lặng ngắn; ghi kèm mốc thời gian từng câu (để làm phụ đề video).
Chạy: python3 -I tts_worker.py vi|en jobs.json   (bỏ qua tệp đã có, chạy lại được)
"""
import json, os, re, subprocess, sys, tempfile, time, unicodedata
import numpy as np, soundfile as sf

LANG = sys.argv[1]; JOBS = json.load(open(sys.argv[2]))
GAP_S, GAP_P = 0.28, 0.6          # lặng giữa câu / giữa đoạn (giây)

def sentences(p):
    p = re.sub(r"\s+", " ", p).strip()
    parts = re.split(r"(?<=[.!?…:;])\s+(?=[A-ZĐÀ-Ỹ“\"(0-9])", p)
    out = []
    for s in parts:                      # câu quá dài thì tách tiếp ở dấu phẩy gần giữa
        while len(s) > 230:
            cut = s.rfind(",", 60, 200)
            if cut < 0: break
            out.append(s[:cut + 1]); s = s[cut + 1:].strip()
        if s: out.append(s)
    return out

def strip_vn(s):
    s = s.replace("Đ", "D").replace("đ", "d")
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")

if LANG == "vi":
    from vieneu import Vieneu
    tts = Vieneu(onnx_dir="/home/claude/models/vieneu-v3-turbo/onnx_int8", precision="int8")
    VOICE = {"nu": "Quỳnh Anh", "nam": "Phạm Tuyên"}
    def synth(text, voice):
        a = tts.infer(text, voice=VOICE[voice], temperature=0.7)
        with tempfile.NamedTemporaryFile(suffix=".wav") as f:
            tts.save(a, f.name); y, sr = sf.read(f.name, dtype="float32")
        return (y if y.ndim == 1 else y.mean(1)), sr
else:
    from kokoro_onnx import Kokoro
    K = Kokoro("/home/claude/models/kokoro/kokoro-v1.0.onnx", "/home/claude/models/kokoro/voices-v1.0.bin")
    VOICE = {"nu": "af_heart", "nam": "am_michael"}
    def synth(text, voice):
        y, sr = K.create(strip_vn(text), voice=VOICE[voice], speed=1.0, lang="en-us")
        return np.asarray(y, dtype="float32"), sr

def trim(y, sr, thr=0.006):
    idx = np.where(np.abs(y) > thr)[0]
    if not len(idx): return y
    a = max(0, idx[0] - int(0.03 * sr)); b = min(len(y), idx[-1] + int(0.08 * sr))
    return y[a:b]

done = 0
order = list(reversed(JOBS)) if os.environ.get("REVERSE") else JOBS
for job in order:
    if job["lang"] != LANG: continue
    out = job["out"]; tim = os.path.join(os.path.dirname(os.path.abspath(__file__)), "timing", os.path.basename(out)[:-4] + ".json")
    if os.path.exists(out) and os.path.exists(tim): continue
    lock = out + ".lock"
    try:
        fd = os.open(lock, os.O_CREAT | os.O_EXCL); os.close(fd)
    except FileExistsError:
        if time.time() - os.path.getmtime(lock) < 600: continue      # máy khác đang đọc tệp này
    try:
        pass
    finally:
        pass
    t0 = time.time(); chunks = []; marks = []; pos = 0.0; sr0 = None
    for pi, para in enumerate(job["paras"]):
        for si, s in enumerate(sentences(para)):
            y, sr = synth(s, job["voice"]); sr0 = sr0 or sr
            if sr != sr0: raise SystemExit("sample rate thay đổi")
            y = trim(y, sr)
            if chunks: 
                g = GAP_S if si else GAP_P
                chunks.append(np.zeros(int(g * sr), "float32")); pos += g
            marks.append({"t0": round(pos, 3), "t1": round(pos + len(y) / sr, 3), "text": s})
            chunks.append(y); pos += len(y) / sr
    y = np.concatenate([np.zeros(int(0.35 * sr0), "float32")] + chunks + [np.zeros(int(0.5 * sr0), "float32")])
    for m in marks: m["t0"] += 0.35; m["t1"] += 0.35
    peak = float(np.max(np.abs(y))) or 1.0
    y = y / peak * 0.89
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        sf.write(f.name, y, sr0)
        tmp = out[:-4] + ".tmp.mp3"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", "loudnorm=I=-17:TP=-1.5:LRA=9", "-ac", "1", "-ar", "24000",
                        "-c:a", "libmp3lame", "-b:a", "48k", tmp], check=True)
        os.replace(tmp, out)
    json.dump({"dur": round(len(y) / sr0, 3), "marks": marks}, open(tim, "w"), ensure_ascii=False)
    if os.path.exists(lock): os.remove(lock)
    done += 1
    print(f"[{LANG}] {os.path.basename(out)} {len(y)/sr0:.1f}s trong {time.time()-t0:.0f}s", flush=True)
print(f"[{LANG}] xong {done} tệp", flush=True)
