/* =========================================================
   ECOTECH 2A WMS v1 – TRÌNH CHIẾU ĐỘNG
   Khung theo "Slide chiếu" nhà máy số của Ecotech 2A:
   sơ đồ luồng phía trên · khung minh họa động · khung chi tiết (Điểm nhấn + Nhập liệu)
   tự chạy, dừng/chạy, quay lại/tiếp theo, chương, phím tắt, vuốt, toàn màn hình
   ========================================================= */
'use strict';

const Present = (() => {
  const AUTO = 9000;
  let idx = 0, timer = null, playing = true, hist = [];

  const truck = (c='#0b7046', load='#f59e0b') => `<svg class="truck" viewBox="0 0 180 80"><rect x="2" y="10" width="112" height="48" rx="4" fill="${load}" stroke="#78350f" stroke-width="2"/><rect x="10" y="18" width="96" height="6" fill="rgba(255,255,255,.35)"/><path d="M116 24h34l22 20v14h-56z" fill="${c}"/><rect x="128" y="29" width="22" height="14" rx="2" fill="#bae6fd"/><circle cx="34" cy="64" r="11" fill="#111"/><circle cx="34" cy="64" r="4" fill="#9ca3af"/><circle cx="148" cy="64" r="11" fill="#111"/><circle cx="148" cy="64" r="4" fill="#9ca3af"/></svg>`;
  const D = (i, base=0.15, step=0.18) => `--d:${(base+i*step).toFixed(2)}s`;
  const cu = (v, dec=0, suf='') => `<span class="count-up" data-cu="${v}" data-dec="${dec}" data-suf="${suf}">0</span>`;

  /* ---------------- CÁC BƯỚC ---------------- */
  const STEPS = [
  /* ===== MỞ ĐẦU ===== */
  {id:'pain',lane:'intro',node:{name:'Thực trạng',sub:'thường gặp',icon:'fa-triangle-exclamation'},
   title:'Thực trạng quản lý kho thường gặp',sub:'Sổ tay, Excel rời rạc – số liệu chậm và khó kiểm chứng',
   scene:()=>`<div class="paper-scene"><div class="paper p1"><i></i><i></i><i style="width:60%"></i><i></i></div><div class="paper p2"><i></i><i style="width:70%"></i><i></i><i></i></div><div class="paper p3"><i></i><i></i><i style="width:50%"></i></div><div class="paper xl"><i style="margin-top:6px"></i><i></i><i></i></div>
      <span class="qmark" style="left:20%;top:12px">?</span><span class="qmark" style="left:56%;top:110px;animation-delay:.6s">?</span><span class="qmark" style="left:86%;top:26px;animation-delay:1.1s">?</span></div>
     <div class="pain"><div class="col bad"><h5><i class="fa-solid fa-circle-xmark"></i>Cách làm thủ công</h5>
      ${['Sổ tay + Excel riêng từng kho – số liệu lệch nhau','Không biết hàng đang nằm ô nào – mất thời gian tìm','Thuốc BVTV, hóa chất hết hạn mới phát hiện','Truy xuất lô xuất khẩu về vùng trồng mất nhiều ngày'].map((t,i)=>`<div class="it" style="${D(i,.3)}"><i class="fa-solid fa-xmark"></i>${t}</div>`).join('')}</div>
      <div class="mid"><div><i class="fa-solid fa-arrow-right"></i></div></div>
      <div class="col good"><h5><i class="fa-solid fa-circle-check"></i>Với hệ thống WMS</h5>
      ${['Một nguồn dữ liệu cho 3 kho, cập nhật tức thời','Sơ đồ kho + mã QR từng ô, tìm hàng trong vài giây','Cảnh báo hạn dùng, xuất FEFO tự động','Truy xuất 1 cú bấm: lô → mẻ → vùng trồng (EUDR)'].map((t,i)=>`<div class="it" style="${D(i,1.2)}"><i class="fa-solid fa-check"></i>${t}</div>`).join('')}</div></div>`,
   points:[['Chi phí ẩn nằm ở chênh lệch tồn kho','Hàng thất thoát, mua thừa, mua thiếu – chỉ lộ ra khi kiểm kê cuối năm'],['Yêu cầu EUDR từ 2025–2026','Khách hàng EU đòi tọa độ vùng trồng cho từng lô cao su'],['3 kho – 3 cách ghi chép','Nông trường sầu riêng và nhà máy cao su có nghiệp vụ rất khác nhau']],
   fields:[['Kho đang quản lý','3 kho'],['Hình thức hiện tại','Sổ tay / Excel'],['Kiểm kê','Cuối kỳ, dừng kho'],['Truy xuất','Thủ công']],
   try:{page:'home',label:'Xem trang chủ hệ thống'}},
  {id:'sol',lane:'intro',node:{name:'Giải pháp',sub:'1 nền tảng',icon:'fa-lightbulb'},
   title:'Giải pháp: WMS cho kho vật tư & kho thành phẩm',sub:'3 kho · 12 phân hệ · 9 vai trò · chạy trên máy tính và điện thoại',
   scene:()=>{const n=w=>new Set(S.stock.filter(l=>l.wh===w).map(l=>l.item)).size;const c=w=>S.cells.filter(x=>x.wh===w).length;
     return `<div class="sc-grid sc-g3">${WAREHOUSES.map((w,i)=>`<div class="whc w${i+1}" style="${D(i,.2,.25)}"><i class="fa-solid ${w.ico} big"></i><b>${esc(w.name)}</b><small>${esc(w.place)}</small><div class="n">${cu(n(w.id))} <small style="display:inline;font-size:13px">mã hàng · ${c(w.id)} ô</small></div></div>`).join('')}</div>
     <div class="modchips">${['Nhập kho','Xuất kho','Tồn kho','Sơ đồ kho','Kiểm kê','Điều chuyển','Vật tư – hóa chất','KCS & COA','Bồn latex','Truy xuất EUDR','Báo cáo','Phân quyền & nhật ký'].map((m,i)=>`<span style="${D(i,1,.08)}">M${i+1} · ${m}</span>`).join('')}</div>
     <div class="roles">${ROLES.map((r,i)=>`<span style="${D(i,2,.07)}"><i class="fa-solid ${r.ico}"></i>${esc(r.name)}</span>`).join('')}</div>`},
   points:[['Thiết kế theo nghiệp vụ ngành cao su','Vật tư nông trường sầu riêng, vật tư nhà máy, thành phẩm SVR & latex'],['Giao diện quen thuộc','Cùng phong cách các hệ thống kho Ecotech 2A đang vận hành'],['Phân quyền thật theo vai trò & kho','Mỗi người chỉ thấy và làm đúng phần việc của mình']],
   fields:[['Kho','NT Sầu riêng · Vật tư NM · Thành phẩm'],['Nhóm hàng','12 nhóm chuẩn hóa'],['Vai trò','9 vai trò'],['Thiết bị','PC · điện thoại · máy in QR']],
   try:{page:'system',tab:'role',label:'Xem ma trận phân quyền'}},

  /* ===== KHO VẬT TƯ ===== */
  {id:'vt-in',lane:'vt',node:{name:'Nhập & kiểm đếm',sub:'theo PO',icon:'fa-truck-ramp-box'},
   title:'Nhập kho vật tư & kiểm đếm',sub:'Xe hàng đến – đối chiếu PO – ghi số thực nhận – lập biên bản chênh lệch tự động',
   scene:()=>`<div class="dock"><div class="disp">PO-2612-014<br><b>URÊ 46% · 120 bao</b></div>${truck('#0b7046','#e2e8f0')}<div class="bld"><div class="door"></div></div><div class="scan"></div></div>
     <div class="chk">${[['URE-46 · Phân Urê 46%N','120','120',1],['VOI-BOT · Vôi bột','60','58',0],['Ghi chú','2 bao rách – đã chụp ảnh','',2]].map((r,i)=>`<div class="r ${r[3]===1?'ok':r[3]===0?'dif':''}" style="${D(i,2.6,.35)}"><span class="bx">${r[3]===1?'<i class="fa-solid fa-check"></i>':r[3]===0?'!':''}</span><span>${r[0]}</span><span class="muted">${r[3]===2?'':'Chứng từ '+r[1]}</span><span class="q">${r[3]===2?r[1]:'Thực nhận '+r[2]}</span></div>`).join('')}</div>`,
   points:[['Đối chiếu với PO ngay tại cửa kho','Không nhập “theo hóa đơn” mà theo số đếm thực tế'],['Chênh lệch → biên bản tự động','Gửi phòng mua hàng và nhà cung cấp'],['Hàng chưa cất vào ô = chưa tăng tồn','Tránh “tồn ảo” trên sổ']],
   fields:[['Số phiếu','PN-2612-031'],['Kho nhập','Kho NT Sầu riêng'],['Nhà cung cấp','NCC phân bón – Pakse'],['Chứng từ gốc','PO-2612-014'],['Thực nhận','120 / 58 bao']],
   try:{page:'receipt',tab:'recv',label:'Thử kiểm đếm phiếu nhập'}},
  {id:'vt-qc',lane:'vt',node:{name:'KTCL đầu vào',sub:'CO/CQ · HSD',icon:'fa-clipboard-check'},
   title:'Kiểm tra chất lượng đầu vào',sub:'Thuốc BVTV, hóa chất, cây giống bắt buộc qua bước kiểm tra trước khi cất',
   scene:()=>`<div class="chk">${[['Có CO/CQ (chứng nhận xuất xứ, chất lượng)','AXIT-FORMIC · lô AF-2612-03'],['Bao bì, nhãn mác nguyên vẹn','40 can 25 kg'],['Hạn dùng còn ≥ 6 tháng','HSD 18/06/2027 · còn 181 ngày'],['Có phiếu an toàn hóa chất (MSDS)','Ăn mòn loại 8'],['Lấy mẫu lưu','Mẫu M-2612-032']].map((r,i)=>`<div class="r ok" style="${D(i,.3,.4)}"><span class="bx"><i class="fa-solid fa-check"></i></span><span>${r[0]}</span><span class="muted">${r[1]}</span><span></span></div>`).join('')}</div>
     <div style="text-align:center;margin-top:16px"><span class="verdict" style="--d:2.6s"><i class="fa-solid fa-circle-check"></i> ĐẠT – CHUYỂN CẤT HÀNG</span></div>`,
   points:[['Danh mục kiểm tra chuẩn theo nhóm hàng','Không phụ thuộc trí nhớ người nhận hàng'],['Không đạt → trả nhà cung cấp','Có lịch sử để đánh giá nhà cung cấp'],['Hạn dùng ngắn → cảnh báo ngay khi nhập','Tránh nhận hàng sắp hết hạn']],
   fields:[['Phiếu','PN-2612-032'],['Mặt hàng','Axit formic 85%'],['Người kiểm','Trưởng kho / KCS'],['Kết luận','Đạt']],
   try:{page:'receipt',tab:'qc',label:'Thử kiểm tra đầu vào'}},
  {id:'vt-put',lane:'vt',node:{name:'Cất vào ô',sub:'gợi ý vị trí',icon:'fa-table-cells'},
   title:'Cất hàng vào ô – hệ thống gợi ý vị trí',sub:'Theo loại hàng, ô đang chứa cùng mã và sức chứa còn trống',
   scene:()=>`<div class="mm">
      <div class="z" style="left:16px;top:22px;width:300px;height:200px"><span>A · PHÂN BÓN</span></div><div class="z" style="left:340px;top:22px;width:200px;height:200px;border-color:#ef4444;background:rgba(239,68,68,.08)"><span style="background:#fecaca">B · CÁCH LY</span></div>
      ${[['A-01',30,40,1],['A-02',120,40,1],['A-03',210,40,1],['A-04',30,130,0,1],['A-05',120,130,1],['A-06',210,130,0]].map(c=>`<div class="c ${c[3]?'f':''} ${c[4]?'t':''}" style="left:${c[1]}px;top:${c[2]}px;width:80px;height:78px">${c[0]}${c[3]?'<br>đang dùng':''}</div>`).join('')}
      ${['B-01','B-02','B-03'].map((c,i)=>`<div class="c f" style="left:${356+i*60}px;top:40px;width:52px;height:168px">${c}<br><i class="fa-solid fa-lock"></i></div>`).join('')}
      <div class="box" style="--tx:58px;--ty:72px"><i class="fa-solid fa-sack-xmark"></i></div><i class="fa-solid fa-truck-ramp-box fork"></i>
      <div style="position:absolute;right:12px;bottom:12px;width:250px;background:#fff;border:1.5px solid #c4b5fd;border-radius:10px;padding:8px 10px;font-size:12.5px;animation:fieldIn .5s 2.2s both"><b style="color:#7c3aed"><i class="fa-solid fa-wand-magic-sparkles"></i> Gợi ý: ô A-04</b><br>Cùng nhóm phân bón · trống 300 bao<br><span class="muted">Hóa chất → chỉ khu B có khóa</span></div></div>`,
   points:[['Gợi ý ô tự động','Thủ kho mới cũng cất đúng chỗ ngay từ ngày đầu'],['Chặn sai khu','Hóa chất / thuốc BVTV không thể cất vào ô thường'],['Quét QR ô để xác nhận','Mỗi ô có nhãn QR dán tại hiện trường']],
   fields:[['Mặt hàng','URE-46 · 120 bao'],['Ô gợi ý','A-04'],['Sức chứa còn','300 bao'],['Ghi thẻ kho','+120 · PN-2612-031']],
   try:{page:'receipt',tab:'put',label:'Thử cất hàng vào ô'}},
  {id:'vt-out',lane:'vt',node:{name:'Cấp phát',sub:'theo định mức',icon:'fa-dolly'},
   title:'Cấp phát vật tư theo định mức',sub:'Đề nghị xuất được kiểm tra theo diện tích và định mức kỹ thuật – duyệt xong tự chọn lô FEFO',
   scene:()=>`<div class="fx"><div class="t" style="${D(0,.2,.3)}"><small>Diện tích lô SR-05</small><b>${cu(12.4,1)}</b><small>ha</small></div><span class="op" style="${D(1,.2,.3)}">×</span><div class="t" style="${D(2,.2,.3)}"><small>Định mức NPK</small><b>5</b><small>bao/ha</small></div><span class="op" style="${D(3,.2,.3)}">=</span><div class="t res" style="${D(4,.2,.3)}"><small>Được cấp tối đa</small><b>${cu(62)}</b><small>bao (±10%)</small></div></div>
     <div class="chk">${[['Lô NPK-2611-01 · ô A-01 · NSX 05/11','62 bao','Nhập trước – xuất trước',1],['Lô NPK-2612-02 · ô A-02 · NSX 02/12','0 bao','Giữ lại',2]].map((r,i)=>`<div class="r ${r[3]===1?'ok':''}" style="${D(i,1.8,.4)}"><span class="bx">${r[3]===1?'<i class="fa-solid fa-check"></i>':''}</span><span>${r[0]}</span><span class="muted">${r[2]}</span><span class="q">${r[1]}</span></div>`).join('')}</div>
     <div style="text-align:center;margin-top:14px"><span class="verdict" style="--d:2.8s"><i class="fa-solid fa-stamp"></i> HỢP LỆ – CHỜ DUYỆT</span></div>`,
   points:[['Không cấp vượt định mức','Vượt 10% phải giải trình – Trưởng kho thấy ngay'],['Không cấp quá tồn khả dụng','Khả dụng đã trừ hàng chờ kiểm, khóa và đã giữ'],['FEFO / FIFO tự động','Người lấy hàng không phải đoán lô nào xuất trước']],
   fields:[['Phiếu','PX-2612-041'],['Bộ phận','Đội sản xuất số 2'],['Mục đích','Bón thúc lô SR-05'],['NPK 16-16-8','62 bao'],['Urê 46%','20 bao']],
   try:{page:'issue',tab:'approve',label:'Thử duyệt phiếu cấp phát'}},
  {id:'vt-trf',lane:'vt',node:{name:'Điều chuyển',sub:'xuất → nhập',icon:'fa-right-left'},
   title:'Điều chuyển giữa các kho',sub:'Không có màn hình riêng: kho đi lập phiếu xuất điều chuyển, ra cổng xong hệ thống tự tạo phiếu nhập ở kho nhận',
   scene:()=>`<div class="trf"><div class="wh" style="background:linear-gradient(135deg,#1d4ed8,#38bdf8)"><i class="fa-solid fa-toolbox"></i>Kho Vật tư<br>Nhà máy</div><div class="road2"></div><i class="fa-solid fa-truck-fast mv"></i><div class="lbl">PX-2612-040 → PN-2612-034 · Găng tay 40 đôi</div><div class="wh" style="background:linear-gradient(135deg,#047857,#22c55e)"><i class="fa-solid fa-seedling"></i>Kho NT<br>Sầu riêng</div></div>
     <div class="chk">${[['Kho đi – Xuất kho','PX-2612-040 · duyệt → lấy hàng → ra cổng · −40 đôi',1],['Tự động','Tạo PN-2612-034 “Nhập điều chuyển” chờ kiểm đếm',2],['Kho nhận – Nhập kho','Kiểm đếm → cất ô · +40 đôi',1]].map((r,i)=>`<div class="r ${r[2]===1?'ok':'dif'}" style="${D(i,2.2,.4)}"><span class="bx">${r[2]===1?'<i class="fa-solid fa-check"></i>':'<i class="fa-solid fa-bolt" style="color:#d97706"></i>'}</span><span class="fw8">${r[0]}</span><span class="muted">${r[1]}</span><span></span></div>`).join('')}</div>`,
   points:[['Một nghiệp vụ – một chỗ làm','Điều chuyển dùng chính luồng Xuất kho & Nhập kho, không học thêm màn hình'],['Không “mất” hàng giữa hai kho','Phiếu nhập chờ kiểm đếm hiện ngay ở kho nhận, có số phiếu xuất gốc'],['Chuyển ô trong cùng kho','Bấm ô trên Sơ đồ kho → Chuyển ô, ghi nhận tức thì']],
   fields:[['Phiếu xuất','PX-2612-040 · đã ra cổng'],['Phiếu nhập','PN-2612-034 · chờ kiểm đếm'],['Từ','Kho Vật tư NM'],['Đến','Kho NT Sầu riêng']],
   try:{page:'receipt',tab:'recv',label:'Thử nhận hàng điều chuyển'}},
  {id:'vt-hz',lane:'vt',node:{name:'An toàn hóa chất',sub:'MSDS · cách ly',icon:'fa-biohazard'},
   title:'An toàn hóa chất & thuốc BVTV',sub:'Phiếu an toàn (MSDS) gắn với mặt hàng – khu cách ly có khóa – theo dõi hạn dùng',
   scene:()=>`<div class="hz">${[['fa-skull-crossbones','KING 93','Độc nhóm III · khu B'],['fa-flask','Axit formic 85%','Ăn mòn loại 8 · khu H'],['fa-fire','Diesel 0,05S','Dễ cháy loại 3 · bồn D-T1']].map((h,i)=>`<div class="h" style="${D(i,.2,.3)}"><div class="dia"><i class="fa-solid ${h[0]}"></i></div><b>${h[1]}</b><small>${h[2]}</small></div>`).join('')}</div>
     <div class="sep" style="animation:sceneIn .6s 1.2s both"><i class="fa-solid fa-flask"></i> Axit formic <i class="fa-solid fa-arrows-left-right lk"></i> ≥ 5 m <i class="fa-solid fa-arrows-left-right lk"></i> Amoniac <i class="fa-solid fa-wind"></i></div>
     <div class="chk">${[['Lô K93-2604-A hết hạn 10/02/2027','còn ~53 ngày → ưu tiên cấp trước',0],['Bảo hộ khi cấp phát','Khẩu trang than hoạt tính, găng nitrile',1]].map((r,i)=>`<div class="r ${r[2]?'ok':'dif'}" style="${D(i,1.8,.4)}"><span class="bx">${r[2]?'<i class="fa-solid fa-check"></i>':'!'}</span><span>${r[0]}</span><span class="muted">${r[1]}</span><span></span></div>`).join('')}</div>`,
   points:[['Sai khu là bị chặn','Hệ thống không cho cất hóa chất vào ô thường'],['MSDS hiện ngay khi cấp phát','Người nhận biết bảo hộ và sơ cứu cần thiết'],['Cảnh báo trước 60 ngày','Không còn thuốc hết hạn nằm trong kho']],
   fields:[['Phân loại','Độc / ăn mòn / dễ cháy'],['Khu lưu trữ','B (NT) · H (NM) · bồn D'],['Cảnh báo HSD','60 ngày'],['Phiếu MSDS','Đính kèm mặt hàng']],
   try:{page:'qc',tab:'vt',label:'Xem vật tư – hóa chất'}},
  {id:'vt-rop',lane:'vt',node:{name:'Min / ROP',sub:'đề xuất mua',icon:'fa-gauge-high'},
   title:'Tồn tối thiểu – mức đặt hàng – đề xuất mua',sub:'Hệ thống tự báo khi tồn chạm mức đặt hàng (ROP), đề xuất số lượng mua',
   scene:()=>{const rows=['URE-46','BHLD-BVTV','NPK-16-16-8','DAU-DIESEL'].map(c=>{const i=IT(c);const q=totals(c).qty;return {i,q}});
     return `<div class="gauge">${rows.map(r=>{const p=v=>Math.min(100,v/r.i.max*100);const col=r.q<r.i.min?'#dc2626':r.q<=r.i.rop?'#f59e0b':'#16a34a';return `<div class="row"><div class="lb"><span>${esc(r.i.code)} <small class="muted">${esc(r.i.name)}</small></span><span style="color:${col}">${fmt(r.q)} / ${fmt(r.i.max)} ${esc(r.i.uom)}</span></div><div class="trk"><div class="fill" style="--w:${p(r.q)}%;background:${col}"></div><div class="mk" style="left:${p(r.i.min)}%;background:#dc2626"><span style="color:#dc2626">Min</span></div><div class="mk" style="left:${p(r.i.rop)}%;background:#d97706"><span style="color:#d97706">ROP</span></div></div></div>`}).join('')}</div>
     <div class="pr"><i class="fa-solid fa-cart-shopping"></i><div><b>Đề xuất mua tự động: URE-46 · ${fmt(Math.max(0,IT('URE-46').max-totals('URE-46').qty))} bao</b><br><small class="muted">= Tồn tối đa – Tồn hiện tại · gửi Trưởng kho & phòng mua hàng</small></div></div>`},
   points:[['Không đứt hàng mùa bón phân','ROP tính theo tiêu hao và thời gian giao hàng'],['Không mua thừa','Tồn tối đa giới hạn vốn nằm trong kho'],['Tích hợp mua hàng','Đề xuất chuyển thành PO khi kết nối phân hệ mua']],
   fields:[['Tồn tối thiểu','30 bao'],['Mức đặt hàng','60 bao'],['Tồn tối đa','300 bao'],['Đề xuất','Tự động']],
   try:{page:'stock',tab:'alert',label:'Xem cảnh báo tồn kho'}},

  /* ===== KHO THÀNH PHẨM ===== */
  {id:'tp-in',lane:'tp',node:{name:'Nhập từ SX',sub:'theo mẻ',icon:'fa-industry'},
   title:'Nhập thành phẩm từ dây chuyền',sub:'Mỗi mẻ sản xuất sinh một lô thành phẩm – vào khu chờ kiểm Q cho tới khi KCS duyệt',
   scene:()=>`<div class="line-prod">${[['fa-truck-droplet','Tiếp nhận mủ'],['fa-gears','Cán – kéo'],['fa-fire-burner','Sấy'],['fa-compress','Ép bành'],['fa-warehouse','Nhập kho']].map((s,i)=>(i?'<span class="ar"><i class="fa-solid fa-angles-right"></i></span>':'')+`<div class="st2" style="${D(i,.1,.2)}"><i class="fa-solid ${s[0]}"></i>${s[1]}</div>`).join('')}</div>
     <div class="bales">${Array.from({length:36},(_,i)=>`<div class="bale" style="--d:${(1.1+i*.05).toFixed(2)}s"></div>`).join('')}</div>
     <div class="pal-label">1 pallet = 36 bành × 33,33 kg ≈ <b>1,2 tấn</b> · Lô <span class="mono">LOT-SVR3L-1219</span> → <b>khu chờ kiểm Q-01</b></div>`,
   points:[['Lô = mẻ sản xuất','Nền tảng cho truy xuất ngược về nguyên liệu và vùng trồng'],['Chưa duyệt KCS = chưa được bán','Trạng thái “Chờ KCS” khóa lô khỏi mọi phiếu xuất'],['Kết nối phần mềm sản xuất','Lệnh nhập kho sinh tự động theo mẻ']],
   fields:[['Phiếu','PN-2612-033'],['Dây chuyền','SVR 3L'],['Mẻ','ME-2612-19'],['Số bành','144 (4 pallet)'],['Ô','Q-01 · Chờ KCS']],
   try:{page:'receipt',tab:'put',label:'Thử cất lô thành phẩm'}},
  {id:'tp-qc',lane:'tp',node:{name:'KCS & COA',sub:'SVR 3L / 10',icon:'fa-flask'},
   title:'Kiểm phẩm & cấp COA tự động',sub:'Nhập kết quả Lab – hệ thống so tiêu chuẩn SVR 3L / SVR 10 – đề xuất đạt, hạ cấp hoặc khóa',
   scene:()=>`<div class="lab">${[['Po','40','≥ 35',72],['PRI','75','≥ 60',80],['Tạp chất','0,022','≤ 0,03',58],['Tro','0,35','≤ 0,50',62],['Nitơ','0,39','≤ 0,60',55],['Bay hơi','0,46','≤ 0,80',50]].map((t,i)=>`<div class="tube"><div class="gl"><div class="lq" style="--h:${t[3]}%;--d:${(.2+i*.25).toFixed(2)}s"></div></div><b>${t[1]}</b><small>${t[0]} (${t[2]})</small><span class="ok">✓ Đạt</span></div>`).join('')}</div>
     <div style="display:flex;justify-content:center;gap:14px;align-items:center;margin-top:16px;flex-wrap:wrap"><span class="verdict" style="--d:2.2s"><i class="fa-solid fa-certificate"></i> ĐẠT SVR 3L</span><span class="verdict" style="--d:2.8s;border-color:#7c3aed;color:#7c3aed"><i class="fa-solid fa-file-lines"></i> COA tự sinh</span></div>
     <div class="alert warn" style="margin-top:14px;animation:sceneIn .6s 3.2s both"><b>Ví dụ khóa lô:</b> LOT-SVR10-1217 đạt chỉ tiêu nhưng nguồn hộ dân HD-07 chưa có ranh giới lô → <b>tạm khóa tự động</b>.</div>`,
   points:[['So tiêu chuẩn tức thì','Không tra bảng thủ công, không nhầm hạng'],['Không đạt 3L nhưng đạt 10 → hạ cấp có chứng từ','Tồn kho đổi mã hàng, thẻ kho ghi rõ'],['Đạt → tự chuyển từ khu Q sang khu lưu trữ','Sơ đồ kho cập nhật ngay']],
   fields:[['Lô','LOT-SVR3L-1218'],['Po / PRI','40 / 75'],['Tạp chất','0,022 %'],['Kết luận','Đạt SVR 3L'],['COA','COA-2612-0xx']],
   try:{page:'qc',tab:'wait',label:'Thử nhập kết quả KCS'}},
  {id:'tp-store',lane:'tp',node:{name:'Xếp pallet',sub:'khu lưu trữ',icon:'fa-pallet'},
   title:'Xếp pallet theo khu – theo dõi trên sơ đồ kho',sub:'Mỗi ô hiển thị mã hàng, số bành, % lấp đầy – tìm lô trong vài giây',
   scene:()=>{const cells=S.cells.filter(c=>c.wh==='TPNM'&&['P-A','P-B','Q'].includes(c.zone));const sc=0.52;
     return `<div class="mm" style="height:280px">${cells.map(c=>{const u=cellUsed(c.id);const pct=Math.min(100,u/c.cap*100);const col=cellColor(c);return `<div class="c ${c.id==='PA-06'?'t':''}" style="left:${c.x*sc}px;top:${c.y*sc+6}px;width:${c.w*sc}px;height:${c.h*sc}px;${col?`background:${col}22;border-color:${col}`:''}">${c.id}<br>${u?fmt(u)+' b':'trống'}<span style="position:absolute;left:3px;right:3px;bottom:3px;height:3px;background:#fff;border-radius:2px"><i style="display:block;height:100%;width:${pct}%;background:${pct>90?'#dc2626':'#16a34a'}"></i></span></div>`}).join('')}
      <div class="z" style="left:${40*sc-4}px;top:${360*sc-4}px;width:${300*sc+8}px;height:${170*sc}px;border-color:#f59e0b"><span>Q · CHỜ KIỂM</span></div>
      <div class="box" style="left:50px;bottom:40px;--tx:${(58+124*1)*sc+20}px;--ty:${280-(180*sc+6)-40}px;background:#7c3aed"><i class="fa-solid fa-pallet"></i></div>
      <div style="position:absolute;right:10px;bottom:10px;width:230px;background:#fff;border:1.5px solid #c4b5fd;border-radius:10px;padding:8px 10px;font-size:12.5px;animation:fieldIn .5s 2.2s both"><b style="color:#7c3aed">Lô đạt KCS → ô PA-06</b><br>Tự gợi ý ô trống khu SVR 3L<br><span class="muted">Ô gần đầy hiển thị đỏ</span></div></div>`},
   points:[['Sơ đồ kho trực quan như hệ thống đang dùng','Tô màu theo sản phẩm, trạng thái chờ kiểm / khóa'],['Bấm vào ô xem từng lô','Số bành, NSX, COA, nguồn nguyên liệu'],['Tỷ lệ lấp đầy kho','Lập kế hoạch xuất hàng, tránh dồn kho']],
   fields:[['Khu','P-A · SVR 3L'],['Sức chứa ô','288 bành (8 pallet)'],['Trạng thái','Khả dụng'],['Truy xuất','Có COA + EUDR']],
   try:{page:'map',label:'Mở sơ đồ kho thật'}},
  {id:'tp-latex',lane:'tp',node:{name:'Bồn latex',sub:'DRC · NH₃',icon:'fa-oil-well'},
   title:'Quản lý bồn mủ kem latex',sub:'Mức bồn, DRC, NH₃, VFA – tự quy đổi kg ướt sang kg khô',
   scene:()=>{const t=S.cells.filter(c=>c.type==='tank'&&c.wh==='TPNM');return `<div class="tanks">${t.map((c,i)=>{const l=S.stock.find(x=>x.cell===c.id);const u=cellUsed(c.id);const p=Math.min(100,u/c.cap*100);return `<div class="tank"><div class="bd"><div class="lv" style="--h:${p}%;animation-delay:${.3+i*.4}s"></div><div class="pct">${cu(p,0,'%')}</div></div><b>Bồn ${c.id}</b><small>${fmt(u)} kg ướt · DRC ${l?.drc??'—'}%</small><small>NH₃ ${l?.nh3??'—'} · VFA ${l?.vfa??'—'}</small></div>`}).join('')}</div>
     <div class="fx" style="margin-top:6px"><div class="t" style="${D(0,1.6,.3)}"><small>Kg ướt</small><b>22.400</b></div><span class="op" style="${D(1,1.6,.3)}">×</span><div class="t" style="${D(2,1.6,.3)}"><small>DRC</small><b>60,4%</b></div><span class="op" style="${D(3,1.6,.3)}">=</span><div class="t res" style="${D(4,1.6,.3)}"><small>Kg khô</small><b>${cu(13530)}</b></div></div>`},
   points:[['Tồn latex tính theo kg khô','Đúng giá trị thương mại, khớp kế toán'],['Cảnh báo NH₃ thấp / VFA tăng','Phát hiện sớm nguy cơ hỏng mủ'],['Lịch sử chất lượng từng bồn','Phục vụ khiếu nại và COA']],
   fields:[['Bồn','T-01 · T-02'],['DRC','60,4 % · 60,1 %'],['NH₃','0,71 % · 0,68 %'],['Tiêu chuẩn','Latex HA (ISO 2004)']],
   try:{page:'qc',tab:'tank',label:'Xem bồn latex'}},
  {id:'tp-cont',lane:'tp',node:{name:'Đóng container',sub:'cont · seal',icon:'fa-box'},
   title:'Xuất bán: phân bổ lô – đóng container – niêm chì',sub:'Chỉ lô có COA và hồ sơ EUDR mới được phân bổ; ghi số cont, số chì, ảnh xếp hàng',
   scene:()=>`<div class="cont-scene"><i class="fa-solid fa-truck-ramp-box fl"></i><div class="cont">${Array.from({length:8},(_,i)=>`<div class="pl" style="--d:${(.4+i*.3).toFixed(2)}s"></div>`).join('')}</div><div class="seal"><i class="fa-solid fa-lock"></i></div></div>
     <div class="chk">${[['SO-2026-024 · Khách hàng Singapore (mẫu)','576 bành = 16 pallet',1],['Lô LOT-SVR3L-1203 (504) + LOT-SVR3L-1210 (72)','FEFO · có COA · EUDR ✓',1],['Container TGHU ••••• · Seal SL-2612-•••','Ảnh: rỗng – đã xếp – niêm chì',1]].map((r,i)=>`<div class="r ok" style="${D(i,1.2,.5)}"><span class="bx"><i class="fa-solid fa-check"></i></span><span>${r[0]}</span><span class="muted">${r[1]}</span><span></span></div>`).join('')}</div>`,
   points:[['Lô thiếu COA / EUDR bị loại tự động','Không thể vô tình xuất lô chưa đủ hồ sơ'],['Packing list theo lô','Đính kèm COA cho từng lô trong container'],['Số cont – số chì gắn với phiếu','Truy xuất từ container ngược về vùng trồng']],
   fields:[['Phiếu','PX-2612-043'],['Đơn hàng','SO-2026-024'],['Số bành','576 · 16 pallet'],['Khối lượng','19,2 tấn'],['Seal','SL-2612-…']],
   try:{page:'issue',tab:'pack',label:'Thử đóng container'}},
  {id:'tp-gate',lane:'tp',node:{name:'Ra cổng',sub:'trừ tồn',icon:'fa-road-barrier'},
   title:'Bảo vệ xác nhận ra cổng – tồn kho trừ tại đây',sub:'Đối chiếu biển số, số container, số chì với phiếu xuất trước khi mở cổng',
   scene:()=>`<div class="gate"><div class="checks">${['Biển số khớp phiếu','Số chì nguyên vẹn','Số pallet khớp','Có chữ ký người nhận'].map((c,i)=>`<span style="${D(i,.3,.4)}"><i class="fa-solid fa-circle-check"></i>${c}</span>`).join('')}</div><div class="post"></div><div class="arm"></div>${truck('#1d4ed8','#1e40af')}</div>
     <div class="alert ok" style="margin-top:12px;animation:sceneIn .6s 3.6s both"><i class="fa-solid fa-circle-check"></i> <b>PX-2612-043</b> đã ra cổng lúc 14:02 · tồn SVR 3L giảm 576 bành · thẻ kho ghi tự động.</div>`,
   points:[['Trừ tồn khi hàng thực sự rời kho','Không còn “xuất trên giấy, hàng vẫn trong kho”'],['Bảo vệ chỉ có đúng 1 quyền','Xác nhận ra cổng – không sửa được số liệu'],['Bằng chứng đầy đủ','Ai – lúc nào – xe nào – chì số mấy']],
   fields:[['Biển số','51C-428.19'],['Container','TGHU 845210-3'],['Seal','SL-0726-118'],['Người xác nhận','Bảo vệ cổng']],
   try:{page:'issue',tab:'gate',label:'Thử xác nhận ra cổng'}},

  /* ===== KIỂM SOÁT ===== */
  {id:'ks-plan',lane:'ks',node:{name:'Kế hoạch ABC',sub:'luân phiên',icon:'fa-calendar-check'},
   title:'Kiểm kê luân phiên theo ABC – không cần dừng kho',sub:'Hàng giá trị cao đếm thường xuyên, hàng giá trị thấp đếm thưa hơn',
   scene:()=>`<div style="display:grid;grid-template-columns:220px 1fr;gap:18px;align-items:center">
      <div style="width:200px;height:200px;border-radius:50%;background:conic-gradient(#dc2626 0 80%,#f59e0b 80% 95%,#94a3b8 95% 100%);position:relative;animation:spinIn 1.2s both;margin:auto"><div style="position:absolute;inset:44px;background:#fff;border-radius:50%;display:grid;place-items:center;text-align:center;font-weight:900;color:#111">ABC<br><small class="muted" style="font-weight:700">theo giá trị</small></div></div>
      <div class="chk">${[['Nhóm A · ~80% giá trị','SVR, latex, phân bón, hóa chất, dầu','Hằng tuần','#dc2626'],['Nhóm B · ~15% giá trị','Thuốc BVTV, ống tưới, bao bì, phụ tùng','Hằng tháng','#f59e0b'],['Nhóm C · ~5% giá trị','Béc tưới, chén mủ, VPP, BHLĐ','Hằng quý','#94a3b8']].map((r,i)=>`<div class="r" style="${D(i,.8,.4)};border-left:5px solid ${r[3]}"><span></span><span class="fw8">${r[0]}</span><span class="muted">${r[1]}</span><span class="q">${r[2]}</span></div>`).join('')}</div></div>`,
   points:[['Phát hiện sai lệch sớm','Không đợi cuối năm mới biết'],['Mỗi lần đếm ít dòng','Thủ kho vẫn nhập – xuất bình thường'],['Chụp số hệ thống lúc lập phiếu','Chênh lệch tính chính xác']],
   fields:[['Phiếu','KK-2612-03'],['Kho','Vật tư NM'],['Phạm vi','Nhóm A – khu H'],['Số dòng','3']],
   try:{page:'count',tab:'plan',label:'Thử lập kế hoạch kiểm kê'}},
  {id:'ks-blind',lane:'ks',node:{name:'Đếm mù',sub:'đếm lại',icon:'fa-eye-slash'},
   title:'Đếm mù & đếm lại',sub:'Người đếm không thấy số hệ thống – dòng lệch phải đếm lại bởi người khác',
   scene:()=>`<div class="cs"><div class="r h"><span>Ô · mặt hàng · lô</span><span class="tr">Hệ thống</span><span class="tr">Lần 1</span><span class="tr">Lần 2</span></div>
      ${[['H-01 · AXIT-FORMIC · AF-2610-01','30','30','—',0],['H-02 · AXIT-FORMIC · AF-2612-02','48','47','47',1],['H-03 · NH3-LONG · NH3-2611-01','9','9','—',0]].map((r,i)=>`<div class="r" style="${D(i,.3,.45)}"><span>${r[0]}</span><span class="tr bk">${r[1]}</span><span class="tr act">${r[2]}</span><span class="tr df ${r[4]?'vneg':''}">${r[3]}</span></div>`).join('')}</div>
     <div style="display:flex;gap:10px;justify-content:center;margin-top:16px;flex-wrap:wrap"><span class="verdict bad" style="--d:1.8s"><i class="fa-solid fa-rotate"></i> 1 DÒNG LỆCH → ĐẾM LẠI</span></div>`,
   points:[['Đếm mù = đếm thật','Không có tâm lý “điền cho khớp”'],['Đếm lại bắt buộc','Loại trừ sai sót do đếm nhầm'],['Điền trên điện thoại tại ô','Quét QR ô → nhập số → gửi']],
   fields:[['Phiếu','KK-2612-03'],['Người đếm','Thủ kho VT'],['Dòng lệch','1 / 3'],['Đếm lại','47 can']],
   try:{page:'count',tab:'sheet',label:'Thử đếm mù'}},
  {id:'ks-var',lane:'ks',node:{name:'Duyệt chênh lệch',sub:'theo ngưỡng',icon:'fa-scale-balanced'},
   title:'Duyệt chênh lệch theo ngưỡng giá trị',sub:'Lệch nhỏ Trưởng kho duyệt – lệch lớn Ban Giám đốc duyệt',
   scene:()=>`<div class="fx"><div class="t" style="${D(0,.2,.3)}"><small>Chênh lệch</small><b class="red">−1</b><small>can axit</small></div><span class="op" style="${D(1,.2,.3)}">×</span><div class="t" style="${D(2,.2,.3)}"><small>Đơn giá</small><b>38</b><small>USD</small></div><span class="op" style="${D(3,.2,.3)}">=</span><div class="t res" style="${D(4,.2,.3)};border-color:#f59e0b;background:#fffbeb"><small>Giá trị lệch</small><b>38 USD</b><small>≤ ngưỡng 100 USD</small></div></div>
     <div class="sc-grid sc-g2" style="margin-top:6px"><div class="whc w2" style="${D(0,1.6,.3)}"><i class="fa-solid fa-user-tie big"></i><b>≤ 100 USD → Trưởng kho</b><small>Duyệt trên điện thoại, ghi lý do</small></div><div class="whc w3" style="${D(1,1.6,.3)}"><i class="fa-solid fa-crown big"></i><b>&gt; 100 USD → Ban Giám đốc</b><small>Kèm biên bản, ảnh chụp</small></div></div>
     <div style="text-align:center;margin-top:14px"><span class="verdict" style="--d:2.6s"><i class="fa-solid fa-stamp"></i> ĐÃ DUYỆT · ĐỘ CHÍNH XÁC 99,4%</span></div>`,
   points:[['Ngưỡng cấu hình được','Theo chính sách kiểm soát nội bộ của đơn vị'],['Hệ thống chặn duyệt vượt quyền','Trưởng kho không thể duyệt lệch lớn'],['Độ chính xác tồn kho thành KPI','Theo dõi theo tuần, theo kho']],
   fields:[['Giá trị lệch','38 USD'],['Ngưỡng','100 USD'],['Người duyệt','Trưởng kho'],['Độ chính xác','99,4 %']],
   try:{page:'count',tab:'approve',label:'Thử duyệt chênh lệch'}},
  {id:'ks-code',lane:'ks',node:{name:'Chứng từ · QR',sub:'mã vạch',icon:'fa-qrcode'},
   title:'Hàng vào – ra đều có chứng từ, mã vạch và QR',sub:'Phiếu in có mã vạch + QR · tem QR cho từng lô, pallet, ô kệ · thao tác xác nhận bằng quét mã thay vì gõ tay',
   scene:()=>`<div class="cdx">
      <div class="cdx-doc" style="${D(0,.2,.3)}"><div class="h"><b>PHIẾU NHẬP KHO</b><span class="mono">PN-2612-031</span></div>${Codes.code128('PN-2612-031',{h:30,m:1.1})}<div class="q">${Codes.qr(Codes.payload('PN','PN-2612-031',['NTSR','2026-12-18']),84)}<div><small>PO-2612-014 · NCC phân bón</small><small>URE-46 · 120 bao</small><small>VOI-BOT · 60 bao</small></div></div></div>
      <div class="cdx-scan" style="${D(1,.2,.3)}"><div class="tag2"><b>TEM PALLET</b>${Codes.qr(Codes.payload('PLT','LOT-SVR3L-1203-P01',['SVR3L','36 bành','PA-01']),92)}<span class="mono">LOT-SVR3L-1203-P01</span></div><i class="beam2"></i><div class="gun"><i class="fa-solid fa-barcode"></i></div><div class="ok2" style="animation:sceneIn .5s 2.2s both"><i class="fa-solid fa-circle-check"></i> Đúng ô PA-01 · đúng lô FEFO</div></div>
      <div class="cdx-flow">${[['fa-file-import','PN','Phiếu nhập'],['fa-file-export','PX','Phiếu xuất'],['fa-arrows-up-down-left-right','CO','Chuyển ô'],['fa-clipboard-check','KK','Kiểm kê'],['fa-certificate','COA','Kết quả KCS'],['fa-boxes-packing','PL','Packing list']].map((r,i)=>`<div class="ch" style="${D(i,.9,.22)}"><i class="fa-solid ${r[0]}"></i><b>${r[1]}</b><span>${r[2]}</span></div>`).join('')}</div>
     </div>`,
   points:[['Không có “xuất miệng”','Mọi lần hàng vào, ra, dời ô đều sinh chứng từ có số, người, giờ'],['Mã vạch + QR thật','Code 128 & QR chuẩn quốc tế – súng quét hay điện thoại đều đọc được'],['Quét để xác nhận','Lấy sai ô, sai lô hệ thống báo ngay; bảo vệ quét QR phiếu khi ra cổng'],['Hồ sơ đi kèm từng phiếu','PO, CO/CQ, MSDS, COA, EUDR, packing list, ảnh niêm chì']],
   fields:[['Chứng từ','PN · PX · CO · KK · COA · PL'],['Tem','Lô · pallet · ô kệ · hàng'],['Chuẩn mã','Code 128 · QR (ISO 18004)'],['Thiết bị','Súng quét · điện thoại · máy in tem']],
   try:{page:'stock',tab:'lot',label:'Thử in tem lô / quét mã'}},
  {id:'ks-led',lane:'ks',node:{name:'Thẻ kho',sub:'không sửa tay',icon:'fa-book'},
   title:'Thẻ kho & nhật ký – không sửa, không xóa',sub:'Mọi thay đổi tồn đều có chứng từ, người thực hiện và thời gian',
   scene:()=>`<div class="ledg">${[['PN-2612-032','AXIT-FORMIC · AF-2612-03','Nhập mua PO-2612-019','+40','',0],['PX-2612-039','AXIT-FORMIC · AF-2610-01','Cấp xưởng đánh đông','','−10',0],['PX-2612-040','GANG-TAY','Điều chuyển đi NTSR','','−40',0],['KK-2612-03','AXIT-FORMIC · AF-2612-02','Điều chỉnh kiểm kê','','−1',1],['COA-2612-020','SVR3L · LOT-SVR3L-1218','Q-01 → PA-06 sau KCS','±216','',0]].map((r,i)=>`<div class="r ${r[5]?'adj':''}" style="${D(i,.2,.4)}"><b class="mono">${r[0].split('-').slice(0,1)}</b><span class="mono">${r[1]}</span><span class="muted">${r[2]}</span><span class="vpos tr">${r[3]}</span><span class="vneg tr">${r[4]}</span></div>`).join('')}</div>
     <div class="lockline" style="animation:sceneIn .6s 2.4s both"><i class="fa-solid fa-lock"></i> Không có nút “sửa tồn” – chỉ có chứng từ điều chỉnh được duyệt</div>`,
   points:[['Tồn kho = tổng chứng từ','Kế toán đối chiếu được từng dòng'],['Nhật ký thao tác','Đăng nhập, duyệt, khóa lô, đổi cấu hình…'],['Xuất CSV bất kỳ lúc nào','Phục vụ kiểm toán']],
   fields:[['Chứng từ','PN · PX · CO · KK · COA'],['Lưu vết','Người – giờ – thiết bị'],['Xóa / sửa','Không cho phép'],['Xuất dữ liệu','CSV']],
   try:{page:'stock',tab:'ledger',label:'Xem thẻ kho thật'}},

  /* ===== THIẾT BỊ & TÀI SẢN ===== */
  {id:'tb-line',lane:'tb',node:{name:'Dây chuyền',sub:'thiết bị · động cơ',icon:'fa-industry'},
   title:'Nhìn một dây chuyền – biết ngay từng thiết bị, động cơ, tình trạng',sub:'Dây chuyền SVR 3L · SVR 10 · Ly tâm · Phụ trợ chung – theo công đoạn trên bản vẽ công nghệ',
   scene:()=>`<div class="eqp-flow">${[['Tiếp nhận','HTN1-5 · MQM','ok'],['Đánh đông','41+24 mương','ok'],['Cán','C1–C4 · 50HP','ok'],['Cán cắt','CC · 120HP','warn'],['Sấy','Lò 3,5 t/h','ok'],['Ép – đóng gói','EK1-2 · RB1','ok']].map((s,i)=>(i?`<i class="fa-solid fa-chevron-right a" style="${D(i,.1,.25)}"></i>`:'')+`<div class="s ${s[2]}" style="${D(i,.2,.25)}"><b>${s[0]}</b><small>${s[1]}</small></div>`).join('')}</div>
     <div class="eqp-card" style="${D(0,1.8,.3)}"><div class="h"><b class="mono">CN-CC</b> Máy cán cắt 510 (băm cốm)<span class="st warn">Sắp thay phụ tùng</span></div>
      <div class="r"><span><i class="fa-solid fa-bolt"></i> Động cơ 120HP + 10HP</span><span>Chạy 16 h/ngày</span></div>
      <div class="r"><span>Dao băm (thép SKD11)</span><span class="eqbar"><i style="width:98%"></i></span><b class="red">98%</b></div>
      <div class="r"><span>Tồn kho dao băm</span><b>2 bộ · ô K-05</b></div></div>`,
   points:[['Theo đúng bản vẽ dây chuyền','Mỗi thiết bị có ký hiệu (C1, CC, MLT6…), công đoạn, công suất, động cơ'],['Cố định hay thay thế','Hồ, mương, lò, bồn: tài sản cố định theo vị trí · dao, bạc đạn, curoa: phụ tùng theo giờ chạy'],['Trạng thái tức thời','Đang chạy · bảo trì · hỏng · dừng – tô màu ngay trên sơ đồ công đoạn']],
   fields:[['Dây chuyền','3L · SVR10 · Ly tâm · Chung'],['Thiết bị','Ký hiệu theo bản vẽ'],['Động cơ','Serial · HP/kW · máy đang lắp'],['Nguồn','Bản vẽ mẫu – thay sau khảo sát']],
   try:{page:'map',line:'CN',label:'Mở sơ đồ dây chuyền thật'}},
  {id:'tb-part',lane:'tb',node:{name:'Phụ tùng',sub:'giờ chạy · tồn',icon:'fa-gear'},
   title:'Phụ tùng → lắp vào thành bộ phận thiết bị → hết giờ thì thay',sub:'Tuổi thọ tính theo giờ chạy và theo vật liệu · đến hạn là hệ thống báo và kiểm tra tồn kho',
   scene:()=>`<div class="eqp-life">${[['fa-boxes-stacked','Phụ tùng trong kho','Tồn kho · lô · ô kệ'],['fa-file-export','Phiếu xuất BT','Ghi rõ máy nhận'],['fa-gears','Đang lắp trên máy','Giờ chạy · % định mức'],['fa-rotate','Tháo ra','Mài lại nhập kho / thanh lý']].map((s,i)=>(i?`<i class="fa-solid fa-arrow-right a" style="${D(i,.2,.35)}"></i>`:'')+`<div style="${D(i,.3,.35)}"><i class="fa-solid ${s[0]}"></i><b>${s[1]}</b><small>${s[2]}</small></div>`).join('')}</div>
     <div class="eqp-tbl">${[['LT-MLT6','Bạc đạn trục đứng','104%','red','Máy dừng – tồn 1 bộ'],['CN-CC','Dao băm SKD11','98%','warn','Chờ duyệt PX-2612-049'],['CT-CM2','Dao cắt miếng (thép 9CrSi)','101%','red','Đang bảo trì – tồn 2 bộ'],['CN-C2','Trục cán rãnh (thép 40Cr)','91%','warn','Tồn 1 cặp – cần đặt thêm']].map((r,i)=>`<div class="r" style="${D(i,1.5,.3)}"><b class="mono">${r[0]}</b><span>${r[1]}</span><span class="eqbar ${r[3]}"><i style="width:${Math.min(100,parseInt(r[2]))}%"></i></span><b>${r[2]}</b><small>${r[4]}</small></div>`).join('')}</div>`,
   points:[['Phân định rõ','Trong kho là phụ tùng (hàng tồn) · lắp vào là bộ phận của thiết bị · động cơ quản lý riêng theo serial'],['Định mức theo vật liệu','Dao thép SKD11 khác thép C45 · bạc đạn SKF khác loại thường – tuổi thọ khác nhau'],['Thay đúng lúc, đủ hàng','Bấm "Yêu cầu thay": đủ tồn thì tạo phiếu xuất BT, thiếu thì đề xuất mua']],
   fields:[['Đếm giờ','Giờ chạy theo ca / đồng hồ'],['Cảnh báo','≥75% theo dõi · ≥90% đặt hàng'],['Chứng từ','PX loại BT – xuất thay thế'],['Lịch sử','Lắp · tháo · sửa · quấn lại']],
   try:{page:'equip',tab:'part',label:'Xem kế hoạch thay phụ tùng'}},
  {id:'tb-norm',lane:'tb',node:{name:'Định mức',sub:'QĐ 31 · tài sản',icon:'fa-scale-balanced'},
   title:'Định mức tiêu hao theo QĐ 31 & tài sản – CCDC – bảo hộ',sub:'Hóa chất, điện, nước, gas theo tấn sản phẩm từng tháng · tài sản nông trường, văn phòng · cấp phát BHLĐ · kiểm định',
   scene:()=>`<div class="eqp-tbl">${[['Axit formic – SVR 3L · T11','4–5 kg/t','4,53','ok'],['Gas LPG – SVR 3L · T10','19–21 kg/t','22,7','red'],['Điện – SVR 10 · T11','≤ 180 kWh/t','187,2','red'],['Axit phosphoric – SVR 10 · T11','0,4–0,6 kg/t','0,52','ok']].map((r,i)=>`<div class="r" style="${D(i,.2,.3)}"><span>${r[0]}</span><small>ĐM ${r[1]}</small><b class="${r[3]==='red'?'red':''}">${r[2]}</b><span class="st ${r[3]==='red'?'red':''}">${r[3]==='red'?'Vượt ĐM':'Đạt'}</span></div>`).join('')}</div>
     <div class="eqp-chips">${[['fa-truck-pickup','Xe, máy kéo, máy bơm','Nông trường / đội'],['fa-computer','Máy tính, máy chiếu, tủ lạnh, bàn ghế','Văn phòng'],['fa-helmet-safety','Quần áo, ủng, mũ, khẩu trang','Cấp theo đội / năm'],['fa-clipboard-check','Cân, xe nâng, bồn NH₃','Lịch kiểm định']].map((c,i)=>`<div style="${D(i,1.6,.25)}"><i class="fa-solid ${c[0]}"></i><b>${c[1]}</b><small>${c[2]}</small></div>`).join('')}</div>`,
   points:[['Đúng văn bản ngành','Định mức theo QĐ 31/QĐ-HĐQTCSVN (02/03/2021) – thực tế từng tháng so với khoảng cho phép'],['Đủ mọi loại hàng','Phân bón, hóa chất, bảo hộ, tài sản nông trường & văn phòng, thành phẩm – chung một danh mục mã VRG'],['Tài sản có người giữ','Mã tài sản, đơn vị sử dụng, người phụ trách, tình trạng, kiểm định đến hạn']],
   fields:[['Định mức','Theo tấn SP · theo tháng'],['Danh mục','193 mã VRG theo nhóm – dây chuyền'],['Tài sản','TSCĐ ≥ ngưỡng · CCDC'],['BHLĐ','Định mức / người / năm']],
   try:{page:'equip',tab:'norm',label:'Xem định mức thực tế'}},

  /* ===== KẾT QUẢ ===== */
  {id:'trace',lane:'end',node:{name:'Truy xuất',sub:'EUDR',icon:'fa-route'},
   title:'Truy xuất EUDR: từ container về vùng trồng',sub:'Một cú bấm dựng toàn bộ chuỗi và kiểm tra hồ sơ không phá rừng',
   scene:()=>`<div class="tchain">${[['fa-map-location-dot','Vùng trồng','CPS-01 · 412,5 ha<br>SLV-01 · 198,4 ha'],['fa-bucket','Lô nguyên liệu','NL-2607-31 · 34.330 kg<br>NL-2607-32 · 27.350 kg'],['fa-industry','Mẻ sản xuất','ME-2607-22<br>SVR 3L · 22/07'],['fa-cubes','Lô thành phẩm','LOT-SVR3L-0726<br>576 bành'],['fa-certificate','COA','COA-2607-022<br>Po 41 · PRI 78'],['fa-ship','Container','SO-2026-018<br>TGHU 845210-3']].map((n,i)=>(i?`<span class="a" style="${D(i,.1,.35)}"><i class="fa-solid fa-angles-right"></i></span>`:'')+`<div class="n" style="${D(i,.2,.35)}"><i class="fa-solid ${n[0]}"></i><b>${n[1]}</b><small>${n[2]}</small></div>`).join('')}</div>
     <div class="geo"><div class="poly"></div><i class="fa-solid fa-location-dot pin"></i><div class="lbl"><i class="fa-solid fa-satellite"></i> Polygon vùng trồng · không mất rừng sau 31/12/2020 ✓</div></div>`,
   points:[['7 mắt xích có chứng từ','Vùng trồng → phiếu cân → lô NL → mẻ → KCS/COA → pallet → container'],['Cân bằng khối lượng','Mủ quy khô vào ↔ thành phẩm ra – chứng minh không trộn nguồn lạ'],['EUDR & thu hồi','Polygon, không phá rừng, DDS · khóa tồn & danh sách khách khi có sự cố']],
   fields:[['Tìm theo','Lô · SO · Container · Vùng'],['Ví dụ','SO-2026-018'],['Hồ sơ','Xuất JSON / PDF'],['Kết nối','WebGIS · EUDR Trace']],
   try:{page:'trace',label:'Thử truy xuất'}},
  {id:'kpi',lane:'end',node:{name:'Báo cáo',sub:'KPI',icon:'fa-chart-column'},
   title:'Báo cáo điều hành – tự động, theo thời gian thực',sub:'Không cần tổng hợp Excel cuối tháng',
   scene:()=>{const lots=[...new Set(S.batches.map(b=>b.out))];const coa=lots.filter(lotHasCOA).length/lots.length*100;const eu=lots.filter(lotEUDR).length/lots.length*100;const mx=Math.max(...S.monthly.map(m=>Math.max(m.vin,m.vout)));
     return `<div class="kb">${[[accuracy(),2,'%','Độ chính xác tồn kho'],[coa,0,'%','Lô TP có COA'],[eu,0,'%','Lô có hồ sơ EUDR'],[stockValue()/1000,1,'K','Giá trị tồn (USD)']].map((k,i)=>`<div class="k" style="${D(i,.1,.2)}"><b>${cu(k[0],k[1],k[2])}</b><small>${k[3]}</small></div>`).join('')}</div>
     <div class="bars">${S.monthly.map((m,i)=>`<div class="bg"><div class="b" style="--h:${m.vin/mx*100}%;--d:${(.6+i*.12).toFixed(2)}s;background:linear-gradient(#22c55e,#15803d)"></div><div class="b" style="--h:${m.vout/mx*100}%;--d:${(.7+i*.12).toFixed(2)}s;background:linear-gradient(#60a5fa,#1d4ed8)"></div></div>`).join('')}</div>
     <div class="bars-l">${S.monthly.map(m=>`<span>${m.m}</span>`).join('')}</div>`},
   points:[['Số liệu từ chứng từ đã duyệt','Một nguồn sự thật cho kho – kế toán – ban giám đốc'],['Nhập – xuất – tồn theo kỳ','Xuất CSV cho kế toán ngày 1 hằng tháng'],['Lịch gửi báo cáo tự động','Email / Zalo OA theo vai trò']],
   fields:[['KPI','Chính xác tồn · COA · EUDR'],['Phân tích','ABC · theo kho · theo nhóm'],['Định kỳ','Ngày · tuần · tháng'],['Dữ liệu biểu đồ','Mẫu minh họa']],
   try:{page:'report',label:'Xem báo cáo'}},
  {id:'road',lane:'end',node:{name:'Lộ trình',sub:'17 tuần',icon:'fa-flag-checkered'},
   title:'Lộ trình áp dụng thực tế – ECOTECH 2A',sub:'Đề xuất 17 tuần đến go-live, mở rộng tích hợp tháng 5–6 – tinh chỉnh sau khảo sát',
   scene:()=>`<div class="rm">${PHASES.map((p,i)=>`<div class="p" style="${D(i,.3,.5)}"><div class="d" style="border-color:${p.c}"></div><div class="c"><i class="fa-solid ${p.ico}" style="color:${p.c}"></i><b>GĐ${p.n}. ${p.t}</b><small>${p.w}</small><em>${p.o}</em></div></div>`).join('')}</div>`,
   points:[['Nghiệm thu từng giai đoạn','Mỗi giai đoạn có đầu ra và biên bản ký xác nhận'],['Chạy song song 4 tuần','Bỏ sổ sách cũ chỉ khi số liệu đã khớp'],['Hypercare 4 tuần sau go-live','Kỹ sư Ecotech 2A theo sát vận hành']],
   fields:[['Khảo sát','2 tuần'],['Cấu hình + dữ liệu','5 tuần'],['Đào tạo + UAT','2 tuần'],['Song song + go-live','8 tuần'],['Tích hợp','Tháng 5–6']],
   try:{page:'roadmap',label:'Xem lộ trình chi tiết'}},
  {id:'cta',lane:'end',node:{name:'Hợp tác',sub:'bước tiếp theo',icon:'fa-handshake'},
   title:'Bước tiếp theo cùng Ecotech 2A',sub:'Chọn phạm vi triển khai phù hợp – bắt đầu bằng khảo sát thực tế tại kho',
   scene:()=>`<div class="cta">${[['Gói Kho vật tư','Kho NT Sầu riêng + Kho Vật tư NM',['Nhập – xuất – tồn – sơ đồ kho','Định mức cấp phát, Min/ROP','MSDS & hạn dùng hóa chất','Kiểm kê ABC, đếm mù']],['Gói Kho thành phẩm','Kho Thành phẩm Nhà máy',['Nhập theo mẻ, khu chờ kiểm','KCS, COA, bồn latex','Container, seal, ra cổng','Truy xuất lô']],['Gói Trọn bộ + EUDR','Cả 3 kho + tích hợp',['Toàn bộ 2 gói','Trạm cân, KCS, sản xuất','WebGIS / EUDR Trace','Kế toán (giai đoạn 6)']]].map((p,i)=>`<div class="pk ${i===2?'hot':''}" style="${D(i,.2,.3)}"><b>${p[0]}</b><small>${p[1]}</small><ul>${p[2].map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>
     <div class="bigq">Sẵn sàng <span>khảo sát 3 kho thực tế</span> để chốt phạm vi?</div>
     <div style="text-align:center;color:#6b7280;font-size:13px;animation:sceneIn .8s both 2s">Phạm vi, thời gian và chi phí được đề xuất cụ thể sau khảo sát.</div>
     <div class="cta-qr">${Codes.qr(APP_URL,104)}<div><b><i class="fa-solid fa-mobile-screen"></i> Quét QR để tự trải nghiệm hệ thống</b><span class="mono">${APP_URL}</span><small>Dùng camera điện thoại hoặc Zalo – mở ngay trên trình duyệt, không cần cài đặt</small></div></div>`,
   points:[['Nền tảng đã vận hành trong ngành cao su','Trạm cân, KCS, sản xuất, EUDR Trace của Ecotech 2A'],['Bắt đầu nhỏ, mở rộng dần','Có thể triển khai từng kho'],['Dữ liệu thuộc về khách hàng','Xuất toàn bộ bất kỳ lúc nào']],
   fields:[['Bước 1','Khảo sát 3 kho'],['Bước 2','Chốt phạm vi & lộ trình'],['Bước 3','Ký hợp đồng – triển khai'],['Liên hệ','Ecotech 2A, JSC']],
   try:{page:'home',label:'Trải nghiệm hệ thống'}}
  ];

  const LANES = {
    intro:{name:'Mở đầu',c:'c-intro'},
    vt:{name:'Kho vật tư',c:'c-vt',tab:'Kho vật tư'},
    tp:{name:'Kho thành phẩm',c:'c-tp',tab:'Kho thành phẩm'},
    ks:{name:'Kiểm soát kho',c:'c-ks',tab:'Kiểm soát kho'},
    tb:{name:'Thiết bị & tài sản',c:'c-tb',tab:'Thiết bị & tài sản'},
    end:{name:'Kết quả & lộ trình',c:'c-end'}
  };

  /* ---------------- DỰNG KHUNG ---------------- */
  function shell(){
    if($('#pv'))return;
    const el=document.createElement('div');el.id='pv';el.className='pv';
    el.innerHTML=`<div class="pv-win">
      <button class="pv-close" onclick="Present.close()" title="Đóng (Esc)"><i class="fa-solid fa-xmark"></i></button>
      <div class="pv-map" id="pvMap"></div>
      <div class="pv-body"><div class="pv-panel"><div class="pv-vhead" id="pvVH"></div><div class="pv-scroll" id="pvScene"></div><div class="pv-timer" id="pvTimer"></div></div>
       <div class="pv-panel"><div class="pv-dh" id="pvDH"></div><div class="pv-scroll" id="pvDetail" style="overflow:auto"></div></div></div>
      <div class="pv-foot"><div class="pv-tabs"><button class="active"><i class="fa-solid fa-warehouse"></i>ECOTECH 2A WMS</button></div>
       <div class="pv-progress"><i id="pvProg"></i></div><span id="pvCnt" style="color:#fff;font-weight:800;font-size:13px;white-space:nowrap"></span>
       <div class="pv-chap" id="pvChap"></div>
       <div class="pv-ctrl"><button class="b ic" onclick="Present.full()" title="Toàn màn hình (F)"><i class="fa-solid fa-expand"></i></button><button class="b" id="pvPlay" onclick="Present.toggle()"></button><button class="b" id="pvBack" onclick="Present.back()"><i class="fa-solid fa-arrow-left"></i>Quay lại</button><button class="b go" onclick="Present.next()">Tiếp theo<i class="fa-solid fa-arrow-right"></i></button></div></div></div>`;
    document.body.appendChild(el);
    el.addEventListener('click',e=>{if(e.target===el)close()});
    let sx=null;el.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
    el.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>60)dx<0?next():back();sx=null});
    document.addEventListener('keydown',e=>{if(!el.classList.contains('open'))return;
      if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();next()}
      else if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();back()}
      else if(e.key==='Escape')close();else if(e.key==='f'||e.key==='F')full();else if(e.key==='p'||e.key==='P')toggle();});
    document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)el.classList.remove('full')});
    window.addEventListener('resize',()=>{if(el.classList.contains('open'))fit()});
  }

  function mapHtml(){
    const cur=STEPS[idx];const lane=cur.lane==='intro'||cur.lane==='end'?(LANE_SHOWN||'vt'):cur.lane;LANE_SHOWN=lane;
    const node=(s,i)=>{const st=i===idx?'active':i<idx?'done':'';return `<button class="pv-node ${st}" onclick="Present.go(${i})"><span class="pv-circ"><i class="fa-solid ${s.node.icon}"></i>${i<idx?'<span class="lf"><i class="fa-solid fa-check"></i></span>':''}</span><span class="nm">${s.node.name}</span><span class="sb">${s.node.sub}</span></button>`};
    const side=l=>STEPS.map((s,i)=>s.lane===l?node(s,i):'').join('');
    const laneSteps=STEPS.map((s,i)=>({s,i})).filter(x=>x.s.lane===lane);
    return `<div class="pv-side">${side('intro')}</div><div class="pv-fork"></div>
     <div class="pv-lanes"><div class="pv-lane-head"><span class="pv-lane-title">Quy trình kho</span>${['vt','tp','ks','tb'].map(l=>`<button class="pv-lane-tab ${l===lane?'active':''}" data-lane="${l}" onclick="Present.lane('${l}')">${LANES[l].tab}</button>`).join('')}</div>
      <div class="pv-lane-body">${laneSteps.map((x,k)=>(k?`<span class="pv-arrow ${x.i<=idx?'done':''}"></span>`:'')+node(x.s,x.i)).join('')}</div></div>
     <div class="pv-fork"></div><div class="pv-side">${side('end')}</div>`;
  }
  let LANE_SHOWN='vt';

  function render(){
    const s=STEPS[idx];const L=LANES[s.lane];
    $('#pvMap').innerHTML=mapHtml();
    $('#pvVH').className='pv-vhead '+L.c;
    $('#pvVH').innerHTML=`<span class="ln">${L.name}</span><b>${s.title}</b><small>${s.sub}</small>`;
    let sc='';try{sc=s.scene()}catch(e){console.error(e);sc=`<div class="alert err">${esc(e.message)}</div>`}
    const scEl=$('#pvScene');scEl.innerHTML=`<div class="pv-in">${sc}</div>`;
    $('#pvDH').innerHTML=`<span class="ic"><i class="fa-solid ${s.node.icon}"></i></span><div><small>Bước ${idx+1}/${STEPS.length} · ${L.name}</small><b>${s.node.name}</b></div>`;
    $('#pvDetail').innerHTML=`<div class="pv-sec"><div class="pv-sec-t"><i class="fa-solid fa-star"></i>Điểm nhấn</div>${s.points.map((p,i)=>`<div class="pv-pt" style="--d:${(.2+i*.25).toFixed(2)}s"><i class="fa-solid fa-circle-check"></i><div><b>${p[0]}</b><small>${p[1]}</small></div></div>`).join('')}</div>
      <div class="pv-sec"><div class="pv-sec-t"><i class="fa-solid fa-keyboard"></i>Nhập liệu trên hệ thống</div>${s.fields.map((f,i)=>`<div class="pv-f" style="--d:${(1+i*.22).toFixed(2)}s"><span class="no">${i+1}</span><label>${f[0]}</label><span class="v">${f[1]}</span></div>`).join('')}</div>
      <div class="pv-try"><button class="btn pri" onclick="Present.tryIt()"><i class="fa-solid fa-hand-pointer"></i>${s.try.label}</button></div>`;
    $('#pvProg').style.width=((idx+1)/STEPS.length*100)+'%';$('#pvCnt').textContent=`${idx+1}/${STEPS.length}`;
    $('#pvChap').innerHTML=Object.entries(LANES).map(([k,l])=>`<button class="${s.lane===k?'active':''}" onclick="Present.lane('${k}',1)">${l.name}</button>`).join('');
    $('#pvBack').disabled=!hist.length&&idx===0;
    $('#pvPlay').innerHTML=playing?'<i class="fa-solid fa-pause"></i>Dừng':'<i class="fa-solid fa-play"></i>Chạy';
    countUp();setTimeout(fit,50);setTimeout(fit,900);arm();
  }
  function countUp(){
    $$('#pv .count-up').forEach(el=>{const to=+el.dataset.cu,dec=+el.dataset.dec,suf=el.dataset.suf||'';const t0=performance.now(),dur=1400;
      const f=t=>{const p=Math.min(1,(t-t0)/dur);const e=1-Math.pow(1-p,3);el.textContent=fmt(to*e,dec)+suf;if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)});
  }
  function fit(){
    /* phóng to / thu nhỏ nội dung cho vừa khung minh họa (0,6 – 1,35), không cần cuộn */
    const el=$('#pvScene'),inn=el&&el.querySelector('.pv-in');if(!inn)return;
    const over=()=>el.scrollHeight>el.clientHeight+16||el.scrollWidth>el.clientWidth+16;
    let z=1.35;inn.style.zoom=z;
    while(z>0.6&&over()){z=+(z-0.05).toFixed(2);inn.style.zoom=z}
  }
  function arm(){
    clearTimeout(timer);const tb=$('#pvTimer');tb.classList.remove('run');void tb.offsetWidth;
    if(!playing){tb.style.width='0';return}
    tb.style.animationDuration=AUTO+'ms';tb.classList.add('run');
    timer=setTimeout(()=>{if(idx<STEPS.length-1){hist.push(idx);idx++;render()}else{playing=false;render()}},AUTO);
  }

  /* ---------------- API ---------------- */
  function open(key){
    shell();let i=0;
    if(key!=null){const byId=STEPS.findIndex(s=>s.id===key);i=byId>=0?byId:Math.max(0,STEPS.findIndex(s=>s.lane===key))}
    idx=i;hist=[];playing=true;const ln=STEPS[i].lane;if(['vt','tp','ks','tb'].includes(ln))LANE_SHOWN=ln;
    $('#pv').classList.add('open');document.documentElement.classList.add('flow-present');render();
  }
  function close(){clearTimeout(timer);const el=$('#pv');if(!el)return;el.classList.remove('open');document.documentElement.classList.remove('flow-present');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});el.classList.remove('full')}
  function go(i){if(i===idx)return arm();hist.push(idx);idx=Math.max(0,Math.min(STEPS.length-1,i));render()}
  function next(){if(idx<STEPS.length-1)go(idx+1)}
  function back(){if(hist.length){idx=hist.pop();render()}else if(idx>0){idx--;render()}}
  function toggle(){playing=!playing;render()}
  function lane(l,jump){if(['vt','tp','ks','tb'].includes(l))LANE_SHOWN=l;const i=STEPS.findIndex(s=>s.lane===l);if(jump||['vt','tp','ks','tb'].includes(l))go(i)}
  function full(){const el=$('#pv');if(!document.fullscreenElement){(el.requestFullscreen?el.requestFullscreen():Promise.reject()).then(()=>el.classList.add('full')).catch(()=>el.classList.toggle('full'))}else{document.exitFullscreen().catch(()=>{});el.classList.remove('full')}}
  function tryIt(){const t=STEPS[idx].try;close();if(t.line&&typeof eqmOpen==='function'){eqmOpen(t.line)}else if(t.page==='map'){openMap('TPNM')}else go_(t.page,t.tab);toast(`Đang ở màn hình thật: <b>${esc(t.label)}</b>. Mở lại trình chiếu bằng nút TRÌNH CHIẾU.`)}
  const go_=(p,t)=>window.go(p,t);

  return {open,close,go,next,back,toggle,lane,full,tryIt,STEPS};
})();
