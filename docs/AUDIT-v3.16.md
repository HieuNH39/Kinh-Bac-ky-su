# Báo cáo audit và đại tu giao diện – Kinh Bắc Ký Sự v3.16 (24/12/2026)

## 1. Kiến trúc hiện tại

- **Kiểu ứng dụng:** PWA tĩnh trên GitHub Pages, không có bước build cho giao diện. Nội dung được dựng sẵn bằng `tools/newsite`.
- **Định tuyến:** theo dấu `#` trong `js/app.js`. Trang được vẽ thành chuỗi HTML trong `views-a.js` (trang chủ, bản đồ, tuyến, di tích, điểm dừng, tất cả di tích) và `views-b.js` (đố vui, hộ chiếu, lịch, ẩm thực, lịch trình, lớp học, cài đặt, giáo viên, QR, sơ đồ). Sơ đồ nằm ở `sodo.js`, Đấu trường ở `arena*.js` (tải khi mở).
- **Dữ liệu:**
  - `data/index.json`: danh mục 100 di tích, 8 tuyến, ẩm thực, thông tin ứng dụng.
  - `data/sites/<mã>.json`: từng di tích.
  - `data/arena.json`: dữ liệu Đấu trường.
- **Trạng thái người dùng:** `localStorage`, tiền tố `hl2:` (cài đặt, tiến độ, nhật ký, bản nháp). Danh mục trái dùng khoá `kb:sideHidden`.
- **Ngoại tuyến:** `sw.js`.
  - Mã nguồn và JSON: lấy mạng trước, lưu dự phòng.
  - Ảnh và phông: lấy bản đã lưu trước.
  - Di tích tải về: bộ nhớ `hl-site-<mã>`.
  - Ô bản đồ: lưu tối đa 400 ô.
- **Đa ngôn ngữ:** `i18n.js` (vi, en, ko); `i18n-zh.js`, `i18n-th.js` tải khi chọn.

## 2. Những gì đang tốt và được giữ nguyên

- Nội dung đã kiểm duyệt, nguồn tư liệu, tách bạch thần tích với sử liệu.
- Mã di tích và điểm dừng, toạ độ, tuyến, âm thanh, video, câu đố, hộ chiếu, QR, sơ đồ, Đấu trường, chế độ lớp học, công cụ giáo viên, lịch lễ hội âm lịch.
- Nhận diện: logo, nón quai thao quay, tên viết tay, khung tranh Đông Hồ quanh ảnh, dấu son.
- Hiệu năng nền: không có framework; ảnh có cỡ nhỏ và vừa; phông chia theo bảng chữ.

Không xoá tính năng nào, không đổi cấu trúc dữ liệu, không thêm thư viện.

## 3. Vấn đề phát hiện và cách xử lý

| Mức | Vấn đề | Xử lý |
|---|---|---|
| P0 | Chế độ "Theo máy" (mặc định) trên máy để nền tối: các quy tắc tối chỉ viết cho lựa chọn "Tối", nên chữ hướng dẫn và nút + − ở trang sơ đồ thành chữ sáng trên nền sáng, gần như vô hình. Trình phát và viền thẻ sơ đồ cũng sai màu. | Một thuộc tính `data-mode` duy nhất do mã tính từ lựa chọn và giao diện máy (tự đổi theo máy). Mọi quy tắc tối viết lại theo nó. |
| P1 | Trang chủ liệt kê cả 100 di tích; không có chỗ nào tìm được di tích theo tên. | Trang Tất cả di tích (#/sites): tìm không cần dấu, xếp theo mức khớp, lọc tuyến và xếp hạng, sắp xếp, trạng thái trống. Trang chủ chỉ còn di tích tiêu biểu (hoặc 6 nơi gần nhất khi bật định vị) và ô tìm kiếm. |
| P1 | Bản đồ nhìn toàn vùng: 100 chốt 30 px chồng lên nhau; bảng thông tin nền trắng cứng, chữ phụ chìm ở nền tối; không tìm được trên bản đồ. | Nhìn xa (dưới mức 11): chấm màu tuyến 14 px. Ô tìm có gợi ý, bay tới và mở bảng thông tin. Bảng có ảnh và theo nền sáng/tối. Nút Danh sách sang #/sites. |
| P1 | Thẻ tuyến ở trang chủ và trang Tuyến in tên mọi di tích (tuyến dài hơn 20 nơi): thẻ cao cả màn hình. | Thẻ ghi số di tích và 3 di tích đầu. |
| P1 | Nút "Xoá toàn bộ dữ liệu" xoá ngay sau một lần bấm, mất cả hộ chiếu. | Phải bấm lần thứ hai trong 4 giây. |
| P2 | Màu viết cứng rải rác (lối tắt, danh mục trái, Đấu trường); hai khối biến tối trùng nhau; 3 kiểu tên biến. | `css/tokens.css`: màu gốc, màu ngữ nghĩa sáng/tối, trạng thái, chữ, khoảng cách, bo góc, bóng, chuyển động, lớp chồng. Tên biến cũ được trỏ về màu ngữ nghĩa. |
| P2 | Màn rộng: dãy liên kết trên thanh trên lặp lại danh mục trái. Điện thoại: tên ứng dụng bị cắt "Kinh Bắc K…" khi có nút quay lại. | Bỏ dãy trùng khi danh mục hiện. Trang con trên điện thoại chỉ hiện logo. |
| P2 | Hoạ tiết đình làng ở nền chạy ngang dưới chữ ở trang đọc. | Hoạ tiết chỉ ở trang chủ, độ đậm giảm một nửa. |
| P2 | Trang điểm dừng: nút nghe nằm dưới ảnh, phải cuộn mới thấy. | Đưa khung nghe lên ngay dưới tiêu đề. |
| P2 | Trang di tích: 2 hàng nút ngang nhau, không rõ đâu là việc chính. | Nút nghe là hàng chính. Chỉ đường, đố vui, tải về, chia sẻ thành hàng công cụ (điện thoại: lưới 4 ô). Thêm dải thông tin nhanh (số điểm, thời gian, số câu đố, số ảnh). |
| P2 | Tab di tích thiếu ARIA, không dùng được phím mũi tên. | Đủ `tablist`/`tab`/`tabpanel`, phím ← → Home End. |
| P2 | Trang Thêm thiếu Đấu trường; không tách khách tham quan, học sinh, thầy cô. | Chia nhóm Khám phá / Đi tham quan / Học và chơi / Dành cho thầy cô / Ứng dụng. |
| P2 | Tiêu đề thẻ trình duyệt luôn giống nhau. Không có nút bỏ qua đến nội dung. Chuyển trang không đưa trình đọc màn hình tới nội dung mới. | Tiêu đề theo trang; nút bỏ qua; đưa con trỏ về nội dung. |
| P2 | Không có thẻ Open Graph; Đấu trường, tiếng Trung, tiếng Thái chưa được lưu sẵn để dùng ngoại tuyến. | Thêm Open Graph, JSON-LD. Thêm các tệp đó vào bộ lưu sẵn của service worker. |
| P3 | Tiêu đề trang không thống nhất (nơi H1, nơi H2 nhỏ); hộ chiếu chỉ báo trạng thái bằng ○/✓; thông báo lỗi trơn. | Mọi trang có `page-head` + H1 Cormorant Garamond. Hộ chiếu có thanh tiến độ, đếm theo tuyến, biểu tượng kèm chữ. Trạng thái trống/lỗi có biểu tượng, lời hướng dẫn và nút. |

## 4. Tệp đã thay đổi

| Tệp | Thay đổi |
|---|---|
| `css/tokens.css` | mới |
| `css/app.css` | dùng token; thành phần mới; bỏ hai khối biến cũ |
| `css/arena.css` | dùng token; bỏ quy tắc tối trùng |
| `index.html` | token, chế độ tối sớm, Open Graph, JSON-LD, nút bỏ qua, khung chờ |
| `sw.js` | v3-16, thêm tệp lưu sẵn |
| `js/core.js` | `applyMode()` |
| `js/app.js` | route #/sites, tiêu đề trang, con trỏ, lỗi có hướng dẫn |
| `js/ui.js` | tìm không dấu, biểu tượng search, list |
| `js/views-a.js` | trang chủ, #/sites, bản đồ, tuyến, di tích, điểm dừng |
| `js/views-b.js` | hộ chiếu, Thêm, cài đặt, đầu trang |
| `js/shell.js` | màu từ token, thêm mục Tất cả di tích |
| `js/i18n.js`, `js/i18n-zh.js`, `js/i18n-th.js` | 25 chữ mới × 5 thứ tiếng |
| `data/index.json` | chỉ phần `about`: phiên bản 3.16, nhật ký |
| `CHANGELOG.md`, `docs/` | cập nhật |

## 5. Kiểm thử đã chạy (Chrome không giao diện, máy chủ tĩnh)

- **Kiểm tra nhanh 22 trang × 5 thứ tiếng:** không lỗi, không lộ mã chữ.
- **Đấu trường:** không lỗi.
- **100 di tích:** đủ đố vui và sơ đồ, không lỗi.
- **Tính năng mới:**
  - "den do" tìm ra Đền Đô đứng đầu; không có kết quả thì hiện trạng thái trống, nút xoá bộ lọc chạy.
  - Lọc tuyến kết hợp xếp hạng đúng; địa chỉ trang giữ bộ lọc.
  - Tìm "phu man" trên bản đồ: Phú Mẫn đứng đầu, bay tới và mở bảng.
  - Thẻ Nghe tiếp trỏ đúng điểm kế tiếp.
  - Tab chuyển bằng phím mũi tên.
  - Đổi Tối/Sáng ở Cài đặt đổi `data-mode`.
  - Nút xoá cần bấm hai lần.
  - Nút bỏ qua đưa tới nội dung.
- **Không tràn ngang:** 23 trang ở 320, 375, 768, 1024, 1280, 1600 px.
- **Âm thanh:** phát, sang điểm sau bằng trình phát, mã QR hiện đúng.
- **Ngoại tuyến:** service worker kiểm soát trang. Tắt mạng vẫn mở được trang chủ và di tích đã xem. Di tích chưa tải hiện hướng dẫn.
- **Ảnh chụp đối chiếu:** sáng, tối, tối theo máy, ở 390 và 1440 px.
- **Lỗi bảng điều khiển duy nhất:** `music/khach-den-choi-nha.mp3` chưa có (thầy tự tải nhạc lên).

**Chưa kiểm được:**

- Lighthouse.
- Safari iOS và điện thoại Android thật.
- GPS ngoài thực địa.
- Trình đọc màn hình thật (VoiceOver, TalkBack).

## 6. Còn tồn tại, đề xuất làm tiếp

1. Tải nhạc `khach-den-choi-nha.mp3` lên (thầy).
2. 477 ảnh còn thiếu (ô "chờ ảnh") là việc nội dung, không phải giao diện.
3. Do GitHub Pages là trang tĩnh, đường dẫn có dấu `#`: khi chia sẻ một di tích lên Facebook/Zalo, ảnh xem trước vẫn là biểu tượng ứng dụng. Muốn mỗi di tích có ảnh riêng thì cần dựng sẵn trang HTML cho từng di tích (việc lớn, cần thầy quyết).
4. Trang Ẩm thực: dãy liên kết "gần các di tích" còn dày; có thể gom thành chip.
5. Dấu son "chưa có" ở hộ chiếu khá mờ (giữ như cũ để dấu đã nhận nổi bật).
6. Bản đồ chưa gom cụm điểm thật sự (cần thư viện); hiện dùng chấm nhỏ khi nhìn xa.
7. Nên chạy Lighthouse và thử trên máy thật trước vòng thi.

## 7. Rà soát lại (v3.17, 24/12/2026)

Quét axe-core 24 trang (nền sáng/tối 390 px, nền sáng 1440 px) và Lighthouse trên web thật. Mục 5 trước đây chưa phát hiện các lỗi sau, nay đã sửa:

- **P0:** di tích đã tải về máy không phát âm thanh khi mất mạng, do service worker bỏ qua yêu cầu Range. Nay trả đoạn 206 từ bản đã lưu.
- **P1:** tải thiếu tệp vẫn báo "đã tải". Hộ chiếu ghi "Đã đến" cho nơi chưa đến.
- **P2:** chữ trắng trên nền vàng (tuyến 4, thẻ Thử thách ngày) chỉ đạt tương phản khoảng 2,6; thiếu nhãn ở biểu mẫu giáo viên, ô sắp xếp, logo; mở thẳng tab không cuộn tới tab.

Còn lại: các chốt bản đồ chồng nhau khi nhìn xa (đã có Danh sách thay thế).
