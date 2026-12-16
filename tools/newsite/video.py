"""Video giới thiệu ngắn cho di tích bổ sung: thuyết minh mở đầu (tiếng Việt) trên tranh bìa, chuyển động phóng chậm,
tên di tích hiện trong 6 giây đầu. Phụ đề VI/EN gắn riêng trong ứng dụng (vttText), không in vào hình.
  python3 video.py <id> [...]
"""
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
FONT = "/home/claude/work/gf/BeVietnamPro-SemiBold.ttf"
FONT2 = "/home/claude/work/gf/BeVietnamPro-Medium.ttf"


def title_png(name, sub, path):
    im = Image.new("RGBA", (1280, 720), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f1 = ImageFont.truetype(FONT, 46); f2 = ImageFont.truetype(FONT2, 26)
    w = max(d.textlength(name, font=f1), d.textlength(sub, font=f2)) + 72
    d.rounded_rectangle((48, 560, 48 + w, 676), 14, fill=(31, 58, 92, 225))
    d.rectangle((48, 560, 58, 676), fill=(168, 50, 42, 255))
    d.text((82, 574), name, font=f1, fill=(250, 244, 230, 255))
    d.text((84, 632), sub, font=f2, fill=(226, 178, 63, 255))
    im.save(path)


def make(site_id):
    d = json.load(open(os.path.join(ROOT, "data/sites", site_id + ".json")))
    intro = d["stops"][0]["id"]
    audio = os.path.join(ROOT, f"audio/{intro}-vi.mp3")
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", audio],
                               capture_output=True, text=True).stdout.strip())
    cover = os.path.join(ROOT, d["cover"]["src"])
    big = f"/tmp/v-{site_id}-bg.png"
    im = Image.open(cover).convert("RGB"); h = round(im.width * 9 / 16); top = (im.height - h) // 2
    im.crop((0, top, im.width, top + h)).resize((1920, 1080), Image.LANCZOS).save(big)
    tp = f"/tmp/v-{site_id}-title.png"; title_png(d["name"]["vi"], "Kinh Bắc Ký Sự – thuyết minh di sản", tp)
    n = int(dur * 25) + 1
    out = os.path.join(ROOT, f"video/{site_id}.mp4"); tmp = out[:-4] + ".tmp.mp4"
    fc = (f"[0:v]zoompan=z='1+0.07*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s=1280x720:fps=25,setsar=1,format=yuv420p[bg];"
          f"[1:v]format=rgba,loop=loop=150:size=1:start=0,setpts=N/25/TB,fade=t=in:st=0.3:d=0.6:alpha=1,fade=t=out:st=5.2:d=0.8:alpha=1[tt];"
          f"[bg][tt]overlay=0:0:eof_action=pass,fade=t=in:st=0:d=0.6,fade=t=out:st={dur - 0.8:.2f}:d=0.8[v]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", big, "-i", tp, "-i", audio, "-filter_complex", fc, "-map", "[v]", "-map", "2:a",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-pix_fmt", "yuv420p", "-r", "25",
                    "-c:a", "aac", "-b:a", "64k", "-ac", "1", "-shortest", "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, out)
    print(site_id, f"{dur:.1f}s", os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__":
    for s in sys.argv[1:]: make(s)
