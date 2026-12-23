/* =========================================================
   ECOTECH 2A WMS v1 – SƠ ĐỒ DÂY CHUYỀN (mặt bằng thiết bị)
   Vẽ theo bản vẽ công nghệ mẫu: mỗi thiết bị là một ô bấm được,
   tô màu theo trạng thái / mức phụ tùng / công suất.
   Quản lý trực tiếp trên sơ đồ; tab Thiết bị – Tài sản là thống kê.
   ========================================================= */
let MAP_LINE=null,EQM_COLOR='st',EQM_HL=null,EQM_ZOOM=0; /* 0 = vừa khung */

/* tọa độ [x,y,w,h] trên khung 1400 × 620 */
const EQM_LAYOUT = {
  CN:{w:1400,h:620,
    zones:[{t:'01 · TIẾP NHẬN – XỬ LÝ MỦ NƯỚC',x:20,y:40,w:200,h:540},{t:'02 · ĐÁNH ĐÔNG',x:240,y:40,w:330,h:540},
      {t:'04 · GIA CÔNG NHIỆT – LÒ SẤY',x:590,y:40,w:520,h:270},{t:'03 · GIA CÔNG CƠ (cán kéo – cán – băm)',x:590,y:330,w:520,h:250},
      {t:'05 · ÉP BÀNH – DÒ KIM LOẠI – ĐÓNG GÓI',x:1130,y:40,w:250,h:540}],
    items:{HTN1:[35,70,70,58],HTN2:[35,140,70,58],HTN3:[35,210,70,58],HTN4:[35,280,70,58],HTN5:[35,350,70,58],
      MQM1:[112,79,54,40],MQM2:[112,149,54,40],MQM3:[112,219,54,40],MQM4:[112,289,54,40],MQM5:[112,359,54,40],
      BQA1:[172,72,42,42,'c'],BQA2:[172,142,42,42,'c'],BQA3:[172,212,42,42,'c'],BQA4:[172,282,42,42,'c'],HTĐĐ:[35,430,180,46],
      MĐĐ:[255,75,300,490,'ditch'],
      QC1:[605,65,70,36],QC2:[685,65,70,36],QK:[765,65,70,36],QHL:[845,65,70,36],QN1:[925,65,70,36],QN2:[1005,65,70,36],
      SCS:[605,110,380,80,'oven'],XĐT:[605,200,120,36],ĐĐ1:[735,200,80,36],ĐĐ2:[825,200,80,36],
      CKCS:[605,380,80,56],BT1:[690,395,40,26],C1:[735,380,62,56],BT2:[800,395,32,26],C2:[835,380,62,56],BT3:[900,395,32,26],C3:[935,380,62,56],BT4:[1000,395,32,26],C4:[1035,380,62,56],
      CC:[1005,470,92,56],BC:[925,478,70,40],H7:[845,478,70,40],SR:[765,478,70,40],BT5:[695,485,60,26],
      VST:[1145,70,110,46],RB1:[1265,70,100,46],BTCLÔV:[1145,128,220,36],EK1:[1145,176,105,50],EK2:[1260,176,105,50],MCM:[1145,238,105,40],DKL:[1260,238,105,40],
      BTCLDĐ:[1145,290,220,32],W1:[1145,334,68,40],W2:[1221,334,68,40],W3:[1297,334,68,40],BTCL:[1145,386,220,30],BTCB:[1145,428,220,32]},
    kho:[1145,500,220,60],
    arrows:[[[212,300],[250,300]],[[558,408],[602,408]],[[1066,438],[1066,468]],[[693,498],[598,498],[598,150],[603,150]],[[987,150],[1143,146]],[[1255,462],[1255,498]]]},
  CT:{w:1400,h:620,
    zones:[{t:'01 · TIẾP NHẬN',x:20,y:40,w:150,h:540},{t:'03 · GIA CÔNG CƠ (cắt – cán – băm)',x:190,y:40,w:660,h:540},
      {t:'04 · GIA CÔNG NHIỆT – LÒ SẤY',x:870,y:40,w:510,h:220},{t:'05 · ÉP BÀNH – DÒ KIM LOẠI – ĐÓNG GÓI',x:870,y:280,w:510,h:300}],
    items:{H1:[35,75,120,56],BTTL1:[35,145,120,30],CM1:[35,190,120,56],
      H2:[205,75,80,50],BTTL2:[295,85,90,30],CM2:[395,75,80,50],CM3:[485,75,80,50],H3:[575,75,55,50,'c'],H4:[640,75,55,50,'c'],VT1:[705,80,60,40],VT2:[775,80,60,40],
      'C3T510-1':[205,165,75,50],BT1:[285,177,32,26],'C510-1':[322,165,65,50],BT2:[392,177,32,26],'C510-2':[429,165,65,50],BT3:[499,177,32,26],CC1:[536,165,80,50],BC1:[626,172,65,36],H5:[701,172,65,36],
      'C3T510-2':[205,260,75,50],BT4:[285,272,32,26],'C510-3':[322,260,65,50],BT5:[392,272,32,26],'C510-4':[429,260,65,50],BT6:[499,272,32,26],'C510-5':[536,260,65,50],BT7:[606,272,32,26],CC2:[643,260,80,50],
      BC2:[205,350,65,36],H6:[280,350,65,36],VTN:[355,350,80,36],SR:[445,350,80,36],
      QC1:[885,70,70,34],QC2:[963,70,70,34],QK:[1041,70,70,34],QHL:[1119,70,70,34],QN1:[1197,70,70,34],QN2:[1275,70,70,34],
      SCS:[885,115,380,70,'oven'],TKM1:[1275,115,45,40],TKM2:[1325,115,45,40],XĐT:[885,195,110,34],ĐĐ1:[1005,195,80,34],ĐĐ2:[1095,195,80,34],
      VST:[885,310,110,44],RB1:[1005,310,100,44],BTCLÔV:[1115,310,250,44],EK1:[885,370,110,50],EK2:[1005,370,110,50],MCM:[1125,375,110,40],DKL:[1245,375,120,40],
      W1:[885,440,80,40],W2:[975,440,80,40],BTCB:[1065,440,150,40],RB2:[1225,440,140,40]},
    kho:[885,500,480,56],
    arrows:[[[155,218],[178,218],[178,100],[203,100]],[[838,368],[858,368],[858,150],[883,150]],[[1270,188],[1270,306]],[[1125,482],[1125,498]]]},
  LT:{w:1400,h:470,
    zones:[{t:'01 · TIẾP NHẬN – LỌC – LẮNG',x:20,y:40,w:380,h:420},{t:'02 · LY TÂM',x:420,y:40,w:560,h:420},{t:'03 · ỔN ĐỊNH – TỒN TRỮ',x:1000,y:40,w:380,h:420}],
    items:{HTN:[35,75,350,40],MBM:[35,130,80,44],MBH:[125,130,80,44],BKA:[215,130,80,44,'c'],
      BTN1:[35,200,62,80],BTN2:[105,200,62,80],BTN3:[175,200,62,80],BTN4:[245,200,62,80],BTN5:[315,200,62,80],
      MLT1:[440,80,110,80,'c'],MLT2:[570,80,110,80,'c'],MLT3:[700,80,110,80,'c'],MLT4:[830,80,110,80,'c'],
      MLT5:[440,230,110,80,'c'],MLT6:[570,230,110,80,'c'],MLT7:[700,230,110,80,'c'],MLT8:[830,230,110,80,'c'],
      QLM1:[465,168,60,26],QLM2:[595,168,60,26],QLM3:[725,168,60,26],QLM4:[855,168,60,26],QLM5:[465,318,60,26],QLM6:[595,318,60,26],QLM7:[725,318,60,26],QLM8:[855,318,60,26],
      QLM9:[440,400,70,30],QLM10:[520,400,70,30],BCA:[620,395,110,40],MBB:[740,395,110,40,'c'],
      BTC1:[1015,75,170,50],BTC2:[1195,75,170,50],
      BTT1:[1015,150,64,90,'tank'],BTT2:[1087,150,64,90,'tank'],BTT3:[1159,150,64,90,'tank'],BTT4:[1231,150,64,90,'tank'],BTT5:[1303,150,64,90,'tank'],
      BTT6:[1015,260,64,90,'tank'],BTT7:[1087,260,64,90,'tank'],BTT8:[1159,260,64,90,'tank'],BTT9:[1231,260,64,90,'tank'],BTT10:[1303,260,64,90,'tank']},
    kho:[1015,390,350,50],
    arrows:[[[379,240],[436,240]],[[942,200],[1012,200]],[[1190,352],[1190,388]]]},
  CH:{w:1400,h:620,
    zones:[{t:'02 · TRẠM CÂN',x:20,y:40,w:320,h:260},{t:'KC · PHÒNG KCS – THÍ NGHIỆM',x:20,y:320,w:320,h:260},
      {t:'03 · KHO THÀNH PHẨM – XUẤT HÀNG',x:360,y:40,w:400,h:260},{t:'TI · TIỆN ÍCH: ĐIỆN – KHÍ NÉN – NƯỚC',x:360,y:320,w:620,h:260},
      {t:'XL · XỬ LÝ NƯỚC THẢI',x:780,y:40,w:600,h:260}],
    items:{CANOTO:[35,80,290,70],'PLC-CAN':[35,165,140,50],'CAM-CAN':[185,165,140,50],
      MOONEY:[35,360,140,50],PRI:[185,360,140,50],LONUNG:[35,425,140,50],CANPT:[185,425,140,50],LOVI:[35,490,290,50],
      XN1:[375,80,180,60],XN2:[565,80,180,60],'LOG-KHO':[375,160,370,50],
      TBA:[375,360,140,60],MPD:[525,360,140,60],MNK1:[675,360,140,60],MNK2:[825,360,140,60],BONGAS:[375,440,190,80,'tank'],BONNH3:[575,440,190,80,'tank'],BOMNUOC:[775,440,190,80],
      MTK1:[795,80,135,80,'c'],MTK2:[940,80,135,80,'c'],MEB:[1085,80,135,80],QTTD:[1230,80,135,80]},
    kho:[375,225,370,56],arrows:[]}
};

function eqmOpen(dc,id){MAP_LINE=dc;EQM_HL=id||null;if(typeof Present!=='undefined'&&Present.close)try{Present.close()}catch(e){}closeModal();go('map')}
function eqmWorst(e){const ps=eqParts(e);return ps.length?ps.reduce((a,p)=>partPct(p)>partPct(a)?p:a):null}
function eqmCls(e){
  if(EQM_COLOR==='st')return 's-'+e.status;
  if(EQM_COLOR==='part'){const w=eqmWorst(e);if(!w)return 'p-none';const x=partPct(w);return x>=100?'p-red':x>=90?'p-warn':x>=75?'p-blue':'p-ok'}
  const hp=eqHp(e);return hp>=75?'h-4':hp>=30?'h-3':hp>=10?'h-2':hp>0?'h-1':'p-none';
}
function eqmBox(e,r){
  const [x,y,w,h,shape]=r;const hp=eqHp(e);const wst=eqmWorst(e);const wp=wst?partPct(wst):0;
  const ms=eqMotors(e);const mWarn=ms.some(m=>m.st==='warn');const due=inspNext(e);const dueSoon=due&&daysTo(due)<=30;
  const tip=`${e.sym} – ${e.name}\nTrạng thái: ${EQ_ST[e.status][0]}${hp?`\nĐộng cơ: ${ms.length} · ${fmt(hp,1)} HP`:''}${wst?`\nPhụ tùng nặng nhất: ${IT(wst.it).name} – ${fmt(wp,0)}%`:''}${e.fixed?'\nThiết bị cố định (không thay thế theo giờ chạy)':''}${due?`\nKiểm định tiếp: ${dmy(due)}`:''}`;
  const small=w<70||h<46;
  return `<div class="eqb ${eqmCls(e)} ${shape?'sh-'+shape:''} ${e.fixed?'fixed':''} ${EQM_HL===e.id?'hl':''}" data-eq="${esc(e.id)}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" title="${esc(tip)}" onclick="${call('eqModal',e.id)}">
    <b>${esc(e.sym)}</b>${small?'':`<small>${esc(e.name.split('(')[0].slice(0,w>150?60:22))}</small>`}
    ${shape==='ditch'?`<span class="eqb-big">${e.grp>1?e.grp+' mương':''}<br><small>${esc(e.spec||'').slice(0,60)}</small></span>`:''}
    ${shape==='oven'?`<span class="eqb-oven">${'<i></i>'.repeat(e.name.includes('28')?28:21)}</span>`:''}
    <span class="eqb-ic">${hp&&!small?`<em><i class="fa-solid fa-bolt"></i>${fmt(hp,hp<10?1:0)}</em>`:''}${wp>=90?`<em class="${wp>=100?'r':'w'}"><i class="fa-solid fa-gear"></i>${small?'':fmt(wp,0)+'%'}</em>`:''}${mWarn?'<em class="w"><i class="fa-solid fa-temperature-high"></i></em>':''}${dueSoon?'<em class="b"><i class="fa-solid fa-clipboard-check"></i></em>':''}</span>
  </div>`;
}
function eqmArrow(pts){
  const d='M'+pts.map(p=>p.join(' ')).join(' L');return `<path d="${d}" marker-end="url(#eqmA)"/>`;
}
function eqmPage(){
  const dc=MAP_LINE,L=LN(dc),Y=EQM_LAYOUT[dc];const es=lineEqs(dc);const st=lineStats(dc);
  const placed=new Set(Object.keys(Y.items));const extra=es.filter(e=>!placed.has(e.sym));
  let boxes=es.filter(e=>placed.has(e.sym)).map(e=>eqmBox(e,Y.items[e.sym])).join('');
  extra.forEach((e,k)=>{boxes+=eqmBox(e,[20+k*92,588-0,86,30])});
  const ps=st.ps;const parts=[...new Set(ps.map(p=>p.it))].map(it=>{const list=ps.filter(p=>p.it===it);const need=list.filter(p=>partPct(p)>=75).reduce((a,p)=>a+p.q,0);return {it,inst:list.reduce((a,p)=>a+p.q,0),need,av:availOf(it,'VTNM'),worst:Math.max(...list.map(partPct))}}).sort((a,b)=>b.worst-a.worst);
  const todo=[];
  es.forEach(e=>{if(e.status==='fault')todo.push([0,e,'red','fa-triangle-exclamation','Hỏng – chờ sửa',e.note||'']);
    else if(e.status==='maint')todo.push([1,e,'warn','fa-screwdriver-wrench','Đang bảo trì',e.note||'']);
    eqParts(e).filter(p=>partPct(p)>=90).forEach(p=>todo.push([partPct(p)>=100?1:2,e,partPct(p)>=100?'red':'warn','fa-gear',`${IT(p.it).name.split('(')[0]} – ${fmt(partPct(p),0)}%`,`Tồn kho ${fmt(availOf(p.it,'VTNM'))} ${IT(p.it).uom}`]));
    eqMotors(e).filter(m=>m.st==='warn').forEach(m=>todo.push([2,e,'warn','fa-temperature-high',`Động cơ ${m.id} ${fmt(m.hp,1)} HP rung / nóng`,'Theo dõi, chuẩn bị động cơ dự phòng']));
    const d=inspNext(e);if(d&&daysTo(d)<=30)todo.push([3,e,'blue','fa-clipboard-check',`Kiểm định đến hạn ${dmy(d)}`,e.insp[0]])});
  todo.sort((a,b)=>a[0]-b[0]);
  const C={st:[['s-run','Đang chạy'],['s-maint','Bảo trì'],['s-fault','Hỏng'],['s-idle','Dừng chờ']],part:[['p-ok','Phụ tùng tốt'],['p-blue','≥75% theo dõi'],['p-warn','≥90% sắp hạn'],['p-red','Quá hạn'],['p-none','Không có phụ tùng thay']],hp:[['h-1','< 10 HP'],['h-2','10–30 HP'],['h-3','30–75 HP'],['h-4','≥ 75 HP'],['p-none','Không động cơ']]}[EQM_COLOR];
  return `<div class="grid g5 mb12">
    <div class="kpi blue"><i class="fa-solid ${L.ico}"></i><div><small>${esc(L.short)}</small><strong>${st.es.length}</strong><span>thiết bị · ${esc(L.cap)}</span></div></div>
    <div class="kpi grn"><i class="fa-solid fa-bolt"></i><div><small>Động cơ</small><strong>${st.ms.length}</strong><span>tổng ${fmt(st.hp,0)} HP ≈ ${fmt(hpKw(st.hp),0)} kW</span></div></div>
    <div class="kpi ${st.es.some(e=>e.status==='fault')?'red':'grn'}"><i class="fa-solid fa-circle-play"></i><div><small>Đang chạy</small><strong>${st.run}/${st.es.length}</strong><span>${st.es.filter(e=>e.status==='fault').length} hỏng · ${st.es.filter(e=>e.status==='maint').length} bảo trì</span></div></div>
    <div class="kpi yel"><i class="fa-solid fa-gear"></i><div><small>Phụ tùng ≥ 90%</small><strong>${ps.filter(p=>partPct(p)>=90).length}</strong><span>trên ${ps.length} vị trí lắp</span></div></div>
    <div class="kpi pur"><i class="fa-solid fa-boxes-stacked"></i><div><small>Mã phụ tùng thiếu</small><strong>${parts.filter(p=>p.need>p.av).length}</strong><span>tồn kho không đủ thay</span></div></div></div>
  <div class="map-tool">
   <span class="fw7">Tô màu theo:</span>${[['st','Trạng thái'],['part','Mức phụ tùng'],['hp','Công suất']].map(o=>`<label class="fw7" style="display:flex;gap:5px;align-items:center"><input type="radio" name="eqmc" ${EQM_COLOR===o[0]?'checked':''} onchange="EQM_COLOR='${o[0]}';render()"> ${o[1]}</label>`).join('')}
   <span style="flex:1"></span>
   <input class="inp" style="min-width:220px" id="eqmQ" placeholder="Tìm ký hiệu: C1, MLT6, CC…" onkeydown="if(event.key==='Enter')eqmFind(this.value)"><button class="btn pri" onclick="eqmFind($('#eqmQ').value)"><i class="fa-solid fa-magnifying-glass"></i>Tìm</button>
   <button class="btn" onclick="eqmZoom(-.1)"><i class="fa-solid fa-magnifying-glass-minus"></i></button><span class="fw8" id="eqmZl">${EQM_ZOOM?Math.round(EQM_ZOOM*100)+'%':'Vừa khung'}</span><button class="btn" onclick="eqmZoom(.1)"><i class="fa-solid fa-magnifying-glass-plus"></i></button><button class="btn" onclick="EQM_ZOOM=0;render()" title="Vừa khung"><i class="fa-solid fa-expand"></i></button>
   <button class="btn outg" onclick="${call('go','equip','line')}"><i class="fa-solid fa-chart-column"></i>Thống kê thiết bị</button>
  </div>
  <div class="legend">${C.map(c=>`<span class="lg"><span class="sw eqb ${c[0]}" style="position:static"></span>${c[1]}</span>`).join('')}
   <span class="lg"><i class="fa-solid fa-bolt" style="color:#b45309"></i> HP động cơ</span><span class="lg"><i class="fa-solid fa-gear red"></i> Phụ tùng ≥ 90%</span><span class="lg"><i class="fa-solid fa-temperature-high orange"></i> Động cơ rung / nóng</span><span class="lg"><i class="fa-solid fa-clipboard-check blue"></i> Kiểm định ≤ 30 ngày</span><span class="lg"><span class="sw" style="background:repeating-linear-gradient(45deg,#e2e8f0 0 4px,#f8fafc 4px 8px);border:1px solid #94a3b8"></span>Thiết bị cố định</span></div>
  <div class="eqm-grid">
   <div class="map-wrap" id="eqmWrap"><div class="map eqm" id="eqmEl" data-w="${Y.w}" data-h="${Y.h}" style="width:${Y.w}px;height:${Y.h}px;transform:scale(${EQM_ZOOM||1})">
    ${Y.zones.map(z=>`<div class="zone" style="left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px;border-color:${L.color}55"><span class="zt" style="background:${L.color}">${esc(z.t)}</span></div>`).join('')}
    <svg class="eqm-arr" width="${Y.w}" height="${Y.h}"><defs><marker id="eqmA" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto"><path d="M0 0 L12 6 L0 12z" fill="#0ea5e9"/></marker></defs>${Y.arrows.map(eqmArrow).join('')}</svg>
    ${boxes}
    ${Y.kho?`<div class="eqm-kho" style="left:${Y.kho[0]}px;top:${Y.kho[1]}px;width:${Y.kho[2]}px;height:${Y.kho[3]}px" onclick="MAP_LINE=null;openMap('TPNM')"><i class="fa-solid fa-warehouse"></i><div><b>${dc==='LT'?'XUẤT LATEX – PHUY / BỒN XE':'KHO THÀNH PHẨM'}</b><small>Bấm để mở sơ đồ kho thành phẩm</small></div></div>`:''}
    <div class="eqm-title"><i class="fa-solid ${L.ico}"></i> ${esc(L.name)} · ${esc(L.cap)}<small>Bố trí theo bản vẽ công nghệ mẫu – cập nhật theo mặt bằng thực tế sau khảo sát</small></div>
   </div></div>
   <div class="eqm-side">
    <div class="card"><h3><i class="fa-solid fa-list-check"></i>Cần xử lý trên dây chuyền<span class="sp"></span><span class="cntb">${todo.length}</span></h3>
     <div class="tasks" style="max-height:300px;overflow:auto">${todo.length?todo.map(t=>`<div class="task ${t[2]==='red'?'red':t[2]==='warn'?'warn':''}" style="cursor:pointer" onclick="${call('eqmFind',t[1].sym)}"><span class="dot"></span><i class="fa-solid ${t[3]} muted"></i><div class="bd"><b>${esc(t[1].sym)} · ${esc(t[4])}</b><small>${esc(t[1].name)}${t[5]?' · '+esc(t[5]):''}</small></div></div>`).join(''):'<div class="muted">Không có việc tồn đọng.</div>'}</div></div>
    <div class="card mt12"><h3><i class="fa-solid fa-boxes-stacked"></i>Phụ tùng dự phòng cho dây chuyền</h3>
     <div class="twrap" style="max-height:260px"><table class="t"><thead><tr><th>Phụ tùng</th><th class="tr">Cần thay</th><th class="tr">Tồn</th></tr></thead><tbody>
     ${parts.map(p=>`<tr><td><b class="mono" style="font-size:12px">${esc(p.it)}</b><br><small class="muted">${esc(IT(p.it).name.split('(')[0])} · đang lắp ${fmt(p.inst)}</small></td><td class="tr ${p.need?'fw8':''}">${fmt(p.need)}</td><td class="tr nowrap ${p.need>p.av?'red fw8':''}">${fmt(p.av)} ${esc(IT(p.it).uom)}</td></tr>`).join('')}</tbody></table></div>
     <div class="muted mt12" style="font-size:12px">Bấm một thiết bị trên sơ đồ để xem động cơ, phụ tùng đang lắp, giờ chạy, hạn thay, lịch sử và tạo phiếu xuất thay thế.</div></div>
   </div>
  </div>`;
}
function eqmFind(q){
  const K=String(q||'').trim().toUpperCase();if(!K)return;
  const all=S.eq||[];const e=all.find(x=>x.dc===MAP_LINE&&x.sym.toUpperCase()===K)||all.find(x=>x.sym.toUpperCase()===K)||all.find(x=>x.id.toUpperCase()===K)||all.find(x=>x.sym.toUpperCase().includes(K)||x.name.toUpperCase().includes(K));
  if(!e)return toast('Không tìm thấy thiết bị “'+esc(q)+'”','err');
  MAP_LINE=e.dc;EQM_HL=e.id;render();toast(`Đã định vị <b>${esc(e.sym)}</b> – ${esc(e.name)} trên ${esc(LN(e.dc).short)}`);
}

/* ---- gắn vào trang Sơ đồ kho ---- */
(function(){
  const orig=RENDER.map;
  RENDER.map=function(){
    if(!MAP_LINE)return orig();
    return guide('Hướng dẫn sơ đồ dây chuyền','Mỗi ô là <b>một thiết bị</b> đặt đúng vị trí trên mặt bằng. Tô màu theo <b>trạng thái</b>, <b>mức hao mòn phụ tùng</b> hoặc <b>công suất động cơ</b>. <b class="r">Bấm vào thiết bị</b> để xem động cơ, phụ tùng đang lắp, định mức giờ chạy, hạn thay, tồn kho và tạo phiếu xuất thay thế.','map','tb-line')+mapPills()+eqmPage();
  };
  const origAfter=window.afterMap;
  window.afterMap=function(){
    if(!MAP_LINE)return origAfter&&origAfter();
    eqmFit();
    if(EQM_HL){const w=$('#eqmWrap'),el=$(`.eqb[data-eq="${EQM_HL}"]`);if(w&&el)w.scrollTo({left:Math.max(0,el.offsetLeft*(+w.dataset.z||1)-300),top:Math.max(0,el.offsetTop*(+w.dataset.z||1)-200),behavior:'smooth'});setTimeout(()=>{EQM_HL=null},6000)}
  };
  const origWh=window.mapWh;window.mapWh=function(w){MAP_LINE=null;origWh(w)};
  const origOpen=window.openMap;window.openMap=function(w,c){MAP_LINE=null;origOpen(w,c)};
})();
function mapPills(){
  return `<div class="pills" style="margin-bottom:10px">${WAREHOUSES.map((w,i)=>(i?'<span class="bar"></span>':'')+`<button class="${!MAP_LINE&&w.id===MAP_WH?'active':''}" onclick="${call('mapWh',w.id)}"><i class="fa-solid ${w.ico}"></i> ${esc(w.name)}</button>`).join('')}${linePills()}</div>`;
}
function linePills(){
  return `<span class="pills-sep"><i class="fa-solid fa-industry"></i> Dây chuyền</span>${LINES.map((l,i)=>(i?'<span class="bar"></span>':'')+`<button class="${MAP_LINE===l.id?'active':''}" onclick="${call('eqmOpen',l.id)}"><i class="fa-solid ${l.ico}"></i> ${esc(l.short)}</button>`).join('')}`;
}

function eqmFit(){
  const w=$('#eqmWrap'),el=$('#eqmEl');if(!w||!el)return;
  const W=+el.dataset.w,H=+el.dataset.h;const z=EQM_ZOOM||Math.min(1.2,(w.clientWidth-6)/W);
  el.style.transform=`scale(${z})`;w.style.height=Math.ceil(EQM_ZOOM?Math.min(H*z+8,760):H*z+8)+'px';w.style.overflow=EQM_ZOOM?'auto':'hidden';w.dataset.z=z;
}
function eqmZoom(d){const w=$('#eqmWrap');const cur=EQM_ZOOM||+(w&&w.dataset.z)||1;EQM_ZOOM=Math.max(.5,Math.min(1.6,+(cur+d).toFixed(2)));render()}
window.addEventListener&&window.addEventListener('resize',()=>{if(typeof PAGE!=='undefined'&&PAGE==='map'&&MAP_LINE)eqmFit()});
