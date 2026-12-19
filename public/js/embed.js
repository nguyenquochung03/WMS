/* =========================================================
   Tương thích khi chạy trong khung nhúng (bản trực tuyến):
   trình xem có thể bỏ qua prompt/confirm, lệnh in và tải file.
   Khi chạy trực tiếp trên máy, file này không làm gì.
   ========================================================= */
(function(){
  let framed = false;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (!framed) return;
  window.WMS_EMBED = true;

  /* Hộp thoại bị bỏ qua thì trả về ngay: coi như người dùng đồng ý / giữ giá trị mặc định */
  const P = window.prompt, C = window.confirm;
  window.prompt = function(m, d){
    const t = performance.now(); let r = null;
    try { r = P.call(window, m, d); } catch (e) {}
    return r == null && performance.now() - t < 60 ? (d ?? '') : r;
  };
  window.confirm = function(m){
    const t = performance.now(); let r = false;
    try { r = C.call(window, m); } catch (e) {}
    return r || performance.now() - t < 60;
  };

  /* In: báo cách in thay vì im lặng */
  window.print = function(){
    toast('Bản trực tuyến không cho phép lệnh in của trình duyệt. Mở bản trên máy để in hoặc lưu PDF.', 'warn');
  };

  /* Tải file: sao chép nội dung vào bộ nhớ tạm */
  window.downloadText = function(name, text){
    const done = () => toast(`Bản trực tuyến không tải được file – đã sao chép nội dung <b>${esc(name)}</b> vào bộ nhớ tạm`);
    try { navigator.clipboard.writeText(text).then(done, () => toast(`Không tải được <b>${esc(name)}</b> trên bản trực tuyến – dùng bản trên máy`, 'warn')); }
    catch (e) { toast(`Không tải được <b>${esc(name)}</b> trên bản trực tuyến – dùng bản trên máy`, 'warn'); }
  };
})();
