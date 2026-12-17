"""Ghi tools/newsite/media/<id>.json: bìa minh họa, mục minh họa trong thư viện ảnh, ảnh tự do bản quyền đã chọn."""
import io, json, os, sys, urllib.request
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "src"))
from _h import T, TODO
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
UA = "KinhBacKySu/3.9 (https://hieunh39.github.io/Kinh-Bac-ky-su/; student heritage app)"

def illus(site_id, pfx, name_vi, name_en):
    base = f"media/{site_id}/{pfx.lower()}-minh-hoa"
    cover = {"src": base + ".webp", "thumb": base + "-t.webp", "mid": base + "-m.webp"}
    item = {"src": base + ".webp", "thumb": base + "-t.webp",
            "caption": T(f"Tranh minh họa {name_vi} do ứng dụng vẽ (không phải ảnh chụp, không mô tả đúng kiến trúc thật)",
                         f"An illustration of {name_en} drawn by the app (not a photograph; not an accurate depiction)"),
            "alt": T(f"Tranh minh họa phong cách màu tranh Đông Hồ: {name_vi}", f"Đông Hồ–style illustration: {name_en}"),
            "credit": "Kinh Bắc Ký Sự (tranh minh họa)", "license": "CC BY 4.0", "url": "https://hieunh39.github.io/Kinh-Bac-ky-su/"}
    return cover, item

def commons_photo(site_id, slug, url, page, credit, license, cap_vi, cap_en):
    d = os.path.join(ROOT, "media", site_id); os.makedirs(d, exist_ok=True)
    raw = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60).read()
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    for suf, w in (("", 1400), ("-t", 480)):
        ww = min(w, im.width); im.resize((ww, round(im.height * ww / im.width)), Image.LANCZOS).save(os.path.join(d, f"{slug}{suf}.webp"), "WEBP", quality=80, method=5)
    return {"src": f"media/{site_id}/{slug}.webp", "thumb": f"media/{site_id}/{slug}-t.webp", "caption": T(cap_vi, cap_en), "alt": T(cap_vi, cap_en),
            "credit": credit, "license": license, "url": page}

SITES = [("chua-to", "CTO", "chùa Tổ", "Tổ Pagoda"), ("den-rong", "DR", "đền Rồng", "Rồng Temple"), ("chua-tam-son", "TS", "chùa Tam Sơn", "Tam Sơn Pagoda"),
         ("ngo-gia-tu", "NGT", "nhà lưu niệm Ngô Gia Tự", "the Ngô Gia Tự memorial house"), ("cao-lo-vuong", "CL", "đền Cao Lỗ Vương bên sông Đuống", "Cao Lỗ Vương temple by the Đuống"),
         ("dai-bai", "DBA", "làng đồng Đại Bái", "the Đại Bái bronze village"), ("keo-co-huu-chap", "HC", "hội kéo co Hữu Chấp", "the Hữu Chấp tug of war"),
         ("than-nhan-trung", "TNT", "đền thờ Thân Nhân Trung", "the Thân Nhân Trung temple"), ("lang-ho-ngo", "HN", "lăng đá họ Ngọ", "the Ngọ stone tomb"),
         # đợt 2
         ("chua-dan", "CDN", "chùa Dận", "Dận Pagoda"), ("duong-loi", "DL", "đình, đền Miễu Dương Lôi", "Dương Lôi communal house and Miễu Temple"),
         ("le-quang-dao", "LQD", "nhà lưu niệm Lê Quang Đạo", "the Lê Quang Đạo memorial house"), ("ho-ngo-vong-nguyet", "HNV", "nhà thờ năm tiến sĩ họ Ngô", "the temple of the five Ngô doctors"),
         ("hoang-ngu-phuc", "HNP", "sinh từ Hoàng Ngũ Phúc", "the Hoàng Ngũ Phúc shrine"), ("ky-dong", "KYD", "đền thờ Kỳ Đồng", "the Kỳ Đồng temple"),
         ("ngo-noi", "NN", "đình Ngô Nội", "Ngô Nội communal house"), ("phu-luu", "PL", "đình Phù Lưu và đường đá xanh", "Phù Lưu communal house and its stone lane"),
         ("trau-lo", "TLO", "đình và đền làng Sổ (Trâu Lỗ)", "the communal house and temple of Sổ village (Trâu Lỗ)"),
         ("kim-doi", "KDO", "nhà thờ họ và văn chỉ làng Kim Đôi", "the family halls and scholars' shrine of Kim Đôi"),
         ("song-khe", "SKH", "đền thờ Tiến sĩ Đào Toàn Bân, Song Khê", "the temple of Doctor Đào Toàn Bân, Song Khê"),
         ("am-vai", "AMV", "chùa Am Vãi trên núi Am Ni", "Am Vãi Pagoda on Am Ni mountain"),
         ("ho-mai-dao-vien", "HMA", "nhà thờ bốn Tiến sĩ họ Mai", "the hall of the four Mai doctors"),
         ("chua-cung-kiem", "CKM", "chùa Cung Kiệm", "Cung Kiệm Pagoda"),
         ("chua-dai-bi", "DBI", "chùa Đại Bi, quê Tam tổ Huyền Quang", "Đại Bi Pagoda, home of the Third Patriarch Huyền Quang"),
         ("chua-kem", "KEM", "chùa Kem dưới chân dãy Nham Biền", "Kem Pagoda below the Nham Biền range"),
         ("suoi-mo", "SMO", "đền Suối Mỡ", "the Suối Mỡ temples"),
         ("dinh-hoi-quan", "HQU", "đình Hồi Quan", "Hồi Quan communal house"),
         ("hoang-quoc-viet", "HQV", "nơi tưởng niệm Hoàng Quốc Việt", "the Hoàng Quốc Việt memorial"),
         ("giap-hai", "GHA", "nhà lưu bia Trạng nguyên Giáp Hải ở Đồi Cốc", "the Giáp Hải memorial at Đồi Cốc"),
         ("trang-me", "TME", "nhà thờ Trạng nguyên Nguyễn Giản Thanh", "the temple of Nguyễn Giản Thanh"),
         ("song-lieu", "SLI", "đình Liễu Khê, quê Nguyễn Gia Thiều", "Liễu Khê communal house, home of Nguyễn Gia Thiều"),
         ("dinh-dap-cau", "DCA", "đình Đáp Cầu bên sông Cầu", "Đáp Cầu communal house by the Cầu river"),
         ("nguyet-hang", "NHG", "đền và chùa Nguyệt Hằng", "Nguyệt Hằng temple and pagoda"),
         ("den-nguyen-thu", "NTU", "đền Nguyễn Thứ", "Nguyễn Thứ temple"),
         ("khan-dai-b", "BHO", "khán đài B sân vận động Bắc Giang", "grandstand B of Bắc Giang Stadium"),
         ("den-tran-thu-do", "TTD", "đền thờ Trần Thủ Độ ở Minh Phượng", "the Trần Thủ Độ temple in Minh Phượng"),
         ("bat-nha-huyen-dinh", "BNH", "phế tích chùa Bát Nhã trên dãy Huyền Đinh", "the Bát Nhã ruins on the Huyền Đinh range"),
         ("dinh-thep", "DTP", "đình Thép ở Yên Thế", "Thép communal house in Yên Thế"),
         ("chua-leo", "CLE", "chùa Lèo trên đồi Lèo", "Lèo pagoda on Lèo hill"),
         ("dinh-mao-dien", "MDD", "đình Mão Điền Đoài", "Mão Điền Đoài communal house"),
         ("den-tu-ha", "DHA", "đền Từ Hả thờ Thân Cảnh Phúc", "Từ Hả temple of Thân Cảnh Phúc"),
         ("chua-vong-nguyet", "VNG", "chùa Vọng Nguyệt bên sông Cầu", "Vọng Nguyệt pagoda by the Cầu river"),
         ("den-thanh-ha-thanh-lam", "ATH", "đền Thanh Hà và đền Thanh Lâm", "Thanh Hà and Thanh Lâm temples"),
         ("den-dam-cong-hieu", "DCH", "đền thờ Quốc sư Đàm Công Hiệu", "the temple of State Preceptor Đàm Công Hiệu"),
         ("den-trinh-nguyen", "TNG", "đền Trịnh Nguyễn", "Trịnh Nguyễn temple"),
         ("dinh-ha-tan-trung", "DHN", "đình Hả ở Tân Trung", "Hả communal house at Tân Trung"),
         ("dinh-dong-bich-dong", "DDG", "đình Đông ở Bích Động", "Đông communal house at Bích Động"),
         ("den-nguyen-cao", "NCA", "đền thờ Nguyễn Cao ở Cách Bi", "Nguyễn Cao's temple at Cách Bi"),
         ("qua-cam", "QCA", "cụm di tích làng Quả Cảm", "the Quả Cảm village relics"),
         ("dinh-cao-thuong", "CTH", "đình Cao Thượng", "Cao Thượng communal house"),
         ("chua-thong", "CTG", "chùa Thông ở Yên Thế", "Thông pagoda in Yên Thế"),
         ("dinh-noi-viet-lap", "DNI", "đình Nội ở Việt Lập", "Nội communal house at Việt Lập"),
         ("noi-due-dinh-ca", "NDU", "làng Đình Cả ở Nội Duệ", "Đình Cả village in Nội Duệ"),
         ("den-ngoc-lam", "NLA", "đền Ngọc Lâm", "Ngọc Lâm temple"),
         ("den-y-son", "YSN", "đền Y Sơn", "Y Sơn temple"),
         ("duong-huc-nguyen-duong-ho", "DHC", "làng Dương Húc và nhà thờ Nguyễn Đương Hồ", "Dương Húc village and Nguyễn Đương Hồ's shrine"),
         ("trang-liet-binh-ha", "TLI", "đền Trang Liệt và đền Bính Hạ", "Trang Liệt and Bính Hạ temples"),
         ("den-nghia-xa", "NXA", "đền Nghĩa Xá", "Nghĩa Xá temple"),
         ("lang-cam-giang", "CGI", "làng Cẩm Giang", "Cẩm Giang village"),
         ("chua-tu-giap", "TGI", "chùa Tứ Giáp ở Nhã Nam", "Tứ Giáp pagoda at Nhã Nam"),
         ("cum-di-tich-yen-phu", "YPH", "cụm di tích Yên Phụ", "the Yên Phụ relic cluster"),
         ("dinh-luong-xa", "LXA", "đình Lương Xá", "Lương Xá communal house"),
         ("dong-yen-dong-xa", "DPH", "đình Đông Yên và đình, đền Đông Xá", "Đông Yên and Đông Xá"),
         ("den-han-da", "HDA", "đền Hán Đà", "Hán Đà temple"),
         ("don-ho-chuoi-don-hom", "HCU", "đồn Hố Chuối và đồn Hom", "Hố Chuối and Hom forts"),
         ("dinh-tam-tao", "TTA", "đình Tam Tảo", "Tam Tảo communal house"),
         ("dinh-tu-phong", "TPH", "đình Từ Phong", "Từ Phong communal house"),
         ("dinh-hoa-dinh", "HOD", "đình Hòa Đình", "Hòa Đình communal house"),
         ("phu-man-cho", "PMA", "làng Phú Mẫn (Chờ)", "Phú Mẫn village (Chờ)")]
ONLY = set(sys.argv[1:])   # chỉ ghi các di tích được nêu (để trống = tất cả)
for sid, pfx, nvi, nen in SITES:
    if ONLY and sid not in ONLY: continue
    cover, item = illus(sid, pfx, nvi, nen)
    meta = {"cover": cover, "gallery": [item], "photos": {}}
    if sid == "ngo-gia-tu":
      try:
        ph = commons_photo(sid, "ngt-chan-dung", "https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/%C3%94ng_Ng%C3%B4_Gia_T%E1%BB%B1.jpg/250px-%C3%94ng_Ng%C3%B4_Gia_T%E1%BB%B1.jpg",
                           "https://commons.wikimedia.org/wiki/File:%C3%94ng_Ng%C3%B4_Gia_T%E1%BB%B1.jpg", "Không rõ tác giả (trước 1935)", "Public domain",
                           "Chân dung Ngô Gia Tự (1908 – 1935)", "Portrait of Ngô Gia Tự (1908–1935)")
        meta["photos"]["00"] = [ph, TODO("Cổng nhà lưu niệm Ngô Gia Tự", "Gate of the Ngô Gia Tự memorial house")]
      except Exception as e:
        print("bỏ qua ảnh chân dung:", e)
    json.dump(meta, open(os.path.join(os.path.dirname(__file__), "media", sid + ".json"), "w"), ensure_ascii=False, indent=1)
    print("ok", sid)
