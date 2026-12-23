/* =========================================================
   ECOTECH 2A WMS v1 – CHẤT LƯỢNG · TRUY XUẤT · BÁO CÁO · DANH MỤC · HỆ THỐNG · LỘ TRÌNH
   ========================================================= */
'use strict';

/* =========================================================
   CHẤT LƯỢNG
   ========================================================= */
const LATEX_SPEC={drc:[60,null],tsc:[61.5,null],nh3:[0.6,null],vfa:[null,0.20],mst:[650,null],koh:[null,1.0]};
const LATEX_LABEL={drc:'DRC (%)',tsc:'TSC (%)',nh3:'NH₃ (%)',vfa:'VFA',mst:'MST (giây)',koh:'Chỉ số KOH'};
let QC_LOT='';
RENDER.qc = function(){
  const tab=tabOf('qc','wait');
  const lots=qcLots();let b='';
  if(tab==='wait')b=qcWait(lots);if(tab==='lab')b=qcLab(lots);if(tab==='coa')b=qcCOA();if(tab==='vt')b=qcVT();if(tab==='tank')b=qcTank();
  return guide('Hướng dẫn kiểm soát chất lượng','Thành phẩm mới sản xuất nằm ở <b>khu Q – Chờ KCS</b>. KCS nhập kết quả → hệ thống <b>tự so tiêu chuẩn SVR 3L / SVR 10</b> → duyệt đạt sẽ cấp <b class="r">COA</b> và chuyển lô sang khu lưu trữ. Nguồn nguyên liệu thiếu hồ sơ EUDR sẽ bị khóa.','qc','tp')+
   pills('qc',[{id:'wait',name:'Lô chờ kiểm',cnt:lots.length},{id:'lab',name:'Nhập kết quả KCS'},{id:'coa',name:'Phiếu COA'},{id:'vt',name:'Vật tư – hóa chất'},{id:'tank',name:'Bồn latex'}])+b;
};
function qcLots(){return [...new Set(S.stock.filter(l=>whOK(l.wh)&&isTP(l.item)&&(l.status==='qc'||l.status==='hold')).map(l=>l.lot))]}
function qcWait(lots){
  if(!lots.length)return empty('Không có lô thành phẩm chờ kiểm');
  return `<div class="cells">${lots.map(lot=>{const ls=S.stock.filter(l=>l.lot===lot);const l0=ls[0];const q=ls.reduce((a,l)=>a+l.qty,0);const b=S.batches.find(x=>x.out===lot);const srcs=lotSources(lot);const eu=lotEUDR(lot);const r=S.qc.find(x=>x.lot===lot);
    return `<div class="cell"><div class="cell-h ${l0.status==='hold'?'hz':'tp'}">${esc(lot)}<span class="sp"></span><span class="typ">${st(LOT_ST,l0.status)}</span></div>
     <div class="cell-r"><b><i class="fa-solid fa-cube"></i>Sản phẩm</b><span>${esc(IT(l0.item).name)}</span></div>
     <div class="cell-r"><b><i class="fa-solid fa-industry"></i>Mẻ sản xuất</b><span class="mono">${esc(b?.id||l0.src||'—')}</span></div>
     <div class="cell-r"><b><i class="fa-solid fa-map-location-dot"></i>Vùng nguyên liệu</b><span>${srcs.map(s=>`<span class="tag ${s.eudr?'eudr':'noeudr'}">${s.id}</span>`).join('')||'—'}</span></div>
     <div class="cell-r"><b><i class="fa-solid fa-location-dot"></i>Ô</b><span>${ls.map(l=>l.cell).join(', ')}</span></div>
     <div class="cell-stock"><div class="l"><span>${fmt(q,0)} ${esc(IT(l0.item).uom)}</span><span>${eu?'<span class="tag eudr">EUDR đủ</span>':'<span class="tag noeudr">Thiếu EUDR</span>'}</span></div><small>${r?esc(r.note||'Đã có kết quả'):'Chưa có kết quả kiểm nghiệm'} · NSX ${dmy(l0.mfg)}</small></div>
     <div class="cell-f"><button class="btn out" onclick="${call('traceGo',lot)}"><i class="fa-solid fa-route"></i>Truy xuất</button>${bp('qc.result','Nhập kết quả',call('qcOpen',lot),'pri','fa-flask')}</div></div>`}).join('')}</div>`;
}
function qcOpen(lot){QC_LOT=lot;go('qc','lab')}
function qcEval(spec, k, v){const s=spec[k];if(!s||v===''||v==null||isNaN(v))return null;if(s[0]!=null&&v<s[0])return false;if(s[1]!=null&&v>s[1])return false;return true}
function specTxt(s){return !s?'—':s[0]!=null?'≥ '+fmt(s[0],2):'≤ '+fmt(s[1],2)}
function qcLab(lots){
  if(!lots.length)return empty('Không có lô chờ nhập kết quả');
  if(!lots.includes(QC_LOT))QC_LOT=lots[0];
  const ls=S.stock.filter(l=>l.lot===QC_LOT);const code=ls[0].item;const latex=code==='LATEX-HA';
  const prev=(S.qc.find(r=>r.lot===QC_LOT)||{}).res||{};
  const demo=latex?{drc:60.1,tsc:61.9,nh3:0.68,vfa:0.035,mst:780,koh:0.6}:code==='SVR3L'?{dirt:0.022,ash:0.35,vm:0.46,n:0.39,po:40,pri:75,color:4,mooney:80}:{dirt:0.074,ash:0.52,vm:0.61,n:0.44,po:33,pri:55,mooney:84};
  const keys=latex?Object.keys(LATEX_SPEC):['dirt','ash','vm','n','po','pri','color','mooney'];
  const eu=lotEUDR(QC_LOT);
  return `<div class="fbar"><label>Lô kiểm nghiệm:</label><select class="sel" onchange="QC_LOT=this.value;render()">${lots.map(l=>`<option ${l===QC_LOT?'selected':''}>${l}</option>`).join('')}</select><span class="cntb">${esc(IT(code).name)}</span><span class="sp"></span><button class="btn" onclick="qcDemo()"><i class="fa-solid fa-wand-magic-sparkles"></i>Điền số liệu mẫu từ Lab</button></div>
  <div class="grid g64"><div class="card"><h3><i class="fa-solid fa-vials"></i>Kết quả kiểm nghiệm – ${esc(QC_LOT)}</h3>
   <div class="twrap"><table class="t" style="min-width:0"><thead><tr><th>Chỉ tiêu</th><th class="tr">Kết quả</th>${latex?'<th class="tc">Latex HA (ISO 2004)</th>':'<th class="tc">SVR 3L</th><th class="tc">SVR 10</th>'}</tr></thead><tbody>
   ${keys.map(k=>`<tr><td class="fw7">${latex?LATEX_LABEL[k]:SPEC_LABEL[k]}</td><td class="tr"><input class="inp tr qcIn" style="width:110px" type="number" step="any" data-k="${k}" data-demo="${demo[k]??''}" value="${prev[k]??''}" oninput="qcLive()"></td>
     ${latex?`<td class="tc" id="ev-L-${k}">${specTxt(LATEX_SPEC[k])}</td>`:`<td class="tc" id="ev-3-${k}">${specTxt(SPECS.SVR3L[k])}</td><td class="tc" id="ev-10-${k}">${specTxt(SPECS.SVR10[k])}</td>`}</tr>`).join('')}
   </tbody></table></div></div>
   <div class="card"><h3><i class="fa-solid fa-gavel"></i>Kết luận đề xuất</h3><div id="qcVerdict"></div>
    <div class="alert ${eu?'ok':'err'} mt12"><b>Hồ sơ EUDR nguồn nguyên liệu:</b> ${eu?'đầy đủ – được phép xuất EU':'THIẾU (nguồn chưa có ranh giới lô) – lô sẽ bị tạm khóa dù đạt chỉ tiêu'}</div>
    <div class="factions" style="flex-wrap:wrap"><span></span><div class="r" style="flex-wrap:wrap">${bp('qc.result','Tạm khóa lô',"qcDecide('hold')",'dng','fa-lock')}${!latex?bp('qc.result','Hạ cấp SVR 10',"qcDecide('down')",'org','fa-arrow-down'):''}${bp('qc.result','Duyệt đạt – cấp COA',"qcDecide('pass')",'grn','fa-certificate')}</div></div></div></div>`;
}
function qcDemo(){$$('.qcIn').forEach(i=>i.value=i.dataset.demo);qcLive()}
function qcRead(){const r={};$$('.qcIn').forEach(i=>{if(i.value!=='')r[i.dataset.k]=+i.value});return r}
function qcJudge(code, r){
  if(code==='LATEX-HA'){const ks=Object.keys(LATEX_SPEC);if(ks.some(k=>r[k]==null))return {g:null};return {g:ks.every(k=>qcEval(LATEX_SPEC,k,r[k]))?'LATEX':'FAIL'}}
  const need=['dirt','ash','vm','n','po','pri'];if(need.some(k=>r[k]==null))return {g:null};
  const ok3=Object.keys(SPECS.SVR3L).every(k=>k==='color'&&r.color==null?true:qcEval(SPECS.SVR3L,k,r[k]));
  const ok10=Object.keys(SPECS.SVR10).every(k=>qcEval(SPECS.SVR10,k,r[k]));
  return {g:ok3?'SVR3L':ok10?'SVR10':'FAIL'};
}
function qcLive(){
  const r=qcRead();const code=S.stock.find(l=>l.lot===QC_LOT).item;
  const mark=(id,ok,txt)=>{const e=$('#'+id);if(e)e.innerHTML=ok==null?txt:`<span class="st ${ok?'':'red'}">${ok?'✓':'✗'} ${txt}</span>`};
  if(code==='LATEX-HA')Object.keys(LATEX_SPEC).forEach(k=>mark('ev-L-'+k,qcEval(LATEX_SPEC,k,r[k]),specTxt(LATEX_SPEC[k])));
  else ['dirt','ash','vm','n','po','pri','color','mooney'].forEach(k=>{mark('ev-3-'+k,qcEval(SPECS.SVR3L,k,r[k]),specTxt(SPECS.SVR3L[k]));mark('ev-10-'+k,qcEval(SPECS.SVR10,k,r[k]),specTxt(SPECS.SVR10[k]))});
  const j=qcJudge(code,r);const v=$('#qcVerdict');if(!v)return;
  const map={null:['info','Nhập đủ chỉ tiêu để hệ thống đề xuất kết luận'],SVR3L:['ok','<b>ĐẠT SVR 3L</b> – đủ điều kiện cấp COA'],SVR10:['warn',code==='SVR10'?'<b>ĐẠT SVR 10</b> – đủ điều kiện cấp COA':'<b>Không đạt SVR 3L nhưng đạt SVR 10</b> – đề xuất hạ cấp'],LATEX:['ok','<b>ĐẠT Latex HA</b> – đủ điều kiện cấp COA'],FAIL:['err','<b>KHÔNG ĐẠT</b> – đề xuất tạm khóa, tái chế biến']};
  const m=map[j.g];v.innerHTML=`<div class="alert ${m[0]}" style="font-size:14px">${m[1]}</div>`;
}
function qcDecide(kind){
  if(!can('qc.result'))return deny('qc.result');
  const r=qcRead();const ls=S.stock.filter(l=>l.lot===QC_LOT);const code=ls[0].item;const j=qcJudge(code,r);
  if(kind!=='hold'&&!j.g)return toast('Nhập đủ chỉ tiêu trước khi kết luận','err');
  const eu=lotEUDR(QC_LOT);
  let rec=S.qc.find(x=>x.lot===QC_LOT);if(!rec){rec={lot:QC_LOT,item:code};S.qc.push(rec)}
  Object.assign(rec,{date:today(),res:r,by:ROLEO(ROLE).name});
  if(kind==='hold'||(kind==='pass'&&!eu)){
    rec.verdict='hold';rec.note=eu?'Khóa theo quyết định KCS':'Đạt chỉ tiêu nhưng thiếu hồ sơ EUDR → tạm khóa';ls.forEach(l=>l.status='hold');
    audit('Tạm khóa lô',`${QC_LOT} – ${rec.note}`);toast(`Lô <b>${esc(QC_LOT)}</b> đã tạm khóa: ${esc(rec.note)}`,'warn');return render();
  }
  if(kind==='pass'&&(j.g==='FAIL'||(code==='SVR3L'&&j.g==='SVR10')))return toast(j.g==='FAIL'?'Kết quả không đạt – không thể duyệt':'Không đạt SVR 3L – hãy chọn “Hạ cấp SVR 10”','err');
  if(kind==='down'){
    if(j.g!=='SVR10'&&j.g!=='SVR3L')return toast('Kết quả không đạt cả SVR 10 – không thể hạ cấp','err');
    ls.forEach(l=>{post('QC-'+QC_LOT,l.wh,l.item,l.lot,l.cell,0,l.qty,'Hạ cấp SVR 3L → SVR 10');l.item='SVR10';post('QC-'+QC_LOT,l.wh,'SVR10',l.lot,l.cell,l.qty,0,'Hạ cấp từ SVR 3L')});
    rec.item='SVR10';
  }
  rec.verdict='pass';rec.coa=nextId('COA');rec.note=kind==='down'?'Hạ cấp SVR 10':'';
  const target=S.stock.find(l=>l.lot===QC_LOT).item;const moved=[];
  S.stock.filter(l=>l.lot===QC_LOT).forEach(l=>{l.status='ok';if(CELL(l.cell)?.type==='qc'){const c=suggestCell(target,l.wh,l.qty,false);if(c&&cellFree(c)>=l.qty){moveLine(l,c,l.qty,rec.coa);moved.push(c)}}});
  audit('Duyệt KCS',`${QC_LOT} – ${rec.coa}`);HL_CELL=moved[0]||null;
  toast(`Lô <b>${esc(QC_LOT)}</b> đạt – cấp <b>${rec.coa}</b>${moved.length?` – đã chuyển từ khu Q sang ô <b>${moved.join(', ')}</b>`:''}`);TAB.qc='coa';render();
}
function qcCOA(){
  const rs=S.qc.filter(r=>r.verdict==='pass'&&r.coa);
  return `<div class="twrap"><table class="t"><thead><tr><th>Số COA</th><th>Lô</th><th>Sản phẩm</th><th>Ngày kiểm</th><th>Chỉ tiêu chính</th><th>EUDR</th><th></th></tr></thead><tbody>${rs.map(r=>`<tr><td class="mono fw8">${r.coa}</td><td class="mono">${esc(r.lot)}</td><td>${esc(IT(r.item).name)}</td><td>${dmy(r.date)}</td><td class="muted">${r.item==='LATEX-HA'?`DRC ${r.res.drc} · NH₃ ${r.res.nh3} · VFA ${r.res.vfa}`:`Po ${r.res.po} · PRI ${r.res.pri} · Tạp chất ${r.res.dirt}`}</td><td>${lotEUDR(r.lot)?'<span class="tag eudr">Đủ</span>':'<span class="tag noeudr">Thiếu</span>'}</td><td><button class="btn sm out" onclick="${call('coaView',r.lot)}"><i class="fa-solid fa-certificate"></i>Xem COA</button></td></tr>`).join('')}</tbody></table></div>`;
}
function coaView(lot){
  const r=S.qc.find(x=>x.lot===lot);const latex=r.item==='LATEX-HA';const spec=latex?LATEX_SPEC:SPECS[r.item]||SPECS.SVR3L;const lab=latex?LATEX_LABEL:SPEC_LABEL;
  const q=S.stock.filter(l=>l.lot===lot).reduce((a,l)=>a+l.qty,0)||(S.batches.find(b=>b.out===lot)||{}).qty||0;
  openModal(`<i class="fa-solid fa-certificate"></i>Phiếu kết quả chất lượng (COA) ${r.coa}`,`
   <div style="border:2px solid var(--g7);border-radius:12px;padding:18px">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid var(--line);padding-bottom:10px;margin-bottom:12px"><div><b style="font-size:18px;color:var(--g8)">CERTIFICATE OF ANALYSIS</b><div class="muted">Phiếu kết quả chất lượng · ${r.coa}</div></div><div class="tc">${qrSvg(r.coa,64)}</div></div>
    <div class="grid g4 mb12"><div><small class="muted">Sản phẩm</small><div class="fw8">${esc(IT(r.item).name)}</div></div><div><small class="muted">Số lô</small><div class="fw8 mono">${esc(lot)}</div></div><div><small class="muted">Khối lượng</small><div class="fw8">${latex?fmt(q)+' kg':fmt(q)+' bành ≈ '+fmt(q*33.33/1000,2)+' tấn'}</div></div><div><small class="muted">Ngày kiểm</small><div class="fw8">${dmy(r.date)}</div></div></div>
    <table class="t" style="min-width:0"><thead><tr><th>Chỉ tiêu</th><th class="tc">Tiêu chuẩn</th><th class="tc">Kết quả</th><th class="tc">Đánh giá</th></tr></thead><tbody>${Object.keys(r.res).filter(k=>lab[k]).map(k=>{const ok=qcEval(spec,k,r.res[k]);return `<tr><td>${lab[k]}</td><td class="tc">${specTxt(spec[k])}</td><td class="tc fw8">${r.res[k]}</td><td class="tc">${ok==null?'—':ok?'<span class="st">Đạt</span>':'<span class="st red">Không đạt</span>'}</td></tr>`}).join('')}</tbody></table>
    <div class="alert ok mt12"><b>Kết luận:</b> Lô hàng đạt tiêu chuẩn ${latex?'Latex HA (ISO 2004)':r.item==='SVR10'?'SVR 10 (TCVN 3769)':'SVR 3L (TCVN 3769)'}. ${lotEUDR(lot)?'Lô hàng có hồ sơ truy xuất vùng trồng, tọa độ và xác nhận không phá rừng sau 31/12/2020.':''}</div>
    <div style="display:flex;justify-content:space-around;margin-top:18px" class="tc"><div><b>Người kiểm nghiệm</b><div class="muted" style="margin-top:34px">${esc(r.by)}</div></div><div><b>Trưởng phòng KCS</b><div class="muted" style="margin-top:34px">(ký số)</div></div></div>
   </div>
   <div class="factions"><span></span><div class="r"><button class="btn pri" onclick="printDoc()"><i class="fa-solid fa-print"></i>In COA</button></div></div>`,{w:'min(860px,100%)'});
}
function qcVT(){
  const hz=S.items.filter(i=>i.hz&&whOK(i.wh));
  const exl=S.stock.filter(l=>whOK(l.wh)&&l.exp).sort((a,b)=>a.exp.localeCompare(b.exp));
  return `<div class="grid g3 mb12">${hz.map(i=>{const m=MSDS[i.code]||{};const t=totals(i.code);return `<div class="cell"><div class="cell-h hz"><i class="fa-solid ${m.ico||'fa-triangle-exclamation'}"></i>${esc(i.code)}<span class="sp"></span><span class="typ">${esc(m.cls||'Nguy hiểm')}</span></div>
    <div class="cell-r"><b><i class="fa-solid fa-box"></i>Tên</b><span>${esc(i.name)}</span></div>
    <div class="cell-r"><b><i class="fa-solid fa-mask-face"></i>Bảo hộ</b><span>${esc(m.ppe||'—')}</span></div>
    <div class="cell-r"><b><i class="fa-solid fa-warehouse"></i>Lưu trữ</b><span>${esc(m.store||'—')}</span></div>
    <div class="cell-r"><b><i class="fa-solid fa-kit-medical"></i>Sơ cứu</b><span>${esc(m.first||'—')}</span></div>
    <div class="cell-stock"><div class="l"><span>Tồn: ${fmt(t.qty,2)} ${esc(i.uom)}</span><span>${S.stock.filter(l=>l.item===i.code).map(l=>l.cell).join(', ')}</span></div><small>Phiếu an toàn hóa chất (MSDS) đính kèm mặt hàng</small></div></div>`}).join('')}</div>
   <div class="card"><h3><i class="fa-solid fa-hourglass-half"></i>Hạn dùng vật tư – hóa chất (FEFO)</h3><div class="twrap"><table class="t"><thead><tr><th>Mặt hàng</th><th>Lô</th><th>Ô</th><th class="tr">SL</th><th>Hạn dùng</th><th>Còn</th><th>Khuyến nghị</th></tr></thead><tbody>${exl.map(l=>{const d=daysTo(l.exp);return `<tr><td><b>${esc(l.item)}</b></td><td class="mono">${esc(l.lot)}</td><td>${l.cell}</td><td class="tr">${fmt(l.qty,2)}</td><td>${dmy(l.exp)}</td><td><span class="st ${d<30?'red':d<=S.cfg.expWarn?'warn':''}">${d} ngày</span></td><td class="muted">${d<=S.cfg.expWarn?'Ưu tiên cấp phát ngay':'Bình thường'}</td></tr>`}).join('')}</tbody></table></div></div>`;
}
function qcTank(){
  const tanks=S.cells.filter(c=>c.type==='tank'&&whOK(c.wh));
  return `<div class="alert info"><b>Quy đổi latex:</b> kg khô = kg ướt × DRC%. Hệ thống tự quy đổi khi nhập/xuất và cảnh báo khi NH₃ &lt; 0,6% hoặc VFA tăng (nguy cơ hỏng mủ).</div>
  <div class="grid g3">${tanks.map(c=>{const ls=S.stock.filter(l=>l.cell===c.id);const l=ls[0];const used=cellUsed(c.id);const pct=Math.min(100,used/c.cap*100);const latex=l&&l.item==='LATEX-HA';
   return `<div class="cell"><div class="cell-h tank"><i class="fa-solid fa-oil-well"></i>Bồn ${c.id}<span class="sp"></span><span class="typ">${esc(WHO(c.wh).short)}</span></div>
    <div style="display:flex;gap:16px;align-items:center;padding:14px">
     <div style="position:relative;width:90px;height:130px;border:4px solid #0e7490;border-radius:12px 12px 18px 18px;overflow:hidden;background:#ecfeff;flex:0 0 90px"><div style="position:absolute;left:0;right:0;bottom:0;height:${pct}%;background:linear-gradient(#f8fafc,#cbd5e1);transition:height 1s"></div><div style="position:absolute;inset:0;display:grid;place-items:center;font-weight:900;color:#0e7490">${fmt(pct,0)}%</div></div>
     <div style="flex:1">${l?`<div class="fw8">${esc(IT(l.item).name)}</div><div class="mono muted">${esc(l.lot||'')}</div>
      <div class="mt12">${latex?`Kg ướt: <b>${fmt(used)}</b><br>DRC: <b>${l.drc}%</b> → kg khô: <b class="green">${fmt(used*l.drc/100)}</b><br>NH₃: <b class="${l.nh3<0.6?'red':''}">${l.nh3}%</b> · VFA: <b>${l.vfa}</b>`:`Tồn: <b>${fmt(used)} ${esc(IT(l.item).uom)}</b>`}</div><div class="mt12">${st(LOT_ST,l.status)}</div>`:'<span class="muted">Bồn trống</span>'}</div></div>
    <div class="cell-f"><button class="btn out" onclick="${call('cellModal',c.id)}"><i class="fa-solid fa-circle-info"></i>Chi tiết</button></div></div>`}).join('')}</div>`;
}

/* =========================================================
   TRUY XUẤT EUDR
   ========================================================= */
/* Truy xuất nguồn gốc & EUDR: xem js/trace.js */

/* =========================================================
   BÁO CÁO
   ========================================================= */
RENDER.report = function(){
  const tab=tabOf('report','kpi');let b='';
  if(tab==='kpi')b=rpKPI();if(tab==='nxt')b=rpNXT();if(tab==='value')b=rpValue();if(tab==='sched')b=rpSched();
  return guide('Hướng dẫn báo cáo','Mọi chỉ số được <b>tính tự động từ chứng từ</b> – không cần tổng hợp Excel. Có thể xuất CSV và đặt lịch gửi báo cáo định kỳ.','report','kpi')+
   pills('report',[{id:'kpi',name:'KPI điều hành'},{id:'nxt',name:'Nhập – Xuất – Tồn'},{id:'value',name:'Giá trị & ABC'},{id:'sched',name:'Báo cáo định kỳ'}])+b;
};
function rpKPI(){
  const acc=accuracy();
  const tpLots=[...new Set(S.batches.map(b=>b.out))];const withCOA=tpLots.filter(lotHasCOA).length;const withEU=tpLots.filter(lotEUDR).length;
  const iss=S.issues.filter(i=>i.status==='done');const rc=S.receipts.filter(r=>r.status==='done');
  const mx=Math.max(...S.monthly.map(m=>Math.max(m.vin,m.vout)));
  return `<div class="grid g5 mb12">
   <div class="kpi grn"><i class="fa-solid fa-bullseye"></i><div><small>Độ chính xác tồn kho</small><strong>${fmt(acc,2)}%</strong><span>Mục tiêu ≥ 99,5%</span></div></div>
   <div class="kpi blue"><i class="fa-solid fa-certificate"></i><div><small>Lô TP có COA</small><strong>${withCOA}/${tpLots.length}</strong><span>${fmt(withCOA/tpLots.length*100,0)}%</span></div></div>
   <div class="kpi ${withEU<tpLots.length?'yel':'grn'}"><i class="fa-solid fa-earth-europe"></i><div><small>Lô có hồ sơ EUDR</small><strong>${withEU}/${tpLots.length}</strong><span>${fmt(withEU/tpLots.length*100,0)}%</span></div></div>
   <div class="kpi pur"><i class="fa-solid fa-file-import"></i><div><small>Phiếu nhập hoàn tất</small><strong>${rc.length}</strong><span>trên dữ liệu mẫu</span></div></div>
   <div class="kpi red"><i class="fa-solid fa-file-export"></i><div><small>Phiếu xuất hoàn tất</small><strong>${iss.length}</strong><span>trên dữ liệu mẫu</span></div></div></div>
  <div class="grid g64"><div class="card"><h3><i class="fa-solid fa-chart-column"></i>Giá trị nhập – xuất 6 tháng (nghìn USD, dữ liệu mẫu)</h3>
   <div style="display:flex;align-items:flex-end;gap:16px;height:220px;padding:10px 6px 0;border-bottom:2px solid var(--line)">${S.monthly.map((m,i)=>`<div style="flex:1;display:flex;gap:4px;align-items:flex-end;height:100%"><div title="Nhập ${m.vin}" style="flex:1;height:${m.vin/mx*100}%;background:linear-gradient(#22c55e,#15803d);border-radius:5px 5px 0 0;animation:growY .9s ${i*.08}s both;transform-origin:bottom;position:relative"><span style="position:absolute;top:-17px;left:0;right:0;text-align:center;font-size:10.5px;font-weight:800">${m.vin}</span></div><div title="Xuất ${m.vout}" style="flex:1;height:${m.vout/mx*100}%;background:linear-gradient(#60a5fa,#1d4ed8);border-radius:5px 5px 0 0;animation:growY .9s ${i*.08+.1}s both;transform-origin:bottom;position:relative"><span style="position:absolute;top:-17px;left:0;right:0;text-align:center;font-size:10.5px;font-weight:800">${m.vout}</span></div></div>`).join('')}</div>
   <div style="display:flex;gap:16px;padding:6px">${S.monthly.map(m=>`<div style="flex:1;text-align:center;font-size:12px;font-weight:700" class="muted">${m.m}</div>`).join('')}</div>
   <div class="legend" style="border:0;padding:4px 0"><span class="lg"><span class="sw" style="background:#16a34a"></span>Nhập</span><span class="lg"><span class="sw" style="background:#2563eb"></span>Xuất</span></div></div>
   <div class="card"><h3><i class="fa-solid fa-gauge"></i>Chỉ số vận hành</h3><div class="tasks">
    ${[['Thời gian trung bình nhập → cất ô','≤ 4 giờ','fa-stopwatch'],['Tỷ lệ xuất đúng FEFO','100% (hệ thống tự chọn lô)','fa-arrow-down-1-9'],['Hàng nguy hiểm đúng khu','100%','fa-shield'],['Lô TP chờ KCS quá 48 giờ',S.stock.filter(l=>l.status==='qc'&&isTP(l.item)&&daysTo(l.mfg)<-2).length+' lô','fa-hourglass'],['Mặt hàng dưới ROP',S.items.filter(i=>i.rop&&totals(i.code).qty<=i.rop).length+' mã','fa-cart-shopping']].map(x=>`<div class="task"><i class="fa-solid ${x[2]} green"></i><div class="bd"><b>${x[0]}</b><small>${x[1]}</small></div></div>`).join('')}
   </div></div></div>`;
}
function rpNXT(){
  const from=today().slice(0,8)+'01';
  const items=S.items.filter(i=>whOK(i.wh));
  const rows=items.map(i=>{const led=S.ledger.filter(l=>l.item===i.code&&l.t.slice(0,10)>=from&&whOK(l.wh));const vin=led.reduce((a,l)=>a+l.qin,0),vout=led.reduce((a,l)=>a+l.qout,0);const end=totals(i.code,WH==='ALL'?null:WH).qty;return {i,beg:end-vin+vout,vin,vout,end}}).filter(r=>r.beg||r.vin||r.vout||r.end);
  return `<div class="fbar"><b>Kỳ: ${dmy(from)} – ${dmy(today())}</b><span class="cntb">${rows.length} mặt hàng</span><span class="sp"></span><button class="btn" onclick="exportNXT()"><i class="fa-solid fa-file-csv"></i>Xuất CSV cho kế toán</button></div>
  <div class="twrap"><table class="t"><thead><tr><th>Mã hàng</th><th>Tên hàng</th><th>ĐVT</th><th class="tr">Tồn đầu kỳ</th><th class="tr">Nhập</th><th class="tr">Xuất</th><th class="tr">Tồn cuối kỳ</th><th class="tr">Giá trị cuối kỳ</th></tr></thead><tbody>${rows.map(r=>`<tr><td class="mono fw8">${esc(r.i.code)}</td><td>${esc(r.i.name)}</td><td>${esc(r.i.uom)}</td><td class="tr">${fmt(r.beg,2)}</td><td class="tr vpos">${r.vin?fmt(r.vin,2):''}</td><td class="tr vneg">${r.vout?fmt(r.vout,2):''}</td><td class="tr fw8">${fmt(r.end,2)}</td><td class="tr">${money(r.end*r.i.price)}</td></tr>`).join('')}</tbody></table></div>`;
}
function exportNXT(){const from=today().slice(0,8)+'01';const rows=[['Ma hang','Ten','DVT','Ton dau','Nhap','Xuat','Ton cuoi','Gia tri USD']];S.items.forEach(i=>{const led=S.ledger.filter(l=>l.item===i.code&&l.t.slice(0,10)>=from);const a=led.reduce((s,l)=>s+l.qin,0),b=led.reduce((s,l)=>s+l.qout,0),e=totals(i.code).qty;rows.push([i.code,i.name,i.uom,e-a+b,a,b,e,(e*i.price).toFixed(2)])});downloadText('nhap_xuat_ton.csv',toCSV(rows))}
function rpValue(){
  const tot=stockValue();const byWh=WAREHOUSES.map(w=>({n:w.name,v:stockValue(w.id),c:w.kind==='tp'?'#7c3aed':'#16a34a'}));
  const byG=GROUPS.map(g=>({n:g.name,v:S.stock.filter(l=>IT(l.item).grp===g.id).reduce((a,l)=>a+l.qty*IT(l.item).price,0),c:g.color})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
  const abc=S.items.map(i=>({i,v:totals(i.code).qty*i.price})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);let cum=0;abc.forEach(x=>{cum+=x.v;x.cum=cum/tot*100;x.cls=x.cum<=80?'A':x.cum<=95?'B':'C'});
  const bar=(x,max)=>`<div style="margin-bottom:9px"><div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700"><span>${esc(x.n)}</span><span>${money(x.v)}</span></div><div style="height:12px;background:#eef2f0;border-radius:99px;overflow:hidden;margin-top:3px"><i style="display:block;height:100%;width:${x.v/max*100}%;background:${x.c};border-radius:99px;animation:growX 1s both;transform-origin:left"></i></div></div>`;
  return `<div class="grid g3"><div class="card"><h3><i class="fa-solid fa-warehouse"></i>Theo kho</h3>${byWh.map(x=>bar(x,Math.max(...byWh.map(y=>y.v)))).join('')}<div class="alert info">Tổng giá trị tồn: <b>${money(tot)}</b></div></div>
   <div class="card"><h3><i class="fa-solid fa-layer-group"></i>Theo nhóm hàng</h3>${byG.map(x=>bar(x,byG[0].v)).join('')}</div>
   <div class="card"><h3><i class="fa-solid fa-ranking-star"></i>Phân tích ABC (theo giá trị tồn)</h3><div class="twrap" style="max-height:420px"><table class="t" style="min-width:0"><thead><tr><th>Mã</th><th class="tr">Giá trị</th><th class="tr">Lũy kế</th><th>Nhóm</th></tr></thead><tbody>${abc.map(x=>`<tr><td class="mono">${esc(x.i.code)}</td><td class="tr">${money(x.v)}</td><td class="tr">${fmt(x.cum,1)}%</td><td><span class="st ${x.cls==='A'?'red':x.cls==='B'?'warn':'gray'}">${x.cls}</span></td></tr>`).join('')}</tbody></table></div></div></div>`;
}
function rpSched(){
  const rows=[['Báo cáo tồn kho cuối ngày','Hằng ngày 17:00','Trưởng kho, Thủ kho','Email + màn hình'],['Cảnh báo dưới ROP & sắp hết hạn','Hằng ngày 07:00','Trưởng kho, Mua hàng','Email / Zalo OA'],['Kết quả kiểm kê ABC','Thứ 6 hằng tuần','Trưởng kho, Ban Giám đốc','Email'],['Nhập – xuất – tồn tháng','Ngày 1 hằng tháng','Kế toán','CSV / tích hợp'],['Tổng hợp xuất khẩu & COA','Hằng tháng','Kinh doanh','PDF'],['Hồ sơ EUDR theo lô xuất','Mỗi lô xuất EU','Kinh doanh, khách hàng','JSON / PDF'],['Báo cáo tiêu hao vật tư theo định mức','Hằng tháng','Nông trường, Nhà máy','Excel']];
  return `<div class="twrap"><table class="t"><thead><tr><th>Báo cáo</th><th>Tần suất</th><th>Người nhận</th><th>Hình thức</th><th>Trạng thái</th></tr></thead><tbody>${rows.map(r=>`<tr><td class="fw8">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td><span class="st">Đã cấu hình</span></td></tr>`).join('')}</tbody></table></div>`;
}

/* =========================================================
   DANH MỤC
   ========================================================= */
let MD_G='',IMPORT_ROWS=null;
RENDER.master = function(){
  const tab=tabOf('master','grp');let b='';
  if(tab==='grp')b=mdGrp();if(tab==='item')b=mdItem();if(tab==='uom')b=mdUom();if(tab==='loc')b=mdLoc();if(tab==='src')b=mdSrc();if(tab==='grade')b=mdGrade();if(tab==='season')b=mdSeason();if(tab==='vrg'&&typeof mdVrg==='function')b=mdVrg();
  return guide('Hướng dẫn danh mục','Dữ liệu gốc chuẩn hóa là nền tảng: <b>mã hàng in hoa không dấu</b> (VD: “Bộ bảo hộ-BVTV” → <b class="r">BHLD-BVTV</b>), quy đổi đơn vị, ô có mã QR, vùng trồng có tọa độ. <b>Kho / ô đang có tồn thì không được xóa.</b>','master','intro')+
   pills('master',[{id:'grp',name:'Nhóm hàng'},{id:'item',name:'Mặt hàng'},{id:'uom',name:'Đơn vị & quy đổi'},{id:'loc',name:'Vị trí – QR'},{id:'src',name:'Nguồn cung – vùng trồng'},{id:'grade',name:'Tiêu chuẩn chất lượng'},{id:'season',name:'Kỳ tồn đầu'},{id:'vrg',name:'Danh mục VRG'}])+b;
};
function mdGrp(){return `<div class="cats">${GROUPS.map(g=>{const n=S.items.filter(i=>i.grp===g.id).length;return `<div class="cat" onclick="MD_G='${g.id}';setTab('master','item')"><i class="fa-solid ${g.ico}" style="color:${g.color};background:${g.color}18"></i><div><b>${g.name}</b><small>${n} mặt hàng · mã ${g.id}</small></div></div>`}).join('')}</div>`}
function mdItem(){
  const its=S.items.filter(i=>!MD_G||i.grp===MD_G);
  return `<div class="grid g64"><div><div class="fbar"><select class="sel" onchange="MD_G=this.value;render()"><option value="">— Tất cả nhóm —</option>${GROUPS.map(g=>`<option value="${g.id}" ${g.id===MD_G?'selected':''}>${g.name}</option>`).join('')}</select><span class="cntb">${its.length} mặt hàng</span></div>
   <div class="twrap" style="max-height:560px"><table class="t"><thead><tr><th>Mã</th><th>Tên</th><th>Nhóm</th><th>ĐVT</th><th>Kho</th><th class="tr">Min/ROP/Max</th><th class="tr">Đơn giá</th><th>Quản lý</th><th></th></tr></thead><tbody>${its.map(i=>`<tr><td class="mono fw8">${esc(i.code)}</td><td>${esc(i.name)}</td><td>${GR(i.grp).name}</td><td>${esc(i.uom)}</td><td>${esc(WHO(i.wh).short)}</td><td class="tr">${i.rop?`${fmt(i.min)}/${fmt(i.rop)}/${fmt(i.max)}`:'—'}</td><td class="tr">${money(i.price)}</td><td>${i.lot?'<span class="tag">Lô</span>':''}${i.exp?'<span class="tag">HSD</span>':''}${i.serial?'<span class="tag">Serial</span>':''}${i.hz?'<span class="tag noeudr">MSDS</span>':''}${i.qc?'<span class="tag">KTCL</span>':''}</td><td>${bp('md.edit','<i class="fa-solid fa-trash"></i>',call('mdDel',i.code),'sm dng')}</td></tr>`).join('')}</tbody></table></div></div>
   <div class="card"><h3><i class="fa-solid fa-plus"></i>Thêm mặt hàng</h3><div class="form f2">
    <div class="fld"><label>Mã hàng <em>*</em></label><input class="inp mono" id="niCode" placeholder="VD: KALI-60" oninput="this.value=this.value.toUpperCase()"></div>
    <div class="fld"><label>Đơn vị tính <em>*</em></label><input class="inp" id="niUom" placeholder="bao, chai, cái…"></div>
    <div class="fld s2"><label>Tên hàng <em>*</em></label><input class="inp" id="niName"></div>
    <div class="fld"><label>Nhóm</label><select class="sel" id="niGrp">${GROUPS.map(g=>`<option value="${g.id}">${g.name}</option>`).join('')}</select></div>
    <div class="fld"><label>Kho mặc định</label><select class="sel" id="niWh">${whOptions('NTSR')}</select></div>
    <div class="fld"><label>Tồn tối thiểu</label><input class="inp" type="number" id="niMin" value="10"></div>
    <div class="fld"><label>Mức đặt hàng (ROP)</label><input class="inp" type="number" id="niRop" value="20"></div>
    <div class="fld"><label>Tồn tối đa</label><input class="inp" type="number" id="niMax" value="100"></div>
    <div class="fld"><label>Đơn giá (USD)</label><input class="inp" type="number" step="any" id="niPrice" value="1"></div>
    <div class="fld s2" style="display:flex;gap:14px;flex-wrap:wrap">${[['niLot','Quản lý lô'],['niExp','Có hạn dùng'],['niHz','Hàng nguy hiểm'],['niQc','Bắt buộc KTCL']].map(x=>`<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="${x[0]}"> ${x[1]}</label>`).join('')}</div></div>
    <div class="alert info mt12">Quy tắc mã: <b>A–Z, 0–9, dấu “-”</b>, 2–24 ký tự, không dấu, không khoảng trắng – dùng được cho mã vạch / QR / URL.</div>
    <div class="factions"><span></span><div class="r">${bp('md.edit','Lưu mặt hàng','mdAdd()','grn','fa-floppy-disk')}</div></div></div></div>`;
}
function mdAdd(){
  if(!can('md.edit'))return deny('md.edit');
  const v=id=>$('#'+id).value.trim();const code=v('niCode');
  if(!/^[A-Z0-9][A-Z0-9-]{1,23}$/.test(code))return toast('Mã hàng không hợp lệ: chỉ A–Z, 0–9 và “-”, không dấu / khoảng trắng','err');
  if(S.items.some(i=>i.code===code))return toast('Mã hàng đã tồn tại','err');
  if(!v('niName')||!v('niUom'))return toast('Nhập tên hàng và đơn vị tính','err');
  const min=+v('niMin'),rop=+v('niRop'),max=+v('niMax');if(!(min<=rop&&rop<=max))return toast('Phải thỏa: Tồn tối thiểu ≤ ROP ≤ Tồn tối đa','err');
  S.items.push({code,name:v('niName'),grp:v('niGrp'),uom:v('niUom'),wh:v('niWh'),min,rop,max,price:+v('niPrice')||0,abc:'C',lot:$('#niLot').checked?1:0,exp:$('#niExp').checked?1:0,hz:$('#niHz').checked?1:0,qc:$('#niQc').checked?1:0});
  audit('Thêm mặt hàng',code);toast(`Đã thêm <b>${esc(code)}</b>`);render();
}
function mdDel(code){
  if(!can('md.edit'))return deny('md.edit');
  if(S.stock.some(l=>l.item===code))return toast(`<b>${esc(code)}</b> đang có tồn kho – không được xóa`,'err');
  if(S.ledger.some(l=>l.item===code))return toast(`<b>${esc(code)}</b> đã phát sinh chứng từ – chỉ có thể ngừng sử dụng, không xóa`,'err');
  if(!confirm('Xóa mặt hàng '+code+'?'))return;S.items=S.items.filter(i=>i.code!==code);audit('Xóa mặt hàng',code);toast('Đã xóa '+esc(code));render();
}
function mdUom(){
  return `<div class="grid g64"><div class="twrap"><table class="t"><thead><tr><th>Đơn vị</th><th>Quy đổi</th><th>Đơn vị gốc</th><th>Ghi chú</th></tr></thead><tbody>${UOMS.map(u=>`<tr><td class="fw8">${esc(u.u)}</td><td class="tr">${typeof u.f==='number'?fmt(u.f,2):esc(u.f)}</td><td>${esc(u.base)}</td><td class="muted">${esc(u.note)}</td></tr>`).join('')}</tbody></table></div>
  <div class="card"><h3><i class="fa-solid fa-calculator"></i>Máy tính quy đổi</h3>
   <div class="fld"><label>Số bành SVR</label><input class="inp" type="number" value="576" oninput="$('#cv1').innerHTML=fmt(this.value*33.33,2)+' kg · '+fmt(this.value/36,1)+' pallet · '+fmt(this.value*33.33/1000,2)+' tấn'"></div><div class="alert ok mt12" id="cv1">${fmt(576*33.33,2)} kg · 16 pallet · ${fmt(576*33.33/1000,2)} tấn</div>
   <div class="form f2 mt12"><div class="fld"><label>Latex kg ướt</label><input class="inp" type="number" id="lw" value="10000" oninput="lxCalc()"></div><div class="fld"><label>DRC (%)</label><input class="inp" type="number" step="any" id="ld" value="60.2" oninput="lxCalc()"></div></div><div class="alert ok mt12" id="cv2">${fmt(6020)} kg khô</div></div></div>`;
}
function lxCalc(){$('#cv2').innerHTML=fmt((+$('#lw').value)*(+$('#ld').value)/100,1)+' kg khô'}
function mdLoc(){
  const cs=S.cells.filter(c=>whOK(c.wh));
  return `<div class="fbar"><span class="cntb">${cs.length} ô</span><span class="sp"></span><button class="btn pri" onclick="cellLabelsAll()"><i class="fa-solid fa-qrcode"></i>In tem QR ô</button></div>
  <div class="cells" style="grid-template-columns:repeat(auto-fill,minmax(190px,1fr))">${cs.map(c=>`<div class="card tc" style="padding:10px">${qrSvg(c.wh+'/'+c.id,96)}<div class="mono fw8" style="font-size:15px;margin-top:4px">${c.id}</div><small class="muted">${esc(WHO(c.wh).short)} · Khu ${esc(c.zone)} · ${cellTypeName(c.type)}<br>Sức chứa ${fmt(c.cap)} · ${cellUsed(c.id)?'<b class="green">Đang có hàng</b>':'Trống'}</small></div>`).join('')}</div>`;
}
function mdSrc(){
  return `<div class="twrap"><table class="t"><thead><tr><th>Mã</th><th>Tên</th><th>Loại</th><th class="tr">Diện tích (ha)</th><th class="tr">Số lô</th><th>Tọa độ</th><th>Kiểm tra phá rừng</th><th>EUDR</th></tr></thead><tbody>${SOURCES.map(s=>`<tr><td class="mono fw8">${s.id}</td><td>${esc(s.name)}</td><td>${esc(s.kind)}</td><td class="tr">${s.area?fmt(s.area,1):'—'}</td><td class="tr">${s.plots||'—'}</td><td>${s.lat?`${s.lat}°N, ${s.lng}°E`:'—'}</td><td class="muted">${esc(s.defor)}</td><td>${s.eudr==null?'—':s.eudr?'<span class="tag eudr">Đủ hồ sơ</span>':'<span class="tag noeudr">Thiếu ranh giới</span>'}</td></tr>`).join('')}</tbody></table></div>`;
}
function mdGrade(){
  const ks=['dirt','ash','vm','n','po','pri','color'];
  return `<div class="grid g2"><div class="card"><h3><i class="fa-solid fa-cubes"></i>Cao su khối SVR (TCVN 3769)</h3><div class="twrap"><table class="t" style="min-width:0"><thead><tr><th>Chỉ tiêu</th><th class="tc">SVR 3L</th><th class="tc">SVR 10</th></tr></thead><tbody>${ks.map(k=>`<tr><td>${SPEC_LABEL[k]}</td><td class="tc">${specTxt(SPECS.SVR3L[k])}</td><td class="tc">${specTxt(SPECS.SVR10[k])}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card"><h3><i class="fa-solid fa-droplet"></i>Mủ kem Latex HA (ISO 2004)</h3><div class="twrap"><table class="t" style="min-width:0"><thead><tr><th>Chỉ tiêu</th><th class="tc">Yêu cầu</th></tr></thead><tbody>${Object.keys(LATEX_SPEC).map(k=>`<tr><td>${LATEX_LABEL[k]}</td><td class="tc">${specTxt(LATEX_SPEC[k])}</td></tr>`).join('')}</tbody></table></div><div class="alert info mt12">Tiêu chuẩn được cấu hình – có thể thêm tiêu chuẩn riêng theo hợp đồng khách hàng.</div></div></div>`;
}
const SEA_ST={open:['Đang mở',''],closed:['Đã chốt','gray'],draft:['Chuẩn bị','warn']};
function mdSeason(){
  return `<div class="grid g64"><div class="card"><h3><i class="fa-solid fa-calendar-days"></i>Niên vụ / kỳ tồn đầu</h3>
   <div class="twrap"><table class="t" style="min-width:0"><thead><tr><th>Mã</th><th>Tên</th><th>Từ</th><th>Đến</th><th class="tr">Dòng tồn đầu</th><th class="tr">Giá trị</th><th>Trạng thái</th><th></th></tr></thead><tbody>${S.seasons.map(s=>`<tr><td class="mono fw8">${s.id}</td><td>${esc(s.name)}</td><td>${dmy(s.from)}</td><td>${dmy(s.to)}</td><td class="tr">${s.lines}</td><td class="tr">${money(s.value)}</td><td>${st(SEA_ST,s.status)}</td><td>${s.status==='open'?bp('sys.admin','Chốt kỳ',call('seaClose',s.id),'sm dng','fa-lock'):''}</td></tr>`).join('')}</tbody></table></div>
   <div class="alert warn mt12">Kỳ <b>đã chốt</b> không thể phát sinh chứng từ lùi ngày. Tồn cuối kỳ trước tự động thành tồn đầu kỳ sau.</div></div>
   <div class="card"><h3><i class="fa-solid fa-file-import"></i>Import tồn đầu kỳ từ file</h3>
    <ol style="margin:0 0 10px;padding-left:18px;line-height:1.7;font-size:13px"><li>Tải file mẫu CSV</li><li>Điền: mã hàng, số lô, mã ô, số lượng, hạn dùng</li><li>Chọn file → hệ thống kiểm tra từng dòng</li><li>Bấm <b>Ghi nhận</b> để tạo tồn đầu kỳ</li></ol>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="seaTemplate()"><i class="fa-solid fa-download"></i>Tải file mẫu</button><label class="btn pri" style="cursor:pointer"><i class="fa-solid fa-upload"></i>Chọn file CSV<input type="file" accept=".csv,text/csv" style="display:none" onchange="seaImport(this)"></label></div>
    <div id="impPrev" class="mt12">${IMPORT_ROWS?impPreview():''}</div></div></div>`;
}
function seaClose(id){if(!can('sys.admin'))return deny('sys.admin');if(!confirm('Chốt kỳ '+id+'? Sau khi chốt không thể sửa chứng từ trong kỳ.'))return;const s=S.seasons.find(x=>x.id===id);s.status='closed';s.lines=S.stock.length;s.value=Math.round(stockValue());const n=S.seasons.find(x=>x.status==='draft');if(n){n.status='open';n.lines=S.stock.length;n.value=s.value}audit('Chốt kỳ',id);toast(`Đã chốt ${id} – tồn cuối kỳ chuyển thành tồn đầu ${n?n.id:''}`);render()}
function seaTemplate(){downloadText('mau_ton_dau_ky.csv',toCSV([['ma_hang','so_lo','ma_o','so_luong','han_dung'],['KALI-60','','A-04','50',''],['NPK-16-16-8','NPK-2612-09','A-04','40',''],['THUOC-KING93','K93-2612-C','B-02','24','2028-12-01'],['SVR3L','LOT-SVR3L-1201','PA-06','144','']]))}
function seaImport(inp){
  const f=inp.files[0];if(!f)return;const rd=new FileReader();
  rd.onload=()=>{const lines=String(rd.result).replace(/^\ufeff/,'').split(/\r?\n/).filter(x=>x.trim());const rows=lines.slice(1).map(l=>l.split(/[,;]/).map(x=>x.trim().replace(/^"|"$/g,'')));
    IMPORT_ROWS=rows.map(r=>{const [code,lot,cell,qty,exp]=r;const it=S.items.find(i=>i.code===code);const c=CELL(cell);let err='';
      if(!it)err='Mã hàng không tồn tại';else if(!c)err='Mã ô không tồn tại';else if(c.wh!==it.wh)err='Ô không thuộc kho của mặt hàng';else if(!(+qty>0))err='Số lượng không hợp lệ';else if(it.lot&&!lot)err='Thiếu số lô';else if(it.exp&&!exp)err='Thiếu hạn dùng';else if(it.hz&&c.type!=='hz')err='Hàng nguy hiểm phải ở khu cách ly';
      return {code,lot,cell,qty:+qty,exp,err}});
    $('#impPrev').innerHTML=impPreview();};
  rd.readAsText(f,'utf-8');
}
function impPreview(){
  const ok=IMPORT_ROWS.filter(r=>!r.err).length;
  return `<div class="twrap"><table class="t" style="min-width:0"><thead><tr><th>Mã</th><th>Lô</th><th>Ô</th><th class="tr">SL</th><th>Kiểm tra</th></tr></thead><tbody>${IMPORT_ROWS.map(r=>`<tr><td class="mono">${esc(r.code)}</td><td class="mono">${esc(r.lot||'—')}</td><td>${esc(r.cell)}</td><td class="tr">${fmt(r.qty,2)}</td><td>${r.err?`<span class="st red">${esc(r.err)}</span>`:'<span class="st">Hợp lệ</span>'}</td></tr>`).join('')}</tbody></table></div>
  <div class="factions"><span class="muted">${ok}/${IMPORT_ROWS.length} dòng hợp lệ – dòng lỗi sẽ bị bỏ qua</span><div class="r">${bp('sys.admin','Ghi nhận tồn đầu kỳ','impCommit()','grn','fa-check')}</div></div>`;
}
function impCommit(){
  if(!can('sys.admin'))return deny('sys.admin');
  const ok=IMPORT_ROWS.filter(r=>!r.err);const doc='TDK-'+(S.seasons.find(s=>s.status==='open')||{id:'NV'}).id;
  ok.forEach(r=>{const it=IT(r.code);addStock({wh:it.wh,item:r.code,lot:r.lot||null,cell:r.cell,qty:r.qty,exp:r.exp||null,mfg:today(),src:'Tồn đầu kỳ'});post(doc,it.wh,r.code,r.lot||null,r.cell,r.qty,0,'Tồn đầu kỳ (import)')});
  audit('Import tồn đầu kỳ',`${ok.length} dòng`);IMPORT_ROWS=null;toast(`Đã ghi nhận ${ok.length} dòng tồn đầu kỳ (${doc})`);render();
}

/* =========================================================
   HỆ THỐNG
   ========================================================= */
RENDER.system = function(){
  const tab=tabOf('system','role');let b='';
  if(tab==='role')b=syRole();if(tab==='flow')b=syFlow();if(tab==='integ')b=syInteg();if(tab==='audit')b=syAudit();if(tab==='cfg')b=syCfg();
  return guide('Hướng dẫn hệ thống','Quyền được <b>khóa thật</b> trên từng nút thao tác – đổi vai trò ở góc phải để kiểm chứng. Mọi thao tác ghi vào <b class="r">nhật ký không thể xóa</b>.','system','ks')+
   pills('system',[{id:'role',name:'Vai trò & quyền'},{id:'flow',name:'Luồng duyệt'},{id:'integ',name:'Tích hợp'},{id:'audit',name:'Nhật ký thao tác'},{id:'cfg',name:'Cấu hình'}])+b;
};
function syRole(){
  return `<div class="twrap"><table class="t"><thead><tr><th>Quyền</th>${ROLES.map(r=>`<th class="tc" style="white-space:normal;min-width:84px;${r.id===ROLE?'background:#dbeafe;color:#1d4ed8':''}"><i class="fa-solid ${r.ico}"></i><br>${esc(r.name)}</th>`).join('')}</tr></thead><tbody>${PERM_LIST.map(p=>`<tr><td class="fw7">${p[1]} <small class="muted mono">${p[0]}</small></td>${ROLES.map(r=>`<td class="tc" style="${r.id===ROLE?'background:#eff6ff':''}">${PERMS[r.id].includes(p[0])?'<i class="fa-solid fa-circle-check green"></i>':'<i class="fa-regular fa-circle" style="color:#cbd5e1"></i>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="alert info mt12">Phân quyền theo <b>vai trò × kho</b>: thủ kho nông trường chỉ thấy và thao tác trên kho nông trường. Bản thật cấu hình được từng người dùng.</div>`;
}
function syFlow(){return `<div class="grid g2">${S.flows.map(f=>`<div class="card"><h3><i class="fa-solid fa-diagram-project"></i>${esc(f.doc)}</h3><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${f.steps.map((s,i)=>(i?'<i class="fa-solid fa-arrow-right muted"></i>':'')+`<span class="st blue" style="font-size:12px;padding:6px 10px">${i+1}. ${esc(s)}</span>`).join('')}</div><div class="alert warn mt12" style="margin-bottom:0">${esc(f.rule)}</div></div>`).join('')}</div>`}
function syInteg(){const m={ok:['Đang kết nối',''],warn:['Một phần','warn'],plan:['Giai đoạn sau','gray']};return `<div class="grid g3">${S.integrations.map(x=>`<div class="card"><h3><i class="fa-solid fa-plug${x.st==='ok'?'-circle-check green':x.st==='warn'?'-circle-exclamation orange':''}"></i>${esc(x.name)}</h3><p class="muted" style="margin:0 0 8px">${esc(x.info)}</p>${st(m,x.st)}</div>`).join('')}</div>
 <div class="alert info mt12">Ecotech 2A đã có sẵn các phân hệ <b>trạm cân, KCS, quản lý sản xuất, WebGIS/EUDR Trace</b> cho ngành cao su – kết nối WMS theo cùng một nền tảng dữ liệu.</div>`}
function syAudit(){return `<div class="twrap"><table class="t"><thead><tr><th>Thời gian</th><th>Người dùng</th><th>Thao tác</th><th>Chi tiết</th></tr></thead><tbody>${S.audit.slice(0,120).map(a=>`<tr><td class="nowrap">${dmy(a.t)}</td><td class="fw7">${esc(a.u)}</td><td>${esc(a.a)}</td><td class="muted">${esc(a.d)}</td></tr>`).join('')}</tbody></table></div>`}
function syCfg(){
  const c=S.cfg;
  return `<div class="grid g2"><div class="card"><h3><i class="fa-solid fa-sliders"></i>Tham số vận hành</h3><div class="form f2">
   <div class="fld"><label>Tiền tệ hiển thị</label><select class="sel" onchange="cfgSet('currency',this.value)"><option ${c.currency==='USD'?'selected':''}>USD</option><option ${c.currency==='LAK'?'selected':''}>LAK</option></select></div>
   <div class="fld"><label>Tỷ giá LAK / USD</label><input class="inp" type="number" value="${c.lak}" onchange="cfgSet('lak',+this.value)"></div>
   <div class="fld"><label>Ngưỡng duyệt chênh lệch kiểm kê (USD)</label><input class="inp" type="number" value="${c.varTier}" onchange="cfgSet('varTier',+this.value)"></div>
   <div class="fld"><label>Cảnh báo hết hạn trước (ngày)</label><input class="inp" type="number" value="${c.expWarn}" onchange="cfgSet('expWarn',+this.value)"></div>
   <div class="fld s2"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" ${c.qcRequiredTP?'checked':''} onchange="cfgSet('qcRequiredTP',this.checked?1:0)"> Thành phẩm phải qua KCS trước khi được xuất</label></div></div>
   <div class="alert warn mt12">Đơn vị tiền tệ cần thống nhất với kế toán đơn vị sử dụng (LAK / USD / VND) trong giai đoạn khảo sát.</div></div>
   <div class="card"><h3><i class="fa-solid fa-rotate-left"></i>Dữ liệu trình bày</h3><p class="muted">Mọi thao tác thử được lưu trên trình duyệt này. Khôi phục để trình bày lại từ đầu.</p><button class="btn dng" onclick="resetData()"><i class="fa-solid fa-rotate-left"></i>Khôi phục dữ liệu mẫu</button></div></div>`;
}
function cfgSet(k,v){if(!can('sys.admin'))return deny('sys.admin');S.cfg[k]=v;audit('Đổi cấu hình',`${k} = ${v}`);toast('Đã lưu cấu hình');render()}

/* =========================================================
   LỘ TRÌNH ÁP DỤNG
   ========================================================= */
const PHASES=[
  {n:0,t:'Khảo sát & chốt yêu cầu',w:'Tuần 1–2',ws:1,we:2,c:'#0ea5e9',ico:'fa-magnifying-glass',a:['Khảo sát 3 kho, quy trình nhập – xuất – kiểm kê hiện tại','Thu thập biểu mẫu, danh mục, mã hàng đang dùng','Chốt luồng duyệt, vai trò, ngưỡng giá trị','Chốt đơn vị tiền tệ & tích hợp ưu tiên'],o:'Tài liệu yêu cầu (BRD) được ký duyệt'},
  {n:1,t:'Cấu hình & chuẩn hóa danh mục',w:'Tuần 3–5',ws:3,we:5,c:'#16a34a',ico:'fa-database',a:['Chuẩn hóa mã hàng (không dấu, không khoảng trắng)','Thiết lập 12 nhóm hàng, quy đổi đơn vị, Min/ROP/Max','Vẽ sơ đồ kho, đánh mã ô','Cấu hình quyền & luồng duyệt'],o:'Hệ thống cấu hình theo đúng thực tế đơn vị'},
  {n:2,t:'Tồn đầu kỳ & dán QR ô',w:'Tuần 6–7',ws:6,we:7,c:'#ca8a04',ico:'fa-qrcode',a:['Kiểm kê toàn bộ 3 kho (đếm mù)','Import tồn đầu kỳ từ file','In & dán nhãn QR tại từng ô / kệ / bồn','Đối chiếu tồn với kế toán'],o:'Tồn đầu kỳ chính xác, ký biên bản'},
  {n:3,t:'Đào tạo theo vai trò & UAT',w:'Tuần 8–9',ws:8,we:9,c:'#7c3aed',ico:'fa-chalkboard-user',a:['Đào tạo 9 vai trò theo kịch bản thực tế','Thao tác trên điện thoại / máy tính bảng tại kho','Nghiệm thu chức năng (UAT) theo checklist','Chỉnh sửa theo góp ý'],o:'Biên bản UAT, người dùng tự thao tác được'},
  {n:4,t:'Chạy song song',w:'Tuần 10–13',ws:10,we:13,c:'#2563eb',ico:'fa-code-compare',a:['Vận hành đồng thời hệ thống & sổ sách cũ','Đối chiếu tồn hằng tuần','Kiểm kê ABC tuần đầu tiên trên hệ thống','Xử lý phát sinh, tinh chỉnh tham số'],o:'Chênh lệch giữa 2 cách ghi chép ≤ 0,5%'},
  {n:5,t:'Go-live & hỗ trợ sát',w:'Tuần 14–17',ws:14,we:17,c:'#dc2626',ico:'fa-rocket',a:['Ngừng sổ tay, vận hành 100% trên hệ thống','Kỹ sư hỗ trợ tại chỗ / từ xa','Báo cáo KPI hằng tuần cho Ban Giám đốc','Bàn giao tài liệu vận hành'],o:'Biên bản nghiệm thu đưa vào sử dụng'},
  {n:6,t:'Mở rộng tích hợp',w:'Tháng 5–6',ws:18,we:24,c:'#0f766e',ico:'fa-plug',a:['Trạm cân điện tử, KCS / Lab','Phần mềm sản xuất (mẻ → nhập kho tự động)','WebGIS / EUDR Trace vùng trồng','Kế toán: giá trị nhập – xuất – tồn'],o:'Dữ liệu liền mạch từ vùng trồng đến container'}
];
RENDER.roadmap = function(){
  const wk=Array.from({length:24},(_,i)=>i+1);
  return guide('Lộ trình áp dụng thực tế – ECOTECH 2A','Đây là <b>đề xuất</b> dựa trên kinh nghiệm triển khai của Ecotech 2A; thời gian và phạm vi sẽ <b class="r">tinh chỉnh sau khảo sát</b> tại kho nông trường và nhà máy.','roadmap','road')+
  `<div class="hero-main mb12" style="border-radius:16px;padding:20px 24px"><div class="eb">LỘ TRÌNH ĐỀ XUẤT · 17 TUẦN ĐẾN GO-LIVE · MỞ RỘNG THÁNG 5–6</div><h2 style="margin:6px 0">Từ khảo sát đến vận hành thật – có nghiệm thu từng giai đoạn</h2><p style="margin:0">Mỗi giai đoạn có đầu ra rõ ràng và biên bản ký xác nhận. Không “bật công tắc” một lần: chạy song song 4 tuần để đảm bảo số liệu khớp trước khi bỏ sổ sách cũ.</p></div>
  <div class="card mb12"><div class="road"><div class="tl">${PHASES.map((p,i)=>`<div class="ph" style="animation:popIn .5s ${i*.12}s both"><div class="dot" style="border-color:${p.c};color:${p.c}">${p.n}</div><div class="box"><div class="wk">${p.w}</div><b><i class="fa-solid ${p.ico}" style="color:${p.c}"></i> ${p.t}</b><ul>${p.a.map(x=>`<li>${x}</li>`).join('')}</ul><div class="out"><i class="fa-solid fa-flag"></i> ${p.o}</div></div></div>`).join('')}</div></div></div>
  <div class="card mb12"><h3><i class="fa-solid fa-chart-gantt"></i>Biểu đồ Gantt (tuần)</h3><div style="overflow-x:auto"><div class="gantt" style="min-width:1100px"><div class="gh" style="text-align:left;padding-left:10px">Giai đoạn</div>${wk.map(w=>`<div class="gh">T${w}</div>`).join('')}
   ${PHASES.map((p,i)=>`<div class="gn">GĐ${p.n}. ${p.t}</div><div style="grid-column:${p.ws+1} / ${p.we+2};padding:0 2px"><div class="gbar" style="background:${p.c};animation-delay:${i*.15}s">${p.w}</div></div>${wk.filter(w=>w<p.ws||w>p.we).length?'':''}`).join('')}
  </div></div></div>
  <div class="grid g2 mb12">
   <div class="card"><h3><i class="fa-solid fa-chalkboard-user"></i>Kế hoạch đào tạo theo vai trò</h3><div class="twrap"><table class="t" style="min-width:0"><thead><tr><th>Vai trò</th><th>Nội dung</th><th class="tr">Thời lượng</th></tr></thead><tbody>${[['Thủ kho (3 kho)','Nhập – kiểm đếm – cất ô – lấy hàng – đếm mù – quét QR','2 buổi + kèm cặp'],['Trưởng kho','Duyệt xuất / điều chuyển, phân bổ FEFO, duyệt chênh lệch, báo cáo','1,5 buổi'],['KCS / QC','Nhập kết quả, hạ cấp, COA, khóa lô, bồn latex','1 buổi'],['Kỹ thuật NT, Cơ khí, SX','Đề nghị xuất theo định mức, theo dõi phiếu','0,5 buổi'],['Bảo vệ cổng','Đối chiếu biển số – cont – chì, xác nhận ra cổng','0,5 buổi'],['Kinh doanh','Đơn xuất, đóng cont, hồ sơ EUDR','0,5 buổi'],['Ban Giám đốc','Dashboard KPI, duyệt vượt ngưỡng','0,5 buổi'],['Quản trị hệ thống','Danh mục, phân quyền, cấu hình, sao lưu','1 buổi']].map(r=>`<tr><td class="fw8">${r[0]}</td><td>${r[1]}</td><td class="tr">${r[2]}</td></tr>`).join('')}</tbody></table></div></div>
   <div class="card"><h3><i class="fa-solid fa-bullseye"></i>KPI mục tiêu sau go-live (đề xuất, thống nhất khi khảo sát)</h3><div class="tasks">${[['Độ chính xác tồn kho','≥ 99,5% theo kiểm kê luân phiên ABC'],['Lô xuất có COA + hồ sơ nguồn gốc','100%'],['Hàng nguy hiểm lưu đúng khu','100%'],['Xuất đúng FEFO','100% – hệ thống chọn lô'],['Kiểm kê nhóm A','Hằng tuần, không dừng kho'],['Báo cáo NXT tháng','Có ngay ngày 1, không tổng hợp tay']].map(x=>`<div class="task"><i class="fa-solid fa-circle-check green"></i><div class="bd"><b>${x[0]}</b><small>${x[1]}</small></div></div>`).join('')}</div></div>
  </div>
  <div class="grid g3 mb12">
   <div class="card"><h3><i class="fa-solid fa-list-check"></i>Checklist chuyển đổi dữ liệu</h3>${['Danh mục mặt hàng đã chuẩn hóa mã','Bảng quy đổi đơn vị đã duyệt','Danh sách ô / kệ / bồn & sức chứa','Danh sách nhà cung cấp, vùng trồng (tọa độ)','Tồn đầu kỳ theo lô – ô – hạn dùng','Người dùng & vai trò theo kho'].map(x=>`<label style="display:flex;gap:8px;padding:5px 0"><input type="checkbox"> ${x}</label>`).join('')}</div>
   <div class="card"><h3><i class="fa-solid fa-rocket"></i>Checklist go-live</h3>${['Biên bản UAT đã ký','Nhãn QR đã dán 100% ô','Thiết bị (điện thoại / máy in nhãn) sẵn sàng','Tồn hệ thống khớp thực tế ≥ 99,5%','Kênh hỗ trợ (hotline / nhóm chat) hoạt động','Quy trình dự phòng khi mất mạng'].map(x=>`<label style="display:flex;gap:8px;padding:5px 0"><input type="checkbox"> ${x}</label>`).join('')}</div>
   <div class="card"><h3><i class="fa-solid fa-headset"></i>Mô hình hỗ trợ</h3><div class="tasks"><div class="task"><div class="bd"><b>Hypercare 4 tuần sau go-live</b><small>Kỹ sư theo dõi hằng ngày, xử lý phát sinh nhanh</small></div></div><div class="task"><div class="bd"><b>Hỗ trợ từ xa</b><small>Hotline, nhóm chat, điều khiển từ xa</small></div></div><div class="task"><div class="bd"><b>Rà soát định kỳ</b><small>Đánh giá KPI hằng quý, đề xuất cải tiến</small></div></div></div></div></div>
  <div class="card"><h3><i class="fa-solid fa-triangle-exclamation"></i>Rủi ro & biện pháp</h3><div class="twrap"><table class="t"><thead><tr><th>Rủi ro</th><th>Mức</th><th>Biện pháp</th></tr></thead><tbody>${[['Tồn đầu kỳ sai lệch','Cao','Kiểm kê mù 100% trước go-live, đối chiếu kế toán, ký biên bản'],['Người dùng quen sổ tay, ngại thay đổi','Trung bình','Đào tạo theo vai trò, giao diện đơn giản như hệ thống đang dùng, chạy song song 4 tuần'],['Mạng internet tại nông trường yếu','Trung bình','Thiết kế nhẹ, hỗ trợ thao tác offline và đồng bộ lại'],['Mã hàng trùng / không chuẩn','Trung bình','Quy tắc mã bắt buộc, rà soát danh mục ở GĐ1'],['Thiếu dữ liệu vùng trồng cho EUDR','Cao','Ưu tiên tích hợp WebGIS, khóa lô tự động khi thiếu hồ sơ'],['Tích hợp phần mềm bên thứ ba chậm','Thấp','Tách GĐ6; WMS vận hành độc lập được, xuất file trong lúc chờ']].map(r=>`<tr><td class="fw8">${r[0]}</td><td><span class="st ${r[1]==='Cao'?'red':r[1]==='Trung bình'?'warn':'gray'}">${r[1]}</span></td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div>
   <div class="factions"><span class="muted">ECOTECH 2A · đề xuất lộ trình áp dụng</span><div class="r"><button class="btn pri" onclick="Present.open('road')"><i class="fa-solid fa-display"></i>Xem trình chiếu tổng kết</button></div></div></div>`;
};

/* =========================================================
   KHỞI ĐỘNG
   ========================================================= */
document.addEventListener('DOMContentLoaded',()=>{
  const fresh=load();
  $('#pages').innerHTML=PAGES.map(p=>`<section class="page" id="pg-${p.id}"></section>`).join('');
  initHeader();
  $('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
  document.addEventListener('keydown',e=>{{const pv=$('#pv');if(e.key==='Escape'&&!(pv&&pv.classList.contains('open')))closeModal()}});
  go(location.hash.slice(1)||'home');
  if(fresh)setTimeout(()=>toast('Dữ liệu mẫu đã sẵn sàng. Bấm <b>TRÌNH CHIẾU</b> để xem phần giới thiệu động.'),600);
});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h&&h!==PAGE&&RENDER[h])go(h)});
