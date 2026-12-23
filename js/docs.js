/* =========================================================
   CHỨNG TỪ – MÃ VẠCH – QR
   Mỗi lần hàng vào / ra / dời ô đều có chứng từ in được,
   mang mã vạch Code 128 + QR; mỗi lô, pallet, ô kệ có tem QR;
   thao tác tại kho xác nhận bằng quét mã thay cho gõ tay.
   ========================================================= */
const BC = (t,o)=>Codes.code128(t,o);
const QR = (t,s)=>Codes.qr(t,s);
function qrSvg(text,size){return Codes.qr(text,size)}   // thay QR minh họa cũ bằng QR thật

/* ---------------- in ấn ---------------- */
function printDoc(){document.body.classList.add('pm');setTimeout(()=>{window.print();setTimeout(()=>document.body.classList.remove('pm'),300)},60)}

/* ---------------- hồ sơ chứng từ đính kèm ---------------- */
function rcAttach(r){
  const s=r.status,past=k=>['wait','qc','putaway','done'].indexOf(s)>=['wait','qc','putaway','done'].indexOf(k);
  const qc=r.lines.some(l=>IT(l.item).qc),hz=r.lines.some(l=>IT(l.item).hz);const a=[];
  if(r.type==='PO'){a.push(['fa-file-invoice','Đơn đặt hàng (PO) '+(r.ref||''),1],['fa-truck-ramp-box','Phiếu giao hàng / hóa đơn NCC',1],['fa-list-ol','Biên bản kiểm đếm tại cửa kho',past('qc')]);
    if(qc)a.push(['fa-certificate','CO/CQ – chứng nhận xuất xứ, chất lượng',past('qc')],['fa-clipboard-check','Biên bản kiểm tra chất lượng đầu vào',past('putaway')]);
    if(hz)a.push(['fa-biohazard','Phiếu an toàn hóa chất (MSDS)',1]);}
  if(r.type==='SX')a.push(['fa-industry','Lệnh sản xuất / mẻ '+(r.ref||''),1],['fa-weight-scale','Phiếu cân thành phẩm (trạm cân)',1],['fa-handshake','Biên bản giao nhận sản xuất → kho',past('putaway')],['fa-flask','Kết quả KCS / COA',r.lines.every(l=>!l.lot||lotHasCOA(l.lot))]);
  if(r.type==='TRF')a.push(['fa-file-export','Phiếu xuất điều chuyển gốc '+(r.ref||''),1],['fa-handshake','Biên bản giao nhận giữa 2 kho',past('putaway')]);
  if(r.type==='RET')a.push(['fa-file-export','Phiếu xuất gốc '+(r.ref||''),1],['fa-rotate-left','Biên bản trả lại vật tư',1],['fa-list-ol','Biên bản kiểm đếm',past('putaway')]);
  a.push(['fa-tags','Tem QR lô / pallet đã in & dán',s==='done'],['fa-map-pin','Ô cất hàng xác nhận bằng quét QR ô',s==='done']);
  return a;
}
function isAttach(i){
  const s=i.status,ord=['wait','approved','picked','packed','done'],past=k=>s!=='reject'&&ord.indexOf(s)>=ord.indexOf(k);
  const lots=[...new Set(i.lines.flatMap(l=>(l.picks||[]).map(p=>p.lot).filter(Boolean)))];const a=[];
  a.push(['fa-file-signature','Đề nghị xuất – '+esc(i.by),1]);
  if(i.type==='BAN')a.push(['fa-file-contract','Đơn hàng '+(i.so||''),1]);
  if(i.type==='CAP'&&i.area)a.push(['fa-ruler-combined',`Định mức theo diện tích ${fmt(i.area,1)} ha`,1]);
  if(i.overNorm)a.push(['fa-triangle-exclamation','Giải trình vượt định mức',past('approved')]);
  if(i.type==='KHAC')a.push(['fa-camera','Biên bản hủy / thanh lý + hình ảnh',1]);
  a.push(['fa-stamp','Phê duyệt – '+(i.approvedBy||'Trưởng kho'),past('approved')],['fa-list-check','Phiếu lấy hàng theo ô (FEFO)',past('approved')],['fa-qrcode','Quét QR ô & lô khi lấy hàng',past('picked')]);
  if(i.type==='BAN'){a.push(['fa-certificate','COA từng lô ('+(lots.length||'—')+')',lots.length>0&&lots.every(lotHasCOA)],['fa-earth-asia','Hồ sơ EUDR (DDS) theo lô',lots.length>0&&lots.every(lotEUDR)],['fa-boxes-packing','Packing list',past('packed')],['fa-camera','Biên bản đóng cont + ảnh niêm chì',past('packed')],['fa-weight-scale','Phiếu cân xe ra (trạm cân)',past('done')]);}
  if(i.type==='DC')a.push(['fa-file-import','Phiếu nhập điều chuyển ở kho nhận '+(i.recv||''),!!i.recv]);
  a.push(['fa-road-barrier','Bảo vệ xác nhận ra cổng',past('done')],['fa-signature','Biên bản bàn giao / ký nhận',past('done')]);
  return a;
}
function attachHTML(a){
  const ok=a.filter(x=>x[2]).length;
  return `<div class="vch-att"><div class="vch-sub"><i class="fa-solid fa-paperclip"></i> Hồ sơ chứng từ <span class="cntb">${ok}/${a.length}</span></div>
   <div class="att-grid">${a.map(x=>`<div class="att ${x[2]?'ok':''}"><i class="fa-solid ${x[1]?x[0]:x[0]}"></i><span>${x[1]}</span><b>${x[2]?'<i class="fa-solid fa-check"></i>':'chờ'}</b></div>`).join('')}</div></div>`;
}
function trailHTML(id){
  const au=S.audit.filter(a=>(a.d||'').includes(id)).slice().reverse();const led=S.ledger.filter(l=>l.doc===id);
  if(!au.length&&!led.length)return '';
  return `<div class="vch-trail noprint-soft"><div class="vch-sub"><i class="fa-solid fa-clock-rotate-left"></i> Dấu vết thao tác</div>
   <div class="trail">${au.map(a=>`<div class="tr-i"><span class="mono">${esc(a.t)}</span><b>${esc(a.a)}</b><span class="muted">${esc(a.u)}</span></div>`).join('')}
   ${led.length?`<div class="tr-i"><span class="mono">${esc(led[0].t)}</span><b>Ghi thẻ kho</b><span class="muted">${led.length} dòng · ${led.map(l=>`${esc(l.item)} ${l.qin?'+'+fmt(l.qin,2):'−'+fmt(l.qout,2)} @${esc(l.cell)}`).join(' · ')}</span></div>`:''}</div></div>`;
}
function signHTML(arr){return `<div class="vch-sign">${arr.map(s=>`<div><b>${s}</b><small>(ký, ghi rõ họ tên)</small></div>`).join('')}</div>`}
function vchHead(kind, title, d){
  const w=WHO(d.wh);
  return `<div class="vch-h">
    <div class="vch-org"><span class="vch-logo"><i class="fa-solid ${w.ico||'fa-warehouse'}"></i></span><div><b>${esc(w.name)}</b><small>Hệ thống quản lý kho (WMS) · Mẫu số ${kind==='PN'?'01-VT':'02-VT'}</small></div></div>
    <div class="vch-t"><h2>${title}</h2><div>Số: <b class="mono">${esc(d.id)}</b> · Ngày ${dmy(d.date)}</div><div class="vch-bc">${BC(d.id,{h:38,m:1.25})}</div></div>
    <div class="vch-qr">${QR(Codes.payload(kind,d.id,[d.wh,d.date]),96)}<small>Quét để mở phiếu</small></div></div>`;
}

/* ---------------- PHIẾU NHẬP KHO ---------------- */
function rcView(id){
  const r=S.receipts.find(x=>x.id===id);if(!r)return toast('Không tìm thấy phiếu '+esc(id),'err');
  openModal(`<i class="fa-solid fa-file-import"></i>Phiếu nhập ${r.id}`,`<div class="vch">
   ${vchHead('PN','PHIẾU NHẬP KHO',r)}
   <div class="vch-info"><div><small>Loại nhập</small><b>${RC_TYPE[r.type]}</b></div><div><small>${r.type==='SX'?'Dây chuyền':'Đối tác / bộ phận'}</small><b>${esc(SRC(r.partner)?.name||r.partner)}</b></div><div><small>Chứng từ gốc</small><b class="mono">${esc(r.ref||'—')}</b></div><div><small>Trạng thái</small>${st(RC_ST,r.status)}</div></div>
   <div class="twrap"><table class="t vch-t2"><thead><tr><th>#</th><th>Mã hàng / mã vạch</th><th>Tên hàng</th><th>ĐVT</th><th class="tr">Chứng từ</th><th class="tr">Thực nhận</th><th class="tr">Chênh lệch</th><th>Số lô</th><th>Hạn dùng</th><th>Ô</th></tr></thead><tbody>
   ${r.lines.map((l,i)=>{const d=l.act==null?null:l.act-l.doc;return `<tr><td>${i+1}</td><td>${BC(l.item,{h:22,m:.8})}</td><td>${esc(IT(l.item).name)}</td><td>${esc(IT(l.item).uom)}</td><td class="tr">${fmt(l.doc,2)}</td><td class="tr fw8">${l.act==null?'—':fmt(l.act,2)}</td><td class="tr ${d<0?'vneg':d>0?'vpos':''}">${d==null?'—':(d>0?'+':'')+fmt(d,2)}</td><td class="mono">${esc(l.lot||'—')}</td><td>${dmy(l.exp)}</td><td>${l.cell?`<span class="st blue">${esc(l.cell)}</span>`:'—'}</td></tr>`}).join('')}
   </tbody></table></div>
   ${attachHTML(rcAttach(r))}${trailHTML(r.id)}
   ${signHTML(['Người lập phiếu','Người giao hàng','Thủ kho','Trưởng kho'])}
   <div class="vch-foot"><i class="fa-solid fa-shield-halved"></i> Phiếu sinh tự động từ hệ thống · QR chứa số phiếu – kho – ngày; quét bằng súng quét hoặc điện thoại để đối chiếu bản gốc · Người lập: ${esc(r.by)}</div></div>
   <div class="factions"><button class="btn" onclick="closeModal()">Đóng</button><div class="r">${r.status==='done'?`<button class="btn outg" onclick="${call('rcLabels',r.id)}"><i class="fa-solid fa-tags"></i>In tem lô / pallet</button>`:''}<button class="btn pri" onclick="printDoc()"><i class="fa-solid fa-print"></i>In phiếu</button></div></div>`,{w:'min(1080px,100%)'});
}
/* ---------------- PHIẾU XUẤT KHO ---------------- */
function isView(id){
  const i=S.issues.find(x=>x.id===id);if(!i)return toast('Không tìm thấy phiếu '+esc(id),'err');
  const val=i.lines.reduce((a,l)=>a+l.qty*IT(l.item).price,0);
  openModal(`<i class="fa-solid fa-file-export"></i>Phiếu xuất ${i.id}`,`<div class="vch">
   ${vchHead('PX',i.type==='DC'?'PHIẾU XUẤT ĐIỀU CHUYỂN':'PHIẾU XUẤT KHO',i)}
   <div class="vch-info"><div><small>Loại xuất</small><b>${IS_TYPE[i.type]}</b></div><div><small>${i.type==='DC'?'Kho nhận':i.type==='BAN'?'Đơn hàng':'Bộ phận nhận'}</small><b>${esc(i.type==='DC'?WHO(i.toWh).name:i.type==='BAN'?(i.so||''):i.dept)}</b></div><div><small>Giá trị</small><b>${money(val)}</b></div><div><small>Trạng thái</small>${st(IS_ST,i.status)}</div>
    <div class="s4"><small>Mục đích</small><b>${esc(i.purpose)}</b>${i.container||i.truck?`<span class="vch-cont">${i.truck?`<i class="fa-solid fa-truck"></i> ${esc(i.truck)}`:''}${i.container?` · <i class="fa-solid fa-box"></i> ${esc(i.container)} · <i class="fa-solid fa-lock"></i> ${esc(i.seal||'')}`:''}</span>`:''}${i.type==='DC'&&i.recv?` <span class="vch-cont"><i class="fa-solid fa-file-import"></i> Phiếu nhập ở kho nhận: <a class="doclink mono" onclick="${call('rcView',i.recv)}">${esc(i.recv)}</a></span>`:''}</div></div>
   <div class="vch-sub"><i class="fa-solid fa-list-check"></i> Phiếu lấy hàng theo ô – lô chọn tự động theo FEFO</div>${pickTable(i)}
   ${attachHTML(isAttach(i))}${trailHTML(i.id)}
   ${signHTML(i.type==='BAN'?['Người lập','Trưởng kho','KCS (xác nhận COA)','Bảo vệ cổng','Lái xe / người nhận']:['Người đề nghị','Trưởng kho','Thủ kho','Bảo vệ cổng','Người nhận'])}
   <div class="vch-foot"><i class="fa-solid fa-shield-halved"></i> Tồn kho chỉ trừ khi bảo vệ quét QR phiếu & xác nhận ra cổng · Người lập: ${esc(i.by)}</div></div>
   <div class="factions"><button class="btn" onclick="closeModal()">Đóng</button><div class="r">${i.type==='BAN'&&['packed','done'].includes(i.status)?`<button class="btn outg" onclick="${call('packList',i.id)}"><i class="fa-solid fa-boxes-packing"></i>Packing list</button>`:''}<button class="btn pri" onclick="printDoc()"><i class="fa-solid fa-print"></i>In phiếu</button></div></div>`,{w:'min(1080px,100%)'});
}
function packList(id){
  const i=S.issues.find(x=>x.id===id);const rows=[];i.lines.forEach(l=>(l.picks||[]).forEach(p=>{const n=Math.ceil(p.qty/36);for(let k=0;k<n;k++)rows.push({item:l.item,lot:p.lot,q:Math.min(36,p.qty-k*36)})}));
  const lat=i.lines.some(l=>l.item==='LATEX-HA');
  openModal(`<i class="fa-solid fa-boxes-packing"></i>Packing list ${i.id}`,`<div class="vch">${vchHead('PX','PACKING LIST',i)}
   <div class="vch-info"><div><small>Đơn hàng</small><b class="mono">${esc(i.so||'—')}</b></div><div><small>Container</small><b class="mono">${esc(i.container||'—')}</b></div><div><small>Số chì</small><b class="mono">${esc(i.seal||'—')}</b></div><div><small>Xe</small><b class="mono">${esc(i.truck||'—')}</b></div></div>
   ${lat?`<div class="alert info">Hàng latex giao bằng xe bồn – packing list theo bồn: ${i.lines.map(l=>`${fmt(l.qty)} kg`).join(', ')}</div>`:`<div class="twrap"><table class="t"><thead><tr><th>Pallet</th><th>Mã QR pallet</th><th>Sản phẩm</th><th>Số lô</th><th class="tr">Số bành</th><th class="tr">KL tịnh (kg)</th><th>COA</th></tr></thead><tbody>${rows.map((r,k)=>`<tr><td class="fw8">${k+1}/${rows.length}</td><td>${QR(Codes.payload('PLT',`${r.lot}-P${String(k+1).padStart(2,'0')}`,[r.item,r.q+' bành']),46)}</td><td>${esc(IT(r.item).name)}</td><td class="mono">${esc(r.lot)}</td><td class="tr">${r.q}</td><td class="tr">${fmt(r.q*33.33,1)}</td><td>${lotHasCOA(r.lot)?`<span class="tag eudr">${esc((S.qc.find(x=>x.lot===r.lot)||{}).coa)}</span>`:'—'}</td></tr>`).join('')}</tbody></table></div>`}
   ${signHTML(['Người lập','Trưởng kho','Đại diện hãng tàu / lái xe'])}</div>
   <div class="factions"><button class="btn" onclick="${call('isView',i.id)}"><i class="fa-solid fa-arrow-left"></i>Về phiếu xuất</button><div class="r"><button class="btn pri" onclick="printDoc()"><i class="fa-solid fa-print"></i>In packing list</button></div></div>`,{w:'min(1080px,100%)'});
}

/* ---------------- TEM NHÃN ---------------- */
function lblHTML(o){
  return `<div class="lbl ${o.cls||''}"><div class="lbl-h"><b>${o.title}</b><span>${esc(o.wh||'')}</span></div>
   <div class="lbl-b"><div class="lbl-q">${QR(o.qr,108)}</div><div class="lbl-i">${o.rows.map(r=>`<div><small>${r[0]}</small><b class="${r[2]||''}">${r[1]}</b></div>`).join('')}</div></div>
   ${o.warn?`<div class="lbl-w"><i class="fa-solid fa-triangle-exclamation"></i> ${o.warn}</div>`:''}
   <div class="lbl-bc">${BC(o.code,{h:34,m:1.05})}</div></div>`;
}
function lotLabels(l, max){
  const it=IT(l.item);const out=[];const tp=isTP(l.item)&&l.item!=='LATEX-HA';
  const coa=(S.qc.find(x=>x.lot===l.lot&&x.coa)||{}).coa;
  if(tp){const n=Math.ceil(l.qty/36);for(let k=0;k<Math.min(n,max||n);k++){const q=Math.min(36,l.qty-k*36);const pid=`${l.lot}-P${String(k+1).padStart(2,'0')}`;
    out.push(lblHTML({title:'TEM PALLET',wh:WHO(l.wh).short,qr:Codes.payload('PLT',pid,[l.item,q+' bành',l.cell]),code:pid,cls:'tp',rows:[['Sản phẩm',esc(it.name.split('(')[0])],['Số lô',esc(l.lot),'mono'],['Pallet',`${k+1}/${n} · ${q} bành · ${fmt(q*33.33,0)} kg`],['NSX · Ô',`${dmy(l.mfg)} · ${esc(l.cell)}`],['KCS',l.status==='qc'?'Chờ KCS':l.status==='hold'?'Tạm khóa':coa?'Đạt · '+esc(coa):'—',l.status==='ok'?'green':'red']],warn:l.status!=='ok'?'Chưa được xuất bán':null}))}
    return {html:out.join(''),n};}
  out.push(lblHTML({title:it.lot?'TEM LÔ HÀNG':'TEM HÀNG HÓA',wh:WHO(l.wh).short,qr:Codes.payload(it.lot?'LOT':'ITEM',it.lot&&l.lot?l.lot:l.item,[l.item,fmt(l.qty,2)+' '+it.uom,l.cell]),code:it.lot&&l.lot?l.lot:l.item,cls:it.hz?'hz':'',
    rows:[['Mặt hàng',`${esc(l.item)}`,'mono'],['Tên',esc(it.name)],['Số lượng',`${fmt(l.qty,2)} ${esc(it.uom)}`],[it.lot?'Lô · HSD':'Ô',it.lot?`${esc(l.lot||'—')} · ${dmy(l.exp)}`:esc(l.cell)],['Ô',esc(l.cell)]],warn:it.hz?`Hàng nguy hiểm – ${esc(MSDS[l.item]?.cls||'xem MSDS')}`:null}));
  return {html:out.join(''),n:1};
}
function cellLabelHTML(c){
  return lblHTML({title:'TEM Ô KỆ',wh:WHO(c.wh).short,qr:Codes.payload('CELL',c.id,[c.wh]),code:c.id,cls:'cell',rows:[['Mã ô',`<span style="font-size:22px">${esc(c.id)}</span>`,'mono'],['Khu',esc(c.zone)+' · '+cellTypeName(c.type)],['Sức chứa',fmt(c.cap)],['Hàng – cột',`${c.row} – ${c.col}`]],warn:c.type==='hz'?'Khu cách ly – chỉ hóa chất / thuốc BVTV':null});
}
function labelModal(title, html, note){
  openModal(`<i class="fa-solid fa-tags"></i>${title}`,`<div class="alert info noprint"><i class="fa-solid fa-print"></i> Khổ tem 100 × 70 mm – in bằng máy in tem nhiệt (Zebra, TSC, Godex…) hoặc máy in văn phòng. Mã vạch Code 128 và QR đọc được bằng súng quét hoặc camera điện thoại. ${note||''}</div>
   <div class="lbls">${html}</div>
   <div class="factions"><button class="btn" onclick="closeModal()">Đóng</button><div class="r"><button class="btn pri" onclick="printDoc()"><i class="fa-solid fa-print"></i>In tem</button></div></div>`,{w:'min(1120px,100%)'});
}
function stkLabel(sid){const l=S.stock.find(x=>x.id===sid);if(!l)return;const r=lotLabels(l,12);labelModal(`Tem ${l.lot||l.item}`,r.html,r.n>12?`Hiển thị 12/${r.n} tem.`:'')}
function cellLabel(id){labelModal(`Tem ô ${id}`,cellLabelHTML(CELL(id)))}
function cellLabelsAll(){const cs=S.cells.filter(c=>whOK(c.wh));labelModal(`Tem QR ô kệ (${cs.length} ô)`,cs.map(cellLabelHTML).join(''))}
function rcLabels(id){
  const r=S.receipts.find(x=>x.id===id);let html='',n=0;
  r.lines.forEach(ln=>{const ls=S.stock.filter(l=>l.item===ln.item&&(ln.lot?l.lot===ln.lot:true)&&l.wh===r.wh&&(!ln.cell||l.cell===ln.cell));const src=ls.length?ls:[{wh:r.wh,item:ln.item,lot:ln.lot,cell:ln.cell||'—',qty:ln.act??ln.doc,mfg:r.date,exp:ln.exp,status:'ok'}];src.forEach(l=>{const x=lotLabels(l,8);html+=x.html;n+=x.n})});
  labelModal(`Tem nhập kho ${id}`,html,`Tổng ${n} tem cho phiếu ${esc(id)}.`);
}

/* ---------------- QUÉT MÃ ---------------- */
let SCAN_LOG=[];
function scanParse(v){v=String(v||'').trim();if(v.startsWith('E2A-WMS|')){const p=v.split('|');return {kind:p[1],id:p[2],raw:v}}return {kind:null,id:v,raw:v}}
function scanOpen(){
  const lot=(S.stock.find(l=>isTP(l.item)&&l.status==='ok'&&l.lot)||{}).lot;const pr=(S.receipts.find(r=>r.status!=='done')||S.receipts[0]).id;const pi=(S.issues.find(i=>i.type==='BAN'&&i.container)||S.issues[0]);
  const samples=[[Codes.payload('PN',pr,[]),'fa-file-import','Phiếu nhập '+pr],[Codes.payload('LOT',lot,[]),'fa-cubes','Tem lô '+lot],[Codes.payload('CELL','PA-01',['TPNM']),'fa-table-cells','Tem ô PA-01'],['NPK-16-16-8','fa-barcode','Mã vạch hàng NPK'],[Codes.payload('PX',pi.id,[]),'fa-file-export','Phiếu xuất '+pi.id],[pi.container||'SO-2026-018','fa-box','Container '+(pi.container||'')]];
  openModal(`<i class="fa-solid fa-qrcode"></i>Quét mã vạch / QR`,`<div class="scan-wrap">
    <div class="scan-cam"><div class="scan-frame"><span></span><span></span><span></span><span></span><i class="scan-beam"></i></div><small>Bản thật: dùng súng quét (USB/Bluetooth) hoặc camera điện thoại. Bản trình bày: gõ / dán mã rồi Enter, hoặc bấm mã mẫu bên dưới.</small></div>
    <div><div class="scan-in"><i class="fa-solid fa-barcode"></i><input id="scanIn" placeholder="Quét hoặc nhập: số phiếu, số lô, mã ô, mã hàng, container…" onkeydown="if(event.key==='Enter'){scanDo(this.value);this.value=''}"><button class="btn pri" onclick="scanDo($('#scanIn').value)">Tra cứu</button></div>
     <div class="scan-samples">${samples.map(s=>`<button class="smp" onclick="${call('scanDo',s[0])}"><i class="fa-solid ${s[1]}"></i>${esc(s[2])}</button>`).join('')}</div>
     <div id="scanRes"></div>
     ${SCAN_LOG.length?`<div class="vch-sub mt12"><i class="fa-solid fa-clock-rotate-left"></i> Vừa quét</div><div class="scan-log">${SCAN_LOG.slice(0,5).map(x=>`<span class="mono" onclick="${call('scanDo',x)}">${esc(scanParse(x).id)}</span>`).join('')}</div>`:''}</div></div>`,{w:'min(1000px,100%)'});
  setTimeout(()=>$('#scanIn')&&$('#scanIn').focus(),60);
}
function scanDo(v){
  const p=scanParse(v);if(!p.id)return;const id=p.id,K=id.toUpperCase();
  SCAN_LOG=[p.raw].concat(SCAN_LOG.filter(x=>x!==p.raw)).slice(0,8);audit('Quét mã',`${p.kind?p.kind+' · ':''}${id}`);
  const res=h=>{if(!$('#scanRes'))scanOpen();$('#scanRes').innerHTML=`<div class="scan-hit">${h}</div>`};
  const r=S.receipts.find(x=>x.id.toUpperCase()===K);if(r){toast(`Đã quét phiếu nhập <b>${r.id}</b>`);return rcView(r.id)}
  const i=S.issues.find(x=>x.id.toUpperCase()===K);if(i){toast(`Đã quét phiếu xuất <b>${i.id}</b>`);return isView(i.id)}
  const c=S.cells.find(x=>x.id.toUpperCase()===K||(x.wh+'/'+x.id).toUpperCase()===K);if(c){toast(`Đã quét ô <b>${c.id}</b>`);return cellModal(c.id)}
  const coa=S.qc.find(x=>(x.coa||'').toUpperCase()===K);if(coa)return coaView(coa.lot);
  const pl=K.match(/^(.*)-P\d{2}$/);const lotId=pl?pl[1]:K;
  const ls=S.stock.filter(l=>(l.lot||'').toUpperCase()===lotId);const b=S.batches.find(x=>x.out.toUpperCase()===lotId);
  if(ls.length||b){const lot=ls[0]?.lot||b.out;const item=ls[0]?.item||(S.qc.find(x=>x.lot===lot)||{}).item;const it=IT(item);const q=ls.reduce((a,l)=>a+l.qty,0);
    return res(`<div class="sh-h"><span class="sh-ic"><i class="fa-solid fa-cubes"></i></span><div><small>${pl?'Tem pallet '+esc(id)+' · ':''}Lô hàng</small><b class="mono">${esc(lot)}</b><span class="muted">${esc(it.name)}</span></div>${QR(Codes.payload('LOT',lot,[]),64)}</div>
     <div class="sh-g"><div><small>Tồn hiện tại</small><b>${fmt(q,2)} ${esc(it.uom)}</b></div><div><small>Vị trí</small><b>${ls.length?ls.map(l=>`<a class="doclink" onclick="${call('openMap',l.wh,l.cell)};closeModal()">${esc(l.cell)}</a>`).join(', '):'Đã xuất hết'}</b></div><div><small>Trạng thái</small>${ls.length?st(LOT_ST,ls[0].status):'<span class="st gray">Đã xuất</span>'}</div><div><small>COA / EUDR</small>${isTP(item)?(lotHasCOA(lot)?'<span class="tag eudr">COA</span>':'<span class="tag">Chưa COA</span>')+(lotEUDR(lot)?'<span class="tag eudr">EUDR</span>':'<span class="tag noeudr">Thiếu EUDR</span>'):'—'}</div></div>
     <div class="sh-a">${isTP(item)?`<button class="btn pri sm" onclick="${call('traceGo',lot)};closeModal()"><i class="fa-solid fa-route"></i>Truy xuất nguồn gốc</button>`:''}${ls[0]?`<button class="btn sm outg" onclick="${call('stkLabel',ls[0].id)}"><i class="fa-solid fa-tags"></i>In lại tem</button>`:''}<button class="btn sm" onclick="LED_ITEM='${item}';closeModal();go('stock','ledger')"><i class="fa-solid fa-book"></i>Thẻ kho</button></div>`)}
  const itm=S.items.find(x=>x.code.toUpperCase()===K);
  if(itm){const ls2=S.stock.filter(l=>l.item===itm.code);const q=ls2.reduce((a,l)=>a+l.qty,0);
    return res(`<div class="sh-h"><span class="sh-ic"><i class="fa-solid fa-barcode"></i></span><div><small>Mặt hàng</small><b class="mono">${esc(itm.code)}</b><span class="muted">${esc(itm.name)}</span></div>${BC(itm.code,{h:30,m:1})}</div>
     <div class="sh-g"><div><small>Tồn</small><b>${fmt(q,2)} ${esc(itm.uom)}</b></div><div><small>Min / ROP</small><b>${fmt(itm.min)} / ${fmt(itm.rop)}</b></div><div class="s2"><small>Vị trí (FEFO)</small><b>${ls2.map(l=>`<a class="doclink" onclick="${call('openMap',l.wh,l.cell)};closeModal()">${esc(l.cell)}</a> ${l.lot?'<span class="mono muted">'+esc(l.lot)+'</span>':''} ${fmt(l.qty,2)}`).join(' · ')||'—'}</b></div></div>
     <div class="sh-a"><button class="btn sm" onclick="LED_ITEM='${itm.code}';closeModal();go('stock','ledger')"><i class="fa-solid fa-book"></i>Thẻ kho</button></div>`)}
  const tr=traceResolve?traceResolve(id):null;if(tr&&tr.lots&&tr.lots.length){toast(`Đã quét <b>${esc(id)}</b> – mở truy xuất`);closeModal();return traceGo(id)}
  res(`<div class="alert err" style="margin:0"><i class="fa-solid fa-circle-xmark"></i> Không nhận ra mã <b class="mono">${esc(id)}</b> – kiểm tra lại tem hoặc nhập tay.</div>`);
}

/* ---------------- quét xác nhận khi lấy hàng ---------------- */
function pickScan(v){
  const p=scanParse(v);const K=String(p.id||'').toUpperCase().replace(/-P\d{2}$/,'');if(!K)return;
  const rows=$$('.pk-row').filter(tr=>!tr.classList.contains('ok')&&(tr.dataset.cell.toUpperCase()===K||tr.dataset.lot.toUpperCase()===K));
  if(!rows.length){toast(`Mã <b>${esc(p.id)}</b> không thuộc phiếu lấy hàng – sai ô hoặc sai lô!`,'err');return}
  const tr=rows[0];tr.classList.add('ok');tr.querySelector('.pkst').innerHTML='<span class="st"><i class="fa-solid fa-check"></i> Đã quét</span>';pickProg();
}
function pickProg(){const a=$$('.pk-row'),o=a.filter(x=>x.classList.contains('ok')).length;const el=$('#pkProg');if(el)el.innerHTML=`<b>${o}/${a.length}</b> dòng đã quét`;const b=$('#pkDone');if(b&&o===a.length)b.classList.add('pulse')}
function pickScanAll(){$$('.pk-row').filter(x=>!x.classList.contains('ok')).forEach((tr,k)=>setTimeout(()=>pickScan(tr.dataset.lot||tr.dataset.cell),k*380))}

/* ---------------- mở chứng từ từ thẻ kho ---------------- */
function docLink(doc){return `<a class="doclink mono fw7" onclick="${call('docOpen',doc)}">${esc(doc)}</a>`}
function docOpen(id){
  if(S.receipts.some(r=>r.id===id))return rcView(id);if(S.issues.some(i=>i.id===id))return isView(id);
  const c=S.counts.find(x=>x.id===id);if(c){TAB.count='hist';return go('count','hist')}
  const t=S.transfers.find(x=>x.id===id);if(t)return toast(`${id}: chuyển ô ${esc(t.note)} · ${esc(t.by)} · ${dmy(t.date)}`);
  const q=S.qc.find(x=>x.coa===id);if(q)return coaView(q.lot);
  toast(`${esc(id)}: chứng từ lưu trữ trước khi dùng hệ thống (dữ liệu mẫu)`,'warn');
}
