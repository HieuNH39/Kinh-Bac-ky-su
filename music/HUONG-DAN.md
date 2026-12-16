# Thư mục nhạc của Kinh Bắc Ký Sự

Ứng dụng phát nhạc từ thư mục này. Nút nốt nhạc ở góc trên bên phải mở danh sách bài.
Bài ghi ở mục `autoplay` (mặc định: **Khách đến chơi nhà**) tự phát khi mở ứng dụng.

## Thêm bài hát (quản trị viên)

1. Đặt tên tệp mp3 không dấu, không khoảng trắng, ví dụ `nguoi-oi-nguoi-o-dung-ve.mp3`.
   Bài mở đầu phải tên đúng là `khach-den-choi-nha.mp3`.
2. Trên GitHub, mở kho `Kinh-Bac-ky-su` → thư mục `music` → **Add file** → **Upload files** → kéo tệp mp3 vào → **Commit changes**.
3. Mở tệp `music/playlist.json` → bấm biểu tượng bút chì để sửa → thêm một mục cho bài mới, ví dụ:

```json
    {
      "id": "nguoi-oi-nguoi-o-dung-ve",
      "title": "Người ơi người ở đừng về",
      "kind": "Quan họ Bắc Ninh",
      "performer": "Tên nghệ sĩ hoặc nhóm",
      "file": "music/nguoi-oi-nguoi-o-dung-ve.mp3"
    }
```

   Các mục cách nhau bằng dấu phẩy. Thứ tự trong danh sách là thứ tự phát.
4. Khoảng 1–2 phút sau, tải lại ứng dụng là có bài mới.

## Lưu ý

- Chỉ dùng bản thu mà nhà trường được phép sử dụng (bản thu của trường, của nhóm, hoặc được nghệ sĩ hay đơn vị sở hữu cho phép) và ghi tên người trình bày.
- Mỗi tệp nên dưới 8 MB (mp3 128 kbps, khoảng 8 phút). GitHub không nhận tệp trên 100 MB.
- Trình duyệt điện thoại không cho tự phát âm thanh trước khi người dùng chạm vào trang. Vì vậy trên điện thoại, nhạc bắt đầu ở lần chạm đầu tiên.
