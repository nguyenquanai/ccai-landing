# Claude Cowork AI Thực Chiến — Landing Page

## Bối cảnh dự án
Landing page bán ebook "Claude Cowork AI Thực Chiến" của tác giả Nguyễn Quân (gọi "sếp Quân").
Website LIVE tại https://nguyenquanai.vn, GitHub Pages, repo này (nguyenquanai/ccai-landing), branch main.
Domain qua Tenten.vn, hết hạn 26/06/2027.

## Cấu trúc file
- index.html — toàn bộ trang chủ (1 file, inline CSS + JS)
- gioi-thieu.html — trang "Về tôi" giới thiệu tác giả Nguyễn Quân (đã xong, xem mục Đã hoàn thành)
- assets/ — ảnh bìa, favicon
- CNAME — domain config, KHÔNG XÓA/SỬA trừ khi đổi domain

## Sản phẩm & giá (BẤT BIẾN — không tự đổi giá)
Tập 1: 119.000đ | Tập 2: 179.000đ | Tập 3: 219.000đ
Combo 3 tập: 399.000đ (gói chủ lực, tiết kiệm 118k) | Bản đầy đủ: 519.000đ

## Đã hoàn thành (KHÔNG cần làm lại)
- Modal đặt mua 3 bước (form → xác nhận → QR/tặng miễn phí), mở từ mọi nút mua trên trang
- Hệ thống Khuyến mãi tự động qua Google Sheet "Khuyến mãi" (Apps Script v11)
- Hệ thống Tặng miễn phí qua Google Sheet "Tặng miễn phí" (Apps Script v12)
- Đã bỏ cả ba nút "Đọc thử" theo yêu cầu chủ website vì nguồn đọc thử đã xóa; giữ nút mua và chương trình đăng ký miễn phí.
- Section "Bên trong từng tập có gì?" — đã gộp mục lục accordion, KHÔNG còn section mục lục riêng
- Logo header 2 dòng (icon Q + "Claude Cowork" / "AI Thực Chiến")
- GA4 đã chạy thật (G-LSDVNKJLVM), UTM tracking cho Facebook/Zalo/Google/TikTok Ads
- OG image đã sửa thành URL tuyệt đối (https://nguyenquanai.vn/assets/og-image.jpg)
- Footer đã điền đủ thông tin liên hệ thật (không còn placeholder)
- Trang `gioi-thieu.html` — trang "Về tôi" giới thiệu tác giả Nguyễn Quân, nội dung lấy cảm hứng từ https://nguyen-van-quan-udolx7d.gamma.site/ (học vấn, kinh nghiệm CNC Vina/APS/BKMECH, định hướng AI Agent & Automation, thế mạnh). Đã đồng bộ màu/font với trang chủ, có scroll reveal effect và timeline card nền cam nổi 3D nhẹ. Đã thêm tab "Giới thiệu" vào nav (desktop + mobile)

## Đang dở / sắp làm
- Facebook Pixel còn để placeholder 'FB_PIXEL_ID', chưa cài ID thật — chỉ cần khi chạy Facebook Ads

## Backend / hệ thống ngoài repo (KHÔNG nằm trong file này, chỉ tham khảo)
- Apps Script v12: https://script.google.com/macros/s/AKfycbwwQm4fftbg0WXXCnrIoG1_qkM_fxKbFu8vsWZa1hnhjrrWeGcqnXZObmH0QEnRHwjT/exec
- Google Sheet CCAI-Leads ID: 1TuUHkSc57z3u0_1enhEpxPdftx5dtYVpqCbKdW11Uoo (tabs: Leads, Content_Calendar, Tặng miễn phí, Khuyến mãi, Heyzine_Config, Reviews, Dashboard, Chi phí & Lợi nhuận, FAQ_Bot)
- SePay webhook + VietQR thanh toán
- Việc liên quan Google Sheets/Drive/GA4/Facebook nên làm ở claude.ai (có kết nối trực tiếp), KHÔNG làm ở Claude Code

## Quy tắc làm việc (BẮT BUỘC tuân thủ)
- Thay đổi lớn/rủi ro (đụng thanh toán, cấu trúc dữ liệu Apps Script): mô tả rõ trước, hỏi sếp Quân xác nhận "ok làm đi" trước khi code
- Thay đổi nhỏ/an toàn (CSS, text, thứ tự hiển thị): làm luôn không cần hỏi
- Trước khi sửa index.html: PULL bản mới nhất từ GitHub (git pull) — không dùng bản cache cục bộ cũ
- Sau khi sửa: kiểm tra HTML cân bằng thẻ, không trùng ID, JS hợp lệ, rồi mới commit + push
- Đổi URL Apps Script → phải nhắc cập nhật CẢ 2 nơi: SHEET_ENDPOINT trong index.html VÀ webhook SePay
- Luôn nói rõ đã đọc/kiểm tra thông tin từ nguồn nào (file local, GitHub, website live...) khi báo cáo cho sếp Quân
- Văn phong: tiếng Việt, gọi sếp Quân là "sếp Quân", chuyên nghiệp, thực chiến, không thổi phồng

## Phong cách thiết kế (bắt buộc giữ nhất quán)
Clean tech, nền kem/trắng ngà, chữ đen than, nhấn cam công nghệ. Font Be Vietnam Pro (nội dung),
EB Garamond + Caladea (riêng logo 2 dòng). Nhiều khoảng trắng, card gọn, responsive mobile tốt.

## Cập nhật tiếp tục bằng Codex
- Bộ đếm lượt xem đã tích hợp trên `index.html` và `gioi-thieu.html` qua `assets/page-views.js`. Mỗi lần tải tài liệu là một lượt xem, không phải khách duy nhất; không đếm localhost.
- Backend kiểm tra `action=tracking_config` trước khi nhận POST `action=page_view`, tránh request bộ đếm rơi vào luồng Leads của backend cũ.
- Tab `Thống kê truy cập`: ngày theo giờ Việt Nam, lượt xem trang chủ, Giới thiệu, tổng lượt xem. Hàm tạo biểu đồ `taoBieuDoTruyCap`, chiều rộng 450 px, đã được chủ website xác nhận kiểm tra OK.
- Mã Apps Script v13 được lưu tại `apps-script/Ma.gs`, hướng dẫn tại `apps-script/README.md`. GitHub không tự triển khai mã này vào Google Apps Script; giữ URL Web App và webhook SePay hiện có khi cập nhật.
- Kiểm tra mô phỏng: `node --test tests/page-views.cjs`. Không gửi đơn thử/email thử vào production để kiểm tra bộ đếm.

## Chương trình đọc miễn phí
- Chủ website đã duyệt luồng đăng ký miễn phí cho cả 3 tập, dùng bản Heyzine riêng; giữ nguyên cấu hình và quyền đọc khách mua. Tab `Heyzine_config_free` đã được chủ website tạo và xác nhận.
- Backend bổ sung `apps-script/FreeCampaign.gs`, hai nhánh action riêng trong `Ma.gs`; hướng dẫn tại `apps-script/FreeCampaign.md`. Chạy `setupFreeCampaign` tạo tab `Chương trình miễn phí` (mặc định TẮT) và `Đăng ký miễn phí`.
- BẬT với ngày trống chạy không giới hạn; có ngày thì áp dụng lịch giờ Việt Nam. Chỉ có một ngày thì áp dụng mốc đó; ngày sai không mở. Khách đăng ký không được ghi là đã thanh toán hoặc cộng doanh thu.
- Frontend `assets/free-campaign.js` và CSS riêng: chỉ hiện khi GET `free_campaign` xác nhận version 1/active; POST `register_free_campaign` trả JSON đọc được mới báo thành công. Không dùng no-cors để giả định email đã gửi.
- Không hardcode mật khẩu hoặc link đọc đầy đủ trong frontend/repository. Hết hạn đăng ký không tự khóa Heyzine: chủ website phải đóng/đổi mã riêng bản miễn phí.
- Test backend: `node --test tests/free-campaign.cjs tests/page-views.cjs`; kiểm tra browser dùng mock theo hướng dẫn. Chưa xác minh Google production; cần chủ website cập nhật Apps Script, chạy setup và nghiệm thu email thật.

- Chủ website đã xác nhận thêm FreeCampaign.gs, cập nhật Mã.gs và hoàn tất bước Apps Script. Mã.gs được đồng bộ từ bản chủ website gửi, biểu đồ hiện rộng 300 px. Frontend được đưa lên main; cần nghiệm thu đăng ký/email thật, Codex chưa trực tiếp truy cập được Google production.

- Đăng ký miễn phí: số điện thoại là bắt buộc trên form và trong registerFreeCampaign (cần đồng bộ FreeCampaign.gs lên deployment khi cập nhật). Chủ website đã xác nhận test luồng miễn phí và thay đổi ngày chương trình OK.

- Form miễn phí dùng thông báo Việt–Anh cho thiếu họ tên/email/điện thoại/đồng ý, sai định dạng, gửi thành công và lỗi; frontend tự kiểm tra để không phụ thuộc ngôn ngữ thông báo mặc định của trình duyệt.

- Giá trong câu chữ, thanh mua mobile và mức tiết kiệm Combo lấy theo tab Khuyến mãi qua `updatePriceText` (thuộc tính `data-price`, `data-combo-old`, `data-combo-saving`); khi thêm giá mới vào trang phải dùng các thuộc tính này, không ghi cứng. Kiểm tra: `node scripts/check-prices-browser.cjs`.

- Khung chat FAQ đọc câu hỏi từ `assets/faq-data.js` (nguồn gốc: tab FAQ_Bot), không gọi Apps Script và không ghi lại câu hỏi của khách. Sửa câu trả lời thì sửa file này; giá dùng ký hiệu như `{combo}`, không ghi cứng. Kiểm tra: `node scripts/check-faq-browser.cjs`.

- Tặng miễn phí cho bạn bè: chỉ hợp lệ khi khớp cả email, số điện thoại, gói và cột "Duyệt tặng" là "Tặng". Trang gửi `phone` trong yêu cầu `check_gift` và `claim_gift`; bỏ trường này thì không ai được tặng. Kiểm tra: `node scripts/check-paid-order-browser.cjs`.
