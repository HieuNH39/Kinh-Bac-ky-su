# Hệ thống thiết kế Kinh Bắc Ký Sự (v3.16)

Nguồn gốc duy nhất: `css/tokens.css`. Mọi màu, cỡ chữ, khoảng cách, bo góc, bóng và chuyển động của ứng dụng (kể cả Đấu trường) lấy từ tệp này.

## 1. Tinh thần

- **Tranh Đông Hồ** cho ngôn ngữ thị giác: nền giấy điệp, mảng màu phẳng, viền mực khoẻ, dấu son.
- **Quan họ** cho cảm xúc: tím than, hồng điều, lá mạ. Các màu này chỉ điểm xuyết (ô biểu tượng, quai nón), không phủ cả trang.
- **Công nghệ hiện đại** cho cách thể hiện: bố cục thoáng, kính mờ ở thanh điều hướng và trình phát, chuyển động ngắn và mềm.

Nguyên tắc: một điểm nhấn mạnh cho mỗi màn hình (nón quai thao ở trang chủ, ảnh bìa ở trang di tích, dấu son ở hộ chiếu). Phần còn lại giữ yên. Không thêm hoạ tiết lên mọi thẻ. Hoạ tiết đình làng ở nền chỉ hiện ở trang chủ.

## 2. Màu

### Màu gốc (chỉ dùng để định nghĩa màu ngữ nghĩa)

| Token | Mã | Tên |
|---|---|---|
| `--dh-giay` | #F4EBD5 | giấy điệp |
| `--dh-son` | #B52D26 | đỏ son |
| `--dh-hoe` | #E5B94F | vàng hoa hòe |
| `--dh-la` | #527B45 | xanh lá dân gian |
| `--dh-cham` | #263E55 | xanh chàm |
| `--qh-tim` | #59435E | tím than quan họ |
| `--qh-hong` | #A94D5C | hồng điều |
| `--dh-muc` | #28251F | mực tàu |

### Màu ngữ nghĩa (dùng trong thành phần)

| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `--color-background` | #F4EBD5 | #1A1814 | nền trang |
| `--color-background-sunken` | #EBE0C6 | #14120F | rãnh, nền chìm, ô chờ ảnh |
| `--color-surface` | #FBF6EA | #24211C | thẻ |
| `--color-surface-elevated` | #FFFCF4 | #2E2A24 | bảng chọn, hộp thoại, bảng trên bản đồ |
| `--color-text` | #28251F | #F1E8D3 | chữ chính |
| `--color-text-muted` | #635A4D | #BCB19D | chữ phụ |
| `--color-border` / `-strong` | mực 11% / #D9CBAB | giấy 12% / #4A4238 | viền |
| `--color-primary` | #B52D26 | #B8342B | **nền** nút chính |
| `--color-primary-hover` / `-active` | #94231D / #7C1C17 | #CC4236 / #A12B23 | trạng thái nút chính |
| `--color-on-primary` | #FFFFFF | #FFFFFF | chữ trên nút chính |
| `--color-primary-ink` | #B52D26 | #EC7A65 | **chữ, biểu tượng** màu son trên nền |
| `--color-secondary` | #263E55 | #9DB8D4 | xanh chàm |
| `--color-accent` | #E5B94F | #E9C468 | điểm nhấn vàng (không dùng làm màu chữ trên nền sáng) |
| `--color-success` / `-fill` | #3F6B33 / #527B45 | #93C283 / #4F7A42 | đã nghe, đã đến (chữ / nền) |
| `--color-warning` | #82540C | #E8BD62 | cảnh báo |
| `--color-danger` | #A3241D | #FF907F | lỗi, xoá |
| `--color-info` | #263E55 | #9DB8D4 | thông tin |

Mỗi màu trạng thái có thêm `-subtle` (nền nhạt đi kèm). Trạng thái chung: `--color-hover`, `--color-pressed`, `--color-focus`, `--color-disabled-bg`, `--color-disabled-text`.

**Vì sao tách `primary` và `primary-ink`:** ở chế độ tối, đỏ son đậm vẫn giữ làm nền nút (chữ trắng đọc rõ), còn chữ màu son phải sáng hơn mới đủ tương phản trên nền mực.

### Tương phản (WCAG 2.2 AA, đã đo)

| Cặp | Sáng | Tối |
|---|---|---|
| chữ chính / nền | 12,9 | 14,5 |
| chữ phụ / nền | 5,7 | 8,4 |
| chữ son / nền | 5,3 | 6,4 |
| chữ trắng / nút chính | 6,2 | 5,9 |
| chữ trắng / nút xanh lá (đã nghe) | 4,9 | 5,0 |
| xanh lá (chữ) / nền | 5,3 | 8,7 |
| lỗi / nền | 6,3 | 8,1 |

### Chế độ sáng / tối

Thuộc tính `data-mode="light|dark"` trên `<html>`. Đoạn mã đầu `index.html` đặt nó trước khi vẽ trang (không nhấp nháy). Sau đó `applyMode()` trong `js/core.js` giữ nó đúng: theo giao diện của máy khi người dùng chọn "Theo máy", và tự đổi khi máy đổi. Không viết thêm quy tắc riêng cho `data-theme`. Mọi chỉnh sửa cho nền tối dùng `:root[data-mode="dark"] …`.

### Tên cũ

Các biến từ v3.4–v3.15 (`--giay-50`, `--son-600`, `--muc-900`, `--cham-700`, `--kinh`…) vẫn dùng được: cuối `tokens.css` trỏ chúng về màu ngữ nghĩa. Khi viết mã mới, dùng tên `--color-*`.

## 3. Chữ

| Vai trò | Phông | Token cỡ |
|---|---|---|
| Tên ứng dụng (trang chủ) | Great Vibes / Dancing Script | riêng (co theo bề rộng) |
| Chữ logo ở danh mục trái | Lobster | riêng |
| Display, H1, H2 | Cormorant Garamond 700 | `--text-display`, `--text-h1`, `--text-h2` |
| H3, H4, nội dung, giao diện | Be Vietnam Pro 400–700 | `--text-h3` … `--text-caption` |
| Nút | Be Vietnam Pro 600 | `--text-button` |
| Thanh điều hướng dưới | Be Vietnam Pro 600 | `--text-nav` |

Tiếng Hàn, Trung, Thái: H1/H2 tự chuyển sang Be Vietnam Pro/phông hệ thống vì Cormorant không có các chữ này.

Chữ viết tay chỉ dùng cho tên ứng dụng và câu hát quan họ, không dùng cho đoạn văn.

Chiều dài dòng đọc tối đa khoảng 66–72 ký tự (`--measure`). Khoảng dòng của bài thuyết minh là 1,75.

## 4. Khoảng cách, bo góc, bóng

- **Khoảng cách:** thang 4 px, `--space-1` (4) đến `--space-16` (64). Lề trang `--gutter` 16 px; từ 1024 px trở lên là 32 px.
- **Bo góc:**

  | Token | Cỡ | Dùng cho |
  |---|---|---|
  | `--radius-xs` | 6 | nhãn nhỏ |
  | `--radius-sm` | 10 | ô nhập |
  | `--radius-md` | 14 | tab, ảnh nhỏ |
  | `--radius-lg` | 20 | thẻ |
  | `--radius-xl` | 28 | ảnh bìa, hộ chiếu |
  | `--radius-pill` | tròn hẳn | nút, chip, ô tìm kiếm |
  | `--radius-frame` | 3 | khung tranh Đông Hồ |

- **Bóng:** `--shadow-1` cho thẻ, `--shadow-2` khi rê chuột, `--shadow-3` cho bảng nổi và thông báo. Kính mờ: `--glass`, `--glass-strong`, `--glass-edge`, `--glass-shadow`, `--glass-blur`.
- **Lớp chồng:** `--z-sticky` 20 … `--z-modal` 200. Không đặt số z-index tuỳ tiện.

## 5. Chuyển động

`--dur-fast` 120 ms (bấm, rê chuột), `--dur-base` 200 ms, `--dur-slow` 320 ms (ngăn kéo, thông báo). Đường cong `--ease-lua` (như dải lụa: vào nhanh, dừng mềm).

Chỉ chuyển động khi người dùng thao tác, cùng một vài khoảnh khắc nhận diện: vành nón quay, nét hoa văn dưới tên ứng dụng, mây trôi rất chậm. Máy bật "giảm chuyển động" thì tất cả đứng yên.

## 6. Thành phần

| Thành phần | Lớp CSS | Ghi chú |
|---|---|---|
| Nút | `.btn` + `.primary` / `.secondary` / `.ghost` / `.kinh` / `.danger` / `.is-on`, cỡ `.small`, `.block` | cao tối thiểu 44 px; `[disabled]` dùng màu vô hiệu |
| Nút biểu tượng | `.icon-btn` | 44 px (40 px trên thanh trên) |
| Hàng công cụ | `.toolbar` | điện thoại: lưới 4 ô biểu tượng trên chữ; máy tính: hàng nút |
| Chip lọc | `.chip[aria-pressed]` + `.dot` màu tuyến | chọn: nền mực, chữ giấy |
| Phân đoạn | `.seg` | kiểu iOS |
| Tab | `.tabs [role=tab]` + `[role=tabpanel]` | phím ← → Home End |
| Tìm kiếm | `.search` (+ `.glass` trên bản đồ), `.search-clear` | |
| Thẻ | `.card`, `.card.framed` (góc khung Đông Hồ) | thẻ là liên kết thì nổi nhẹ khi rê chuột |
| Thẻ di tích | `.site-item` | ảnh tròn như mặt nón |
| Thẻ tuyến | `.route-card` | |
| Thẻ nghe tiếp | `.continue` | |
| Dải thông tin | `.meta-strip` | |
| Dấu son, huy hiệu | `stampSvg()`, `.stamp`, `.badge` | |
| Thanh tiến độ | `.progress`, `.ph-bar`, `.quiz-progress` | |
| Trình phát | `.mini` | |
| Trạng thái trống | `.empty-state` | biểu tượng, lời hướng dẫn, nút hành động |
| Khung chờ | `.boot` `.sk` | |
| Thông báo | `toast()` → `.toast` | role=status |
| Băng báo | `.banner` | |
| Chốt bản đồ | `.pin` (`--rc` = màu tuyến) | nhìn xa (dưới mức 11) là chấm 14 px |
| Bảng thông tin bản đồ | `.pop-site`, `.popup-actions` | |
| Dòng thời gian | `.timeline` | |
| Mở rộng / thu gọn | `details.card` | |
| Đầu trang | `.page-head` | H1 + mô tả |

## 7. Bố cục theo bề rộng

| Bề rộng | Bố cục |
|---|---|
| dưới 600 | thanh dưới nổi, thanh trên gọn (trang con chỉ hiện logo) |
| 600–1099 | như điện thoại; danh mục trái là ngăn kéo |
| từ 1024 | điều hướng chuyển lên thanh trên, nội dung rộng 1120 px |
| từ 1100 | danh mục trái gắn cố định, có thể ẩn/hiện; khi danh mục hiện thì thanh trên bỏ dãy liên kết trùng |

## 8. Khi thêm màn hình mới

1. Dùng `.wrap.page` và `<header class="page-head"><h1>…</h1></header>`.
2. Chỉ dùng token `--color-*`, `--space-*`, `--radius-*`. Không viết mã màu cứng, trừ màu của dữ liệu (màu tuyến trong `data/index.json`).
3. Kiểm tra ở 320, 390, 768, 1280, 1600 px, ở cả nền sáng và tối, không tràn ngang.
4. Chữ mới phải có đủ 5 thứ tiếng: `js/i18n.js` (vi, en, ko), `js/i18n-zh.js`, `js/i18n-th.js`.
5. Thêm tệp mới vào `SHELL` trong `sw.js` và tăng `VERSION`.
