# WMS

ECOTECH 2A – Hệ thống quản lý kho vật tư & kho thành phẩm (WMS), bản trình bày v1.

Gồm hai phần chạy trên cùng một trang:

- **Hệ thống thao tác được như thật**: nhập kho, xuất kho, tồn kho, sơ đồ kho, kiểm kê, chất lượng (KCS/COA), truy xuất nguồn gốc & EUDR, báo cáo, danh mục, hệ thống và lộ trình triển khai.
- **Chế độ trình chiếu động** (nút TRÌNH CHIẾU) để giới thiệu quy trình cho khách hàng.

Toàn bộ số liệu là dữ liệu mẫu. Thao tác thử được lưu trong trình duyệt (localStorage); vào **Hệ thống → Cấu hình → Khôi phục dữ liệu mẫu** để bắt đầu lại.

## Chạy và build

Cần Node.js 18 trở lên.

```bash
npm install
npm run dev       # chạy thử tại http://localhost:5173
npm run build     # build ra thư mục dist/
npm run preview   # xem bản build
```

Khi build, Vite in cảnh báo `can't be bundled without type="module"` và `doesn't exist at build time` cho các file trong `public/`. Đây là chủ ý: code viết dạng script thường, Vite giữ nguyên và chép sang `dist/`.

## Triển khai

- **GitHub Pages (tự động)**: mỗi lần push lên `main`, workflow `.github/workflows/deploy.yml` build bằng Vite và đăng lên https://nguyenquochung03.github.io/WMS/. Lần đầu cần bật: *Settings → Pages → Source: GitHub Actions*.
- **Vercel / Netlify**: chọn framework *Vite*, build command `npm run build`, output `dist`.
- **GitHub Pages hoặc máy chủ web công ty**: đưa nội dung thư mục `dist/` lên. `vite.config.js` đặt `base: './'` nên chạy được cả ở đường dẫn con như `/WMS/`.

## Cấu trúc

```
index.html            trang chính
public/
  css/                app.css (giao diện chung), trace.css (truy xuất), present.css (trình chiếu)
  js/
    data.js           danh mục & dữ liệu mẫu
    codes.js          sinh mã vạch Code 128 và QR (không dùng thư viện ngoài)
    app.js            khung ứng dụng, nhập kho, xuất kho
    app2.js           tồn kho, sơ đồ kho, kiểm kê
    app3.js           chất lượng, báo cáo, danh mục, hệ thống, lộ trình
    docs.js           phiếu in, tem nhãn, quét mã
    trace.js          truy xuất nguồn gốc & EUDR
    embed.js          tương thích khi trang chạy trong khung nhúng
    present.js        chế độ trình chiếu
  assets/             logo
```

Icon (Font Awesome) và font Roboto tải từ CDN, nên máy trình chiếu cần có mạng.

---

© 2026 Công nghệ được phát triển bởi ECOTECH 2A, JSC
