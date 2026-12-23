/* =========================================================
   ECOTECH 2A WMS v1 – LÕI ỨNG DỤNG
   (trạng thái, phân quyền, điều hướng, Trang chủ, Nhập kho, Xuất kho)
   ========================================================= */
'use strict';

const STORE_KEY = 'dlr_wms_v1';
let S = null;                 // trạng thái
let ROLE = localStorage.getItem('dlr_wms_role') || 'truongkho';
let WH = localStorage.getItem('dlr_wms_wh') || 'ALL';
let PAGE = 'home';
const TAB = {};               // tab đang mở của mỗi trang
let HL_CELL = null;           // ô cần nhấp nháy trên sơ đồ

/* ---------------- tiện ích ---------------- */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const q = a => "'" + String(a).replace(/\\/g,'\\\\').replace(/'/g,"\\'") + "'";
const call = (fn, ...a) => `${fn}(${a.map(q).join(',')})`;
const fmt = (n, d = 0) => Number(n || 0).toLocaleString('vi-VN', {maximumFractionDigits: d});
const clone = o => JSON.parse(JSON.stringify(o));
const pad = n => String(n).padStart(2, '0');
function nowStr(){const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`}
function today(){return nowStr().slice(0,10)}
function dmy(s){if(!s)return '—';const p=s.slice(0,10).split('-');return `${p[2]}/${p[1]}/${p[0]}`+(s.length>10?' '+s.slice(11):'')}
function daysTo(d){if(!d)return null;return Math.round((new Date(d)-new Date(today()))/864e5)}
function yymm(){const d=today();return d.slice(2,4)+d.slice(5,7)}
function nextId(k){const n=S.seq[k]++;return `${k}-${yymm()}-${String(n).padStart(3,'0')}`}

function money(usd, d){
  if (S.cfg.currency === 'LAK') return fmt(usd * S.cfg.lak, 0) + ' ₭';
  return fmt(usd, d ?? (Math.abs(usd) < 100 ? 2 : 0)) + ' USD';
}
function moneyShort(usd){
  if (S.cfg.currency === 'LAK'){const v=usd*S.cfg.lak;return v>=1e9?fmt(v/1e9,2)+' tỷ ₭':fmt(v/1e6,1)+' tr ₭'}
  return usd>=1000?fmt(usd/1000,1)+'K USD':fmt(usd,0)+' USD';
}

/* ---------------- lưu trữ ---------------- */
function load(){
  try{const raw=localStorage.getItem(STORE_KEY);if(raw){const o=JSON.parse(raw);if(o&&o.ver===6){S=o;return false}}}catch(e){}
  S=seedData();S.items=clone(ITEMS);
  if(typeof eqSeed==='function')eqSeed(S);
  S.issues.filter(i=>['approved','picked','packed'].includes(i.status)).forEach(i=>allocate(i,true));
  save();return true;
}
function save(){try{localStorage.setItem(STORE_KEY,JSON.stringify(S))}catch(e){}}
function resetData(){
  if(!confirm('Khôi phục toàn bộ dữ liệu mẫu? Các thao tác đã thử sẽ bị xóa.'))return;
  localStorage.removeItem(STORE_KEY);load();toast('Đã khôi phục dữ liệu mẫu');go('home');
}

/* ---------------- tra cứu ---------------- */
const IT = c => S.items.find(i => i.code === c) || {code:c,name:c,uom:'',grp:'',price:0};
const GR = g => GROUPS.find(x => x.id === g) || {name:g,color:'#64748b',ico:'fa-box'};
const WHO = w => WAREHOUSES.find(x => x.id === w) || {name:w,short:w};
const CELL = id => S.cells.find(c => c.id === id);
const SRC = id => SOURCES.find(s => s.id === id);
const ROLEO = r => ROLES.find(x => x.id === r);
const whOK = w => WH === 'ALL' || w === WH;
const isTP = c => IT(c).grp === 'TP';
const toKg = (code, qty) => IT(code).uom === 'bành' ? qty * 33.33 : qty;

function lineAvail(l){return l.status==='ok'?Math.max(0,l.qty-(l.alloc||0)):0}
function availOf(code, wh){return S.stock.filter(l=>l.item===code&&(!wh||l.wh===wh)).reduce((a,l)=>a+lineAvail(l),0)}
function totals(code, wh){
  const t={qty:0,qc:0,hold:0,alloc:0,avail:0};
  S.stock.filter(l=>l.item===code&&(!wh||l.wh===wh)).forEach(l=>{t.qty+=l.qty;if(l.status==='qc')t.qc+=l.qty;if(l.status==='hold')t.hold+=l.qty;t.alloc+=l.alloc||0;t.avail+=lineAvail(l)});
  return t;
}
function cellUsed(id){return S.stock.filter(l=>l.cell===id).reduce((a,l)=>a+l.qty,0)}
function cellFree(id){const c=CELL(id);return c?c.cap-cellUsed(id):0}
function stockValue(wh){return S.stock.filter(l=>!wh||l.wh===wh).reduce((a,l)=>a+l.qty*(IT(l.item).price||0),0)}
function itemLevel(it){
  const a=totals(it.code).qty; if(!it.rop) return null;
  if(a<it.min) return ['Dưới tồn tối thiểu','red'];
  if(a<=it.rop) return ['Đến mức đặt hàng','warn'];
  if(it.max&&a>it.max) return ['Vượt tồn tối đa','blue'];
  return ['Đủ',''];
}
function lotHasCOA(lot){return S.qc.some(r=>r.lot===lot&&r.verdict==='pass'&&r.coa)}
function lotSources(lot){
  const b=S.batches.find(x=>x.out===lot); if(!b) return [];
  const raws=b.src.map(id=>S.rawLots.find(r=>r.id===id)).filter(Boolean);
  return [...new Set(raws.map(r=>r.src))].map(SRC).filter(Boolean);
}
function lotEUDR(lot){const s=lotSources(lot);return s.length>0&&s.every(x=>x.eudr)}

/* ---------------- quyền ---------------- */
const can = p => (PERMS[ROLE]||[]).includes(p);
const permName = p => (PERM_LIST.find(x=>x[0]===p)||[p,p])[1];
function bp(perm, label, onclick, cls='pri', ico){
  const i=ico?`<i class="fa-solid ${ico}"></i>`:'';
  if(can(perm)) return `<button class="btn ${cls}" onclick="${onclick}">${i}${label}</button>`;
  return `<button class="btn ${cls} locked" title="Vai trò hiện tại không có quyền: ${esc(permName(perm))}" onclick="deny('${perm}')">${i}${label}</button>`;
}
function deny(p){toast(`<b>${esc(ROLEO(ROLE).name)}</b> không có quyền “${esc(permName(p))}”. Hệ thống chặn thao tác này.`,'err')}

/* ---------------- ghi sổ ---------------- */
function post(doc, wh, item, lot, cell, qin, qout, note){
  S.ledger.push({t:nowStr(),doc,wh,item,lot,cell,qin:qin||0,qout:qout||0,by:ROLEO(ROLE).name,note:note||''});
}
function audit(a, d){S.audit.unshift({t:nowStr(),u:ROLEO(ROLE).name,a,d});if(S.audit.length>300)S.audit.length=300}
function addStock(o){const l=Object.assign({id:'S'+(S.seq.S++),alloc:0,status:'ok',mfg:null,exp:null,src:null,lot:null},o);S.stock.push(l);return l}
function cleanStock(){S.stock=S.stock.filter(l=>l.qty>0.0001||(l.alloc||0)>0)}
function moveLine(l, toCell, qty, doc){
  qty=qty??l.qty; if(qty<=0) return null;
  const dst=CELL(toCell);
  post(doc,l.wh,l.item,l.lot,l.cell,0,qty,'Chuyển sang '+toCell);
  let nl;
  if(qty>=l.qty){const from=l.cell;l.cell=toCell;l.wh=dst.wh;nl=l;post(doc,dst.wh,l.item,l.lot,toCell,qty,0,'Nhận từ '+from)}
  else{l.qty-=qty;nl=addStock({wh:dst.wh,item:l.item,lot:l.lot,cell:toCell,qty,status:l.status,mfg:l.mfg,exp:l.exp,src:l.src});post(doc,dst.wh,l.item,l.lot,toCell,qty,0,'Nhận từ '+l.cell)}
  return nl;
}

/* FEFO / FIFO phân bổ cho phiếu xuất */
function allocate(iss, silent){
  const plan=[];
  for(const ln of iss.lines){
    let need=ln.qty;
    let cand=S.stock.filter(l=>l.wh===iss.wh&&l.item===ln.item&&lineAvail(l)>0);
    if(iss.type==='BAN'&&isTP(ln.item)) cand=cand.filter(l=>lotHasCOA(l.lot)&&lotEUDR(l.lot));
    cand.sort((a,b)=>(a.exp||'9999').localeCompare(b.exp||'9999')||(a.mfg||'').localeCompare(b.mfg||'')||String(a.lot).localeCompare(String(b.lot)));
    const picks=[];
    for(const l of cand){if(need<=0)break;const take=Math.min(need,lineAvail(l));picks.push({sid:l.id,lot:l.lot,cell:l.cell,qty:take,exp:l.exp,mfg:l.mfg});need-=take}
    if(need>0.0001){if(!silent)toast(`Không đủ hàng khả dụng cho <b>${esc(ln.item)}</b> (thiếu ${fmt(need,2)} ${esc(IT(ln.item).uom)}). Lô chưa có COA/EUDR hoặc đang khóa sẽ không được phân bổ.`,'err');return false}
    plan.push(picks);
  }
  iss.lines.forEach((ln,i)=>{ln.picks=plan[i];plan[i].forEach(p=>{const l=S.stock.find(x=>x.id===p.sid);if(l)l.alloc=(l.alloc||0)+p.qty})});
  return true;
}
function release(iss){iss.lines.forEach(ln=>(ln.picks||[]).forEach(p=>{const l=S.stock.find(x=>x.id===p.sid);if(l&&p.sid)l.alloc=Math.max(0,(l.alloc||0)-p.qty)}))}

/* ---------------- UI chung ---------------- */
function toast(msg, type){
  const el=document.createElement('div');el.className='toast '+(type||'');
  el.innerHTML=`<i class="fa-solid ${type==='err'?'fa-circle-xmark':type==='warn'?'fa-triangle-exclamation':'fa-circle-check'}"></i><div>${msg}</div>`;
  $('#toasts').appendChild(el);setTimeout(()=>{el.style.transition='.4s';el.style.opacity=0;setTimeout(()=>el.remove(),400)},type==='err'?5200:3400);
}
function openModal(title, body, opts={}){
  $('#mTitle').innerHTML=title;$('#mBody').innerHTML=body;
  $('#modal .mbox').style.width=opts.w||'';$('#modal').classList.add('open');
  const b=$('#mBody'),box=$('#modal .mbox');b.scrollTop=0;
  const upd=()=>{box.classList.toggle('scrolled',b.scrollTop>4);box.classList.toggle('at-end',b.scrollTop+b.clientHeight>=b.scrollHeight-4)};
  b.onscroll=upd;requestAnimationFrame(upd);
}
const APP_URL='https://nguyenquochung03.github.io/WMS/';
function linkQR(){
  openModal('<i class="fa-solid fa-mobile-screen"></i>Quét QR để mở hệ thống trên điện thoại',`
  <div style="display:flex;gap:22px;align-items:center;flex-wrap:wrap;justify-content:center">
   <div style="padding:10px;border:1px solid var(--line);border-radius:14px;background:#fff">${Codes.qr(APP_URL,240)}</div>
   <div style="max-width:300px;line-height:1.6">
    <p style="margin:0 0 8px">Mở camera điện thoại hoặc Zalo, quét mã để tự trải nghiệm hệ thống ngay trên máy của mình.</p>
    <p style="margin:0 0 12px"><a class="mono fw7" href="${APP_URL}" target="_blank" rel="noopener">${APP_URL}</a></p>
    <button class="btn out sm" onclick="navigator.clipboard&&navigator.clipboard.writeText(APP_URL).then(()=>toast('Đã sao chép đường dẫn'))"><i class="fa-regular fa-copy"></i>Sao chép link</button>
    <p class="muted" style="margin:12px 0 0;font-size:12px">Dữ liệu mẫu lưu riêng trên từng máy – thao tác thử trên điện thoại không ảnh hưởng máy trình chiếu.</p>
   </div></div>`,{w:640});
}
function closeModal(){$('#modal').classList.remove('open')}
function st(map, k){const v=map[k]||[k,'gray'];return `<span class="st ${v[1]}">${v[0]}</span>`}
function empty(t){return `<div class="empty"><i class="fa-regular fa-folder-open"></i>${t||'Không có dữ liệu !'}</div>`}
function pills(page, tabs){
  const cur=TAB[page]||tabs[0].id;
  return `<div class="pills">${tabs.map((t,i)=>(i?'<span class="bar"></span>':'')+`<button class="${t.id===cur?'active':''}" onclick="${call('setTab',page,t.id)}"><span class="n">${i+1}</span>${t.name}${t.cnt?`<span class="cnt">${t.cnt}</span>`:''}</button>`).join('')}</div>`;
}
function setTab(p,t){TAB[p]=t;render()}
function tabOf(p,def){return TAB[p]||def}
function guide(title, html, gkey, pkey){
  return `<div class="guide"><i class="fa-solid fa-info"></i><div><h4>${title}</h4><p>${html}
  <button class="btn-hd" onclick="${call('openGuide',gkey)}"><i class="fa-regular fa-hand-point-right"></i>Bấm để xem hướng dẫn chi tiết</button>
  ${pkey?`<button class="btn-hd" style="border-color:#7c3aed;color:#7c3aed" onclick="${call('Present.open',pkey)}"><i class="fa-solid fa-display"></i>Xem trình chiếu phần này</button>`:''}</p></div></div>`;
}
function whFilterNote(){return WH==='ALL'?'Tất cả kho':WHO(WH).name}
function whOptions(sel, withAll){return (withAll?`<option value="ALL">— Tất cả kho —</option>`:'')+WAREHOUSES.map(w=>`<option value="${w.id}" ${w.id===sel?'selected':''}>${esc(w.name)}</option>`).join('')}
function itemOptions(wh, sel, filter){return S.items.filter(i=>(!wh||i.wh===wh)&&(!filter||filter(i))).map(i=>`<option value="${i.code}" ${i.code===sel?'selected':''}>${esc(i.code)} – ${esc(i.name)}</option>`).join('')}
function downloadText(name, text, mime){
  const b=new Blob(['\ufeff'+text],{type:mime||'text/csv;charset=utf-8'});const a=document.createElement('a');
  a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
}
function toCSV(rows){return rows.map(r=>r.map(v=>{v=String(v??'');return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\n')}

/* ---------------- HƯỚNG DẪN CHI TIẾT (Mục đích / Các bước / Lưu ý) ---------------- */
const GUIDES = {
  home:{t:'Trang chủ',p:'Nắm toàn cảnh 3 kho và việc cần làm theo đúng vai trò đang đăng nhập.',s:['Chọn vai trò ở góc phải để xem hệ thống thay đổi quyền','Chọn kho để lọc số liệu','Bấm vào từng việc cần làm để đi thẳng tới màn hình xử lý'],n:['Danh sách việc cần làm được tính tự động từ trạng thái chứng từ','Nút có biểu tượng ổ khóa = vai trò hiện tại không có quyền']},
  receipt:{t:'Nhập kho',p:'Ghi nhận mọi hàng vào kho đúng số lượng, đúng lô, đúng ô, có kiểm tra chất lượng khi cần.',s:['Tạo phiếu nhập: chọn kho, loại nhập, đối tác, chứng từ gốc (PO / mẻ sản xuất). Phiếu nhập điều chuyển được tạo tự động khi kho đi xác nhận ra cổng','Kiểm đếm: nhập số thực nhận – hệ thống tự tính chênh lệch','KTCL đầu vào: kiểm CO/CQ, bao bì, hạn dùng (với hàng bắt buộc)','Cất hàng: hệ thống gợi ý ô theo loại hàng và sức chứa, cập nhật tồn & thẻ kho'],n:['Mỗi phiếu nhập in ra có mã vạch + QR số phiếu; mỗi lô / pallet có tem QR; cất hàng xác nhận bằng quét QR ô','Hóa chất / thuốc BVTV chỉ được cất vào khu cách ly','Thành phẩm từ sản xuất vào khu chờ kiểm (Q) cho tới khi KCS duyệt','Mỗi bước đều ghi người – giờ thao tác vào nhật ký']},
  issue:{t:'Xuất kho',p:'Cấp phát vật tư theo định mức, xuất bán thành phẩm và điều chuyển sang kho khác – có kiểm soát lô, COA, hồ sơ nguồn gốc.',s:['Tạo đề nghị xuất: hệ thống kiểm tra tồn khả dụng và định mức','Duyệt: Trưởng kho duyệt – hệ thống tự giữ hàng theo FEFO/FIFO','Lấy hàng: in phiếu lấy hàng theo ô, xác nhận đã lấy','Đóng container (hàng bán): ghi số cont, số chì, biển số','Ra cổng: bảo vệ đối chiếu và xác nhận – tồn kho trừ tại thời điểm này'],n:['Lấy hàng bằng quét QR ô / lô – sai ô, sai lô hệ thống báo ngay; bảo vệ quét QR phiếu khi ra cổng','Lô thành phẩm chưa có COA hoặc thiếu hồ sơ EUDR không thể được phân bổ','Khả dụng = Tồn – Chờ kiểm – Tạm khóa – Đã giữ','Xuất điều chuyển: ra cổng kho đi → hệ thống tự tạo phiếu nhập điều chuyển chờ kiểm đếm ở kho nhận']},
  stock:{t:'Tồn kho',p:'Biết chính xác có gì, ở đâu, bao nhiêu, còn hạn bao lâu – theo mã hàng, theo ô, theo lô.',s:['Tổng hợp: xem tồn, khả dụng, mức đặt hàng','Theo ô: thẻ từng ô như trên sơ đồ','Theo lô: hạn dùng, trạng thái, khóa/mở lô','Thẻ kho: toàn bộ biến động nhập – xuất','Cảnh báo: dưới ROP, sắp hết hạn, lô khóa'],n:['Tồn kho chỉ thay đổi qua chứng từ – không sửa tay','Xuất CSV để đối chiếu với kế toán']},
  map:{t:'Sơ đồ kho',p:'Nhìn trực quan mặt bằng kho: ô nào đầy, ô nào trống, hàng gì đang nằm ở đâu.',s:['Chọn kho cần xem','Bật/tắt hiển thị tồn, lưới, tô màu theo nhóm hàng','Rê chuột vào ô để xem nhanh, bấm để xem chi tiết từng lô','Tìm mã ô hoặc mã hàng để hệ thống nhấp nháy vị trí'],n:['Mỗi ô có mã QR dán tại hiện trường để quét khi nhập/xuất','Khu nguy hiểm có biểu tượng khóa']},
  count:{t:'Kiểm kê',p:'Giữ tồn kho trên hệ thống khớp với hàng thực tế bằng kiểm kê luân phiên – hàng không di chuyển, chỉ đối chiếu và điều chỉnh có duyệt.',s:['Lập kế hoạch kiểm kê theo khu / nhóm ABC (A hằng tuần, B hằng tháng, C hằng quý)','Đếm mù: người đếm không thấy số hệ thống','Đếm lại các dòng lệch','Duyệt chênh lệch theo ngưỡng giá trị → hệ thống ghi bút toán điều chỉnh vào thẻ kho','Lịch sử: tra lại mọi đợt kiểm kê và người duyệt'],n:['Lệch ≤ 100 USD: Trưởng kho duyệt; > 100 USD: Ban Giám đốc','Không thể sửa số đếm sau khi đã gửi duyệt','Chuyển hàng giữa kho làm ở Xuất kho; chuyển ô trong kho làm ở Sơ đồ kho']},
  qc:{t:'Chất lượng',p:'Kiểm soát chất lượng thành phẩm (SVR, Latex) và an toàn vật tư – hóa chất.',s:['Chờ kiểm: các lô mới nhập từ sản xuất','Nhập kết quả: hệ thống so với tiêu chuẩn SVR 3L / SVR 10','Duyệt đạt → cấp COA và chuyển khu lưu trữ; không đạt → hạ cấp hoặc khóa','Theo dõi bồn latex: DRC, NH₃, VFA','MSDS và hạn dùng hóa chất'],n:['Lô chưa duyệt KCS không thể xuất bán','Nguồn nguyên liệu thiếu hồ sơ EUDR → khóa lô dù đạt chỉ tiêu']},
  trace:{t:'Truy xuất & EUDR',p:'Truy ngược từ pallet / đơn hàng / container về tận lô cạo trong vùng trồng, truy xuôi từ vùng trồng ra khách hàng – kèm cân bằng khối lượng và hồ sơ EUDR.',s:['Quét QR hoặc gõ mã lô, pallet, SO, container, phiếu xuất, mẻ, COA (truy ngược) hay mã vùng trồng, lô nguyên liệu (truy xuôi)','Xem 7 mắt xích: Vùng trồng → Thu gom & cân → Tiếp nhận NL → Mẻ SX → KCS & COA → Nhập kho TP → Xuất hàng; bấm từng mắt xích để mở chứng từ gốc','Kiểm cân bằng khối lượng: mủ quy khô vào ↔ thành phẩm ra (ngưỡng 95–100%)','Thẩm định EUDR từng vùng: polygon, không phá rừng sau 31/12/2020, hợp pháp → số tham chiếu DDS','Khi có sự cố: tab Truy xuôi & thu hồi khóa tồn còn trong kho và xuất danh sách khách cần thông báo'],n:['Lô thiếu hồ sơ EUDR bị khóa xuất EU tự động','In báo cáo truy xuất A4 hoặc xuất gói JSON + GeoJSON cho nhà nhập khẩu','Khi triển khai: kết nối trạm cân, WebGIS vùng trồng và phần mềm phòng kiểm nghiệm']},
  report:{t:'Báo cáo',p:'Số liệu điều hành tự động – không cần tổng hợp Excel cuối tháng.',s:['KPI: độ chính xác tồn, COA, EUDR, đúng hạn','Nhập – xuất – tồn theo kỳ, xuất CSV','Giá trị tồn theo kho, theo nhóm, phân tích ABC','Lịch gửi báo cáo định kỳ'],n:['Mọi số liệu tính từ chứng từ đã duyệt']},
  master:{t:'Danh mục',p:'Chuẩn hóa dữ liệu gốc – nền tảng để hệ thống chạy đúng.',s:['Nhóm hàng (12 nhóm) và mặt hàng','Đơn vị & quy đổi (bành, pallet, kg khô latex)','Vị trí / ô có mã QR','Nguồn cung – vùng trồng','Tiêu chuẩn chất lượng','Kỳ tồn đầu: nhập tồn đầu niên vụ từ file'],n:['Mã hàng: chữ in hoa không dấu, số và gạch ngang','Kho / ô đang có tồn thì không được xóa']},
  system:{t:'Hệ thống',p:'Phân quyền, luồng duyệt, tích hợp và nhật ký – đảm bảo kiểm soát nội bộ.',s:['Ma trận quyền theo vai trò','Cấu hình luồng duyệt theo loại chứng từ','Theo dõi kết nối với cân, KCS, sản xuất, WebGIS, kế toán','Nhật ký thao tác không thể xóa','Cấu hình tiền tệ, ngưỡng duyệt, cảnh báo'],n:['Đổi vai trò ở góc phải để thấy quyền thay đổi ngay']},
  equip:{t:'Thiết bị – Tài sản',p:'Nhìn vào một dây chuyền là biết ngay có những thiết bị, động cơ nào, phụ tùng nào sắp đến hạn thay, định mức bao nhiêu và trong kho còn bao nhiêu để thay.',s:['Dây chuyền: chọn dây chuyền (3L, SVR10, Ly tâm, Chung) → xem theo công đoạn, bấm thiết bị để mở chi tiết','Thiết bị & động cơ: danh sách toàn nhà máy, lọc theo trạng thái, cố định / thay thế','Phụ tùng: % giờ chạy so với tuổi thọ, tồn kho sẵn có, bấm Yêu cầu thay để tạo phiếu xuất BT','Định mức: tiêu hao thực tế theo tháng so với QĐ 31/QĐ-HĐQTCSVN','Tài sản – CCDC, BHLĐ, Kiểm định: tài sản nông trường / văn phòng, cấp phát bảo hộ, lịch kiểm định'],n:['Phụ tùng nằm trong kho là hàng tồn kho; khi lắp vào máy thì trở thành bộ phận của thiết bị và được theo dõi theo giờ chạy','Động cơ được quản lý riêng theo số serial vì có thể tháo ra quấn lại và lắp sang máy khác','Dữ liệu thiết bị lấy theo bản vẽ mẫu dây chuyền Phú Riềng, sẽ thay bằng số liệu thực tế sau khảo sát']},
  roadmap:{t:'Lộ trình áp dụng',p:'Đưa hệ thống vào vận hành thật trong khoảng 17 tuần, mở rộng tích hợp ở tháng thứ 5–6.',s:['Khảo sát & chốt yêu cầu','Cấu hình & chuẩn hóa danh mục','Nhập tồn đầu kỳ & dán QR ô','Đào tạo theo vai trò & UAT','Chạy song song','Go-live & hỗ trợ sát','Mở rộng tích hợp'],n:['Đây là đề xuất, sẽ tinh chỉnh sau khảo sát thực tế tại kho']}
};
function openGuide(k){
  const g=GUIDES[k];if(!g)return;
  openModal(`<i class="fa-solid fa-book-open"></i>Hướng dẫn – ${g.t}`,`
  <div class="grid g3">
   <div class="card"><h3><i class="fa-solid fa-bullseye"></i>Mục đích</h3><p style="margin:0;line-height:1.6">${g.p}</p></div>
   <div class="card"><h3><i class="fa-solid fa-list-ol"></i>Các bước</h3><ol style="margin:0;padding-left:18px;line-height:1.7">${g.s.map(x=>`<li>${x}</li>`).join('')}</ol></div>
   <div class="card"><h3><i class="fa-solid fa-triangle-exclamation"></i>Lưu ý</h3><ul style="margin:0;padding-left:18px;line-height:1.7">${g.n.map(x=>`<li>${x}</li>`).join('')}</ul></div>
  </div>`);
}

/* ---------------- ĐIỀU HƯỚNG ---------------- */
const PAGES = [
  {id:'home',name:'Trang chủ',ico:'fa-house'},
  {id:'receipt',name:'Nhập kho',ico:'fa-truck-ramp-box'},
  {id:'issue',name:'Xuất kho',ico:'fa-dolly'},
  {id:'stock',name:'Tồn kho',ico:'fa-boxes-stacked'},
  {id:'map',name:'Sơ đồ kho',ico:'fa-map-location-dot'},
  {id:'count',name:'Kiểm kê',ico:'fa-clipboard-check'},
  {id:'equip',name:'Thiết bị – Tài sản',ico:'fa-gears'},
  {id:'qc',name:'Chất lượng',ico:'fa-flask'},
  {id:'trace',name:'Truy xuất',ico:'fa-route'},
  {id:'report',name:'Báo cáo',ico:'fa-chart-column'},
  {id:'master',name:'Danh mục',ico:'fa-database'},
  {id:'system',name:'Hệ thống',ico:'fa-sliders'},
  {id:'roadmap',name:'Lộ trình',ico:'fa-flag-checkered'}
];
const RENDER = {};
function badges(){
  const r=S.receipts.filter(x=>whOK(x.wh)&&['wait','qc','putaway'].includes(x.status)).length;
  const i=S.issues.filter(x=>whOK(x.wh)&&['wait','approved','picked','packed'].includes(x.status)).length;
  const qc=S.stock.filter(l=>whOK(l.wh)&&l.status==='qc'&&isTP(l.item)).map(l=>l.lot).filter((v,k,a)=>a.indexOf(v)===k).length;
  const c=S.counts.filter(x=>whOK(x.wh)&&['counting','recount','review'].includes(x.status)).length;
  return {receipt:r,issue:i,qc,count:c};
}
function renderMenu(){
  const b=badges();
  $('#menu').innerHTML=PAGES.map(p=>`<button class="${p.id===PAGE?'active':''}" onclick="${call('go',p.id)}"><i class="fa-solid ${p.ico}"></i>${p.name}${b[p.id]?`<span class="badge">${b[p.id]}</span>`:''}</button>`).join('');
}
function go(p, tab){
  if(!RENDER[p])p='home';PAGE=p;if(tab)TAB[p]=tab;
  $$('.page').forEach(x=>x.classList.toggle('active',x.id==='pg-'+p));
  render();window.scrollTo({top:0,behavior:'smooth'});
}
function render(){
  renderMenu();renderHeader();
  const P=PAGES.find(x=>x.id===PAGE);
  $('#crumb').innerHTML=`<i class="fa-solid fa-house"></i> Trang chủ ${PAGE!=='home'?`<i class="fa-solid fa-angle-right"></i> ${P.name}`:''} <span class="muted">· ${esc(whFilterNote())} · ${esc(ROLEO(ROLE).name)}</span>`;
  const el=$('#pg-'+PAGE);
  try{el.innerHTML=RENDER[PAGE]()}catch(e){console.error(e);el.innerHTML=`<div class="alert err">Lỗi hiển thị: ${esc(e.message)}</div>`}
  if(PAGE==='map'&&window.afterMap)afterMap();
  save();
}

/* ---------------- HEADER ---------------- */
/* ---------------- MENU THẢ XUỐNG Ở HEADER (thay cho select mặc định) ---------------- */
const initials=n=>n.replace(/[^\p{L}\s]/gu,' ').split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0,2).toUpperCase();
function renderHeader(){
  const wOpts=[{id:'ALL',name:'Tất cả kho',sub:'Xem gộp 3 kho',ico:'fa-layer-group',c:'#1d5fa8'},...WAREHOUSES.map(w=>({id:w.id,name:w.name,sub:w.place,ico:w.ico,c:w.kind==='tp'?'#7c3aed':w.id==='NTSR'?'#16a34a':'#0284c7'}))];
  const cw=wOpts.find(o=>o.id===WH)||wOpts[0];
  $('#ddWh').innerHTML=`<button class="dd-btn" onclick="ddToggle('ddWh')"><span class="dd-ic" style="background:${cw.c}"><i class="fa-solid ${cw.ico}"></i></span><span class="dd-tx"><small>Kho đang xem</small><b>${esc(cw.name)}</b></span><i class="fa-solid fa-chevron-down dd-cv"></i></button>
   <div class="dd-menu"><div class="dd-h">Chọn kho</div>${wOpts.map(o=>`<button class="dd-it ${o.id===WH?'on':''}" onclick="${call('setWh',o.id)}"><span class="dd-ic" style="background:${o.c}"><i class="fa-solid ${o.ico}"></i></span><span class="dd-tx"><b>${esc(o.name)}</b><small>${esc(o.sub)}</small></span>${o.id===WH?'<i class="fa-solid fa-check dd-ok"></i>':''}</button>`).join('')}</div>`;
  const r=ROLEO(ROLE);
  $('#ddRole').innerHTML=`<button class="dd-btn" onclick="ddToggle('ddRole')"><span class="user-ava">${initials(r.name)}</span><span class="dd-tx"><small>Vai trò đăng nhập</small><b>${esc(r.name)}</b></span><i class="fa-solid fa-chevron-down dd-cv"></i></button>
   <div class="dd-menu"><div class="dd-h">Đổi vai trò để xem phân quyền thay đổi</div>${ROLES.map(o=>`<button class="dd-it ${o.id===ROLE?'on':''}" onclick="${call('setRole',o.id)}"><span class="dd-ic role"><i class="fa-solid ${o.ico}"></i></span><span class="dd-tx"><b>${esc(o.name)}</b><small>${PERMS[o.id].length}/${PERM_LIST.length} quyền thao tác</small></span>${o.id===ROLE?'<i class="fa-solid fa-check dd-ok"></i>':''}</button>`).join('')}</div>`;
}
function ddToggle(id){const el=$('#'+id);const o=el.classList.contains('open');$$('.dd.open').forEach(d=>d.classList.remove('open'));if(!o)el.classList.add('open')}
function setWh(w){WH=w;localStorage.setItem('dlr_wms_wh',WH);render()}
function setRole(r){ROLE=r;localStorage.setItem('dlr_wms_role',ROLE);audit('Đổi vai trò',ROLEO(ROLE).name);toast(`Đang thao tác với vai trò <b>${esc(ROLEO(ROLE).name)}</b> – quyền thay đổi ngay trên mọi màn hình`);render()}

function initHeader(){
  renderHeader();
  document.addEventListener('click',e=>{if(!e.target.closest('.dd'))$$('.dd.open').forEach(d=>d.classList.remove('open'))});
  const tick=()=>{const d=new Date();const days=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'];
    $('#clockD').textContent=`${days[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`;$('#clockT').textContent=`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`};
  tick();setInterval(tick,1000);
}

/* =========================================================
   TRANG CHỦ
   ========================================================= */
function myTasks(){
  const T=[];const add=(cls,ico,t,s,page,tab)=>T.push({cls,ico,t,s,page,tab});
  S.receipts.filter(r=>whOK(r.wh)).forEach(r=>{
    if(r.status==='wait'&&can('rc.receive'))add('warn','fa-truck',`Kiểm đếm ${r.id}`,`${WHO(r.wh).short} · ${r.lines.length} dòng hàng`,'receipt','recv');
    if(r.status==='qc'&&can('rc.qc'))add('warn','fa-clipboard-check',`KTCL đầu vào ${r.id}`,`${WHO(r.wh).short} · chờ kiểm CO/CQ`,'receipt','qc');
    if(r.status==='putaway'&&can('rc.putaway'))add('','fa-dolly',`Cất hàng ${r.id}`,`${WHO(r.wh).short} · chọn ô lưu trữ`,'receipt','put');
  });
  S.issues.filter(i=>whOK(i.wh)).forEach(i=>{
    if(i.status==='wait'&&can('is.approve'))add('red','fa-file-signature',`Duyệt ${i.id}`,i.purpose,'issue','approve');
    if(i.status==='approved'&&can('is.pick'))add('warn','fa-people-carry-box',`Lấy hàng ${i.id}`,i.purpose,'issue','pick');
    if(i.status==='picked'&&i.type==='BAN'&&can('is.pack'))add('warn','fa-box',`Đóng container ${i.id}`,i.purpose,'issue','pack');
    if(((i.status==='picked'&&i.type!=='BAN')||i.status==='packed')&&can('is.gate'))add('red','fa-shield-halved',`Xác nhận ra cổng ${i.id}`,i.purpose,'issue','gate');
  });
  if(can('qc.result'))[...new Set(S.stock.filter(l=>whOK(l.wh)&&l.status==='qc'&&isTP(l.item)).map(l=>l.lot))].forEach(lot=>add('warn','fa-flask',`Kiểm nghiệm lô ${lot}`,'Thành phẩm chờ KCS','qc','wait'));
  S.counts.filter(c=>whOK(c.wh)).forEach(c=>{
    if(c.status==='counting'&&can('ct.count'))add('warn','fa-list-check',`Đếm ${c.id}`,c.scope,'count','sheet');
    if(c.status==='recount'&&can('ct.count'))add('warn','fa-rotate',`Đếm lại ${c.id}`,c.scope,'count','recount');
    if(c.status==='review'&&can('ct.approve'))add('red','fa-scale-balanced',`Duyệt chênh lệch ${c.id}`,c.scope,'count','approve');
  });
  const low=S.items.filter(i=>whOK(i.wh)&&i.rop&&totals(i.code).qty<=i.rop);
  if(low.length&&(can('rc.create')||can('md.edit')))add('red','fa-cart-shopping',`${low.length} mặt hàng đến mức đặt hàng`,low.slice(0,3).map(i=>i.code).join(', ')+(low.length>3?'…':''),'stock','alert');
  const exp=S.stock.filter(l=>whOK(l.wh)&&l.exp&&daysTo(l.exp)<=S.cfg.expWarn);
  if(exp.length)add('warn','fa-hourglass-half',`${exp.length} lô sắp hết hạn (≤ ${S.cfg.expWarn} ngày)`,'Ưu tiên xuất trước theo FEFO','stock','alert');
  return T;
}
RENDER.home = function(){
  const val=stockValue(WH==='ALL'?null:WH);
  const items=S.items.filter(i=>whOK(i.wh));
  const low=items.filter(i=>i.rop&&totals(i.code).qty<=i.rop).length;
  const qcLots=new Set(S.stock.filter(l=>whOK(l.wh)&&(l.status==='qc'||l.status==='hold')).map(l=>l.lot)).size;
  const open=S.receipts.filter(r=>whOK(r.wh)&&!['done','reject'].includes(r.status)).length+S.issues.filter(i=>whOK(i.wh)&&!['done','reject'].includes(i.status)).length;
  const acc=accuracy();
  const tasks=myTasks();
  const flow=[['1','Nhập kho','Kiểm đếm – KTCL – cất ô','receipt'],['2','KCS & COA','Kiểm nghiệm SVR / Latex','qc'],['3','Tồn & sơ đồ','Biết hàng ở ô nào','map'],['4','Xuất & ra cổng','FEFO – container – cổng','issue'],['5','Kiểm kê','Đếm mù – duyệt lệch','count'],['6','Truy xuất EUDR','Lô → vùng trồng','trace']];
  return `
  <div class="hero">
    <div class="hero-main">
      <div class="hero-qr" onclick="linkQR()" title="Mở hệ thống trên điện thoại">${Codes.qr(APP_URL,92)}<small><i class="fa-solid fa-mobile-screen"></i> Quét để mở<br>trên điện thoại</small></div>
      <div class="eb">HỆ THỐNG QUẢN LÝ KHO VẬT TƯ & KHO THÀNH PHẨM · ECOTECH 2A</div>
      <h2>Một nền tảng cho 3 kho – 9 vai trò – truy xuất tới từng lô hàng</h2>
      <p>Từ bao phân bón ở nông trường sầu riêng, can axit ở nhà máy đến từng bành SVR 3L trong container xuất khẩu: mọi biến động đều có chứng từ, có người chịu trách nhiệm và có thể truy ngược về vùng trồng.</p>
      <div class="flow5" style="margin-top:6px">${flow.map(f=>`<button onclick="${call('go',f[3])}"><i class="n">${f[0]}</i><b>${f[1]}</b><span>${f[2]}</span></button>`).join('')}</div>
      <div class="hero-stats">${[['3','kho quản lý'],['12','nhóm hàng chuẩn hóa'],['9','vai trò phân quyền'],['FEFO','xuất theo hạn dùng'],['COA','cấp tự động theo lô'],['EUDR','truy xuất vùng trồng']].map(x=>`<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
    </div>
    <div class="card">
      <h3><i class="fa-solid fa-list-check"></i>Việc cần làm – ${esc(ROLEO(ROLE).name)}<span class="sp"></span><span class="cntb">${tasks.length}</span></h3>
      <div class="tasks" style="max-height:290px;overflow:auto">${tasks.length?tasks.map(t=>`<div class="task ${t.cls}" style="cursor:pointer" onclick="${call('go',t.page,t.tab)}"><span class="dot"></span><i class="fa-solid ${t.ico} muted"></i><div class="bd"><b>${esc(t.t)}</b><small>${esc(t.s)}</small></div><i class="fa-solid fa-angle-right muted"></i></div>`).join(''):empty('Không có việc chờ xử lý cho vai trò này')}</div>
    </div>
  </div>
  ${guide('Hướng dẫn sử dụng Trang chủ','Đổi <b class="r">vai trò</b> ở góc phải để xem cùng một hệ thống hiển thị và khóa/mở thao tác khác nhau. Bấm <b>Trình chiếu</b> để xem phần giới thiệu động.','home','intro')}
  <div class="grid g5 mb12">
    <div class="kpi blue"><i class="fa-solid fa-sack-dollar"></i><div><small>Giá trị tồn kho</small><strong>${moneyShort(val)}</strong><span>${esc(whFilterNote())}</span></div></div>
    <div class="kpi ${low?'red':'grn'}"><i class="fa-solid fa-cart-shopping"></i><div><small>Đến mức đặt hàng</small><strong>${low}</strong><span>mặt hàng cần đề xuất mua</span></div></div>
    <div class="kpi yel"><i class="fa-solid fa-flask"></i><div><small>Lô chờ KCS / tạm khóa</small><strong>${qcLots}</strong><span>chưa được phép xuất</span></div></div>
    <div class="kpi pur"><i class="fa-solid fa-file-lines"></i><div><small>Chứng từ đang xử lý</small><strong>${open}</strong><span>nhập + xuất</span></div></div>
    <div class="kpi grn"><i class="fa-solid fa-bullseye"></i><div><small>Độ chính xác tồn kho</small><strong>${fmt(acc,2)}%</strong><span>theo kết quả kiểm kê</span></div></div>
  </div>
  <div class="grid g3 mb12">${WAREHOUSES.map(w=>{
    const cs=S.cells.filter(c=>c.wh===w.id);const used=cs.filter(c=>cellUsed(c.id)>0).length;
    const fill=cs.reduce((a,c)=>a+Math.min(1,cellUsed(c.id)/c.cap),0)/cs.length*100;
    const skus=new Set(S.stock.filter(l=>l.wh===w.id).map(l=>l.item)).size;
    return `<div class="cell"><div class="cell-h ${w.kind==='tp'?'tp':''}"><i class="fa-solid ${w.ico}"></i>${esc(w.name)}<span class="sp"></span><span class="typ">${w.kind==='tp'?'Thành phẩm':'Vật tư'}</span></div>
      <div class="cell-r"><b><i class="fa-solid fa-location-dot"></i>Địa điểm</b><span>${esc(w.place)}</span></div>
      <div class="cell-r"><b><i class="fa-solid fa-cubes"></i>Mặt hàng đang tồn</b><span>${skus}</span></div>
      <div class="cell-r"><b><i class="fa-solid fa-table-cells"></i>Ô đang sử dụng</b><span>${used}/${cs.length}</span></div>
      <div class="cell-stock"><div class="l"><span>Giá trị: ${moneyShort(stockValue(w.id))}</span><span>${fmt(fill,0)}%</span></div><div class="bar"><i style="width:${fill}%"></i></div><small>Tỷ lệ lấp đầy theo sức chứa ô</small></div>
      <div class="cell-f"><button class="btn out" onclick="${call('openMap',w.id)}"><i class="fa-solid fa-map"></i>Sơ đồ kho</button><button class="btn outg" onclick="${call('pickWh',w.id,'stock')}"><i class="fa-solid fa-boxes-stacked"></i>Tồn kho</button></div></div>`}).join('')}
  </div>
  <div class="card"><h3><i class="fa-solid fa-clock-rotate-left"></i>Biến động kho gần nhất<span class="sp"></span><button class="btn sm" onclick="${call('go','stock','ledger')}">Xem thẻ kho</button></h3>${ledgerTable(S.ledger.filter(l=>whOK(l.wh)).slice(-8).reverse())}</div>`;
};
function pickWh(w,p){WH=w;localStorage.setItem('dlr_wms_wh',WH);go(p)}
function ledgerTable(rows){
  if(!rows.length)return empty();
  return `<div class="twrap"><table class="t"><thead><tr><th>Thời gian</th><th>Chứng từ</th><th>Kho</th><th>Mặt hàng</th><th>Lô</th><th>Ô</th><th class="tr">Nhập</th><th class="tr">Xuất</th><th>Người thực hiện</th><th>Diễn giải</th></tr></thead><tbody>${rows.map(l=>`<tr><td class="nowrap">${dmy(l.t)}</td><td>${docLink(l.doc)}</td><td>${esc(WHO(l.wh).short)}</td><td><b>${esc(l.item)}</b></td><td class="mono">${esc(l.lot||'—')}</td><td>${esc(l.cell||'')}</td><td class="tr vpos">${l.qin?fmt(l.qin,2):''}</td><td class="tr vneg">${l.qout?fmt(l.qout,2):''}</td><td>${esc(l.by)}</td><td class="muted">${esc(l.note)}</td></tr>`).join('')}</tbody></table></div>`;
}
function accuracy(){
  let sys=0,dif=0;
  S.counts.filter(c=>c.status==='approved').forEach(c=>c.lines.forEach(ln=>{const l=S.stock.find(x=>x.id===ln.sid);const p=l?IT(l.item).price:(ln.price||0);const fin=ln.c2??ln.c1;sys+=ln.sys*p;dif+=Math.abs(fin-ln.sys)*p}));
  return sys?Math.max(0,100-dif/sys*100):100;
}

/* =========================================================
   NHẬP KHO
   ========================================================= */
const RC_ST={wait:['Chờ kiểm đếm','warn'],qc:['Chờ KTCL đầu vào','pur'],putaway:['Chờ cất hàng','blue'],done:['Hoàn tất',''],reject:['Trả nhà cung cấp','red']};
const RC_TYPE={PO:'Nhập mua theo PO',SX:'Nhập thành phẩm từ sản xuất',TRF:'Nhập điều chuyển',RET:'Nhập trả lại từ bộ phận'};
let RCW=null;
function rcwReset(){RCW={step:1,wh:WH==='ALL'?'NTSR':WH,type:'PO',partner:'NCC-PB-01',ref:'',date:today(),lines:[]}}
RENDER.receipt = function(){
  const rs=S.receipts.filter(r=>whOK(r.wh));
  const n=k=>rs.filter(r=>r.status===k).length;
  const tab=tabOf('receipt','new');
  let body='';
  if(tab==='new')body=rcNew();
  if(tab==='recv')body=rcList('wait');
  if(tab==='qc')body=rcList('qc');
  if(tab==='put')body=rcList('putaway');
  if(tab==='hist')body=rcHist(rs);
  return guide('Hướng dẫn nhập kho','Quy trình 4 bước: <b>Tạo phiếu</b> → <b>Kiểm đếm</b> (số thực nhận) → <b class="r">KTCL đầu vào</b> (hàng bắt buộc) → <b>Cất hàng vào ô</b>. Tồn kho chỉ tăng khi hàng đã được cất vào ô.','receipt','vt')+
   pills('receipt',[{id:'new',name:'Tạo phiếu nhập'},{id:'recv',name:'Kiểm đếm',cnt:n('wait')},{id:'qc',name:'KTCL đầu vào',cnt:n('qc')},{id:'put',name:'Cất hàng vào ô',cnt:n('putaway')},{id:'hist',name:'Lịch sử'}])+body;
};
function rcNew(){
  if(!RCW)rcwReset();
  const W=RCW;
  const stp=`<div class="stepper"><span class="s ${W.step>1?'ok':'on'}" data-n="1">Thông tin phiếu</span><span class="ln"></span><span class="s ${W.step>2?'ok':W.step===2?'on':''}" data-n="2">Dòng hàng</span><span class="ln"></span><span class="s ${W.step===3?'on':''}" data-n="3">Xác nhận</span></div>`;
  let b='';
  if(W.step===1){
    const partners=W.type==='SX'?[['Dây chuyền SVR 3L','Dây chuyền SVR 3L'],['Dây chuyền SVR 10','Dây chuyền SVR 10'],['Dây chuyền Latex','Dây chuyền Latex']]:W.type==='PO'?SOURCES.filter(s=>s.kind.startsWith('Nhà cung')).map(s=>[s.id,s.name]):[['Đội sản xuất số 1','Đội sản xuất số 1'],['Đội sản xuất số 2','Đội sản xuất số 2'],['Xưởng cơ khí','Xưởng cơ khí']];
    if(!partners.some(p=>p[0]===W.partner))W.partner=partners[0][0];
    b=`<div class="card"><div class="form">
      <div class="fld"><label>Kho nhập <em>*</em></label><select class="sel" onchange="RCW.wh=this.value;RCW.lines=[];RCW.type=this.value==='TPNM'?'SX':'PO';render()">${whOptions(W.wh)}</select></div>
      <div class="fld"><label>Loại nhập <em>*</em></label><select class="sel" onchange="RCW.type=this.value;render()">${Object.entries(RC_TYPE).filter(([k])=>k!=='TRF').map(([k,v])=>`<option value="${k}" ${k===W.type?'selected':''}>${v}</option>`).join('')}</select></div>
      <div class="fld"><label>${W.type==='SX'?'Dây chuyền':'Đối tác / bộ phận'} <em>*</em></label><select class="sel" onchange="RCW.partner=this.value">${partners.map(p=>`<option value="${esc(p[0])}" ${p[0]===W.partner?'selected':''}>${esc(p[1])}</option>`).join('')}</select></div>
      <div class="fld"><label>Chứng từ gốc ${W.type==='SX'?'(mã mẻ sản xuất)':'(số PO / đề nghị)'}</label><input class="inp" value="${esc(W.ref)}" placeholder="${W.type==='SX'?'VD: ME-2612-19':'VD: PO-2612-020'}" oninput="RCW.ref=this.value"></div>
      <div class="fld"><label>Ngày nhập</label><input class="inp" type="date" value="${W.date}" onchange="RCW.date=this.value"></div>
      <div class="fld"><label>Người lập</label><input class="inp" value="${esc(ROLEO(ROLE).name)}" disabled></div>
    </div>
    <div class="alert info mt12"><i class="fa-solid fa-lightbulb"></i> Phiếu nhập thành phẩm (SX) sẽ đi thẳng vào <b>khu chờ kiểm Q</b>; vật tư có cờ <b>KTCL</b> (thuốc BVTV, hóa chất, cây giống) phải qua bước kiểm tra đầu vào. <b>Nhập điều chuyển</b> không cần tạo tay: hệ thống tự lập khi kho đi xác nhận ra cổng.</div>
    <div class="factions"><span></span><div class="r">${bp('rc.create','Tiếp tục <i class="fa-solid fa-arrow-right"></i>','rcwNext()','pri')}</div></div></div>`;
  }
  if(W.step===2){
    if(!W.lines.length)rcwAdd();
    b=`<div class="card"><div class="twrap"><table class="t"><thead><tr><th>#</th><th>Mặt hàng</th><th>ĐVT</th><th class="tr">SL theo chứng từ</th><th>Số lô</th><th>Hạn dùng</th><th>Yêu cầu</th><th></th></tr></thead><tbody>
    ${W.lines.map((l,i)=>{const it=IT(l.item);return `<tr><td>${i+1}</td>
      <td><select class="sel" style="min-width:300px" onchange="RCW.lines[${i}].item=this.value;RCW.lines[${i}].lot=autoLot(this.value);render()">${itemOptions(W.wh,l.item,W.type==='SX'?(x=>x.grp==='TP'):(x=>x.grp!=='TP'))}</select></td>
      <td>${esc(it.uom)}</td>
      <td><input class="inp tr" style="width:110px" type="number" min="0" value="${l.doc||''}" oninput="RCW.lines[${i}].doc=+this.value"></td>
      <td><input class="inp mono" style="width:150px" value="${esc(l.lot||'')}" ${it.lot?'':'disabled placeholder="Không quản lý lô"'} oninput="RCW.lines[${i}].lot=this.value"></td>
      <td><input class="inp" type="date" value="${l.exp||''}" ${it.exp?'':'disabled'} onchange="RCW.lines[${i}].exp=this.value"></td>
      <td>${it.qc?'<span class="tag">KTCL</span>':''}${it.hz?'<span class="tag noeudr">Nguy hiểm</span>':''}${it.serial?'<span class="tag">Serial</span>':''}</td>
      <td><button class="btn sm dng" onclick="RCW.lines.splice(${i},1);render()"><i class="fa-solid fa-trash"></i></button></td></tr>`}).join('')}
    </tbody></table></div>
    <div class="factions"><button class="btn outg" onclick="rcwAdd();render()"><i class="fa-solid fa-plus"></i>Thêm dòng</button><div class="r"><button class="btn" onclick="RCW.step=1;render()"><i class="fa-solid fa-arrow-left"></i>Quay lại</button><button class="btn pri" onclick="rcwNext()">Tiếp tục <i class="fa-solid fa-arrow-right"></i></button></div></div></div>`;
  }
  if(W.step===3){
    b=`<div class="card"><div class="grid g4 mb12">
      <div><small class="muted">Kho</small><div class="fw8">${esc(WHO(W.wh).name)}</div></div>
      <div><small class="muted">Loại nhập</small><div class="fw8">${RC_TYPE[W.type]}</div></div>
      <div><small class="muted">Đối tác</small><div class="fw8">${esc(SRC(W.partner)?.name||W.partner)}</div></div>
      <div><small class="muted">Chứng từ gốc</small><div class="fw8 mono">${esc(W.ref||'—')}</div></div></div>
      <div class="twrap"><table class="t"><thead><tr><th>Mặt hàng</th><th class="tr">Số lượng</th><th>Lô</th><th>Hạn dùng</th><th class="tr">Giá trị ước tính</th></tr></thead><tbody>${W.lines.map(l=>`<tr><td><b>${esc(l.item)}</b> – ${esc(IT(l.item).name)}</td><td class="tr">${fmt(l.doc,2)} ${esc(IT(l.item).uom)}</td><td class="mono">${esc(l.lot||'—')}</td><td>${dmy(l.exp)}</td><td class="tr">${money(l.doc*IT(l.item).price)}</td></tr>`).join('')}</tbody></table></div>
      <div class="factions"><button class="btn" onclick="RCW.step=2;render()"><i class="fa-solid fa-arrow-left"></i>Quay lại</button><div class="r">${bp('rc.create','Gửi phiếu – chờ kiểm đếm','rcwSubmit()','grn','fa-paper-plane')}</div></div></div>`;
  }
  return stp+b;
}
function autoLot(code){const it=IT(code);if(!it.lot)return null;const d=today();return it.grp==='TP'?`LOT-${code}-${d.slice(5,7)}${d.slice(8,10)}`:`${code.split('-')[0]}-${yymm()}-${String(Math.floor(Math.random()*90)+10)}`}
function rcwAdd(){const first=S.items.find(i=>i.wh===RCW.wh&&(RCW.type==='SX'?i.grp==='TP':i.grp!=='TP'));if(!first)return;RCW.lines.push({item:first.code,doc:0,lot:autoLot(first.code),exp:''})}
function rcwNext(){
  if(!can('rc.create'))return deny('rc.create');
  if(RCW.step===2){
    if(!RCW.lines.length)return toast('Phiếu cần ít nhất 1 dòng hàng','err');
    for(const l of RCW.lines){const it=IT(l.item);
      if(!(l.doc>0))return toast(`Nhập số lượng cho ${esc(l.item)}`,'err');
      if(it.lot&&!l.lot)return toast(`${esc(l.item)} quản lý theo lô – cần số lô`,'err');
      if(it.exp&&!l.exp)return toast(`${esc(l.item)} có hạn dùng – cần nhập hạn dùng`,'err');
      if(it.exp&&daysTo(l.exp)<180)toast(`${esc(l.item)}: hạn dùng còn dưới 6 tháng – KTCL sẽ cảnh báo`,'warn');}
  }
  RCW.step++;render();
}
function rcwSubmit(){
  if(!can('rc.create'))return deny('rc.create');
  const id=nextId('PN');
  S.receipts.unshift({id,wh:RCW.wh,type:RCW.type,partner:RCW.partner,ref:RCW.ref,date:RCW.date,status:'wait',by:ROLEO(ROLE).name,lines:RCW.lines.map(l=>({item:l.item,doc:l.doc,act:null,lot:l.lot||null,exp:l.exp||null,src:RCW.type==='SX'?RCW.ref:null})),isNew:1});
  audit('Tạo phiếu nhập',id);toast(`Đã tạo <b>${id}</b> – chuyển sang bước kiểm đếm`);rcwReset();TAB.receipt='recv';render();
}
function rcList(status){
  const rs=S.receipts.filter(r=>whOK(r.wh)&&r.status===status);
  if(!rs.length)return empty('Không có phiếu ở bước này');
  return `<div class="cells">${rs.map(r=>{
    let act='';
    if(status==='wait')act=bp('rc.receive','Kiểm đếm',call('rcRecv',r.id),'pri','fa-list-ol');
    if(status==='qc')act=bp('rc.qc','Kiểm tra',call('rcQC',r.id),'pri','fa-clipboard-check');
    if(status==='putaway')act=bp('rc.putaway','Cất hàng',call('rcPut',r.id),'grn','fa-dolly');
    return `<div class="cell"><div class="cell-h ${r.wh==='TPNM'?'tp':''}">${esc(r.id)}<span class="sp"></span><span class="typ">${RC_TYPE[r.type]}</span></div>
     <div class="cell-r"><b><i class="fa-solid fa-warehouse"></i>Kho</b><span>${esc(WHO(r.wh).short)}</span></div>
     <div class="cell-r"><b><i class="fa-solid fa-handshake"></i>Đối tác</b><span>${esc(SRC(r.partner)?.name||r.partner)}</span></div>
     <div class="cell-r"><b><i class="fa-solid fa-file"></i>Chứng từ gốc</b><span class="mono">${esc(r.ref||'—')}</span></div>
     <div class="cell-r"><b><i class="fa-regular fa-calendar"></i>Ngày</b><span>${dmy(r.date)}</span></div>
     <div class="cell-stock"><div class="l"><span>${r.lines.length} dòng hàng</span>${st(RC_ST,r.status)}</div><small>${r.lines.map(l=>`${esc(l.item)}: ${fmt(l.act??l.doc,2)} ${esc(IT(l.item).uom)}`).join(' · ')}</small></div>
     <div class="cell-f"><button class="btn" onclick="${call('rcView',r.id)}"><i class="fa-solid fa-eye"></i>Chi tiết</button>${act}</div></div>`}).join('')}</div>`;
}
function rcHist(rs){
  if(!rs.length)return empty();
  return `<div class="fbar"><span class="cntb">${rs.length} phiếu</span><span class="sp"></span><button class="btn" onclick="exportReceipts()"><i class="fa-solid fa-file-csv"></i>Xuất CSV</button></div>
  <div class="twrap"><table class="t"><thead><tr><th>Số phiếu</th><th>Ngày</th><th>Kho</th><th>Loại</th><th>Đối tác</th><th>Chứng từ gốc</th><th>Dòng</th><th class="tr">Giá trị</th><th>Trạng thái</th><th></th></tr></thead><tbody>
  ${rs.map(r=>`<tr class="${r.isNew?'new':''}"><td class="mono fw8">${r.id}</td><td>${dmy(r.date)}</td><td>${esc(WHO(r.wh).short)}</td><td>${RC_TYPE[r.type]}</td><td>${esc(SRC(r.partner)?.name||r.partner)}</td><td class="mono">${esc(r.ref||'—')}</td><td>${r.lines.length}</td><td class="tr">${money(r.lines.reduce((a,l)=>a+(l.act??l.doc)*IT(l.item).price,0))}</td><td>${st(RC_ST,r.status)}</td><td><button class="btn sm" onclick="${call('rcView',r.id)}"><i class="fa-solid fa-print"></i>Xem / In</button></td></tr>`).join('')}</tbody></table></div>`;
}
function exportReceipts(){const rows=[['So phieu','Ngay','Kho','Loai','Doi tac','Chung tu','Ma hang','SL chung tu','SL thuc nhan','Lo','Trang thai']];S.receipts.forEach(r=>r.lines.forEach(l=>rows.push([r.id,r.date,r.wh,r.type,r.partner,r.ref,l.item,l.doc,l.act??'',l.lot??'',RC_ST[r.status][0]])));downloadText('phieu_nhap.csv',toCSV(rows))}
function rcRecv(id){
  if(!can('rc.receive'))return deny('rc.receive');
  const r=S.receipts.find(x=>x.id===id);
  openModal(`<i class="fa-solid fa-list-ol"></i>Kiểm đếm ${r.id}`,`
   <div class="alert info">Nhập <b>số thực nhận</b> sau khi đếm tại cửa kho. Chênh lệch được lập biên bản tự động và gửi bộ phận mua hàng.</div>
   <div class="twrap"><table class="t"><thead><tr><th>Mặt hàng</th><th class="tr">SL chứng từ</th><th class="tr">SL thực nhận</th><th class="tr">Chênh lệch</th></tr></thead><tbody>
   ${r.lines.map((l,i)=>`<tr><td><b>${esc(l.item)}</b> – ${esc(IT(l.item).name)}</td><td class="tr">${fmt(l.doc,2)} ${esc(IT(l.item).uom)}</td><td class="tr"><input class="inp tr rcAct" style="width:120px" type="number" min="0" value="${l.doc}" data-i="${i}" oninput="this.closest('tr').querySelector('.df').innerHTML=diffTxt(+this.value-${l.doc})"></td><td class="tr df">0</td></tr>`).join('')}</tbody></table></div>
   <div class="fld mt12"><label>Ghi chú kiểm đếm</label><textarea class="txa" id="rcNote" placeholder="VD: 2 bao rách, đã chụp ảnh"></textarea></div>
   <div class="factions"><button class="btn" onclick="closeModal()">Đóng</button><div class="r"><button class="btn grn" onclick="${call('rcRecvDone',r.id)}"><i class="fa-solid fa-check"></i>Hoàn tất kiểm đếm</button></div></div>`);
}
function diffTxt(d){return d===0?'0':`<span class="${d<0?'vneg':'vpos'}">${d>0?'+':''}${fmt(d,2)}</span>`}
function rcRecvDone(id){
  const r=S.receipts.find(x=>x.id===id);let dif=0;
  $$('.rcAct').forEach(inp=>{const l=r.lines[+inp.dataset.i];l.act=Math.max(0,+inp.value||0);if(l.act!==l.doc)dif++});
  r.note=$('#rcNote').value;
  const needQC=!['SX','TRF'].includes(r.type)&&r.lines.some(l=>IT(l.item).qc);
  r.status=needQC?'qc':'putaway';
  audit('Kiểm đếm phiếu nhập',`${id}${dif?` – ${dif} dòng chênh lệch`:''}`);
  closeModal();toast(`${id}: kiểm đếm xong${dif?` – <b>${dif} dòng chênh lệch</b> đã lập biên bản`:''}. ${needQC?'Chuyển KTCL đầu vào.':'Chuyển bước cất hàng.'}`,dif?'warn':'');
  TAB.receipt=needQC?'qc':'put';render();
}
function rcQC(id){
  if(!can('rc.qc'))return deny('rc.qc');
  const r=S.receipts.find(x=>x.id===id);
  const chk=['Có CO/CQ (chứng nhận xuất xứ / chất lượng)','Bao bì, nhãn mác nguyên vẹn – đúng quy cách','Hạn dùng còn ≥ 6 tháng','Có phiếu an toàn hóa chất (MSDS) với hàng nguy hiểm','Lấy mẫu lưu (với hóa chất, cây giống)'];
  openModal(`<i class="fa-solid fa-clipboard-check"></i>Kiểm tra chất lượng đầu vào – ${r.id}`,`
   <div class="twrap mb12"><table class="t"><thead><tr><th>Mặt hàng</th><th class="tr">Thực nhận</th><th>Lô</th><th>Hạn dùng</th><th>Còn</th></tr></thead><tbody>${r.lines.map(l=>{const d=daysTo(l.exp);return `<tr><td><b>${esc(l.item)}</b> ${IT(l.item).qc?'<span class="tag">KTCL</span>':''}</td><td class="tr">${fmt(l.act,2)}</td><td class="mono">${esc(l.lot||'—')}</td><td>${dmy(l.exp)}</td><td class="${d!=null&&d<180?'vneg':''}">${d==null?'—':d+' ngày'}</td></tr>`}).join('')}</tbody></table></div>
   <div class="card"><h3><i class="fa-solid fa-list-check"></i>Danh mục kiểm tra</h3>${chk.map((c,i)=>`<label style="display:flex;gap:8px;align-items:center;padding:6px 0"><input type="checkbox" class="qcChk" ${i<3?'checked':''}> ${c}</label>`).join('')}</div>
   <div class="factions"><button class="btn dng" onclick="${call('rcQCDone',r.id,'0')}"><i class="fa-solid fa-xmark"></i>Không đạt – trả NCC</button><div class="r"><button class="btn grn" onclick="${call('rcQCDone',r.id,'1')}"><i class="fa-solid fa-check"></i>Đạt – chuyển cất hàng</button></div></div>`);
}
function rcQCDone(id, ok){
  const r=S.receipts.find(x=>x.id===id);
  if(ok==='1'&&$$('.qcChk').some(c=>!c.checked)&&!confirm('Còn mục kiểm tra chưa đánh dấu. Vẫn xác nhận ĐẠT?'))return;
  r.status=ok==='1'?'putaway':'reject';audit('KTCL đầu vào',`${id} – ${ok==='1'?'Đạt':'Không đạt'}`);
  closeModal();toast(ok==='1'?`${id} đạt – chuyển cất hàng`:`${id} không đạt – đã lập biên bản trả hàng`,ok==='1'?'':'warn');TAB.receipt=ok==='1'?'put':'hist';render();
}
function suggestCell(code, wh, qty, forQC){
  const it=IT(code);
  let cs=S.cells.filter(c=>c.wh===wh);
  if(code==='LATEX-HA'||it.code==='DAU-DIESEL')cs=cs.filter(c=>c.type==='tank');
  else if(forQC)cs=cs.filter(c=>c.type==='qc');
  else if(it.hz)cs=cs.filter(c=>c.type==='hz');
  else cs=cs.filter(c=>!['hz','tank','qc','stage'].includes(c.type));
  if(it.grp==='TP'&&!forQC&&code!=='LATEX-HA')cs=cs.filter(c=>c.zone===(code==='SVR10'?'P-B':'P-A'));
  const same=cs.filter(c=>S.stock.some(l=>l.cell===c.id&&l.item===code)&&cellFree(c.id)>=qty);
  if(same.length)return same[0].id;
  const fit=cs.filter(c=>cellFree(c.id)>=qty).sort((a,b)=>cellUsed(a.id)-cellUsed(b.id));
  if(fit.length)return fit[0].id;
  return (cs.sort((a,b)=>cellFree(b.id)-cellFree(a.id))[0]||{}).id;
}
function rcPut(id){
  if(!can('rc.putaway'))return deny('rc.putaway');
  const r=S.receipts.find(x=>x.id===id);
  const forQC=r.type==='SX'&&S.cfg.qcRequiredTP&&r.lines.some(l=>IT(l.item).qc);
  openModal(`<i class="fa-solid fa-dolly"></i>Cất hàng – ${r.id}`,`
   <div class="alert ${forQC?'warn':'info'}">${forQC?'Thành phẩm mới sản xuất được cất vào <b>khu chờ kiểm Q</b> và mang trạng thái <b>Chờ KCS</b> – chưa thể xuất bán.':'Hệ thống gợi ý ô theo <b>loại hàng</b> (nguy hiểm → khu cách ly), <b>ô đang chứa cùng mã</b> và <b>sức chứa còn trống</b>.'}</div>
   <div class="twrap"><table class="t"><thead><tr><th>Mặt hàng</th><th class="tr">Số lượng</th><th>Lô</th><th>Ô gợi ý</th><th>Chọn ô</th></tr></thead><tbody>
   ${r.lines.map((l,i)=>{const sg=suggestCell(l.item,r.wh,l.act,forQC);const it=IT(l.item);
     const opts=S.cells.filter(c=>c.wh===r.wh).map(c=>`<option value="${c.id}" ${c.id===sg?'selected':''}>${c.id} · ${c.type==='hz'?'cách ly':c.type==='qc'?'chờ kiểm':c.type==='tank'?'bồn':c.type==='stage'?'tập kết':'lưu trữ'} · trống ${fmt(cellFree(c.id))}</option>`).join('');
     return `<tr><td><b>${esc(l.item)}</b>${it.hz?' <span class="tag noeudr">Nguy hiểm</span>':''}</td><td class="tr">${fmt(l.act,2)} ${esc(it.uom)}</td><td class="mono">${esc(l.lot||'—')}</td><td><span class="st blue">${sg||'—'}</span></td><td><select class="sel putSel" data-i="${i}">${opts}</select></td></tr>`}).join('')}
   </tbody></table></div>
   <div class="factions"><button class="btn" onclick="closeModal()">Đóng</button><div class="r"><button class="btn grn" onclick="${call('rcPutDone',r.id)}"><i class="fa-solid fa-check"></i>Xác nhận đã cất – ghi thẻ kho</button></div></div>`);
}
function rcPutDone(id){
  const r=S.receipts.find(x=>x.id===id);
  const forQC=r.type==='SX'&&S.cfg.qcRequiredTP;
  const sel=$$('.putSel').map(s=>s.value);
  for(let i=0;i<r.lines.length;i++){
    const l=r.lines[i],c=CELL(sel[i]),it=IT(l.item);
    if(it.hz&&c.type!=='hz'&&c.type!=='tank')return toast(`<b>${esc(l.item)}</b> là hàng nguy hiểm – chỉ được cất vào khu cách ly`,'err');
    if(!it.hz&&c.type==='hz')return toast(`Khu cách ly ${c.id} chỉ dành cho hóa chất / thuốc BVTV`,'err');
    const needSame=sel.slice(0,i).reduce((a,s,k)=>s===sel[i]?a+r.lines[k].act:a,0);
    if(cellFree(c.id)-needSame<l.act)return toast(`Ô <b>${c.id}</b> không đủ sức chứa (còn ${fmt(cellFree(c.id)-needSame)}) – chọn ô khác`,'err');
  }
  r.lines.forEach((l,i)=>{
    const it=IT(l.item);l.cell=sel[i];
    addStock({wh:r.wh,item:l.item,lot:l.lot,cell:sel[i],qty:l.act,status:(forQC&&it.qc)?'qc':'ok',mfg:l.mfg||r.date,exp:l.exp,src:l.src||r.partner});
    post(r.id,r.wh,l.item,l.lot,sel[i],l.act,0,RC_TYPE[r.type]+(r.ref?' '+r.ref:''));
  });
  if(r.type==='SX'){const ref=r.ref||('ME-'+yymm()+'-XX');r.lines.forEach(l=>{if(l.lot&&!S.batches.some(b=>b.out===l.lot)){const lat=l.item==='LATEX-HA',drc=lat?35:33,dry=lat?l.act*0.6:l.act*33.33;let k=S.rawLots.length+1,id;do{id='NL-'+yymm()+'-'+String(k++).padStart(2,'0')}while(S.rawLots.some(x=>x.id===id));S.rawLots.push({id,src:'VT-CPS-01',type:lat?'Mủ nước (latex)':'Mủ nước',kg:Math.round(dry/0.984/drc*100/10)*10,drc,date:r.date});S.batches.push({id:ref,date:r.date,line:r.partner,src:[id],out:l.lot,qty:l.act})}})}
  r.status='done';audit('Cất hàng',`${id} → ${[...new Set(sel)].join(', ')}`);
  closeModal();HL_CELL=sel[0];
  toast(`${id} hoàn tất – tồn kho & thẻ kho đã cập nhật. <a href="#" onclick="${call('rcLabels',r.id)};return false" style="color:#fde68a">In tem QR</a> · <a href="#" onclick="${call('openMap',r.wh,sel[0])};return false" style="color:#fde68a">Xem trên sơ đồ</a>`);
  TAB.receipt='hist';render();
}

/* =========================================================
   XUẤT KHO
   ========================================================= */
const IS_ST={wait:['Chờ duyệt','warn'],approved:['Đã duyệt – chờ lấy hàng','blue'],picked:['Đã lấy hàng','pur'],packed:['Đã đóng container','pur'],done:['Đã xuất / ra cổng',''],reject:['Từ chối','red']};
const IS_TYPE={CAP:'Cấp phát theo định mức',BAN:'Xuất bán thành phẩm',DC:'Xuất điều chuyển sang kho khác',KHAC:'Xuất khác (hủy, mẫu…)'};
const NORMS={'NPK-16-16-8':{v:5,u:'bao/ha',t:'Bón thúc sầu riêng kiến thiết cơ bản'},'URE-46':{v:1.6,u:'bao/ha',t:'Bón bổ sung đạm'},'THUOC-KING93':{v:2,u:'chai/ha',t:'Phun phòng nấm Phytophthora'},'PH-THANTOC':{v:1.5,u:'chai/ha',t:'Quét gốc phòng thối thân'},'VOI-BOT':{v:4,u:'bao/ha',t:'Cải tạo pH đất'}};
Object.assign(NORMS,{'KALI-CL':{v:2,u:'bao/ha',t:'Bón kali nuôi trái'},'HUUCO-VS':{v:6,u:'bao/ha',t:'Bón hữu cơ cải tạo đất'},'TRICHO':{v:2,u:'gói/ha',t:'Phòng nấm sinh học'}});
let ISW=null;
function iswReset(){const w=WH==='ALL'?'NTSR':WH;ISW={wh:w,type:w==='TPNM'?'BAN':'CAP',dept:'',purpose:'',area:'',so:'',toWh:'',lines:[]}}
RENDER.issue = function(){
  const is=S.issues.filter(i=>whOK(i.wh));const n=f=>is.filter(f).length;
  const tab=tabOf('issue','new');let b='';
  if(tab==='new')b=isNew();
  if(tab==='approve')b=isList(i=>i.status==='wait','approve');
  if(tab==='pick')b=isList(i=>i.status==='approved','pick');
  if(tab==='pack')b=isList(i=>i.status==='picked'&&i.type==='BAN','pack');
  if(tab==='gate')b=isList(i=>(i.status==='picked'&&i.type!=='BAN')||i.status==='packed','gate');
  if(tab==='hist')b=isHist(is);
  return guide('Hướng dẫn xuất kho','<b>Đề nghị</b> → <b class="r">Duyệt</b> (tự giữ hàng theo FEFO) → <b>Lấy hàng theo ô</b> → <b>Đóng container</b> (hàng bán) → <b class="r">Bảo vệ xác nhận ra cổng</b>. Tồn kho chỉ bị trừ khi hàng thực sự rời kho.','issue','tp')+
    pills('issue',[{id:'new',name:'Đề nghị xuất'},{id:'approve',name:'Duyệt',cnt:n(i=>i.status==='wait')},{id:'pick',name:'Lấy hàng',cnt:n(i=>i.status==='approved')},{id:'pack',name:'Đóng container',cnt:n(i=>i.status==='picked'&&i.type==='BAN')},{id:'gate',name:'Ra cổng',cnt:n(i=>(i.status==='picked'&&i.type!=='BAN')||i.status==='packed')},{id:'hist',name:'Lịch sử'}])+b;
};
function isNew(){
  if(!ISW)iswReset();const W=ISW;
  if(!W.lines.length){const f=S.items.find(i=>i.wh===W.wh&&(W.type==='DC'||(W.type==='BAN'?i.grp==='TP':i.grp!=='TP')));if(f)W.lines.push({item:f.code,qty:0})}
  const area=+W.area||0;
  return `<div class="grid g64"><div class="card">
   <h3><i class="fa-solid fa-file-export"></i>Thông tin đề nghị xuất</h3>
   <div class="form">
    <div class="fld"><label>Kho xuất <em>*</em></label><select class="sel" onchange="ISW.wh=this.value;ISW.type=this.value==='TPNM'?'BAN':'CAP';ISW.lines=[];render()">${whOptions(W.wh)}</select></div>
    <div class="fld"><label>Loại xuất <em>*</em></label><select class="sel" onchange="ISW.type=this.value;ISW.lines=[];render()">${Object.entries(IS_TYPE).filter(([k])=>W.wh==='TPNM'?k!=='CAP':k!=='BAN').map(([k,v])=>`<option value="${k}" ${k===W.type?'selected':''}>${v}</option>`).join('')}</select></div>
    <div class="fld"><label>${W.type==='BAN'?'Số đơn hàng (SO)':W.type==='DC'?'Kho nhận':'Bộ phận nhận'} <em>*</em></label>${W.type==='DC'?`<select class="sel" onchange="ISW.toWh=this.value"><option value="">— Chọn kho nhận —</option>${WAREHOUSES.filter(w=>w.id!==W.wh).map(w=>`<option value="${w.id}" ${w.id===W.toWh?'selected':''}>${esc(w.name)}</option>`).join('')}</select>`:W.type==='BAN'?`<input class="inp" value="${esc(W.so)}" placeholder="SO-2026-025" oninput="ISW.so=this.value">`:`<select class="sel" onchange="ISW.dept=this.value"><option value="">— Chọn —</option>${['Đội sản xuất số 1','Đội sản xuất số 2','Đội BVTV','Xưởng cơ khí','Xưởng chế biến','Phòng KCS','Văn phòng'].map(d=>`<option ${d===W.dept?'selected':''}>${d}</option>`).join('')}</select>`}</div>
    <div class="fld s2"><label>Mục đích sử dụng <em>*</em></label><input class="inp" value="${esc(W.purpose)}" placeholder="${W.type==='BAN'?'Khách hàng / cảng / điều kiện giao':W.type==='DC'?'VD: Bổ sung găng tay cho đội phun thuốc':'VD: Bón thúc lô SR-07'}" oninput="ISW.purpose=this.value"></div>
    ${W.type==='CAP'&&W.wh==='NTSR'?`<div class="fld"><label>Diện tích áp dụng (ha)</label><input class="inp" type="number" value="${esc(W.area)}" placeholder="để tính định mức" onchange="ISW.area=this.value;render()"></div>`:'<div></div>'}
   </div>
   <div class="twrap mt12"><table class="t"><thead><tr><th>Mặt hàng</th><th class="tr">Khả dụng</th><th class="tr">SL đề nghị</th>${area?'<th class="tr">Định mức</th>':''}<th>Kiểm tra</th><th></th></tr></thead><tbody>
   ${W.lines.map((l,i)=>{const av=availOf(l.item,W.wh);const nm=NORMS[l.item];const lim=nm&&area?nm.v*area:null;
     const chk=l.qty>av?'<span class="st red">Vượt khả dụng</span>':lim&&l.qty>lim*1.1?'<span class="st warn">Vượt định mức</span>':l.qty>0?'<span class="st">Hợp lệ</span>':'';
     return `<tr><td><select class="sel" style="min-width:280px" onchange="ISW.lines[${i}].item=this.value;render()">${itemOptions(W.wh,l.item,W.type==='BAN'?(x=>x.grp==='TP'):W.type==='DC'?null:(x=>x.grp!=='TP'))}</select></td>
     <td class="tr fw8">${fmt(av,2)} ${esc(IT(l.item).uom)}</td>
     <td><input class="inp tr" style="width:110px" type="number" min="0" value="${l.qty||''}" onchange="ISW.lines[${i}].qty=+this.value;render()"></td>
     ${area?`<td class="tr">${lim?fmt(lim,1)+' <small class="muted">('+nm.v+' '+nm.u+')</small>':'—'}</td>`:''}
     <td>${chk}</td><td><button class="btn sm dng" onclick="ISW.lines.splice(${i},1);render()"><i class="fa-solid fa-trash"></i></button></td></tr>`}).join('')}
   </tbody></table></div>
   <div class="factions"><button class="btn outg" onclick="isAddLine()"><i class="fa-solid fa-plus"></i>Thêm dòng</button><div class="r">${bp('is.create','Gửi đề nghị xuất','isSubmit()','grn','fa-paper-plane')}</div></div>
  </div>
  <div class="card"><h3><i class="fa-solid fa-shield-halved"></i>Hệ thống tự kiểm soát</h3>
   <div class="tasks">
    <div class="task"><span class="dot"></span><div class="bd"><b>Không xuất quá tồn khả dụng</b><small>Khả dụng = Tồn – Chờ KCS – Tạm khóa – Đã giữ cho phiếu khác</small></div></div>
    <div class="task"><span class="dot"></span><div class="bd"><b>Định mức theo diện tích</b><small>NPK 5 bao/ha · Urê 1,6 bao/ha · KING 93 2 chai/ha – vượt 10% phải giải trình</small></div></div>
    <div class="task"><span class="dot"></span><div class="bd"><b>FEFO – hết hạn trước xuất trước</b><small>Duyệt xong hệ thống tự chọn lô & ô, người lấy hàng không phải đoán</small></div></div>
    <div class="task warn"><span class="dot"></span><div class="bd"><b>Thành phẩm phải có COA + hồ sơ EUDR</b><small>Lô chờ KCS hoặc thiếu ranh giới vùng trồng bị loại khỏi phân bổ</small></div></div>
    <div class="task red"><span class="dot"></span><div class="bd"><b>Trừ tồn tại cổng</b><small>Bảo vệ xác nhận biển số – số cont – số chì mới trừ tồn</small></div></div>
    <div class="task"><span class="dot"></span><div class="bd"><b>Điều chuyển = xuất kho đi + nhập kho đến</b><small>Ra cổng kho đi → tự tạo phiếu nhập điều chuyển chờ kho nhận kiểm đếm & cất ô</small></div></div>
   </div></div></div>`;
}
function isAddLine(){const f=S.items.find(i=>i.wh===ISW.wh&&(ISW.type==='DC'||(ISW.type==='BAN'?i.grp==='TP':i.grp!=='TP'))&&!ISW.lines.some(l=>l.item===i.code));if(f)ISW.lines.push({item:f.code,qty:0});render()}
function isSubmit(){
  if(!can('is.create'))return deny('is.create');
  const W=ISW;
  if(W.type==='BAN'&&!W.so)return toast('Nhập số đơn hàng (SO)','err');
  if(W.type==='DC'&&(!W.toWh||W.toWh===W.wh))return toast('Chọn kho nhận (khác kho xuất)','err');
  if(!['BAN','DC'].includes(W.type)&&!W.dept)return toast('Chọn bộ phận nhận','err');
  if(!W.purpose)return toast('Nhập mục đích sử dụng','err');
  const ls=W.lines.filter(l=>l.qty>0);if(!ls.length)return toast('Nhập số lượng ít nhất 1 dòng','err');
  for(const l of ls){const av=availOf(l.item,W.wh);if(l.qty>av)return toast(`<b>${esc(l.item)}</b>: đề nghị ${fmt(l.qty,2)} vượt khả dụng ${fmt(av,2)}`,'err')}
  const area=+W.area||0;const over=ls.filter(l=>NORMS[l.item]&&area&&l.qty>NORMS[l.item].v*area*1.1);
  const id=nextId('PX');
  S.issues.unshift({id,wh:W.wh,type:W.type,toWh:W.type==='DC'?W.toWh:null,dept:W.type==='BAN'?'Kinh doanh – xuất khẩu':W.type==='DC'?'Kho nhận: '+WHO(W.toWh).name:W.dept,purpose:(W.type==='BAN'?W.so+' · ':'')+W.purpose,so:W.so||null,area:area||null,date:today(),status:'wait',by:ROLEO(ROLE).name,lines:ls.map(l=>({item:l.item,qty:l.qty})),overNorm:over.length>0,isNew:1});
  audit('Tạo đề nghị xuất',id);toast(`Đã gửi <b>${id}</b>${over.length?' – <b>vượt định mức</b>, Trưởng kho sẽ xem xét':''}`,over.length?'warn':'');
  iswReset();TAB.issue='approve';render();
}
function isList(f, mode){
  const is=S.issues.filter(i=>whOK(i.wh)&&f(i));
  if(!is.length)return empty('Không có phiếu ở bước này');
  return `<div class="cells">${is.map(i=>{
    let act='';
    if(mode==='approve')act=bp('is.approve','Duyệt',call('isApprove',i.id),'grn','fa-check')+bp('is.approve','Từ chối',call('isReject',i.id),'dng');
    if(mode==='pick')act=bp('is.pick','Lấy hàng',call('isPick',i.id),'pri','fa-hand');
    if(mode==='pack')act=bp('is.pack','Đóng cont',call('isPack',i.id),'pri','fa-box');
    if(mode==='gate')act=bp('is.gate','Ra cổng',call('isGate',i.id),'org','fa-shield-halved');
    const val=i.lines.reduce((a,l)=>a+l.qty*IT(l.item).price,0);
    return `<div class="cell"><div class="cell-h ${i.type==='BAN'?'tp':''}">${esc(i.id)}<span class="sp"></span><span class="typ">${IS_TYPE[i.type]}</span></div>
     <div class="cell-r"><b><i class="fa-solid fa-warehouse"></i>Kho</b><span>${esc(WHO(i.wh).short)}</span></div>
     <div class="cell-r"><b><i class="fa-solid ${i.type==='DC'?'fa-right-left':'fa-users'}"></i>${i.type==='DC'?'Kho nhận':'Bộ phận'}</b><span>${esc(i.type==='DC'?WHO(i.toWh).short:i.dept)}</span></div>
     <div class="cell-r"><b><i class="fa-solid fa-bullseye"></i>Mục đích</b><span style="max-width:60%">${esc(i.purpose)}</span></div>
     <div class="cell-r"><b><i class="fa-solid fa-sack-dollar"></i>Giá trị</b><span>${money(val)}</span></div>
     <div class="cell-stock"><div class="l"><span>${i.lines.map(l=>`${esc(l.item)}: ${fmt(l.qty,2)} ${esc(IT(l.item).uom)}`).join(' · ')}</span></div><small>${st(IS_STATUS_FIX(i),i.status)}${i.overNorm?' <span class="st warn">Vượt định mức</span>':''}</small></div>
     <div class="cell-f"><button class="btn" onclick="${call('isView',i.id)}"><i class="fa-solid fa-eye"></i>Chi tiết</button>${act}</div></div>`}).join('')}</div>`;
}
function IS_STATUS_FIX(){return IS_ST}
function isHist(is){
  if(!is.length)return empty();
  return `<div class="fbar"><span class="cntb">${is.length} phiếu</span><span class="sp"></span><button class="btn" onclick="exportIssues()"><i class="fa-solid fa-file-csv"></i>Xuất CSV</button></div>
  <div class="twrap"><table class="t"><thead><tr><th>Số phiếu</th><th>Ngày</th><th>Kho</th><th>Loại</th><th>Bộ phận / Đơn hàng</th><th>Mục đích</th><th class="tr">Giá trị</th><th>Trạng thái</th><th></th></tr></thead><tbody>
  ${is.map(i=>`<tr class="${i.isNew?'new':''}"><td class="mono fw8">${i.id}</td><td>${dmy(i.date)}</td><td>${esc(WHO(i.wh).short)}</td><td>${IS_TYPE[i.type]}</td><td>${esc(i.so||i.dept)}</td><td class="muted">${esc(i.purpose)}</td><td class="tr">${money(i.lines.reduce((a,l)=>a+l.qty*IT(l.item).price,0))}</td><td>${st(IS_ST,i.status)}</td><td><button class="btn sm" onclick="${call('isView',i.id)}"><i class="fa-solid fa-print"></i>Xem / In</button></td></tr>`).join('')}</tbody></table></div>`;
}
function exportIssues(){const rows=[['So phieu','Ngay','Kho','Loai','Bo phan','Muc dich','Ma hang','So luong','Lo','O','Trang thai']];S.issues.forEach(i=>i.lines.forEach(l=>((l.picks&&l.picks.length)?l.picks:[{lot:'',cell:'',qty:l.qty}]).forEach(p=>rows.push([i.id,i.date,i.wh,i.type,i.dept,i.purpose,l.item,p.qty,p.lot||'',p.cell||'',IS_ST[i.status][0]]))));downloadText('phieu_xuat.csv',toCSV(rows))}
function pickTable(i, scan){
  const rows=[];i.lines.forEach(l=>(l.picks||[]).forEach(p=>rows.push({...p,item:l.item})));
  if(!rows.length)return '<div class="alert warn">Chưa phân bổ lô – phiếu chưa được duyệt.</div>';
  rows.sort((a,b)=>String(a.cell).localeCompare(String(b.cell)));
  return `<div class="twrap"><table class="t"><thead><tr><th>Thứ tự</th><th>Ô</th><th>Mặt hàng</th><th>Lô</th><th>Hạn dùng</th><th class="tr">SL lấy</th><th>COA</th>${scan?'<th>Quét xác nhận</th>':''}</tr></thead><tbody>${rows.map((p,k)=>`<tr class="${scan?'pk-row':''}" data-cell="${esc(p.cell||'')}" data-lot="${esc(p.lot||'')}"><td>${k+1}</td><td><span class="st blue">${esc(p.cell)}</span></td><td><b>${esc(p.item)}</b></td><td class="mono">${esc(p.lot||'—')}</td><td>${dmy(p.exp)}</td><td class="tr fw8">${fmt(p.qty,2)} ${esc(IT(p.item).uom)}${IT(p.item).uom==='bành'?` <small class="muted">(${fmt(p.qty/36,1)} pallet)</small>`:''}</td><td>${isTP(p.item)?(lotHasCOA(p.lot)?'<span class="tag eudr">Có COA</span>':'<span class="tag noeudr">Chưa</span>'):'—'}</td>${scan?'<td class="pkst"><span class="st gray">Chưa quét</span></td>':''}</tr>`).join('')}</tbody></table></div>`;
}
function isApprove(id){
  if(!can('is.approve'))return deny('is.approve');
  const i=S.issues.find(x=>x.id===id);
  if(!allocate(i))return;
  i.status='approved';i.approvedBy=ROLEO(ROLE).name;audit('Duyệt phiếu xuất',`${id} – đã giữ hàng theo FEFO`);
  toast(`Đã duyệt <b>${id}</b> – hệ thống giữ hàng theo FEFO, sẵn sàng lấy hàng`);TAB.issue='pick';render();
}
function isReject(id){
  if(!can('is.approve'))return deny('is.approve');
  const why=prompt('Lý do từ chối:','Vượt định mức, đề nghị lập lại');if(why===null)return;
  const i=S.issues.find(x=>x.id===id);i.status='reject';i.rejectWhy=why;audit('Từ chối phiếu xuất',`${id} – ${why}`);toast(`Đã từ chối ${id}`,'warn');render();
}
function isPick(id){
  if(!can('is.pick'))return deny('is.pick');
  const i=S.issues.find(x=>x.id===id);
  if(!i.lines.some(l=>l.picks&&l.picks.length)){if(!allocate(i))return}
  openModal(`<i class="fa-solid fa-hand"></i>Lấy hàng – ${i.id}`,`
   <div class="alert info">Đi theo thứ tự ô bên dưới. Tại mỗi ô, <b>quét QR tem ô hoặc tem lô</b> bằng súng quét / điện thoại – sai ô, sai lô hệ thống báo ngay. Lô được chọn tự động theo <b>FEFO / FIFO</b>.</div>
   <div class="scanbar"><i class="fa-solid fa-qrcode"></i><input id="pkScan" placeholder="Quét QR ô / lô / pallet để xác nhận…" onkeydown="if(event.key==='Enter'){pickScan(this.value);this.value=''}"><span id="pkProg"></span><button class="btn outg sm" onclick="pickScanAll()"><i class="fa-solid fa-wand-magic-sparkles"></i>Mô phỏng quét</button></div>
   ${pickTable(i,1)}
   <div class="factions"><button class="btn" onclick="printDoc()"><i class="fa-solid fa-print"></i>In phiếu lấy hàng</button><div class="r"><button class="btn grn" id="pkDone" onclick="${call('isPickDone',i.id)}"><i class="fa-solid fa-check-double"></i>Xác nhận đã lấy đủ</button></div></div>`);setTimeout(()=>{pickProg();$('#pkScan')&&$('#pkScan').focus()},50);
}
function isPickDone(id){
  const i=S.issues.find(x=>x.id===id);i.status='picked';audit('Lấy hàng',id);closeModal();
  toast(`${id}: đã lấy hàng. ${i.type==='BAN'?'Chuyển bước đóng container.':i.type==='DC'?'Chờ xe điều chuyển ra cổng.':'Chờ bàn giao / ra cổng.'}`);TAB.issue=i.type==='BAN'?'pack':'gate';render();
}
function isPack(id){
  if(!can('is.pack'))return deny('is.pack');
  const i=S.issues.find(x=>x.id===id);const q=i.lines.reduce((a,l)=>a+l.qty,0);
  openModal(`<i class="fa-solid fa-box"></i>Đóng container – ${i.id}`,`
   <div class="grid g3 mb12"><div class="kpi blue"><i class="fa-solid fa-cubes"></i><div><small>Số bành</small><strong>${fmt(q)}</strong></div></div><div class="kpi yel"><i class="fa-solid fa-pallet"></i><div><small>Số pallet (36 bành)</small><strong>${fmt(Math.ceil(q/36))}</strong></div></div><div class="kpi grn"><i class="fa-solid fa-weight-hanging"></i><div><small>Khối lượng tịnh</small><strong>${fmt(q*33.33/1000,2)} tấn</strong></div></div></div>
   <div class="form"><div class="fld"><label>Số container <em>*</em></label><input class="inp mono" id="pkCont" value="TGHU ${Math.floor(100000+Math.random()*899999)}-${Math.floor(Math.random()*9)}"></div>
   <div class="fld"><label>Số chì (seal) <em>*</em></label><input class="inp mono" id="pkSeal" value="SL-${yymm()}-${Math.floor(100+Math.random()*899)}"></div>
   <div class="fld"><label>Biển số xe <em>*</em></label><input class="inp mono" id="pkTruck" placeholder="VD: 51C-428.19"></div></div>
   <div class="alert warn mt12">Chụp ảnh container rỗng – đã xếp – đã niêm chì đính kèm phiếu (bản thật dùng điện thoại).</div>
   <div class="factions"><button class="btn" onclick="closeModal()">Đóng</button><div class="r"><button class="btn grn" onclick="${call('isPackDone',i.id)}"><i class="fa-solid fa-lock"></i>Niêm chì – hoàn tất đóng cont</button></div></div>`);
}
function isPackDone(id){
  const i=S.issues.find(x=>x.id===id);const c=$('#pkCont').value.trim(),s=$('#pkSeal').value.trim(),t=$('#pkTruck').value.trim();
  if(!c||!s||!t)return toast('Nhập đủ số container, số chì và biển số xe','err');
  Object.assign(i,{container:c,seal:s,truck:t,status:'packed'});audit('Đóng container',`${id} – ${c} / ${s}`);closeModal();toast(`${id}: đã niêm chì ${esc(s)} – chờ bảo vệ xác nhận ra cổng`);TAB.issue='gate';render();
}
function isGate(id){
  if(!can('is.gate'))return deny('is.gate');
  const i=S.issues.find(x=>x.id===id);
  openModal(`<i class="fa-solid fa-shield-halved"></i>Xác nhận ra cổng – ${i.id}`,`
   <div class="grid g3 mb12"><div class="card"><small class="muted">Biển số xe</small><div class="fw8" style="font-size:20px">${esc(i.truck||'Xe nội bộ / nhận tay')}</div></div><div class="card"><small class="muted">Container</small><div class="fw8 mono" style="font-size:18px">${esc(i.container||'—')}</div></div><div class="card"><small class="muted">Số chì</small><div class="fw8 mono" style="font-size:18px">${esc(i.seal||'—')}</div></div></div>
   ${pickTable(i)}
   <div class="card mt12">${['Đối chiếu biển số với phiếu','Đối chiếu số chì còn nguyên vẹn','Số kiện / pallet khớp phiếu','Có chữ ký người nhận'].map(c=>`<label style="display:flex;gap:8px;padding:5px 0"><input type="checkbox" class="gtChk" checked> ${c}</label>`).join('')}</div>
   <div class="factions"><button class="btn" onclick="closeModal()">Đóng</button><div class="r"><button class="btn org" onclick="${call('isGateDone',i.id)}"><i class="fa-solid fa-road-barrier"></i>Mở cổng – trừ tồn kho</button></div></div>`);
}
function isGateDone(id){
  if($$('.gtChk').some(c=>!c.checked))return toast('Chưa hoàn tất đối chiếu tại cổng','err');
  const i=S.issues.find(x=>x.id===id);
  i.lines.forEach(l=>(l.picks||[]).forEach(p=>{const s=S.stock.find(x=>x.id===p.sid);if(s){s.qty-=p.qty;s.alloc=Math.max(0,(s.alloc||0)-p.qty)}post(i.id,i.wh,l.item,p.lot,p.cell,0,p.qty,i.type==='BAN'?`Ra cổng ${i.container||''}`:i.type==='DC'?`Điều chuyển đi ${i.toWh}`:`Cấp ${i.dept}`)}));
  cleanStock();i.status='done';i.doneAt=nowStr();audit('Xác nhận ra cổng',id);closeModal();
  if(i.type==='DC'){const pn=trfReceipt(i);toast(`${id} đã rời ${esc(WHO(i.wh).short)} – đã tạo <b>${pn}</b> chờ ${esc(WHO(i.toWh).short)} kiểm đếm & cất ô`)}
  else toast(`${id} đã rời kho – tồn kho và thẻ kho được trừ tự động`);
  TAB.issue='hist';render();
}
/* ra cổng phiếu xuất điều chuyển → tự lập phiếu nhập điều chuyển ở kho nhận */
function trfReceipt(i){
  const id=nextId('PN');const lines=[];
  i.lines.forEach(l=>(l.picks||[{lot:null,qty:l.qty}]).forEach(p=>{const ex=lines.find(x=>x.item===l.item&&x.lot===(p.lot||null));if(ex)ex.doc+=p.qty;else lines.push({item:l.item,doc:p.qty,act:null,lot:p.lot||null,exp:p.exp||null,mfg:p.mfg||null,src:i.wh})}));
  S.receipts.unshift({id,wh:i.toWh,type:'TRF',partner:WHO(i.wh).name,ref:i.id,date:today(),status:'wait',by:'Tự động từ '+i.id,lines,isNew:1});
  i.recv=id;audit('Tạo phiếu nhập điều chuyển',`${id} ← ${i.id}`);return id;
}
