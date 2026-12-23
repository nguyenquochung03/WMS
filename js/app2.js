/* =========================================================
   ECOTECH 2A WMS v1 – TỒN KHO · SƠ ĐỒ KHO · KIỂM KÊ & ĐIỀU CHUYỂN
   ========================================================= */
'use strict';

/* =========================================================
   TỒN KHO
   ========================================================= */
const LOT_ST={ok:['Khả dụng',''],qc:['Chờ KCS','warn'],hold:['Tạm khóa','red']};
let STK_Q='',STK_G='',STK_Z='',LED_ITEM='';
RENDER.stock = function(){
  const tab=tabOf('stock','sum');let b='';
  const lowN=S.items.filter(i=>whOK(i.wh)&&i.rop&&totals(i.code).qty<=i.rop).length;
  const expN=S.stock.filter(l=>whOK(l.wh)&&l.exp&&daysTo(l.exp)<=S.cfg.expWarn).length;
  if(tab==='sum')b=stkSum();if(tab==='cell')b=stkCell();if(tab==='lot')b=stkLot();if(tab==='ledger')b=stkLedger();if(tab==='alert')b=stkAlert();
  return guide('Hướng dẫn xem tồn kho',`Đang xem: <b>${esc(whFilterNote())}</b>. <b class="r">Khả dụng</b> = Tồn – Chờ KCS – Tạm khóa – Đã giữ cho phiếu xuất. Tồn chỉ thay đổi qua chứng từ, <b>không sửa tay</b>.`,'stock','vt')+
   pills('stock',[{id:'sum',name:'Tổng hợp'},{id:'cell',name:'Theo ô'},{id:'lot',name:'Theo lô – hạn dùng'},{id:'ledger',name:'Thẻ kho'},{id:'alert',name:'Cảnh báo',cnt:lowN+expN}])+b;
};
function stkSum(){
  const items=S.items.filter(i=>whOK(i.wh)&&(!STK_G||i.grp===STK_G)&&(!STK_Q||(i.code+i.name).toLowerCase().includes(STK_Q.toLowerCase())));
  const tv=items.reduce((a,i)=>a+totals(i.code).qty*i.price,0);
  return `<div class="fbar"><input class="inp" placeholder="Tìm mã / tên hàng…" value="${esc(STK_Q)}" onchange="STK_Q=this.value;render()">
   <select class="sel" onchange="STK_G=this.value;render()"><option value="">— Tất cả nhóm —</option>${GROUPS.map(g=>`<option value="${g.id}" ${g.id===STK_G?'selected':''}>${g.name}</option>`).join('')}</select>
   <span class="cntb">${items.length} mặt hàng</span><span class="sp"></span><b>Tổng giá trị: ${money(tv)}</b>
   <button class="btn" onclick="exportStock()"><i class="fa-solid fa-file-csv"></i>Xuất CSV</button></div>
  <div class="twrap"><table class="t"><thead><tr><th>Mã hàng</th><th>Tên hàng</th><th>Nhóm</th><th>Kho</th><th>ĐVT</th><th class="tr">Tồn</th><th class="tr">Chờ KCS</th><th class="tr">Tạm khóa</th><th class="tr">Đã giữ</th><th class="tr">Khả dụng</th><th class="tr">Min / ROP / Max</th><th>Mức tồn</th><th class="tr">Giá trị</th></tr></thead><tbody>
  ${items.map(i=>{const t=totals(i.code);const lv=itemLevel(i);return `<tr><td class="mono fw8">${esc(i.code)}</td><td>${esc(i.name)} ${i.hz?'<span class="tag noeudr">Nguy hiểm</span>':''}</td><td><span class="tag" style="border-color:${GR(i.grp).color};color:${GR(i.grp).color}">${GR(i.grp).name}</span></td><td>${esc(WHO(i.wh).short)}</td><td>${esc(i.uom)}</td>
   <td class="tr fw8">${fmt(t.qty,2)}</td><td class="tr">${t.qc?fmt(t.qc,2):''}</td><td class="tr red">${t.hold?fmt(t.hold,2):''}</td><td class="tr blue">${t.alloc?fmt(t.alloc,2):''}</td><td class="tr fw8 green">${fmt(t.avail,2)}</td>
   <td class="tr muted">${i.rop?`${fmt(i.min)} / ${fmt(i.rop)} / ${fmt(i.max)}`:'—'}</td><td>${lv?`<span class="st ${lv[1]}">${lv[0]}</span>`:'<span class="st gray">Theo SX</span>'}</td><td class="tr">${money(t.qty*i.price)}</td></tr>`}).join('')}
  </tbody></table></div>`;
}
function exportStock(){const rows=[['Kho','O','Ma hang','Ten hang','Lo','So luong','DVT','Trang thai','Da giu','NSX','Han dung','Gia tri USD']];S.stock.forEach(l=>{const i=IT(l.item);rows.push([l.wh,l.cell,l.item,i.name,l.lot||'',l.qty,i.uom,LOT_ST[l.status][0],l.alloc||0,l.mfg||'',l.exp||'',(l.qty*i.price).toFixed(2)])});downloadText('ton_kho.csv',toCSV(rows))}
function cellTypeName(t){return {ke:'Kệ',san:'Sàn',hz:'Cách ly',tank:'Bồn',qc:'Chờ kiểm',stage:'Tập kết'}[t]||t}
function stkCell(){
  const wh=WH==='ALL'?null:WH;
  let cs=S.cells.filter(c=>!wh||c.wh===wh);
  const zones=[...new Set(cs.map(c=>c.wh+'|'+c.zone))];
  if(STK_Z)cs=cs.filter(c=>c.wh+'|'+c.zone===STK_Z);
  if(STK_Q)cs=cs.filter(c=>(c.id+' '+S.stock.filter(l=>l.cell===c.id).map(l=>l.item+' '+IT(l.item).name+' '+l.lot).join(' ')).toLowerCase().includes(STK_Q.toLowerCase()));
  const totQ=cs.length,used=cs.filter(c=>cellUsed(c.id)>0).length;
  return `<div class="sbar"><h3><i class="fa-solid fa-table-cells-large"></i>Chọn khu vực</h3>
   <label class="fw7">Khu vực:</label><select class="sel" onchange="STK_Z=this.value;render()"><option value="">— Tất cả —</option>${zones.map(z=>{const [w,zz]=z.split('|');return `<option value="${z}" ${z===STK_Z?'selected':''}>${WHO(w).short} – Khu ${zz}</option>`}).join('')}</select><span class="cntb">${totQ} ô</span>
   <input class="inp" style="min-width:260px" placeholder="Tìm mã ô, mã hàng, số lô…" value="${esc(STK_Q)}" onchange="STK_Q=this.value;render()"><span class="spacer"></span>
   <span class="kpi blue" style="padding:6px 12px"><i class="fa-solid fa-cubes" style="font-size:18px"></i><div><small>Ô đang có hàng</small><strong style="font-size:17px">${used}/${totQ}</strong></div></span></div>
  ${cs.length?`<div class="cells">${cs.map(cellCard).join('')}</div>`:empty()}`;
}
function cellCard(c){
  const ls=S.stock.filter(l=>l.cell===c.id);const used=cellUsed(c.id);const pct=Math.min(100,used/c.cap*100);
  const main=ls.length?IT(ls.sort((a,b)=>b.qty-a.qty)[0].item):null;const uom=main?main.uom:'';
  const hcls=c.type==='hz'?'hz':c.type==='tank'?'tank':c.wh==='TPNM'?'tp':'';
  return `<div class="cell"><div class="cell-h ${hcls}">${c.id}<span class="typ">${cellTypeName(c.type)}</span><span class="sp"></span>${c.type==='hz'?'<i class="fa-solid fa-lock"></i>':''}<small style="font-weight:600;opacity:.85">${esc(WHO(c.wh).short)}</small></div>
   <div class="cell-r"><b><i class="fa-solid fa-box"></i>Sản phẩm</b><span>${main?esc(main.name):'<span class="muted">Ô trống</span>'}</span></div>
   <div class="cell-r"><b><i class="fa-solid fa-hashtag"></i>Mã ô</b><span>${c.id}</span></div>
   <div class="cell-r"><b><i class="fa-solid fa-location-dot"></i>Khu</b><span>Khu ${esc(c.zone)}</span></div>
   <div class="cell-r"><b><i class="fa-solid fa-table-cells"></i>Hàng – Cột</b><span>${c.row} – ${c.col}</span></div>
   <div class="cell-stock"><div class="l"><span>Tồn kho: ${fmt(used,2)} ${esc(uom)}</span><span>${fmt(pct,0)}%</span></div><div class="bar"><i style="width:${pct}%"></i></div>
    <small>${uom==='bành'?`≈ ${fmt(used*33.33,0)} kg · ${fmt(used/36,1)} pallet · `:''}Sức chứa ${fmt(c.cap)}${ls.length>1?` · ${ls.length} mã/lô`:''}</small></div>
   <div class="cell-f"><button class="btn out" onclick="${call('cellModal',c.id)}"><i class="fa-solid fa-circle-info"></i>Chi tiết ${ls.length?ls.length+' lô':''}</button><button class="btn outg" onclick="${call('openMap',c.wh,c.id)}"><i class="fa-solid fa-map-pin"></i>Trên sơ đồ</button></div></div>`;
}
function cellModal(id){
  const c=CELL(id);const ls=S.stock.filter(l=>l.cell===id);
  openModal(`<i class="fa-solid fa-table-cells"></i>Ô ${id} – ${esc(WHO(c.wh).name)}`,`
   <div class="grid g4 mb12"><div class="kpi blue"><i class="fa-solid fa-location-dot"></i><div><small>Khu</small><strong>${esc(c.zone)}</strong><span>${cellTypeName(c.type)}</span></div></div>
   <div class="kpi grn"><i class="fa-solid fa-cubes"></i><div><small>Đang chứa</small><strong>${fmt(cellUsed(id),2)}</strong><span>/ ${fmt(c.cap)}</span></div></div>
   <div class="kpi yel"><i class="fa-solid fa-layer-group"></i><div><small>Số lô</small><strong>${ls.length}</strong></div></div>
   <div class="card tc" style="padding:8px">${qrSvg(id,70)}<div class="mono fw8" style="font-size:12px">${id}</div></div></div>
   ${ls.length?`<div class="twrap"><table class="t"><thead><tr><th>Mặt hàng</th><th>Lô</th><th class="tr">Số lượng</th><th class="tr">Đã giữ</th><th>NSX</th><th>Hạn dùng</th><th>Trạng thái</th><th>Nguồn</th><th></th></tr></thead><tbody>${ls.map(l=>`<tr><td><b>${esc(l.item)}</b><br><small class="muted">${esc(IT(l.item).name)}</small></td><td class="mono">${esc(l.lot||'—')}</td><td class="tr fw8">${fmt(l.qty,2)} ${esc(IT(l.item).uom)}</td><td class="tr">${l.alloc?fmt(l.alloc,2):''}</td><td>${dmy(l.mfg)}</td><td>${dmy(l.exp)}</td><td>${st(LOT_ST,l.status)}</td><td class="mono">${esc(l.src||'—')}</td><td>${c.type==='tank'?'':bp('st.transfer','Chuyển ô',call('moveModal',l.id),'sm outg','fa-arrows-up-down-left-right')}</td></tr>`).join('')}</tbody></table></div>`:empty('Ô trống – sẵn sàng nhận hàng')}
   <div class="factions"><span class="muted"><i class="fa-solid fa-qrcode"></i> QR ô dán tại kệ – quét để mở nhanh ô này</span><div class="r"><button class="btn outg" onclick="${call('cellLabel',id)}"><i class="fa-solid fa-tags"></i>In tem ô</button>${ls.length?`<button class="btn" onclick="${call('stkLabel',ls[0].id)}"><i class="fa-solid fa-tag"></i>In tem hàng</button>`:''}</div></div>
   ${c.type==='hz'&&ls.length?`<div class="alert warn mt12"><b>Hàng nguy hiểm:</b> ${ls.map(l=>MSDS[l.item]?`${esc(l.item)} – ${MSDS[l.item].cls}; bảo hộ: ${MSDS[l.item].ppe}`:'').filter(Boolean).join('<br>')}</div>`:''}`);
}
function stkLot(){
  const ls=S.stock.filter(l=>whOK(l.wh)&&l.lot&&(!STK_Q||(l.lot+l.item).toLowerCase().includes(STK_Q.toLowerCase()))).sort((a,b)=>(a.exp||'9999').localeCompare(b.exp||'9999'));
  return `<div class="fbar"><input class="inp" placeholder="Tìm số lô / mã hàng…" value="${esc(STK_Q)}" onchange="STK_Q=this.value;render()"><span class="cntb">${ls.length} dòng lô</span><span class="sp"></span><span class="muted">Sắp xếp theo hạn dùng (FEFO)</span></div>
  <div class="twrap"><table class="t"><thead><tr><th>Số lô</th><th>Mặt hàng</th><th>Kho / Ô</th><th class="tr">Số lượng</th><th>NSX</th><th>Hạn dùng</th><th>Còn lại</th><th>Trạng thái</th><th>COA / EUDR</th><th></th></tr></thead><tbody>
  ${ls.map(l=>{const d=daysTo(l.exp);const tp=isTP(l.item);return `<tr><td class="mono fw8">${esc(l.lot)}</td><td><b>${esc(l.item)}</b></td><td>${esc(WHO(l.wh).short)} · <span class="st blue">${l.cell}</span></td><td class="tr fw8">${fmt(l.qty,2)} ${esc(IT(l.item).uom)}</td><td>${dmy(l.mfg)}</td><td>${dmy(l.exp)}</td>
   <td>${d==null?'—':`<span class="st ${d<0?'red':d<=S.cfg.expWarn?'warn':''}">${d<0?'Quá hạn':d+' ngày'}</span>`}</td><td>${st(LOT_ST,l.status)}</td>
   <td>${tp?(lotHasCOA(l.lot)?'<span class="tag eudr">COA</span>':'<span class="tag">Chưa COA</span>')+(lotEUDR(l.lot)?'<span class="tag eudr">EUDR</span>':'<span class="tag noeudr">Thiếu EUDR</span>'):'—'}</td>
   <td class="nowrap"><button class="btn sm" onclick="${call('stkLabel',l.id)}"><i class="fa-solid fa-tag"></i>Tem</button> ${l.status==='hold'?bp('qc.hold','Mở khóa',call('toggleHold',l.lot,'0'),'sm outg'):l.status==='ok'?bp('qc.hold','Tạm khóa',call('toggleHold',l.lot,'1'),'sm dng'):''}</td></tr>`}).join('')}
  </tbody></table></div>`;
}
function toggleHold(lot, on){
  if(!can('qc.hold'))return deny('qc.hold');
  if(on==='0'&&isTP(S.stock.find(l=>l.lot===lot)?.item)&&!lotEUDR(lot)&&!confirm('Lô này vẫn thiếu hồ sơ EUDR. Mở khóa chỉ cho bán thị trường ngoài EU?'))return;
  const why=on==='1'?prompt('Lý do tạm khóa lô:','Nghi ngờ chất lượng – chờ kiểm lại'):'Mở khóa';if(why===null)return;
  S.stock.filter(l=>l.lot===lot).forEach(l=>{if(on==='1'&&l.alloc>0){toast(`Lô ${esc(lot)} đang được giữ cho phiếu xuất – hủy phiếu trước khi khóa`,'err');return}l.status=on==='1'?'hold':(S.qc.some(r=>r.lot===lot&&r.verdict==='pass')||!isTP(l.item)?'ok':'qc')});
  audit(on==='1'?'Tạm khóa lô':'Mở khóa lô',`${lot} – ${why}`);toast(`${on==='1'?'Đã tạm khóa':'Đã mở khóa'} lô <b>${esc(lot)}</b>`,on==='1'?'warn':'');render();
}
function stkLedger(){
  const its=[...new Set(S.ledger.filter(l=>whOK(l.wh)).map(l=>l.item))];
  let rows=S.ledger.filter(l=>whOK(l.wh)&&(!LED_ITEM||l.item===LED_ITEM));
  let extra='';
  if(LED_ITEM){
    const cur=totals(LED_ITEM,WH==='ALL'?null:WH).qty;const net=rows.reduce((a,l)=>a+l.qin-l.qout,0);let bal=cur-net;
    const withBal=rows.map(l=>{bal+=l.qin-l.qout;return {...l,bal}});
    extra=`<div class="alert info">Thẻ kho <b>${esc(LED_ITEM)}</b> – ${esc(IT(LED_ITEM).name)}: tồn đầu (trước các dòng dưới) <b>${fmt(cur-net,2)}</b> → tồn hiện tại <b>${fmt(cur,2)} ${esc(IT(LED_ITEM).uom)}</b></div>`;
    rows=withBal;
  }
  return `<div class="fbar"><label>Mặt hàng:</label><select class="sel" onchange="LED_ITEM=this.value;render()"><option value="">— Tất cả —</option>${its.map(c=>`<option value="${c}" ${c===LED_ITEM?'selected':''}>${c} – ${esc(IT(c).name)}</option>`).join('')}</select><span class="cntb">${rows.length} dòng</span><span class="sp"></span><button class="btn" onclick="exportLedger()"><i class="fa-solid fa-file-csv"></i>Xuất CSV</button></div>${extra}
  ${LED_ITEM?`<div class="twrap"><table class="t"><thead><tr><th>Thời gian</th><th>Chứng từ</th><th>Lô</th><th>Ô</th><th class="tr">Nhập</th><th class="tr">Xuất</th><th class="tr">Tồn</th><th>Người thực hiện</th><th>Diễn giải</th></tr></thead><tbody>${rows.slice().reverse().map(l=>`<tr><td>${dmy(l.t)}</td><td>${docLink(l.doc)}</td><td class="mono">${esc(l.lot||'—')}</td><td>${esc(l.cell)}</td><td class="tr vpos">${l.qin?fmt(l.qin,2):''}</td><td class="tr vneg">${l.qout?fmt(l.qout,2):''}</td><td class="tr fw8">${fmt(l.bal,2)}</td><td>${esc(l.by)}</td><td class="muted">${esc(l.note)}</td></tr>`).join('')}</tbody></table></div>`:ledgerTable(rows.slice().reverse())}`;
}
function exportLedger(){const rows=[['Thoi gian','Chung tu','Kho','Ma hang','Lo','O','Nhap','Xuat','Nguoi','Dien giai']];S.ledger.forEach(l=>rows.push([l.t,l.doc,l.wh,l.item,l.lot||'',l.cell,l.qin,l.qout,l.by,l.note]));downloadText('the_kho.csv',toCSV(rows))}
function stkAlert(){
  const low=S.items.filter(i=>whOK(i.wh)&&i.rop&&totals(i.code).qty<=i.rop);
  const exp=S.stock.filter(l=>whOK(l.wh)&&l.exp&&daysTo(l.exp)<=S.cfg.expWarn).sort((a,b)=>a.exp.localeCompare(b.exp));
  const hold=S.stock.filter(l=>whOK(l.wh)&&l.status!=='ok');
  const wrong=S.stock.filter(l=>whOK(l.wh)&&IT(l.item).hz&&!['hz','tank'].includes(CELL(l.cell)?.type));
  const over=S.cells.filter(c=>whOK(c.wh)&&cellUsed(c.id)>c.cap*0.95);
  return `<div class="grid g2">
   <div class="card"><h3><i class="fa-solid fa-cart-shopping red"></i>Đến mức đặt hàng (ROP)<span class="sp"></span><span class="cntb">${low.length}</span></h3>${low.length?`<div class="twrap"><table class="t" style="min-width:0"><thead><tr><th>Mã</th><th class="tr">Tồn</th><th class="tr">ROP</th><th class="tr">Đề xuất mua</th><th></th></tr></thead><tbody>${low.map(i=>{const t=totals(i.code).qty;const sug=Math.max(0,i.max-t);return `<tr><td><b>${esc(i.code)}</b><br><small class="muted">${esc(i.name)}</small></td><td class="tr vneg">${fmt(t,2)}</td><td class="tr">${fmt(i.rop)}</td><td class="tr fw8">${fmt(sug)} ${esc(i.uom)}</td><td>${bp('rc.create','Tạo đề xuất',call('makePR',i.code,sug),'sm out')}</td></tr>`}).join('')}</tbody></table></div><div class="muted mt12" style="font-size:12px">Đề xuất mua = Tồn tối đa – Tồn hiện tại. Gửi sang phân hệ mua hàng khi tích hợp.</div>`:empty('Không có mặt hàng dưới ROP')}</div>
   <div class="card"><h3><i class="fa-solid fa-hourglass-half orange"></i>Sắp hết hạn (≤ ${S.cfg.expWarn} ngày)<span class="sp"></span><span class="cntb">${exp.length}</span></h3>${exp.length?`<div class="tasks">${exp.map(l=>{const d=daysTo(l.exp);return `<div class="task ${d<30?'red':'warn'}"><span class="dot"></span><div class="bd"><b>${esc(l.item)} · lô ${esc(l.lot)}</b><small>${fmt(l.qty,2)} ${esc(IT(l.item).uom)} tại ${l.cell} · hết hạn ${dmy(l.exp)} (${d} ngày) – hệ thống ưu tiên xuất trước theo FEFO</small></div></div>`}).join('')}</div>`:empty('Không có lô sắp hết hạn')}</div>
   <div class="card"><h3><i class="fa-solid fa-lock red"></i>Lô chờ KCS / tạm khóa<span class="sp"></span><span class="cntb">${hold.length}</span></h3>${hold.length?`<div class="tasks">${hold.map(l=>`<div class="task ${l.status==='hold'?'red':'warn'}"><span class="dot"></span><div class="bd"><b>${esc(l.lot)} – ${esc(l.item)}</b><small>${fmt(l.qty,2)} ${esc(IT(l.item).uom)} tại ${l.cell} · ${LOT_ST[l.status][0]}</small></div><button class="btn sm" onclick="${call('go','qc','wait')}">Xử lý</button></div>`).join('')}</div>`:empty()}</div>
   <div class="card"><h3><i class="fa-solid fa-triangle-exclamation orange"></i>An toàn lưu trữ<span class="sp"></span><span class="cntb">${wrong.length+over.length}</span></h3>
    ${wrong.length?wrong.map(l=>`<div class="alert err">${esc(l.item)} (hàng nguy hiểm) đang ở ô thường ${l.cell}</div>`).join(''):'<div class="alert ok"><i class="fa-solid fa-circle-check"></i> 100% hàng nguy hiểm nằm đúng khu cách ly / bồn chứa.</div>'}
    ${over.length?`<div class="alert warn">Ô gần đầy (> 95%): ${over.map(c=>`<b>${c.id}</b>`).join(', ')}</div>`:'<div class="alert ok"><i class="fa-solid fa-circle-check"></i> Không có ô quá tải.</div>'}</div>
  </div>`;
}
function makePR(code, qty){if(!can('rc.create'))return deny('rc.create');audit('Đề xuất mua',`${code} – ${qty} ${IT(code).uom}`);toast(`Đã tạo đề xuất mua <b>${esc(code)}</b>: ${fmt(+qty)} ${esc(IT(code).uom)} – gửi Trưởng kho & phòng mua hàng`)}

/* =========================================================
   SƠ ĐỒ KHO
   ========================================================= */
let MAP_WH='TPNM',MAP_SHOW=1,MAP_GRID=1,MAP_COLOR=1,MAP_ZOOM=1,MAP_Q='';
function openMap(w, cell){MAP_WH=w;HL_CELL=cell||null;go('map')}
RENDER.map = function(){
  if(WH!=='ALL')MAP_WH=WH;
  const M=MAPS[MAP_WH];const cs=S.cells.filter(c=>c.wh===MAP_WH);
  const grpsHere={};S.stock.filter(l=>l.wh===MAP_WH).forEach(l=>{const g=IT(l.item).grp;const k=isTP(l.item)?l.item:g;grpsHere[k]=(grpsHere[k]||0)+l.qty});
  const used=cs.filter(c=>cellUsed(c.id)>0).length;const fill=cs.reduce((a,c)=>a+Math.min(1,cellUsed(c.id)/c.cap),0)/cs.length*100;
  const near=cs.filter(c=>cellUsed(c.id)/c.cap>0.9).length;
  return guide('Hướng dẫn xem sơ đồ kho','Rê chuột vào ô để xem nhanh, <b>bấm vào ô</b> để xem từng lô. Gõ mã ô / mã hàng / số lô vào ô tìm kiếm – vị trí sẽ <b class="r">nhấp nháy</b> trên sơ đồ. Bấm ô → <b>Chuyển ô</b> để dời hàng trong kho.','map','vt')+
  `<div class="pills" style="margin-bottom:10px">${WAREHOUSES.map((w,i)=>(i?'<span class="bar"></span>':'')+`<button class="${w.id===MAP_WH?'active':''}" onclick="${call('mapWh',w.id)}"><i class="fa-solid ${w.ico}"></i> ${esc(w.name)}</button>`).join('')}${typeof linePills==='function'?linePills():''}</div>
  <div class="grid g4 mb12"><div class="kpi blue"><i class="fa-solid fa-table-cells"></i><div><small>Tổng số ô</small><strong>${cs.length}</strong></div></div><div class="kpi grn"><i class="fa-solid fa-cubes"></i><div><small>Ô đang có hàng</small><strong>${used}</strong></div></div><div class="kpi yel"><i class="fa-solid fa-gauge-high"></i><div><small>Tỷ lệ lấp đầy</small><strong>${fmt(fill,0)}%</strong></div></div><div class="kpi ${near?'red':'pur'}"><i class="fa-solid fa-triangle-exclamation"></i><div><small>Ô gần đầy (&gt;90%)</small><strong>${near}</strong></div></div></div>
  <div class="map-tool">
   <label class="fw7" style="display:flex;gap:6px;align-items:center"><input type="checkbox" ${MAP_SHOW?'checked':''} onchange="MAP_SHOW=this.checked?1:0;render()"> Hiện tồn kho</label>
   <label class="fw7" style="display:flex;gap:6px;align-items:center"><input type="checkbox" ${MAP_GRID?'checked':''} onchange="MAP_GRID=this.checked?1:0;render()"> Lưới</label>
   <label class="fw7" style="display:flex;gap:6px;align-items:center"><input type="checkbox" ${MAP_COLOR?'checked':''} onchange="MAP_COLOR=this.checked?1:0;render()"> Tô màu theo hàng</label>
   <span style="flex:1"></span>
   <input class="inp" style="min-width:240px" id="mapQ" placeholder="Tìm ô / mã hàng / số lô…" value="${esc(MAP_Q)}" onkeydown="if(event.key==='Enter')mapFind(this.value)"><button class="btn pri" onclick="mapFind($('#mapQ').value)"><i class="fa-solid fa-magnifying-glass"></i>Tìm</button>
   <button class="btn" onclick="mapZoom(-0.1)"><i class="fa-solid fa-magnifying-glass-minus"></i></button><span class="fw8" id="zoomLbl">${Math.round(MAP_ZOOM*100)}%</span><button class="btn" onclick="mapZoom(0.1)"><i class="fa-solid fa-magnifying-glass-plus"></i></button><button class="btn" onclick="MAP_ZOOM=1;render()">Vừa khung</button>
   <button class="btn outg" onclick="window.print()"><i class="fa-solid fa-file-export"></i>Xuất sơ đồ</button>
  </div>
  <div class="legend">${Object.entries(grpsHere).map(([k,v])=>{const isItem=!!S.items.find(i=>i.code===k);const col=isItem?prodColor(k):GR(k).color;const name=isItem?IT(k).name.split('(')[0]:GR(k).name;return `<span class="lg"><span class="sw" style="background:${col}"></span>${esc(name)} <span class="muted">(${fmt(v,0)})</span></span>`}).join('')}
   <span class="lg"><span class="sw" style="background:#fff;border:1px dashed #8fb4e3"></span>Ô trống</span><span class="lg"><span class="sw" style="background:repeating-linear-gradient(45deg,#e5e7eb 0 4px,#f3f4f6 4px 8px)"></span>Khu cách ly</span></div>
  <div class="map-wrap" id="mapWrap"><div class="map ${MAP_GRID?'':'nogrid'}" id="mapEl" style="width:${M.w}px;height:${M.h}px;transform:scale(${MAP_ZOOM})">${mapInner(M,cs)}</div>
   <div class="minimap"><div style="transform:scale(${170/M.w});transform-origin:0 0;width:${M.w}px;height:${M.h}px;position:relative">${M.zones.map(z=>`<div style="position:absolute;left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px;border:6px solid #e9c64a"></div>`).join('')}${cs.map(c=>`<div style="position:absolute;left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;background:${cellColor(c)||'#e7f1fd'}"></div>`).join('')}</div></div></div>`+mapMoves();
};
function prodColor(code){return {SVR3L:'#7c3aed',SVR10:'#2563eb','LATEX-HA':'#0e7490'}[code]||GR(IT(code).grp).color}
function cellColor(c){
  const ls=S.stock.filter(l=>l.cell===c.id);if(!ls.length)return null;
  const top=ls.slice().sort((a,b)=>b.qty-a.qty)[0];
  if(top.status==='hold')return '#ef4444';if(top.status==='qc')return '#f59e0b';
  return isTP(top.item)?prodColor(top.item):GR(IT(top.item).grp).color;
}
function mapInner(M, cs){
  let h='';
  M.zones.forEach(z=>h+=`<div class="mz" style="left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px"><span class="mzt">${esc(z.t)}</span></div>`);
  M.walls.forEach(w=>h+=`<div class="mwall" style="left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px"></div>`);
  M.aisles.forEach(a=>h+=`<div class="maisle" style="left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px"><span><i class="fa-solid fa-truck-ramp-box"></i> ${esc(a.t)}</span></div>`);
  M.doors.forEach(d=>h+=`<div class="mdoor" style="left:${d.x}px;top:${d.y}px;width:${d.w}px;height:${d.h}px">${d.w>d.h?esc(d.t):''}</div>`);
  M.rooms.forEach(r=>h+=`<div class="mroom ${r.g?'g':''}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px">${esc(r.t)}</div>`);
  cs.forEach(c=>{
    const ls=S.stock.filter(l=>l.cell===c.id);const used=cellUsed(c.id);const col=cellColor(c);
    const isTank=c.type==='tank';const pct=Math.min(100,used/c.cap*100);
    let bg='';
    if(isTank)bg=`background:linear-gradient(to top,${col||'#67e8f9'} ${pct}%,#ecfeff ${pct}%);border:3px solid #0e7490`;
    else if(MAP_COLOR&&col)bg=`background:${col}22;border-color:${col};border-width:2px`;
    const main=ls.length?ls.slice().sort((a,b)=>b.qty-a.qty)[0]:null;
    h+=`<div class="mcell ${isTank?'mtank':''} ${!ls.length?'empty':''} ${c.type==='hz'?'lock':''} ${HL_CELL===c.id?'hl':''}" data-cell="${c.id}" style="left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;${bg}" onclick="${call('cellModal',c.id)}">
      <span class="cc">${c.id}${c.type==='hz'?' <i class="fa-solid fa-lock"></i>':''}</span>
      ${MAP_SHOW&&main?`<span class="cq">${esc(main.item.length>11?main.item.slice(0,11)+'…':main.item)}</span><span class="cq"><b>${fmt(used,0)}</b> ${esc(IT(main.item).uom)}</span>`:''}
      ${MAP_SHOW&&ls.length&&!isTank?`<span style="position:absolute;left:3px;right:3px;bottom:3px;height:4px;border-radius:3px;background:#fff"><i style="display:block;height:100%;width:${pct}%;background:${pct>90?'#dc2626':'#16a34a'};border-radius:3px"></i></span>`:''}
    </div>`;
  });
  return h;
}
function afterMap(){
  const wrap=$('#mapWrap');if(!wrap)return;
  let tip=$('#tip');if(!tip){tip=document.createElement('div');tip.id='tip';tip.className='tip hidden';document.body.appendChild(tip)}
  $$('.mcell').forEach(el=>{
    el.onmousemove=e=>{const id=el.dataset.cell;const c=CELL(id);const ls=S.stock.filter(l=>l.cell===id);
      tip.innerHTML=`<b>Ô ${id}</b> · ${cellTypeName(c.type)} · sức chứa ${fmt(c.cap)}<br>${ls.length?ls.map(l=>`${esc(l.item)} ${l.lot?'· '+esc(l.lot):''}: <b>${fmt(l.qty,2)}</b> ${esc(IT(l.item).uom)} ${l.status!=='ok'?'('+LOT_ST[l.status][0]+')':''}`).join('<br>'):'<i>Ô trống</i>'}`;
      tip.classList.remove('hidden');tip.style.left=(e.clientX+14)+'px';tip.style.top=(e.clientY+14)+'px'};
    el.onmouseleave=()=>tip.classList.add('hidden');
  });
  if(HL_CELL){const el=$(`.mcell[data-cell="${HL_CELL}"]`);if(el){wrap.scrollTo({left:Math.max(0,el.offsetLeft*MAP_ZOOM-200),top:Math.max(0,el.offsetTop*MAP_ZOOM-150),behavior:'smooth'})}setTimeout(()=>{HL_CELL=null},6000)}
}
function mapWh(w){MAP_WH=w;if(WH!=='ALL'){WH='ALL';localStorage.setItem('dlr_wms_wh','ALL')}render()}
function mapZoom(d){MAP_ZOOM=Math.min(1.6,Math.max(0.5,+(MAP_ZOOM+d).toFixed(2)));const el=$('#mapEl');if(el){el.style.transform=`scale(${MAP_ZOOM})`;$('#zoomLbl').textContent=Math.round(MAP_ZOOM*100)+'%'}}
function mapFind(v){
  MAP_Q=v.trim();if(!MAP_Q)return;const k=MAP_Q.toLowerCase();
  let c=S.cells.find(x=>x.id.toLowerCase()===k);
  if(!c){const l=S.stock.find(x=>(x.item+' '+(x.lot||'')+' '+IT(x.item).name).toLowerCase().includes(k));if(l)c=CELL(l.cell)}
  if(!c)return toast('Không tìm thấy ô / hàng phù hợp','warn');
  MAP_WH=c.wh;HL_CELL=c.id;if(WH!=='ALL'&&WH!==c.wh){WH='ALL';localStorage.setItem('dlr_wms_wh','ALL')}render();toast(`Đã định vị: ô <b>${c.id}</b> – ${esc(WHO(c.wh).short)}`);
}

/* =========================================================
   KIỂM KÊ (hàng không di chuyển – chỉ đối chiếu & điều chỉnh)
   ========================================================= */
const CT_ST={plan:['Kế hoạch','gray'],counting:['Đang đếm','blue'],recount:['Chờ đếm lại','warn'],review:['Chờ duyệt chênh lệch','pur'],approved:['Đã duyệt – đã điều chỉnh','']};
let CT_NEW={wh:null,scope:'',kind:'ABC tuần'},CT_SEL='';
RENDER.count = function(){
  let tab=tabOf('count','plan');if(tab==='transfer'){tab='plan';TAB.count='plan'}
  const cs=S.counts.filter(c=>whOK(c.wh));const n=s=>cs.filter(c=>c.status===s).length;
  let b='';
  if(tab==='plan')b=ctPlan();if(tab==='sheet')b=ctSheet('counting');if(tab==='recount')b=ctSheet('recount');if(tab==='approve')b=ctApprove();if(tab==='hist')b=ctHist();
  return guide('Hướng dẫn kiểm kê','Luân phiên theo <b>ABC</b> (A tuần, B tháng, C quý). Người đếm <b class="r">không thấy số hệ thống</b>; dòng lệch đếm lại; chênh lệch duyệt theo ngưỡng. Hàng <b>không di chuyển</b> – chỉ đối chiếu.','count','ks')+
   pills('count',[{id:'plan',name:'Kế hoạch kiểm kê'},{id:'sheet',name:'Phiếu đếm mù',cnt:n('counting')},{id:'recount',name:'Đếm lại',cnt:n('recount')},{id:'approve',name:'Duyệt chênh lệch',cnt:n('review')},{id:'hist',name:'Lịch sử'}])+b;
};

/* =========================================================
   CHUYỂN Ô TRONG CÙNG KHO (từ Sơ đồ kho)
   ========================================================= */
function moveModal(sid){
  if(!can('st.transfer'))return deny('st.transfer');
  const l=S.stock.find(x=>x.id===sid);if(!l)return;
  const av=lineAvail(l);if(!(av>0))return toast('Dòng hàng này không còn số lượng khả dụng để chuyển (đang chờ kiểm, tạm khóa hoặc đã giữ)','warn');
  const sg=suggestCell(l.item,l.wh,av,false);
  const opts=S.cells.filter(c=>c.wh===l.wh&&c.id!==l.cell).map(c=>`<option value="${c.id}" ${c.id===sg?'selected':''}>${c.id} · ${cellTypeName(c.type)} · trống ${fmt(cellFree(c.id))}</option>`).join('');
  openModal(`<i class="fa-solid fa-arrows-up-down-left-right"></i>Chuyển ô – ${esc(l.item)}`,`
   <div class="alert info">Chuyển hàng <b>trong cùng ${esc(WHO(l.wh).name)}</b>: không ra khỏi kho nên ghi nhận ngay, thẻ kho có 2 dòng (xuất ô cũ / nhập ô mới), sơ đồ cập nhật tức thì.</div>
   <div class="form">
    <div class="fld"><label>Từ ô</label><input class="inp mono" value="${esc(l.cell)}" disabled></div>
    <div class="fld"><label>Mặt hàng · lô</label><input class="inp" value="${esc(l.item)}${l.lot?' · '+esc(l.lot):''}" disabled></div>
    <div class="fld"><label>Số lượng chuyển (khả dụng ${fmt(av,2)} ${esc(IT(l.item).uom)})</label><input class="inp" type="number" id="mvQty" value="${av}" min="0" max="${av}"></div>
    <div class="fld"><label>Đến ô <small class="muted">(gợi ý: ${sg||'—'})</small></label><select class="sel" id="mvCell">${opts}</select></div>
   </div>
   <div class="factions"><button class="btn" onclick="${call('cellModal',l.cell)}"><i class="fa-solid fa-arrow-left"></i>Quay lại</button><div class="r"><button class="btn grn" onclick="${call('moveDone',sid)}"><i class="fa-solid fa-check"></i>Xác nhận chuyển ô</button></div></div>`);
}
function moveDone(sid){
  if(!can('st.transfer'))return deny('st.transfer');
  const l=S.stock.find(x=>x.id===sid);const qty=+$('#mvQty').value;const c=CELL($('#mvCell').value);
  if(!l||!c)return toast('Chọn ô đến','err');
  if(!(qty>0)||qty>lineAvail(l))return toast(`Số lượng không hợp lệ (khả dụng ${fmt(lineAvail(l),2)})`,'err');
  if(IT(l.item).hz&&c.type!=='hz'&&c.type!=='tank')return toast('Hàng nguy hiểm chỉ được chuyển vào khu cách ly','err');
  if(!IT(l.item).hz&&c.type==='hz')return toast(`Khu cách ly ${c.id} chỉ dành cho hóa chất / thuốc BVTV`,'err');
  if(cellFree(c.id)<qty)return toast(`Ô ${c.id} không đủ chỗ (còn ${fmt(cellFree(c.id))})`,'err');
  const from=l.cell,id=nextId('CO');
  moveLine(l,c.id,qty,id);
  S.transfers.unshift({id,date:today(),from:l.wh,to:l.wh,status:'done',by:ROLEO(ROLE).name,lines:[{item:l.item,qty,lot:l.lot}],note:`${from} → ${c.id}`,isNew:1});
  audit('Chuyển ô',`${id}: ${l.item} ${qty} ${from} → ${c.id}`);closeModal();HL_CELL=c.id;MAP_WH=c.wh;
  toast(`${id}: đã chuyển ${fmt(qty,2)} ${esc(IT(l.item).uom)} ${esc(l.item)} từ ô <b>${from}</b> sang ô <b>${c.id}</b>`);render();
}
function mapMoves(){
  const mv=S.transfers.filter(t=>t.from===MAP_WH).slice(0,6);
  return `<div class="card mt12"><h3><i class="fa-solid fa-arrows-up-down-left-right"></i>Chuyển ô gần đây – ${esc(WHO(MAP_WH).short)}<span class="sp"></span><span class="cntb">${mv.length}</span></h3>
   ${mv.length?`<div class="twrap"><table class="t"><thead><tr><th>Số phiếu</th><th>Ngày</th><th>Hàng</th><th>Lô</th><th class="tr">Số lượng</th><th>Từ → Đến</th><th>Người thực hiện</th></tr></thead><tbody>${mv.map(t=>`<tr class="${t.isNew?'new':''}"><td class="mono fw8">${t.id}</td><td>${dmy(t.date)}</td><td><b>${esc(t.lines[0].item)}</b></td><td class="mono">${esc(t.lines[0].lot||'—')}</td><td class="tr">${fmt(t.lines[0].qty,2)} ${esc(IT(t.lines[0].item).uom)}</td><td><span class="st blue">${esc(t.note||'')}</span></td><td>${esc(t.by)}</td></tr>`).join('')}</tbody></table></div>`:empty('Chưa có lần chuyển ô nào – bấm vào một ô trên sơ đồ, chọn dòng hàng rồi bấm “Chuyển ô”')}</div>`;
}
function ctPlan(){
  if(!CT_NEW.wh)CT_NEW.wh=WH==='ALL'?'VTNM':WH;
  const zones=[...new Set(S.cells.filter(c=>c.wh===CT_NEW.wh).map(c=>c.zone))];
  const scopes=[['ALL','Toàn kho'],['ABC-A','Nhóm A (giá trị cao) – đếm hằng tuần'],['ABC-B','Nhóm B – đếm hằng tháng'],...zones.map(z=>['Z-'+z,'Khu '+z])];
  if(!scopes.some(s=>s[0]===CT_NEW.scope))CT_NEW.scope='ABC-A';
  const pv=ctLinesFor(CT_NEW.wh,CT_NEW.scope);
  const cs=S.counts.filter(c=>whOK(c.wh));
  return `<div class="grid g64"><div class="card"><h3><i class="fa-solid fa-calendar-plus"></i>Lập kế hoạch kiểm kê</h3>
   <div class="form"><div class="fld"><label>Kho</label><select class="sel" onchange="CT_NEW.wh=this.value;render()">${whOptions(CT_NEW.wh)}</select></div>
   <div class="fld"><label>Phạm vi</label><select class="sel" onchange="CT_NEW.scope=this.value;render()">${scopes.map(s=>`<option value="${s[0]}" ${s[0]===CT_NEW.scope?'selected':''}>${s[1]}</option>`).join('')}</select></div>
   <div class="fld"><label>Hình thức</label><select class="sel" onchange="CT_NEW.kind=this.value">${['ABC tuần','Định kỳ tháng','Toàn bộ cuối năm','Đột xuất'].map(k=>`<option ${k===CT_NEW.kind?'selected':''}>${k}</option>`).join('')}</select></div></div>
   <div class="alert info mt12">Hệ thống sẽ <b>chụp số tồn hệ thống</b> tại thời điểm lập phiếu và sinh <b>${pv.length} dòng đếm</b>. Có thể tạm khóa nhập/xuất khu đang đếm.</div>
   <div class="factions"><span></span><div class="r">${bp('ct.plan','Lập kế hoạch & sinh phiếu đếm','ctCreate()','pri','fa-list-check')}</div></div></div>
   <div class="card"><h3><i class="fa-solid fa-rotate"></i>Chu kỳ kiểm kê đề xuất (ABC)</h3>
    <div class="tasks"><div class="task red"><span class="dot"></span><div class="bd"><b>Nhóm A – ~80% giá trị</b><small>SVR, latex, phân bón, hóa chất, dầu, máy bơm · đếm hằng tuần</small></div></div>
    <div class="task warn"><span class="dot"></span><div class="bd"><b>Nhóm B – ~15% giá trị</b><small>Thuốc BVTV, ống tưới, bao bì, phụ tùng · đếm hằng tháng</small></div></div>
    <div class="task"><span class="dot"></span><div class="bd"><b>Nhóm C – ~5% giá trị</b><small>Béc tưới, chén mủ, VPP, BHLĐ · đếm hằng quý</small></div></div></div>
    <h3 class="mt12"><i class="fa-solid fa-list"></i>Kế hoạch hiện có</h3>${cs.length?`<div class="tasks">${cs.map(c=>`<div class="task"><div class="bd"><b>${c.id} · ${esc(c.scope)}</b><small>${esc(WHO(c.wh).short)} · ${c.lines.length} dòng · ${dmy(c.date)}</small></div>${st(CT_ST,c.status)}</div>`).join('')}</div>`:empty()}</div></div>`;
}
function ctLinesFor(wh, scope){
  return S.stock.filter(l=>l.wh===wh&&(scope==='ALL'||(scope.startsWith('ABC-')&&IT(l.item).abc===scope.slice(4))||(scope.startsWith('Z-')&&CELL(l.cell)?.zone===scope.slice(2))));
}
function ctCreate(){
  if(!can('ct.plan'))return deny('ct.plan');
  const ls=ctLinesFor(CT_NEW.wh,CT_NEW.scope);if(!ls.length)return toast('Phạm vi không có dòng tồn nào','warn');
  const id=nextId('KK');const nm=CT_NEW.scope==='ALL'?'Toàn kho':CT_NEW.scope.startsWith('ABC')?'Nhóm '+CT_NEW.scope.slice(4):'Khu '+CT_NEW.scope.slice(2);
  S.counts.unshift({id,wh:CT_NEW.wh,scope:nm,kind:CT_NEW.kind,date:today(),status:'counting',by:ROLEO(ROLE).name,lines:ls.map(l=>({sid:l.id,item:l.item,lot:l.lot,cell:l.cell,price:IT(l.item).price,sys:l.qty,c1:null,c2:null}))});
  CT_SEL=id;audit('Lập kế hoạch kiểm kê',`${id} – ${nm}`);toast(`Đã sinh phiếu đếm <b>${id}</b> (${ls.length} dòng)`);TAB.count='sheet';render();
}
function ctInfo(ln){const l=S.stock.find(x=>x.id===ln.sid);return {item:ln.item||l?.item,lot:ln.lot??l?.lot,cell:ln.cell||l?.cell,price:ln.price??IT(ln.item||l?.item).price}}
function ctSheet(status){
  const cs=S.counts.filter(c=>whOK(c.wh)&&c.status===status);
  if(!cs.length)return empty(status==='counting'?'Không có phiếu đang đếm – lập kế hoạch ở tab trước':'Không có phiếu chờ đếm lại');
  if(!cs.some(c=>c.id===CT_SEL))CT_SEL=cs[0].id;
  const c=S.counts.find(x=>x.id===CT_SEL);
  const rows=c.lines.map((ln,i)=>({ln,i,info:ctInfo(ln)})).filter(r=>status==='counting'||r.ln.c1!==r.ln.sys);
  return `<div class="fbar"><label>Phiếu:</label><select class="sel" onchange="CT_SEL=this.value;render()">${cs.map(x=>`<option value="${x.id}" ${x.id===CT_SEL?'selected':''}>${x.id} · ${esc(x.scope)} · ${esc(WHO(x.wh).short)}</option>`).join('')}</select><span class="cntb">${rows.length} dòng</span><span class="sp"></span><button class="btn" onclick="window.print()"><i class="fa-solid fa-print"></i>In phiếu đếm</button></div>
  <div class="alert ${status==='counting'?'info':'warn'}">${status==='counting'?'<b>Đếm mù:</b> cột “Tồn hệ thống” bị che. Người đếm ghi đúng số thực tế tại ô.':'<b>Đếm lại:</b> chỉ các dòng lệch ở lần 1. Người đếm lần 2 nên khác người đếm lần 1.'}</div>
  <div class="twrap"><table class="t"><thead><tr><th>Ô</th><th>Mặt hàng</th><th>Lô</th><th class="tr">Tồn hệ thống</th>${status==='recount'?'<th class="tr">Đếm lần 1</th>':''}<th class="tr">${status==='recount'?'Đếm lần 2':'Số đếm thực tế'}</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><td><span class="st blue">${esc(r.info.cell)}</span></td><td><b>${esc(r.info.item)}</b><br><small class="muted">${esc(IT(r.info.item).name)}</small></td><td class="mono">${esc(r.info.lot||'—')}</td><td class="tr"><span class="blind">${fmt(r.ln.sys,2)}</span></td>${status==='recount'?`<td class="tr">${fmt(r.ln.c1,2)}</td>`:''}<td class="tr"><input class="inp tr ctIn" style="width:120px" type="number" min="0" data-i="${r.i}" value="${status==='recount'?(r.ln.c2??''):(r.ln.c1??'')}" placeholder="${esc(IT(r.info.item).uom)}"></td></tr>`).join('')}
  </tbody></table></div>
  <div class="factions"><button class="btn" onclick="ctFillDemo('${status}')"><i class="fa-solid fa-wand-magic-sparkles"></i>Điền số đếm mẫu (demo)</button><div class="r">${bp('ct.count',status==='counting'?'Gửi kết quả đếm':'Gửi kết quả đếm lại',call('ctSubmit',c.id,status),'grn','fa-paper-plane')}</div></div>`;
}
function ctFillDemo(status){
  const c=S.counts.find(x=>x.id===CT_SEL);
  $$('.ctIn').forEach((inp,k)=>{const ln=c.lines[+inp.dataset.i];if(status==='counting'){inp.value=k===1&&ln.sys>5?ln.sys-2:k===3&&ln.sys>5?ln.sys+1:ln.sys}else inp.value=ln.c1});
  toast('Đã điền số mẫu – có 1–2 dòng lệch để minh họa quy trình đếm lại','warn');
}
function ctSubmit(id, status){
  if(!can('ct.count'))return deny('ct.count');
  const c=S.counts.find(x=>x.id===id);const ins=$$('.ctIn');
  if(ins.some(i=>i.value===''))return toast('Còn dòng chưa nhập số đếm','err');
  ins.forEach(i=>{const ln=c.lines[+i.dataset.i];const v=Math.max(0,+i.value);if(status==='counting')ln.c1=v;else ln.c2=v});
  if(status==='counting'){const dif=c.lines.filter(l=>l.c1!==l.sys).length;c.status=dif?'recount':'review';toast(dif?`${id}: <b>${dif} dòng lệch</b> – chuyển đếm lại`:`${id}: khớp 100% – chuyển duyệt`,dif?'warn':'');TAB.count=dif?'recount':'approve'}
  else{c.status='review';toast(`${id}: đã đếm lại – chuyển duyệt chênh lệch`);TAB.count='approve'}
  audit('Nhập số đếm',`${id} (${status==='counting'?'lần 1':'lần 2'})`);render();
}
function ctApprove(){
  const cs=S.counts.filter(c=>whOK(c.wh)&&c.status==='review');
  if(!cs.length)return empty('Không có phiếu chờ duyệt');
  return cs.map(c=>{
    let tv=0,ta=0;
    const rows=c.lines.map(ln=>{const inf=ctInfo(ln);const fin=ln.c2??ln.c1;const d=fin-ln.sys;const v=d*inf.price;tv+=ln.sys*inf.price;ta+=Math.abs(v);return {ln,inf,fin,d,v}});
    const acc=tv?100-ta/tv*100:100;const needGD=ta>S.cfg.varTier;
    const canAp=can('ct.approve')&&(!needGD||ROLE==='admin');
    return `<div class="card mb12"><h3><i class="fa-solid fa-scale-balanced"></i>${c.id} · ${esc(c.scope)} · ${esc(WHO(c.wh).short)}<span class="sp"></span>${st(CT_ST,c.status)}</h3>
     <div class="grid g4 mb12"><div class="kpi blue"><i class="fa-solid fa-list"></i><div><small>Số dòng</small><strong>${c.lines.length}</strong></div></div><div class="kpi ${rows.some(r=>r.d)?'red':'grn'}"><i class="fa-solid fa-not-equal"></i><div><small>Dòng chênh lệch</small><strong>${rows.filter(r=>r.d).length}</strong></div></div><div class="kpi yel"><i class="fa-solid fa-sack-dollar"></i><div><small>Giá trị lệch tuyệt đối</small><strong>${money(ta)}</strong></div></div><div class="kpi grn"><i class="fa-solid fa-bullseye"></i><div><small>Độ chính xác</small><strong>${fmt(acc,2)}%</strong></div></div></div>
     <div class="twrap"><table class="t"><thead><tr><th>Ô</th><th>Mặt hàng</th><th>Lô</th><th class="tr">Hệ thống</th><th class="tr">Lần 1</th><th class="tr">Lần 2</th><th class="tr">Chốt</th><th class="tr">Chênh lệch</th><th class="tr">Giá trị</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.inf.cell)}</td><td><b>${esc(r.inf.item)}</b></td><td class="mono">${esc(r.inf.lot||'—')}</td><td class="tr">${fmt(r.ln.sys,2)}</td><td class="tr">${fmt(r.ln.c1,2)}</td><td class="tr">${r.ln.c2==null?'—':fmt(r.ln.c2,2)}</td><td class="tr fw8">${fmt(r.fin,2)}</td><td class="tr ${r.d<0?'vneg':r.d>0?'vpos':''}">${r.d?(r.d>0?'+':'')+fmt(r.d,2):'0'}</td><td class="tr ${r.v<0?'vneg':r.v>0?'vpos':''}">${r.v?money(r.v):'—'}</td></tr>`).join('')}</tbody></table></div>
     <div class="alert ${needGD?'warn':'info'} mt12">Ngưỡng duyệt: lệch ≤ ${money(S.cfg.varTier)} → <b>Trưởng kho</b>; lệch &gt; ${money(S.cfg.varTier)} → <b>Ban Giám đốc</b>. Phiếu này cần: <b>${needGD?'Ban Giám đốc':'Trưởng kho'}</b>.</div>
     <div class="factions"><span class="muted">Khi duyệt, hệ thống ghi bút toán điều chỉnh vào thẻ kho và cập nhật tồn.</span><div class="r">${canAp?`<button class="btn grn" onclick="${call('ctDoApprove',c.id)}"><i class="fa-solid fa-check"></i>Duyệt & ghi điều chỉnh</button>`:`<button class="btn grn locked" onclick="${needGD&&can('ct.approve')?`toast('Chênh lệch vượt ngưỡng ${money(S.cfg.varTier)} – cần Ban Giám đốc duyệt','err')`:`deny('ct.approve')`}">Duyệt & ghi điều chỉnh</button>`}</div></div></div>`;
  }).join('');
}
function ctDoApprove(id){
  const c=S.counts.find(x=>x.id===id);let n=0;
  c.lines.forEach(ln=>{const fin=ln.c2??ln.c1;const d=fin-ln.sys;if(!d)return;const l=S.stock.find(x=>x.id===ln.sid);const inf=ctInfo(ln);
    if(l){l.qty=Math.max(0,l.qty+d)}else if(d>0){addStock({wh:c.wh,item:inf.item,lot:inf.lot,cell:inf.cell,qty:d})}
    post(id,c.wh,inf.item,inf.lot,inf.cell,d>0?d:0,d<0?-d:0,'Điều chỉnh kiểm kê');ln.adj=d;n++});
  cleanStock();c.status='approved';c.approvedBy=ROLEO(ROLE).name;audit('Duyệt chênh lệch kiểm kê',`${id} – ${n} dòng điều chỉnh`);
  toast(`${id}: đã duyệt – ghi ${n} bút toán điều chỉnh vào thẻ kho`);TAB.count='hist';render();
}
function ctHist(){
  const cs=S.counts.filter(c=>whOK(c.wh));if(!cs.length)return empty();
  return `<div class="twrap"><table class="t"><thead><tr><th>Số phiếu</th><th>Ngày</th><th>Kho</th><th>Phạm vi</th><th>Hình thức</th><th>Dòng</th><th>Dòng lệch</th><th>Trạng thái</th></tr></thead><tbody>${cs.map(c=>`<tr><td class="mono fw8">${c.id}</td><td>${dmy(c.date)}</td><td>${esc(WHO(c.wh).short)}</td><td>${esc(c.scope)}</td><td>${esc(c.kind)}</td><td>${c.lines.length}</td><td>${c.lines.filter(l=>l.c1!=null&&(l.c2??l.c1)!==l.sys).length}</td><td>${st(CT_ST,c.status)}</td></tr>`).join('')}</tbody></table></div>`;
}
