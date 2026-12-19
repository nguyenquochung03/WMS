/* =========================================================
   TRUY XUẤT NGUỒN GỐC & EUDR – quy trình thật
   Vùng trồng → Thu gom & cân → Tiếp nhận NL → Mẻ sản xuất → KCS & COA → Nhập kho TP → Xuất hàng
   Truy ngược (lô / pallet / đơn / container → vùng trồng) và truy xuôi (vùng trồng / lô NL → khách hàng)
   ========================================================= */
let TR_Q = 'LOT-SVR3L-0726', TR_LOT = null, TR_STEP = 'plot', TR_SCOPE = 'src', TR_HIST = [];
const TX_FACTORY = {name:'Nhà máy chế biến cao su', lat:15.12, lng:105.80};
const TX_CHEM = ['AXIT-FORMIC','NATRI-BISULFIT','NH3-LONG','DAP-LATEX'];
const TX_STEPS = [
  ['plot','Vùng trồng','fa-map-location-dot'],
  ['collect','Thu gom & cân','fa-scale-balanced'],
  ['raw','Tiếp nhận NL','fa-bucket'],
  ['batch','Mẻ sản xuất','fa-industry'],
  ['qc','KCS & COA','fa-flask-vial'],
  ['store','Nhập kho TP','fa-warehouse'],
  ['ship','Xuất hàng','fa-ship']
];
const txH = s => { let x = 2166136261; for (const c of String(s)) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return x >>> 0; };
const txAdd = (d, n) => { const t = new Date(d + 'T00:00:00'); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); };
const txCus = i => (i.purpose || '').split(' · ').slice(1).join(' · ') || i.dept || '—';

/* ---------- dữ liệu suy ra cho lô nguyên liệu (phiếu cân, xe, đội cạo, lô cạo) ---------- */
function txRaw(r){
  const h = txH(r.id), s = SRC(r.src) || {plots:3}, n = Math.max(1, s.plots || 3);
  const code = r.src.replace(/^(VT|TM)-/, ''), small = /^TM/.test(r.src), dong = /đông/i.test(r.type);
  const plots = [...new Set([h % n + 1, (h >> 5) % n + 1, (h >> 9) % n + 1])].slice(0, small ? 1 : 3).map(x => `${code}/L${String(x).padStart(2, '0')}`);
  const tare = (small ? 2400 : 7800) + h % 500;
  return {
    ticket: 'PC-' + r.id.slice(3), time: `${r.date} ${String(5 + h % 4).padStart(2, '0')}:${String(h % 60).padStart(2, '0')}`,
    truck: `${small ? 'Xe tải' : dong ? 'Xe ben' : 'Xe bồn'} ${['CPS', 'SLV', 'PKS'][h % 3]}-${1000 + h % 8999}`,
    team: small ? `Trạm thu mua ${code}` : `Đội cạo ${code}-${1 + h % 4}`, tappers: small ? 4 + h % 6 : 38 + h % 40,
    plots, gross: r.kg + tare, tare, dong,
    tank: dong ? `Bãi mủ đông B${1 + h % 4}` : `Hồ tiếp nhận H${1 + h % 6}`,
    nh3: dong ? null : +(0.02 + (h % 6) / 100).toFixed(2), dirt: +((dong ? 1.6 : 0.3) + (h % 7) / 10).toFixed(1),
    drcM: dong ? 'Cắt mẫu – sấy khô' : 'Vi sóng (microwave)'
  };
}

/* ---------- ngữ cảnh đầy đủ của một lô thành phẩm ---------- */
function txCtx(lot){
  const b = S.batches.find(x => x.out === lot);
  const raws = b ? b.src.map(id => S.rawLots.find(r => r.id === id)).filter(Boolean) : [];
  const qc = S.qc.find(x => x.lot === lot);
  const latex = (b && /latex/i.test(b.line)) || /^LTX/.test(lot);
  const ls = S.stock.filter(l => l.lot === lot);
  const item = qc?.item || ls[0]?.item || (latex ? 'LATEX-HA' : b && /10/.test(b.line) ? 'SVR10' : 'SVR3L');
  const rcs = S.receipts.filter(r => r.type === 'SX' && r.lines.some(l => l.lot === lot));
  const ledIn = S.ledger.filter(l => l.lot === lot && l.qin > 0);
  const ships = S.issues.filter(i => i.lines.some(l => (l.picks || []).some(p => p.lot === lot))).map(i => ({
    i, qty: i.lines.reduce((a, l) => a + (l.picks || []).filter(p => p.lot === lot).reduce((x, p) => x + p.qty, 0), 0), done: i.status === 'done'
  }));
  const srcs = [...new Set(raws.map(r => r.src))].map(SRC).filter(Boolean);
  const wet = raws.reduce((a, r) => a + r.kg, 0), rawDry = raws.reduce((a, r) => a + r.kg * r.drc / 100, 0);
  const qty = b?.qty || rcs.reduce((a, r) => a + r.lines.filter(l => l.lot === lot).reduce((x, l) => x + (l.act || 0), 0), 0) || ls.reduce((a, l) => a + l.qty, 0);
  const kgPer = latex ? 1 : 33.33, tpKg = qty * kgPer, tpDry = latex ? tpKg * ((qc?.res?.drc) || 60) / 100 : tpKg;
  const yld = rawDry ? tpDry / rawDry * 100 : 0;
  const inStock = ls.reduce((a, l) => a + l.qty, 0);
  const shipped = ships.filter(s => s.done).reduce((a, s) => a + s.qty, 0);
  const pending = ships.filter(s => !s.done).reduce((a, s) => a + s.qty, 0);
  const share = srcs.map(s => {const d = raws.filter(r => r.src === s.id).reduce((a, r) => a + r.kg * r.drc / 100, 0); return {s, dry:d, pct: rawDry ? d / rawDry * 100 : 0}});
  const held = ls.some(l => l.status === 'hold') || qc?.verdict === 'hold';
  const coaOK = !!(qc && qc.verdict === 'pass' && qc.coa);
  const allGeo = srcs.length > 0 && srcs.every(s => s.geo), allDef = srcs.length > 0 && srcs.every(s => s.eudr), allLeg = srcs.length > 0 && srcs.every(s => s.legal);
  const eu = allGeo && allDef && allLeg;
  const yieldOK = yld >= 95 && yld <= 100.5;
  const complete = srcs.length > 0 && raws.length > 0 && !!b;
  const cells = [...new Set([...ls.map(l => l.cell), ...ledIn.map(l => l.cell), ...rcs.flatMap(r => r.lines.filter(l => l.lot === lot).map(l => l.cell))].filter(Boolean))];
  const chems = b ? S.issues.filter(i => i.type === 'CAP' && i.date <= b.date && i.date >= txAdd(b.date, -6) && i.lines.some(l => TX_CHEM.includes(l.item))) : [];
  const gates = [
    ['Chuỗi dữ liệu liền mạch vùng trồng → lô', complete, complete ? `${srcs.length} vùng · ${raws.length} lô NL · mẻ ${b.id}` : 'Thiếu mắt xích dữ liệu'],
    ['Cân bằng khối lượng 95–100%', yieldOK, rawDry ? `Hiệu suất thu hồi ${fmt(yld, 1)}%` : 'Chưa có số liệu nguyên liệu'],
    ['KCS đạt & đã cấp COA', coaOK, coaOK ? qc.coa : qc ? (qc.note || 'Chưa cấp COA') : 'Chờ kiểm nghiệm'],
    ['100% nguyên liệu có polygon vùng trồng', allGeo, allGeo ? `${srcs.length}/${srcs.length} vùng có ranh giới` : `${srcs.filter(s => !s.geo).map(s => s.id).join(', ')} chưa có ranh giới`],
    ['Không mất rừng sau 31/12/2020', allDef, allDef ? 'Đối chiếu ảnh vệ tinh: đạt' : 'Chưa chứng minh được'],
    ['Quyền sử dụng đất hợp pháp', allLeg, allLeg ? 'Đủ giấy tờ' : 'Thiếu giấy tờ'],
    ['Không bị tạm khóa', !held, held ? 'Lô đang tạm khóa' : 'Lô đang mở']
  ];
  const level = held ? 'lock' : !coaOK ? 'wait' : !eu ? 'noeu' : !yieldOK ? 'warn' : 'ok';
  const dds = eu && coaOK ? `DDS-26-LA-${String(txH(lot) % 900000 + 100000)}` : null;
  return {lot, b, raws, qc, latex, item, ls, rcs, ledIn, ships, srcs, wet, rawDry, qty, kgPer, tpKg, tpDry, yld, inStock, shipped, pending, share, held, coaOK, allGeo, allDef, allLeg, eu, yieldOK, complete, cells, chems, gates, level, dds};
}
const TX_LV = {
  ok:['ĐỦ ĐIỀU KIỆN XUẤT EU','fa-circle-check','ok'],
  warn:['CẦN RÀ SOÁT CÂN BẰNG KHỐI LƯỢNG','fa-triangle-exclamation','warn'],
  noeu:['KHÔNG ĐỦ ĐIỀU KIỆN XUẤT EU','fa-ban','bad'],
  wait:['CHỜ KCS – CHƯA CÓ COA','fa-hourglass-half','wait'],
  lock:['ĐANG TẠM KHÓA','fa-lock','bad']
};

/* ---------- tìm kiếm: lô, pallet, SO, container, PX/PN, mẻ, COA, lô NL, vùng trồng ---------- */
function traceResolve(q){
  q = (q || '').trim(); const k = q.toUpperCase().replace(/\s+/g, ' '); if (!k) return null;
  const lotOf = x => S.batches.find(b => b.out.toUpperCase() === x)?.out || S.qc.find(r => r.lot.toUpperCase() === x)?.lot || S.stock.find(l => (l.lot || '').toUpperCase() === x && isTP(l.item))?.lot;
  let lot = lotOf(k); if (lot) return {kind:'lot', dir:'back', label:'Lô thành phẩm', lots:[lot]};
  const pm = k.match(/^(.+)-P(\d{2})$/); if (pm && (lot = lotOf(pm[1]))) return {kind:'pallet', dir:'back', label:`Pallet ${pm[2]} của lô`, pallet:k, lots:[lot]};
  const iss = S.issues.find(i => (i.so || '').toUpperCase() === k || (i.container || '').toUpperCase().replace(/\s+/g, ' ') === k || i.id === k);
  if (iss) return {kind:'issue', dir:'back', label: iss.container && (iss.container.toUpperCase() === k) ? 'Container' : iss.id === k ? 'Phiếu xuất' : 'Đơn hàng', iss, lots:[...new Set(iss.lines.flatMap(l => (l.picks || []).map(p => p.lot)).filter(x => x && lotOf(x.toUpperCase())))]};
  const rc = S.receipts.find(r => r.id === k && r.type === 'SX'); if (rc) return {kind:'rc', dir:'back', label:'Phiếu nhập thành phẩm', rc, lots:[...new Set(rc.lines.map(l => l.lot).filter(Boolean))]};
  const b = S.batches.find(x => x.id.toUpperCase() === k); if (b) return {kind:'batch', dir:'back', label:'Mẻ sản xuất', lots:[b.out]};
  const qc = S.qc.find(x => (x.coa || '').toUpperCase() === k); if (qc) return {kind:'coa', dir:'back', label:'Phiếu COA', lots:[qc.lot]};
  const raw = S.rawLots.find(r => r.id.toUpperCase() === k); if (raw) return {kind:'raw', dir:'fwd', label:'Lô nguyên liệu', raw, lots:S.batches.filter(x => x.src.includes(raw.id)).map(x => x.out)};
  const src = SOURCES.find(s => s.id.toUpperCase() === k);
  if (src) {const ids = S.rawLots.filter(r => r.src === src.id).map(r => r.id); return {kind:'src', dir:'fwd', label:'Vùng trồng / nguồn cung', src, lots:[...new Set(S.batches.filter(x => x.src.some(y => ids.includes(y))).sort((a, c) => c.date.localeCompare(a.date)).map(x => x.out))]}}
  return null;
}
function traceGo(q){TR_Q = q; TR_LOT = null; TR_STEP = 'plot'; TAB.trace = TAB.trace || 'chain'; go('trace')}
function txRun(q){
  q = (q || '').trim(); if (!q) return;
  TR_Q = q; TR_LOT = null; TR_STEP = 'plot';
  if (traceResolve(q)) {TR_HIST = [q, ...TR_HIST.filter(x => x !== q)].slice(0, 6); audit('Truy xuất nguồn gốc', q)}
  render();
}
function txPick(lot){TR_LOT = lot; TR_STEP = 'plot'; render()}
function txStep(s){TR_STEP = s; render()}
function txScope(s){TR_SCOPE = s; render()}

/* =========================================================
   TRANG
   ========================================================= */
RENDER.trace = function(){
  const r = traceResolve(TR_Q);
  const groups = [
    ['Lô thành phẩm', ['LOT-SVR3L-0726', 'LOT-SVR10-1208', 'LTX-2612-01']],
    ['Đơn / container', ['SO-2026-018', 'TGHU 845210-3', 'PX-2608-021']],
    ['Pallet · mẻ · COA', ['LOT-SVR3L-1203-P03', 'ME-2612-14', 'COA-2612-010']],
    ['Truy xuôi', ['VT-CPS-01', 'NL-2612-04']],
    ['Thiếu EUDR', ['LOT-SVR10-1217', 'TM-HD-07']]
  ];
  const head = guide('Hướng dẫn truy xuất',
    'Quét QR / gõ <b>mã lô, pallet, đơn hàng, container, phiếu xuất, mẻ, COA</b> để <b>truy ngược</b> về vùng trồng; gõ <b>mã vùng trồng hoặc lô nguyên liệu</b> để <b>truy xuôi</b> ra khách hàng. Hệ thống tự kiểm <b>cân bằng khối lượng, COA và hồ sơ <span class="r">EUDR</span></b> trước khi cho xuất EU.', 'trace', 'trace') +
   `<div class="card tx-search">
     <div class="tx-sbar"><div class="tx-inp"><i class="fa-solid fa-magnifying-glass"></i><input id="trQ" value="${esc(TR_Q)}" placeholder="Mã lô, pallet, SO, container, PX, mẻ, COA, lô NL, vùng trồng…" onkeydown="if(event.key==='Enter')txRun(this.value)"></div>
      <button class="btn pri" onclick="txRun($('#trQ').value)"><i class="fa-solid fa-route"></i>Truy xuất</button>
      <button class="btn outg" onclick="scanOpen()"><i class="fa-solid fa-qrcode"></i>Quét QR</button></div>
     <div class="tx-groups">${groups.map(g => `<div class="tx-g"><small>${g[0]}</small><div>${g[1].map(c => `<button class="tx-chip ${c === TR_Q ? 'on' : ''}" onclick="${call('txRun', c)}">${esc(c)}</button>`).join('')}</div></div>`).join('')}
      ${TR_HIST.length ? `<div class="tx-g"><small>Vừa tra cứu</small><div>${TR_HIST.map(c => `<button class="tx-chip hist" onclick="${call('txRun', c)}"><i class="fa-solid fa-clock-rotate-left"></i>${esc(c)}</button>`).join('')}</div></div>` : ''}</div></div>`;
  if (!r) return head + `<div class="card">${empty(`Không tìm thấy “${esc(TR_Q)}” – thử mã lô, pallet, đơn hàng, container, mẻ, COA, lô nguyên liệu hoặc vùng trồng`)}</div>`;
  if (!r.lots.length) return head + txQuery(r) + `<div class="card">${empty(r.kind === 'issue' ? 'Phiếu này chưa phân bổ lô thành phẩm (chưa duyệt hoặc là phiếu vật tư)' : 'Chưa có lô thành phẩm nào dùng nguyên liệu này')}</div>`;
  if (!TR_LOT || !r.lots.includes(TR_LOT)) TR_LOT = r.lots[0];
  const c = txCtx(TR_LOT);
  const tab = tabOf('trace', 'chain');
  let body = '';
  if (tab === 'chain') body = txChain(c, r); if (tab === 'mass') body = txMass(c); if (tab === 'eudr') body = txEudr(c);
  if (tab === 'time') body = txTime(c); if (tab === 'recall') body = txRecall(c);
  return head + txQuery(r) + (r.lots.length > 1 ? txLots(r) : '') + txHero(c, r) +
    pills('trace', [{id:'chain', name:'Chuỗi cung ứng'}, {id:'mass', name:'Cân bằng khối lượng'}, {id:'eudr', name:'Hồ sơ EUDR & bản đồ'}, {id:'time', name:'Dòng thời gian'}, {id:'recall', name:'Truy xuôi & thu hồi'}]) + body;
};

/* ---------- thanh kết quả tra cứu ---------- */
function txQuery(r){
  const dir = r.dir === 'back'
    ? `<span class="tx-dir back"><i class="fa-solid fa-arrow-left-long"></i>Truy ngược</span>`
    : `<span class="tx-dir fwd">Truy xuôi<i class="fa-solid fa-arrow-right-long"></i></span>`;
  let info = '';
  if (r.kind === 'issue') {const i = r.iss; info = `<b class="mono">${esc(i.id)}</b>${i.so ? ` · SO <b class="mono">${esc(i.so)}</b>` : ''} · ${esc(txCus(i))} ${i.container ? `<span class="tx-pill"><i class="fa-solid fa-box"></i>${esc(i.container)}</span><span class="tx-pill"><i class="fa-solid fa-lock"></i>${esc(i.seal)}</span>` : ''}${i.truck ? `<span class="tx-pill"><i class="fa-solid fa-truck"></i>${esc(i.truck)}</span>` : ''} ${st(IS_ST, i.status)}`}
  else if (r.kind === 'src') {const s = r.src; info = `<b>${esc(s.name)}</b> · ${esc(s.kind)}${s.area ? ` · ${fmt(s.area, 1)} ha · ${s.plots} lô` : ''} <span class="tag ${s.eudr ? 'eudr' : 'noeudr'}">${s.eudr ? 'EUDR đủ' : 'Thiếu EUDR'}</span>`}
  else if (r.kind === 'raw') {const x = r.raw, d = txRaw(x); info = `<b class="mono">${esc(x.id)}</b> · ${esc(x.type)} · ${fmt(x.kg)} kg tươi · DRC ${x.drc}% · phiếu cân <b class="mono">${d.ticket}</b> · nguồn <b>${esc(x.src)}</b>`}
  else if (r.kind === 'pallet') info = `<b class="mono">${esc(r.pallet)}</b> thuộc lô <b class="mono">${esc(r.lots[0])}</b>`;
  else if (r.kind === 'rc') info = `<b class="mono">${esc(r.rc.id)}</b> · ${esc(r.rc.partner)} · ${dmy(r.rc.date)} ${st(RC_ST, r.rc.status)}`;
  else info = `<b class="mono">${esc(TR_Q)}</b>`;
  return `<div class="tx-q">${dir}<span class="tx-k">${esc(r.label)}</span><div class="tx-qi">${info}</div><span class="sp"></span><span class="cntb">${r.lots.length} lô thành phẩm</span></div>`;
}

/* ---------- chọn lô khi kết quả có nhiều lô ---------- */
function txLots(r){
  return `<div class="tx-lots">${r.lots.map(l => {const c = txCtx(l), lv = TX_LV[c.level];
    return `<button class="tx-lot ${l === TR_LOT ? 'on' : ''}" onclick="${call('txPick', l)}"><span class="mono fw8">${esc(l)}</span><small>${esc(IT(c.item).name.split('(')[0])} · ${fmt(c.qty)} ${esc(IT(c.item).uom)} · ${c.b ? dmy(c.b.date) : ''}</small><span class="tx-lv ${lv[2]}"><i class="fa-solid ${lv[1]}"></i>${lv[0]}</span></button>`}).join('')}</div>`;
}

/* ---------- thẻ tổng quan + kết luận ---------- */
function txHero(c, r){
  const lv = TX_LV[c.level], it = IT(c.item);
  const kp = (ico, t, v, s) => `<div class="tx-kp"><i class="fa-solid ${ico}"></i><div><small>${t}</small><b>${v}</b><span>${s}</span></div></div>`;
  const pal = !c.latex ? Math.ceil(c.qty / 36) : 0;
  return `<div class="tx-hero">
   <div class="card tx-sum">
    <div class="tx-sh"><div class="tx-qr">${QR(Codes.payload('LOT', c.lot, [c.item, c.b?.id || '']), 86)}</div>
     <div class="tx-st"><small>Lô thành phẩm</small><h2 class="mono">${esc(c.lot)}</h2><div>${esc(it.name)}</div>
      <div class="tx-tags">${c.b ? `<span class="tx-pill"><i class="fa-solid fa-industry"></i>${esc(c.b.id)} · ${dmy(c.b.date)}</span>` : ''}${c.qc?.coa ? `<span class="tx-pill"><i class="fa-solid fa-certificate"></i>${esc(c.qc.coa)}</span>` : ''}${c.dds ? `<span class="tx-pill eu"><i class="fa-solid fa-earth-europe"></i>${c.dds}</span>` : ''}</div></div></div>
    <div class="tx-kps">
     ${kp('fa-cubes', 'Sản lượng lô', `${fmt(c.qty)} ${esc(it.uom)}`, c.latex ? `${fmt(c.tpDry)} kg quy khô` : `${fmt(c.tpKg)} kg · ${pal} pallet`)}
     ${kp('fa-map-location-dot', 'Vùng trồng', `${c.srcs.length} vùng`, c.srcs.map(s => s.id).join(', ') || '—')}
     ${kp('fa-scale-balanced', 'Hiệu suất thu hồi', c.rawDry ? fmt(c.yld, 1) + '%' : '—', `${fmt(c.wet)} kg mủ tươi`)}
     ${kp('fa-warehouse', 'Còn trong kho', `${fmt(c.inStock)} ${esc(it.uom)}`, c.cells.length && c.inStock ? 'Ô ' + c.ls.map(l => l.cell).join(', ') : 'Đã xuất hết')}
     ${kp('fa-ship', 'Đã xuất', `${fmt(c.shipped)} ${esc(it.uom)}`, c.ships.length ? c.ships.map(s => s.i.so || s.i.id).join(', ') : 'Chưa xuất')}
    </div>${txJourney(c)}</div>
   <div class="card tx-vd ${lv[2]}">
    <div class="tx-vh"><i class="fa-solid ${lv[1]}"></i><div><small>Kết luận truy xuất</small><b>${lv[0]}</b></div></div>
    <ul class="tx-gates">${c.gates.map(g => `<li class="${g[1] ? 'y' : 'n'}"><i class="fa-solid ${g[1] ? 'fa-circle-check' : 'fa-circle-xmark'}"></i><div><b>${g[0]}</b><small>${esc(g[2])}</small></div></li>`).join('')}</ul>
    <div class="tx-act">
     <button class="btn pri sm" onclick="${call('txPrint', c.lot)}"><i class="fa-solid fa-print"></i>Báo cáo truy xuất</button>
     <button class="btn sm" onclick="${call('exportEUDR', c.lot)}"><i class="fa-solid fa-file-code"></i>Hồ sơ EUDR</button>
     <button class="btn sm" onclick="${call('txGeo', c.lot)}"><i class="fa-solid fa-draw-polygon"></i>GeoJSON</button>
     ${c.coaOK ? `<button class="btn sm" onclick="${call('coaView', c.lot)}"><i class="fa-solid fa-certificate"></i>COA</button>` : ''}
     ${c.ls.length ? (c.ls.some(l => l.status === 'hold') ? bp('qc.hold', 'Mở khóa', call('toggleHold', c.lot, '0'), 'outg sm', 'fa-lock-open') : bp('qc.hold', 'Tạm khóa', call('toggleHold', c.lot, '1'), 'dng sm', 'fa-lock')) : ''}
    </div></div></div>`;
}

function txJourney(c){
  const raw = c.raws.map(r => r.date).sort()[0], inD = (c.ledIn.map(l => l.t).sort()[0] || c.rcs.map(r => r.date).sort()[0] || '').slice(0, 10);
  const gate = S.ledger.filter(l => l.lot === c.lot && l.qout > 0).map(l => l.t.slice(0, 10)).sort().pop();
  const out = c.ships.some(s => s.done) ? (gate || c.ships.filter(s => s.done).map(s => s.i.date).sort().pop()) : null;
  const ms = [['fa-seedling', 'Cạo & thu gom', raw], ['fa-scale-balanced', 'Cân tiếp nhận', raw], ['fa-industry', 'Sản xuất', c.b?.date], ['fa-warehouse', 'Nhập kho chờ KCS', inD || (c.ships.length || c.ls.length ? c.b?.date : null)], ['fa-flask-vial', 'KCS · cấp COA', c.coaOK ? c.qc.date : null], ['fa-door-open', 'Ra cổng', out]];
  const d0 = raw, dl = ms.filter(m => m[2]).map(m => m[2]).sort().pop();
  const days = d0 && dl ? Math.round((new Date(dl) - new Date(d0)) / 864e5) : 0;
  return `<div class="tx-jr"><div class="tx-jh"><b><i class="fa-solid fa-route"></i> Hành trình lô</b><span class="muted">${days} ngày từ vườn cây đến ${out ? 'khi rời kho' : 'hiện tại'}</span></div>
   <div class="tx-js">${ms.map((m, k) => `<div class="tx-jm ${m[2] ? 'on' : ''}" style="animation-delay:${k * .08}s"><span class="tx-jd"><i class="fa-solid ${m[0]}"></i></span><b>${m[1]}</b><small>${m[2] ? dmy(m[2]) : 'Chưa có'}</small></div>`).join('')}</div></div>`;
}

/* =========================================================
   1. CHUỖI CUNG ỨNG – 7 mắt xích, bấm từng mắt xích để xem chi tiết
   ========================================================= */
function txStepState(c, id){
  if (id === 'plot') return !c.srcs.length ? 'miss' : c.eu ? 'ok' : 'warn';
  if (id === 'collect' || id === 'raw') return c.raws.length ? 'ok' : 'miss';
  if (id === 'batch') return c.b ? (c.yieldOK ? 'ok' : 'warn') : 'miss';
  if (id === 'qc') return c.coaOK ? 'ok' : c.qc ? 'warn' : 'miss';
  if (id === 'store') return c.rcs.length || c.ledIn.length || c.ls.length || c.ships.length ? 'ok' : 'miss';
  if (id === 'ship') return c.ships.some(s => s.done) ? 'ok' : c.ships.length ? 'warn' : 'idle';
}
function txStepSub(c, id){
  const it = IT(c.item);
  if (id === 'plot') return c.srcs.map(s => s.id).join(' · ') || '—';
  if (id === 'collect') return `${c.raws.length} phiếu cân · ${fmt(c.wet)} kg`;
  if (id === 'raw') return c.raws.map(r => r.id).join(' · ') || '—';
  if (id === 'batch') return c.b ? `${c.b.id} · ${esc(c.b.line)}` : '—';
  if (id === 'qc') return c.qc ? (c.qc.coa || 'Chưa cấp COA') : 'Chờ kiểm';
  if (id === 'store') return c.cells.length ? 'Ô ' + c.cells.join(', ') : c.rcs.map(r => r.id).join(', ') || '—';
  if (id === 'ship') return c.ships.length ? c.ships.map(s => s.i.so || s.i.id).join(' · ') : `Còn ${fmt(c.inStock)} ${esc(it.uom)}`;
}
function txChain(c, r){
  const ST = {ok:['fa-check', 'Đầy đủ'], warn:['fa-exclamation', 'Cần xử lý'], miss:['fa-xmark', 'Thiếu'], idle:['fa-minus', 'Chưa phát sinh']};
  const steps = TX_STEPS.map(([id, t, ico], k) => {const s = txStepState(c, id);
    return (k ? `<div class="tx-ar ${s}"><i class="fa-solid fa-chevron-right"></i></div>` : '') +
     `<button class="tx-node ${s} ${TR_STEP === id ? 'on' : ''}" style="animation-delay:${k * .06}s" onclick="${call('txStep', id)}"><span class="tx-no">${k + 1}</span><span class="tx-ns"><i class="fa-solid ${ST[s][0]}"></i></span><i class="fa-solid ${ico} tx-ni"></i><b>${t}</b><small>${txStepSub(c, id)}</small></button>`}).join('');
  return `<div class="card"><div class="tx-chain">${steps}</div>
   <div class="tx-legend">${Object.entries(ST).map(([k, v]) => `<span class="${k}"><i class="fa-solid ${v[0]}"></i>${v[1]}</span>`).join('')}<span class="sp"></span><span class="muted">Bấm vào từng mắt xích để xem dữ liệu và chứng từ gốc</span></div></div>
   <div class="card tx-detail">${txDetail(c, TR_STEP)}</div>`;
}
function txDocs(list){
  list = list.filter(Boolean); if (!list.length) return '';
  return `<div class="tx-docs"><small><i class="fa-solid fa-paperclip"></i> Chứng từ liên quan</small>${list.map(d => typeof d === 'string' ? `<span class="tx-doc">${docLink(d)}</span>` : `<span class="tx-doc ${d.ok === false ? 'no' : ''}"><i class="fa-solid ${d.ico || 'fa-file-lines'}"></i>${esc(d.t)}</span>`).join('')}</div>`;
}
function txDetail(c, id){
  const it = IT(c.item), H = (ico, t, s) => `<div class="tx-dh"><i class="fa-solid ${ico}"></i><div><b>${t}</b><small>${s}</small></div></div>`;
  if (id === 'plot') {
    return H('fa-map-location-dot', 'Mắt xích 1 – Vùng trồng', 'Nguồn gốc nguyên liệu: vườn cây công ty và hộ dân liên kết. Mỗi vùng có polygon, giấy tờ đất và kết quả đối chiếu ảnh vệ tinh.') +
     `<div class="twrap"><table class="t"><thead><tr><th>Mã vùng</th><th>Tên / loại</th><th class="tr">Diện tích</th><th>Lô cạo cung cấp</th><th>Tọa độ</th><th class="tr">Tỷ trọng (khô)</th><th>Polygon</th><th>Không phá rừng</th><th>Hợp pháp</th></tr></thead><tbody>
     ${c.share.map(({s, pct}) => {const pl = [...new Set(c.raws.filter(r => r.src === s.id).flatMap(r => txRaw(r).plots))];
       return `<tr><td class="mono fw8"><a class="doclink" onclick="${call('txRun', s.id)}">${esc(s.id)}</a></td><td>${esc(s.name)}<br><small class="muted">${esc(s.kind)}</small></td><td class="tr">${fmt(s.area, 1)} ha</td><td>${pl.map(p => `<span class="tx-pill">${p}</span>`).join('')}</td><td class="mono">${s.lat ? `${s.lat}°N ${s.lng}°E` : '—'}</td><td class="tr"><div class="tx-bar"><i style="width:${pct}%"></i></div>${fmt(pct, 1)}%</td><td>${txYN(s.geo)}</td><td>${txYN(s.eudr)}</td><td>${txYN(s.legal)}</td></tr>`}).join('')}</tbody></table></div>` +
     txDocs([{t:'Polygon vùng trồng (GeoJSON)', ico:'fa-draw-polygon', ok:c.allGeo}, {t:'Giấy chứng nhận quyền sử dụng đất', ico:'fa-file-contract', ok:c.allLeg}, {t:'Báo cáo đối chiếu ảnh vệ tinh 2020 ↔ 2026', ico:'fa-satellite', ok:c.allDef}]);
  }
  if (id === 'collect') {
    return H('fa-scale-balanced', 'Mắt xích 2 – Thu gom & cân tại trạm', 'Mủ được cạo theo lô cạo, gom về xe và cân tại trạm cân nhà máy. Phiếu cân ghi cân tổng, cân bì, khối lượng tịnh và DRC đo mẫu.') +
     `<div class="twrap"><table class="t"><thead><tr><th>Phiếu cân</th><th>Thời điểm</th><th>Đội / trạm</th><th>Lô cạo</th><th>Phương tiện</th><th class="tr">Cân tổng</th><th class="tr">Bì</th><th class="tr">Tịnh (kg)</th><th class="tr">DRC</th><th>PP đo DRC</th></tr></thead><tbody>
     ${c.raws.map(r => {const d = txRaw(r); return `<tr><td class="mono fw8">${d.ticket}</td><td>${dmy(d.time)}</td><td>${esc(d.team)}<br><small class="muted">${d.tappers} công nhân cạo</small></td><td>${d.plots.map(p => `<span class="tx-pill">${p}</span>`).join('')}</td><td>${esc(d.truck)}</td><td class="tr">${fmt(d.gross)}</td><td class="tr">${fmt(d.tare)}</td><td class="tr fw8">${fmt(r.kg)}</td><td class="tr">${r.drc}%</td><td><small>${d.drcM}</small></td></tr>`}).join('')}
     <tr class="tx-tot"><td colspan="7">Tổng</td><td class="tr">${fmt(c.wet)}</td><td class="tr">${c.wet ? fmt(c.rawDry / c.wet * 100, 1) + '%' : '—'}</td><td></td></tr></tbody></table></div>` +
     txDocs(c.raws.map(r => ({t:'Phiếu cân ' + txRaw(r).ticket, ico:'fa-receipt'})).concat([{t:'Sổ giao nhận mủ của đội cạo', ico:'fa-book'}]));
  }
  if (id === 'raw') {
    return H('fa-bucket', 'Mắt xích 3 – Tiếp nhận nguyên liệu tại nhà máy', 'Mỗi chuyến mủ được gán mã lô nguyên liệu (NL), kiểm tạp chất, đưa vào hồ / bãi chứa riêng – không trộn lẫn nguồn chưa rõ gốc.') +
     `<div class="twrap"><table class="t"><thead><tr><th>Lô NL</th><th>Ngày</th><th>Loại mủ</th><th>Nguồn</th><th>Hồ / bãi chứa</th><th class="tr">KL tươi</th><th class="tr">DRC</th><th class="tr">Quy khô</th><th class="tr">Tạp chất</th><th class="tr">NH₃ bảo quản</th></tr></thead><tbody>
     ${c.raws.map(r => {const d = txRaw(r), s = SRC(r.src); return `<tr><td class="mono fw8"><a class="doclink" onclick="${call('txRun', r.id)}">${esc(r.id)}</a></td><td>${dmy(r.date)}</td><td>${esc(r.type)}</td><td>${esc(r.src)} ${s && !s.eudr ? '<span class="tag noeudr">Thiếu EUDR</span>' : ''}</td><td>${d.tank}</td><td class="tr">${fmt(r.kg)} kg</td><td class="tr">${r.drc}%</td><td class="tr fw8">${fmt(r.kg * r.drc / 100)} kg</td><td class="tr">${d.dirt}%</td><td class="tr">${d.nh3 == null ? '—' : d.nh3 + '%'}</td></tr>`}).join('')}</tbody></table></div>
     <div class="alert info mt12"><b>Nguyên tắc tách dòng:</b> lô NL từ nguồn thiếu hồ sơ EUDR được đưa vào hồ / bãi riêng và chỉ dùng cho mẻ bán thị trường không yêu cầu EUDR. Nếu trộn vào mẻ chung, toàn bộ lô thành phẩm bị khóa xuất EU.</div>` +
     txDocs([{t:'Biên bản tiếp nhận nguyên liệu', ico:'fa-clipboard-check'}, {t:'Phiếu kiểm tạp chất / DRC đầu vào', ico:'fa-vial'}]);
  }
  if (id === 'batch') {
    const b = c.b; if (!b) return H('fa-industry', 'Mắt xích 4 – Mẻ sản xuất', 'Chưa có dữ liệu mẻ') + empty();
    const h = txH(b.id), sh = 1 + h % 3, start = ['06:00', '14:00', '22:00'][sh - 1];
    return H('fa-industry', 'Mắt xích 4 – Mẻ sản xuất', `Lệnh sản xuất gom các lô NL thành một mẻ trên dây chuyền ${esc(b.line)}. Hệ thống ghi đầu vào – đầu ra để tính hiệu suất và cấp vật tư hóa chất theo định mức.`) +
     `<div class="tx-facts">
       <div><small>Lệnh / mẻ</small><b class="mono">${esc(b.id)}</b></div><div><small>Dây chuyền</small><b>${esc(b.line)}</b></div><div><small>Ngày · ca</small><b>${dmy(b.date)} · Ca ${sh} (từ ${start})</b></div>
       <div><small>Đầu vào (quy khô)</small><b>${fmt(c.rawDry)} kg</b></div><div><small>Đầu ra</small><b>${fmt(c.qty)} ${esc(it.uom)} = ${fmt(c.tpDry)} kg khô</b></div><div><small>Hiệu suất thu hồi</small><b class="${c.yieldOK ? 'green' : 'red'}">${fmt(c.yld, 1)}%</b></div>
       ${c.latex ? `<div><small>Công nghệ</small><b>Ly tâm – bảo quản NH₃ cao (HA)</b></div><div><small>Bồn chứa</small><b>${c.cells.join(', ') || '—'}</b></div>` : `<div><small>Công đoạn</small><b>Đánh đông → cán crếp → băm cốm → sấy → ép bành</b></div><div><small>Quy cách</small><b>Bành 33,33 kg · 36 bành / pallet</b></div>`}
       <div><small>Phụ trách</small><b>Trưởng ca ${sh} – Xưởng chế biến</b></div></div>
     <h4 class="tx-h4"><i class="fa-solid fa-flask"></i> Hóa chất cấp từ kho vật tư cho mẻ (liên kết kho vật tư ↔ truy xuất)</h4>
     ${c.chems.length ? `<div class="twrap"><table class="t"><thead><tr><th>Phiếu xuất</th><th>Ngày</th><th>Hóa chất</th><th>Lô hóa chất</th><th class="tr">SL</th><th>Trạng thái</th></tr></thead><tbody>${c.chems.flatMap(i => i.lines.filter(l => TX_CHEM.includes(l.item)).map(l => `<tr><td>${docLink(i.id)}</td><td>${dmy(i.date)}</td><td>${esc(IT(l.item).name)}</td><td class="mono">${esc((l.picks || []).map(p => p.lot).filter(Boolean).join(', ') || '—')}</td><td class="tr">${fmt(l.qty, 2)} ${esc(IT(l.item).uom)}</td><td>${st(IS_ST, i.status)}</td></tr>`)).join('')}</tbody></table></div>`
       : `<div class="alert info">Không có phiếu cấp hóa chất trong 7 ngày trước mẻ (dữ liệu mẫu). Khi vận hành thật, mỗi phiếu cấp axit formic / NH₃ ghi mã mẻ để truy được cả lô hóa chất đã dùng.</div>`}` +
     txDocs([{t:'Lệnh sản xuất ' + b.id, ico:'fa-file-signature'}, {t:'Nhật ký vận hành ca ' + sh, ico:'fa-book-open'}, {t:'Biên bản cân bành / đóng pallet', ico:'fa-weight-hanging'}]);
  }
  if (id === 'qc') {
    const q = c.qc; if (!q) return H('fa-flask-vial', 'Mắt xích 5 – KCS & COA', 'Lô chưa có kết quả kiểm nghiệm') + empty('Chờ KCS lấy mẫu');
    const latex = q.item === 'LATEX-HA', spec = latex ? LATEX_SPEC : SPECS[q.item] || SPECS.SVR3L, lab = latex ? LATEX_LABEL : SPEC_LABEL;
    const keys = Object.keys(q.res);
    return H('fa-flask-vial', 'Mắt xích 5 – Kiểm nghiệm KCS & cấp COA', `Lấy mẫu theo ${latex ? 'TCVN 6314 / ISO 2004 (latex cô đặc)' : 'TCVN 3769 (cao su SVR)'}; kết quả so tự động với tiêu chuẩn. Đạt → cấp COA, lô được phép bán.`) +
     `<div class="tx-qc"><div class="twrap"><table class="t"><thead><tr><th>Chỉ tiêu</th><th class="tr">Kết quả</th><th>Tiêu chuẩn</th><th>Đánh giá</th></tr></thead><tbody>
      ${keys.map(k => {const sp = spec[k], v = q.res[k]; const okv = !sp || ((sp[0] == null || v >= sp[0]) && (sp[1] == null || v <= sp[1]));
        return `<tr><td>${esc(lab[k] || k)}</td><td class="tr fw8">${v}</td><td class="muted">${sp ? (sp[0] != null ? '≥ ' + sp[0] : '') + (sp[1] != null ? '≤ ' + sp[1] : '') : 'Theo hợp đồng'}</td><td>${sp ? (okv ? '<span class="st">Đạt</span>' : '<span class="st red">Không đạt</span>') : '<span class="st gray">Tham khảo</span>'}</td></tr>`}).join('')}</tbody></table></div>
      <div class="tx-coa ${c.coaOK ? '' : 'no'}"><i class="fa-solid ${c.coaOK ? 'fa-certificate' : 'fa-hourglass-half'}"></i><b>${c.coaOK ? esc(q.coa) : 'Chưa cấp COA'}</b><small>Ngày kiểm: ${dmy(q.date)} · ${esc(q.by)}</small>${q.note ? `<div class="alert warn" style="margin:8px 0 0;text-align:left">${esc(q.note)}</div>` : ''}${c.coaOK ? `<button class="btn pri sm mt12" onclick="${call('coaView', c.lot)}"><i class="fa-solid fa-eye"></i>Xem / in COA</button>` : ''}</div></div>` +
     txDocs([q.coa || null, {t:'Phiếu yêu cầu kiểm nghiệm', ico:'fa-vial'}, {t:'Sổ lưu mẫu (giữ 6 tháng)', ico:'fa-box-archive'}]);
  }
  if (id === 'store') {
    const pal = c.latex ? 0 : Math.ceil(c.qty / 36);
    return H('fa-warehouse', 'Mắt xích 6 – Nhập kho thành phẩm & lưu trữ', 'Mỗi pallet được dán tem QR (lô – pallet – ô). Thủ kho quét QR ô khi cất hàng; tồn kho theo dõi đến từng ô, từng trạng thái.') +
     `<div class="twrap"><table class="t"><thead><tr><th>Phiếu nhập</th><th>Ngày</th><th>Dòng / ô</th><th class="tr">SL</th><th>Trạng thái</th></tr></thead><tbody>
      ${c.rcs.length ? c.rcs.map(r => `<tr><td>${docLink(r.id)}</td><td>${dmy(r.date)}</td><td>${r.lines.filter(l => l.lot === c.lot).map(l => `<span class="st blue">${esc(l.cell || '—')}</span>`).join(' ')}</td><td class="tr">${fmt(r.lines.filter(l => l.lot === c.lot).reduce((a, l) => a + (l.act || 0), 0))} ${esc(it.uom)}</td><td>${st(RC_ST, r.status)}</td></tr>`).join('')
        : `<tr><td colspan="5" class="muted">Nhập kho trước khi dùng hệ thống – tồn đầu kỳ (dữ liệu mẫu)</td></tr>`}</tbody></table></div>
     <h4 class="tx-h4"><i class="fa-solid fa-boxes-stacked"></i> Tồn hiện tại theo ô</h4>
     ${c.ls.length ? `<div class="twrap"><table class="t"><thead><tr><th>Ô</th><th class="tr">Tồn</th><th class="tr">Đã giữ cho phiếu xuất</th><th>NSX</th><th>Trạng thái</th><th></th></tr></thead><tbody>${c.ls.map(l => `<tr><td><span class="st blue">${esc(l.cell)}</span></td><td class="tr fw8">${fmt(l.qty)} ${esc(it.uom)}</td><td class="tr">${fmt(l.alloc || 0)}</td><td>${dmy(l.mfg)}</td><td>${st(LOT_ST, l.status)}</td><td class="tr"><button class="btn sm" onclick="${call('stkLabel', l.id)}"><i class="fa-solid fa-tags"></i>Tem</button></td></tr>`).join('')}</tbody></table></div>`
       : `<div class="alert info">Lô đã xuất hết khỏi kho.</div>`}
     ${pal ? `<div class="tx-pals"><small>Mã pallet (${pal}) – quét bất kỳ tem nào cũng truy về lô này</small><div>${Array.from({length:Math.min(pal, 24)}, (_, k) => `${c.lot}-P${String(k + 1).padStart(2, '0')}`).map(p => `<button class="tx-chip" onclick="${call('txRun', p)}">${p.slice(-3)}</button>`).join('')}</div></div>` : ''}` +
     txDocs(c.rcs.map(r => r.id).concat([{t:'Tem QR pallet', ico:'fa-qrcode'}]));
  }
  if (id === 'ship') {
    return H('fa-ship', 'Mắt xích 7 – Xuất hàng & giao khách', 'Hàng chỉ được xuất khi lô có COA và (nếu đi EU) đủ hồ sơ EUDR. Bảo vệ quét QR phiếu ở cổng, tồn kho mới bị trừ.') +
     (c.ships.length ? `<div class="twrap"><table class="t"><thead><tr><th>Phiếu xuất</th><th>Ngày</th><th>Đơn hàng</th><th>Khách hàng</th><th>Container · chì</th><th>Xe</th><th class="tr">SL lô này</th><th>Trạng thái</th><th></th></tr></thead><tbody>
      ${c.ships.map(({i, qty}) => `<tr><td>${docLink(i.id)}</td><td>${dmy(i.date)}</td><td class="mono">${esc(i.so || '—')}</td><td>${esc(txCus(i))}</td><td class="mono">${esc(i.container || '—')}${i.seal ? `<br><small class="muted">${esc(i.seal)}</small>` : ''}</td><td class="mono">${esc(i.truck || '—')}</td><td class="tr fw8">${fmt(qty)} ${esc(it.uom)}</td><td>${st(IS_ST, i.status)}</td><td class="tr">${['packed', 'done'].includes(i.status) && i.type === 'BAN' ? `<button class="btn sm" onclick="${call('packList', i.id)}"><i class="fa-solid fa-list-check"></i>Packing list</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`
      : `<div class="alert info">Lô chưa có phiếu xuất. Còn ${fmt(c.inStock)} ${esc(it.uom)} trong kho${c.level === 'ok' ? ' – sẵn sàng xuất EU' : ''}.</div>`) +
     txDocs(c.ships.map(s => s.i.id).concat(c.ships.some(s => s.i.container) ? [{t:'Packing list', ico:'fa-list-check'}, {t:'Biên bản đóng container + ảnh niêm chì', ico:'fa-camera'}, {t:'Vận đơn (B/L)', ico:'fa-file-invoice'}, {t:'Tờ khai DDS gửi kèm lô hàng EU', ico:'fa-earth-europe', ok:!!c.dds}] : []));
  }
  return '';
}
const txYN = v => v ? '<span class="tx-yn y"><i class="fa-solid fa-check"></i></span>' : v === 0 ? '<span class="tx-yn n"><i class="fa-solid fa-xmark"></i></span>' : '<span class="muted">—</span>';

/* =========================================================
   2. CÂN BẰNG KHỐI LƯỢNG
   ========================================================= */
function txMass(c){
  const it = IT(c.item), loss = c.rawDry - c.tpDry;
  const diff = c.qty - c.inStock - c.shipped;
  const seg = (v, cls, t) => c.qty ? `<i class="${cls}" style="width:${Math.max(0, v / c.qty * 100)}%" title="${t}"></i>` : '';
  return `<div class="grid g64">
   <div class="card"><h3><i class="fa-solid fa-scale-balanced"></i>Đầu vào → đầu ra của mẻ ${esc(c.b?.id || '')}</h3>
    <div class="tx-flow">
     <div class="tx-fb"><small>Mủ tươi nhận</small><b>${fmt(c.wet)} kg</b><span>${c.raws.length} lô NL</span></div><i class="fa-solid fa-arrow-right"></i>
     <div class="tx-fb"><small>Quy khô theo DRC</small><b>${fmt(c.rawDry)} kg</b><span>DRC bình quân ${c.wet ? fmt(c.rawDry / c.wet * 100, 1) : 0}%</span></div><i class="fa-solid fa-arrow-right"></i>
     <div class="tx-fb main"><small>Thành phẩm</small><b>${fmt(c.tpDry)} kg</b><span>${fmt(c.qty)} ${esc(it.uom)}${c.latex ? ` × DRC ${c.qc?.res?.drc || 60}%` : ' × 33,33 kg'}</span></div><i class="fa-solid fa-equals"></i>
     <div class="tx-fb ${c.yieldOK ? 'ok' : 'bad'}"><small>Hiệu suất thu hồi</small><b>${fmt(c.yld, 1)}%</b><span>Hao hụt ${fmt(loss)} kg (${fmt(100 - c.yld, 1)}%)</span></div>
    </div>
    <div class="twrap mt12"><table class="t"><thead><tr><th>Lô NL</th><th>Nguồn</th><th>Loại</th><th class="tr">KL tươi (kg)</th><th class="tr">DRC</th><th class="tr">Quy khô (kg)</th><th class="tr">Tỷ trọng</th></tr></thead><tbody>
     ${c.raws.map(r => {const d = r.kg * r.drc / 100; return `<tr><td class="mono fw8">${esc(r.id)}</td><td>${esc(r.src)}</td><td>${esc(r.type)}</td><td class="tr">${fmt(r.kg)}</td><td class="tr">${r.drc}%</td><td class="tr fw8">${fmt(d)}</td><td class="tr">${fmt(d / c.rawDry * 100, 1)}%</td></tr>`}).join('')}
     <tr class="tx-tot"><td colspan="3">Tổng đầu vào</td><td class="tr">${fmt(c.wet)}</td><td></td><td class="tr">${fmt(c.rawDry)}</td><td class="tr">100%</td></tr></tbody></table></div>
    <div class="alert ${c.yieldOK ? 'info' : 'warn'} mt12">Ngưỡng kiểm soát: hiệu suất thu hồi <b>95–100%</b> so với mủ quy khô. Vượt 100% nghĩa là có nguyên liệu <b>không ghi nhận nguồn gốc</b> trộn vào mẻ; dưới 95% cần rà soát hao hụt. Đây là phép kiểm tra bắt buộc để chứng minh không trộn nguyên liệu ngoài chuỗi EUDR.</div>
   </div>
   <div class="card"><h3><i class="fa-solid fa-chart-pie"></i>Tỷ trọng nguồn trong lô</h3>
    <div class="tx-stack">${c.share.map((x, k) => `<i style="width:${x.pct}%;background:${x.s.eudr ? ['#16a34a', '#0ea5e9', '#22c55e', '#14b8a6'][k % 4] : '#dc2626'}" title="${esc(x.s.id)}"></i>`).join('')}</div>
    ${c.share.map((x, k) => `<div class="tx-sr"><span class="sw" style="background:${x.s.eudr ? ['#16a34a', '#0ea5e9', '#22c55e', '#14b8a6'][k % 4] : '#dc2626'}"></span><b>${esc(x.s.id)}</b><span class="muted">${fmt(x.dry)} kg khô</span><span class="sp"></span><b>${fmt(x.pct, 1)}%</b>${x.s.eudr ? '' : '<span class="tag noeudr">Thiếu EUDR</span>'}</div>`).join('')}
    <h3 class="mt12"><i class="fa-solid fa-arrows-left-right-to-line"></i>Đối soát sản lượng lô</h3>
    <div class="tx-recon"><div class="tx-stack s2">${seg(c.inStock, 'a', 'Còn trong kho')}${seg(c.pending, 'b', 'Đang xuất')}${seg(c.shipped - 0, 'c', 'Đã xuất')}</div>
     <div class="tx-sr"><span class="sw" style="background:#7c3aed"></span>Sản xuất<span class="sp"></span><b>${fmt(c.qty)} ${esc(it.uom)}</b></div>
     <div class="tx-sr"><span class="sw" style="background:#16a34a"></span>Còn trong kho<span class="sp"></span><b>${fmt(c.inStock)}</b></div>
     <div class="tx-sr"><span class="sw" style="background:#f59e0b"></span>Trong đó đang giữ cho phiếu xuất<span class="sp"></span><b>${fmt(c.pending)}</b></div>
     <div class="tx-sr"><span class="sw" style="background:#2563eb"></span>Đã xuất ra cổng<span class="sp"></span><b>${fmt(c.shipped)}</b></div>
     <div class="tx-sr tot"><span class="sw" style="background:${diff ? '#dc2626' : '#94a3b8'}"></span>Chênh lệch (kiểm kê / điều chỉnh)<span class="sp"></span><b class="${diff ? 'red' : 'green'}">${diff ? fmt(diff) : '0 ✓'}</b></div></div>
   </div></div>`;
}

/* =========================================================
   3. HỒ SƠ EUDR & BẢN ĐỒ
   ========================================================= */
function txRing(s){
  const h = txH(s.id), n = 7, rad = 10 + Math.sqrt(s.area || 9) * 1.15;
  return Array.from({length:n}, (_, i) => {const a = i / n * Math.PI * 2 + ((h >> i) % 20) / 60; const r = rad * (0.72 + ((h >> (i * 2)) % 28) / 100); return [Math.cos(a) * r, Math.sin(a) * r]});
}
function txMap(c){
  const W = 560, Hh = 340, X = lng => (lng - 105.55) / 1.3 * W, Y = lat => (15.95 - lat) / 1.4 * Hh;
  const fx = X(TX_FACTORY.lng), fy = Y(TX_FACTORY.lat), mine = new Set(c.srcs.map(s => s.id));
  const river = [[15.95, 105.64], [15.62, 105.70], [15.33, 105.76], [15.12, 105.83], [14.9, 105.88], [14.55, 105.84]].map(([a, b]) => `${X(b).toFixed(1)},${Y(a).toFixed(1)}`).join(' ');
  const all = SOURCES.filter(s => s.lat);
  const poly = s => {const cx = X(s.lng), cy = Y(s.lat), on = mine.has(s.id), col = s.eudr ? '#16a34a' : '#dc2626';
    if (!s.geo) return `<g class="tx-pt ${on ? 'on' : ''}"><circle cx="${cx}" cy="${cy}" r="16" fill="rgba(220,38,38,.1)" stroke="#dc2626" stroke-dasharray="4 3" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" class="q">?</text></g>`;
    return `<polygon class="tx-poly ${on ? 'on' : ''}" points="${txRing(s).map(([a, b]) => `${(cx + a).toFixed(1)},${(cy + b).toFixed(1)}`).join(' ')}" fill="${on ? (s.eudr ? 'rgba(22,163,74,.28)' : 'rgba(220,38,38,.22)') : 'rgba(100,116,139,.12)'}" stroke="${on ? col : '#94a3b8'}" stroke-width="${on ? 2.2 : 1}"><title>${esc(s.name)} · ${fmt(s.area, 1)} ha</title></polygon>`};
  return `<svg class="tx-map" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Bản đồ vùng trồng">
   <defs><pattern id="txg" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#d7e9df" stroke-width="1"/></pattern></defs>
   <rect width="${W}" height="${Hh}" fill="#eef8f1"/><rect width="${W}" height="${Hh}" fill="url(#txg)"/>
   <path d="M${X(106.05)},0 C${X(106.1)},${Y(15.4)} ${X(105.95)},${Y(15.3)} ${X(106.25)},${Y(15.25)} S${X(106.85)},${Y(15.3)} ${X(106.85)},${Y(15.32)}" fill="none" stroke="#b6cfc0" stroke-width="1.5" stroke-dasharray="6 5"/>
   <text x="${X(106.45)}" y="${Y(15.82)}" class="prov">SALAVAN</text><text x="${X(106.4)}" y="${Y(14.66)}" class="prov">CHAMPASAK</text>
   <polyline points="${river}" fill="none" stroke="#7cc4e8" stroke-width="7" stroke-linecap="round" opacity=".75"/><text x="${X(105.6)}" y="${Y(15.5)}" class="riv" transform="rotate(78 ${X(105.6)} ${Y(15.5)})">Sông Mê Kông</text>
   ${all.filter(s => !mine.has(s.id)).map(poly).join('')}
   ${c.srcs.filter(s => s.lat).map((s, k) => `<path class="tx-flowl ${s.eudr ? '' : 'bad'}" style="animation-delay:${k * .25}s" d="M${X(s.lng)},${Y(s.lat)} Q${(X(s.lng) + fx) / 2},${Math.min(Y(s.lat), fy) - 40} ${fx},${fy}"/>`).join('')}
   ${c.srcs.filter(s => s.lat).map(poly).join('')}
   ${c.srcs.filter(s => s.lat).map(s => {const cx = X(s.lng), cy = Y(s.lat); return `<g class="tx-lbl"><rect x="${cx - 4}" y="${cy - 40}" width="${s.id.length * 7.2 + 14}" height="20" rx="6"/><text x="${cx + 3}" y="${cy - 26}">${esc(s.id)}</text></g>`}).join('')}
   <g class="tx-fac"><circle cx="${fx}" cy="${fy}" r="15" class="pulse"/><circle cx="${fx}" cy="${fy}" r="10"/><text x="${fx}" y="${fy + 4}" text-anchor="middle" class="ic">NM</text><text x="${fx + 16}" y="${fy + 26}" class="fl">Nhà máy chế biến</text></g>
   <g transform="translate(${W - 92},${Hh - 26})"><rect width="80" height="18" rx="5" fill="#fff" opacity=".9"/><line x1="8" y1="12" x2="48" y2="12" stroke="#334155" stroke-width="2"/><text x="52" y="13" class="sc">~10 km</text></g>
  </svg>
  <div class="tx-mleg"><span><i style="background:rgba(22,163,74,.35);border-color:#16a34a"></i>Vùng của lô – đạt EUDR</span><span><i style="background:rgba(220,38,38,.25);border-color:#dc2626"></i>Thiếu hồ sơ</span><span><i style="background:rgba(100,116,139,.15);border-color:#94a3b8"></i>Vùng khác</span><span class="muted">Vị trí & tỷ lệ minh họa · khi triển khai kết nối WebGIS thật</span></div>`;
}
function txEudr(c){
  const crit = s => [
    ['fa-draw-polygon', 'Vị trí địa lý (polygon)', s.geo, s.geo ? `${s.plots} lô cạo · ${fmt(s.area, 1)} ha · tọa độ ${s.lat}°N ${s.lng}°E` : 'Chưa đo ranh giới GPS – bắt buộc với mọi lô đất (Điều 9 EUDR)'],
    ['fa-satellite', 'Không phá rừng sau 31/12/2020', s.eudr, s.eudr ? 'Đối chiếu ảnh vệ tinh 12/2020 ↔ 11/2026: không suy giảm tán rừng' : s.geo ? 'Phát hiện thay đổi – cần thẩm tra thực địa' : 'Không thể đối chiếu vì thiếu polygon'],
    ['fa-scale-balanced', 'Hợp pháp theo luật nước sản xuất', s.legal, s.legal ? `GCN quyền sử dụng đất · hồ sơ lao động · ${s.kind}` : 'Thiếu giấy tờ đất'],
    ['fa-flag', 'Đánh giá rủi ro', null, 'Theo phân loại rủi ro quốc gia của EU cho Lào – cập nhật khi áp dụng']
  ];
  const hs = c.latex ? '4001.10 – Latex cao su thiên nhiên' : '4001.22 – Cao su định chuẩn kỹ thuật (TSNR)';
  return `<div class="grid g2">
   <div><div class="card"><h3><i class="fa-solid fa-file-shield"></i>Thẩm định EUDR theo từng vùng trồng</h3>
    ${c.share.map(({s, pct}) => `<div class="tx-src ${s.eudr ? 'ok' : 'bad'}"><div class="tx-srh"><b>${esc(s.name)}</b><span class="tx-pill">${fmt(pct, 1)}% lô</span><span class="sp"></span><span class="tag ${s.eudr ? 'eudr' : 'noeudr'}">${s.eudr ? 'Đạt' : 'Chưa đạt'}</span></div>
     <ul>${crit(s).map(x => `<li class="${x[2] == null ? 'i' : x[2] ? 'y' : 'n'}"><i class="fa-solid ${x[0]}"></i><div><b>${x[1]}</b><small>${esc(x[3])}</small></div><span>${x[2] == null ? '<i class="fa-solid fa-circle-info"></i>' : x[2] ? '<i class="fa-solid fa-circle-check"></i>' : '<i class="fa-solid fa-circle-xmark"></i>'}</span></li>`).join('')}</ul>
     ${s.eudr ? '' : `<div class="tx-fix"><i class="fa-solid fa-screwdriver-wrench"></i>Khắc phục: khảo sát GPS ranh giới, đối chiếu ảnh vệ tinh, cập nhật hồ sơ → hệ thống tự mở lại điều kiện xuất EU.<button class="btn sm" onclick="${call('txRequest', s.id)}"><i class="fa-solid fa-paper-plane"></i>Gửi yêu cầu bổ sung</button></div>`}</div>`).join('') || empty()}
   </div></div>
   <div><div class="card"><h3><i class="fa-solid fa-earth-asia"></i>Bản đồ vùng trồng – luồng nguyên liệu về nhà máy</h3>${txMap(c)}</div>
    <div class="card tx-dds ${c.dds ? 'ok' : 'no'}"><h3><i class="fa-solid fa-earth-europe"></i>Tờ khai trách nhiệm giải trình (DDS)</h3>
     <div class="tx-facts c2">
      <div><small>Mã HS</small><b>${hs}</b></div><div><small>Khối lượng tịnh</small><b>${fmt(c.tpKg)} kg</b></div>
      <div><small>Quốc gia sản xuất</small><b>Lào (LA)</b></div><div><small>Số vị trí địa lý</small><b>${c.srcs.filter(s => s.geo).length}/${c.srcs.length} polygon</b></div>
      <div><small>Lô / mẻ</small><b class="mono">${esc(c.lot)} · ${esc(c.b?.id || '—')}</b></div><div><small>Số tham chiếu DDS</small><b class="mono ${c.dds ? 'green' : 'red'}">${c.dds || 'Chưa thể nộp'}</b></div></div>
     <div class="alert ${c.dds ? 'info' : 'warn'}">${c.dds ? 'Đủ dữ liệu: hệ thống xuất gói hồ sơ (JSON + GeoJSON) để khai báo lên hệ thống thông tin EUDR của EU và gửi số tham chiếu cho nhà nhập khẩu. <i>Số tham chiếu là mô phỏng.</i>' : 'Chưa đủ điều kiện nộp DDS – lô chỉ được bán thị trường không yêu cầu EUDR sau khi người có thẩm quyền mở khóa.'}</div>
     <div class="factions" style="margin-top:8px"><span></span><div class="r"><button class="btn" onclick="${call('txGeo', c.lot)}"><i class="fa-solid fa-draw-polygon"></i>Tải GeoJSON</button><button class="btn pri" onclick="${call('exportEUDR', c.lot)}"><i class="fa-solid fa-file-export"></i>Xuất gói hồ sơ EUDR</button></div></div></div>
   </div></div>`;
}
function txRequest(src){audit('Yêu cầu bổ sung hồ sơ EUDR', `${src} – khảo sát GPS ranh giới, đối chiếu ảnh vệ tinh`); toast(`Đã gửi yêu cầu bổ sung hồ sơ EUDR cho <b>${esc(src)}</b> tới bộ phận Vùng trồng`); render()}

/* =========================================================
   4. DÒNG THỜI GIAN
   ========================================================= */
function txEvents(c){
  const ev = [], ids = new Set([c.lot, c.b?.id, c.qc?.coa, ...c.rcs.map(r => r.id), ...c.ships.map(s => s.i.id), ...c.raws.map(r => r.id)].filter(Boolean));
  c.raws.forEach(r => {const d = txRaw(r); ev.push({t:d.time, ico:'fa-scale-balanced', k:'raw', a:`Cân tiếp nhận mủ ${r.id}`, d:`${r.type} · tịnh ${fmt(r.kg)} kg · DRC ${r.drc}% · ${d.team} · ${d.truck}`, u:'Trạm cân', doc:d.ticket})});
  if (c.b) ev.push({t:`${c.b.date} ${['06:00', '14:00', '22:00'][txH(c.b.id) % 3]}`, ico:'fa-industry', k:'batch', a:`Chạy mẻ ${c.b.id}`, d:`${c.b.line} · ${fmt(c.rawDry)} kg khô vào → ${fmt(c.qty)} ${IT(c.item).uom} ra`, u:'Xưởng chế biến'});
  c.chems.forEach(i => ev.push({t:`${i.date} 07:30`, ico:'fa-flask', k:'chem', a:`Cấp hóa chất ${i.id}`, d:i.lines.map(l => `${IT(l.item).name} ${fmt(l.qty, 2)} ${IT(l.item).uom}`).join(' · '), u:'Kho vật tư', link:i.id}));
  if (c.qc) ev.push({t:`${c.qc.date} 08:00`, ico:'fa-vial', k:'qc', a:'KCS lấy mẫu kiểm nghiệm', d:`Lô ${c.lot}`, u:'KCS'});
  if (c.coaOK && !S.audit.some(a => (a.d || '').includes(c.qc.coa))) ev.push({t:`${c.qc.date} 15:30`, ico:'fa-certificate', k:'qc', a:'Duyệt KCS – cấp COA', d:`${c.lot} → ${c.qc.coa} · chuyển khu lưu trữ, mở khóa bán`, u:'Trưởng KCS', link:c.qc.coa});
  S.audit.filter(a => [...ids].some(x => (a.d || '').includes(x))).forEach(a => ev.push({t:a.t, ico:/COA|KCS/.test(a.a) ? 'fa-certificate' : /cổng/.test(a.a) ? 'fa-door-open' : /khóa/i.test(a.a) ? 'fa-lock' : /Duyệt/.test(a.a) ? 'fa-stamp' : /Truy xuất|EUDR/.test(a.a) ? 'fa-route' : 'fa-pen', k:'audit', a:a.a, d:a.d, u:a.u}));
  S.ledger.filter(l => l.lot === c.lot).forEach(l => ev.push({t:l.t, ico:l.qin ? 'fa-arrow-right-to-bracket' : 'fa-arrow-right-from-bracket', k:l.qin ? 'in' : 'out', a:l.qin ? `Nhập kho ô ${l.cell}` : `Xuất kho từ ô ${l.cell}`, d:`${l.qin ? '+' + fmt(l.qin) : '−' + fmt(l.qout)} ${IT(l.item).uom}${l.note ? ' · ' + l.note : ''}`, u:l.by, link:l.doc}));
  const seen = new Set();
  return ev.filter(e => {const k = e.t.slice(0, 16) + e.a; if (seen.has(k)) return false; seen.add(k); return true}).sort((a, b) => a.t.localeCompare(b.t));
}
function txTime(c){
  const ev = txEvents(c);
  const first = ev[0]?.t, last = ev[ev.length - 1]?.t;
  const days = first && last ? Math.round((new Date(last.slice(0, 10)) - new Date(first.slice(0, 10))) / 864e5) : 0;
  return `<div class="card"><h3><i class="fa-solid fa-timeline"></i>Dòng thời gian lô ${esc(c.lot)}<span class="sp"></span><span class="cntb">${ev.length} sự kiện</span><span class="cntb">${days} ngày từ vườn đến ${c.ships.some(s => s.done) ? 'cảng' : 'hiện tại'}</span></h3>
   <div class="tx-tl">${ev.map((e, k) => `<div class="tx-ev ${e.k}" style="animation-delay:${Math.min(k, 20) * .03}s"><span class="tx-t mono">${esc(dmy(e.t))}</span><span class="tx-ei"><i class="fa-solid ${e.ico}"></i></span><div class="tx-eb"><b>${esc(e.a)}</b><small>${esc(e.d || '')}</small></div><span class="tx-eu">${esc(e.u || '')}${e.link ? '<br>' + docLink(e.link) : e.doc ? `<br><span class="mono muted">${esc(e.doc)}</span>` : ''}</span></div>`).join('') || empty()}</div></div>`;
}

/* =========================================================
   5. TRUY XUÔI & THU HỒI
   ========================================================= */
function txAffected(c, scope){
  if (!c.b) return [];
  let raws;
  if (scope === 'raw') raws = new Set(c.raws.map(r => r.id));
  else {const srcs = new Set(c.srcs.map(s => s.id)); const from = txAdd(c.b.date, -30), to = txAdd(c.b.date, 30); raws = new Set(S.rawLots.filter(r => srcs.has(r.src) && r.date >= from && r.date <= to).map(r => r.id))}
  return [...new Set(S.batches.filter(b => b.src.some(x => raws.has(x))).map(b => b.out))].map(txCtx).sort((a, b) => (a.b?.date || '').localeCompare(b.b?.date || ''));
}
function txRecall(c){
  const aff = txAffected(c, TR_SCOPE);
  const ships = aff.flatMap(x => x.ships.map(s => ({...s, lot:x.lot, item:x.item})));
  const cus = [...new Set(ships.map(s => txCus(s.i)))];
  const stockKg = aff.reduce((a, x) => a + x.inStock * x.kgPer, 0), shipKg = ships.filter(s => s.done).reduce((a, s) => a + s.qty * (IT(s.item).code === 'LATEX-HA' ? 1 : 33.33), 0);
  const lockable = aff.filter(x => x.ls.some(l => l.status !== 'hold'));
  return `<div class="card"><h3><i class="fa-solid fa-diagram-project"></i>Phạm vi ảnh hưởng nếu phát hiện sự cố từ nguồn nguyên liệu của lô ${esc(c.lot)}</h3>
    <div class="tx-seg"><button class="${TR_SCOPE === 'raw' ? 'on' : ''}" onclick="${call('txScope', 'raw')}"><i class="fa-solid fa-bucket"></i>Theo lô nguyên liệu<small>${c.raws.map(r => r.id).join(', ')}</small></button><button class="${TR_SCOPE === 'src' ? 'on' : ''}" onclick="${call('txScope', 'src')}"><i class="fa-solid fa-map-location-dot"></i>Theo vùng trồng ±30 ngày<small>${c.srcs.map(s => s.id).join(', ')}</small></button></div>
    <div class="grid g4 mt12">
     <div class="kpi pur"><i class="fa-solid fa-cubes"></i><div><small>Lô thành phẩm liên quan</small><strong>${aff.length}</strong><span>${aff.filter(x => x.level === 'ok').length} lô đủ điều kiện EU</span></div></div>
     <div class="kpi grn"><i class="fa-solid fa-warehouse"></i><div><small>Còn trong kho – khóa được ngay</small><strong>${fmt(stockKg / 1000, 1)} tấn</strong><span>${lockable.length} lô chưa khóa</span></div></div>
     <div class="kpi blue"><i class="fa-solid fa-ship"></i><div><small>Đã giao khách</small><strong>${fmt(shipKg / 1000, 1)} tấn</strong><span>${ships.filter(s => s.done).length} lượt xuất</span></div></div>
     <div class="kpi red"><i class="fa-solid fa-bullhorn"></i><div><small>Khách hàng cần thông báo</small><strong>${cus.length}</strong><span>${ships.filter(s => s.i.container).length} container</span></div></div></div>
    <div class="twrap mt12"><table class="t"><thead><tr><th>Lô thành phẩm</th><th>Mẻ · ngày</th><th>Vùng trồng</th><th class="tr">Sản lượng</th><th>Còn trong kho</th><th>Đã xuất cho</th><th>Kết luận</th></tr></thead><tbody>
     ${aff.map(x => {const lv = TX_LV[x.level]; return `<tr class="${x.lot === c.lot ? 'tx-me' : ''}"><td class="mono fw8"><a class="doclink" onclick="${call('txRun', x.lot)}">${esc(x.lot)}</a></td><td>${esc(x.b?.id || '')}<br><small class="muted">${dmy(x.b?.date)}</small></td><td>${x.srcs.map(s => `<span class="tx-pill ${s.eudr ? '' : 'bad'}">${esc(s.id)}</span>`).join('')}</td><td class="tr">${fmt(x.qty)} ${esc(IT(x.item).uom)}</td><td>${x.ls.length ? x.ls.map(l => `<span class="st ${l.status === 'hold' ? 'red' : 'blue'}">${esc(l.cell)} · ${fmt(l.qty)}</span>`).join(' ') : '<span class="muted">—</span>'}</td><td>${x.ships.length ? x.ships.map(s => `<div><b class="mono">${esc(s.i.so || s.i.id)}</b> <small class="muted">${esc(txCus(s.i))}${s.i.container ? ' · ' + esc(s.i.container) : ''}</small>${s.done ? '' : ' <span class="st warn">Đang xử lý – chặn được</span>'}</div>`).join('') : '<span class="muted">Chưa xuất</span>'}</td><td><span class="tx-lv ${lv[2]}"><i class="fa-solid ${lv[1]}"></i>${lv[0]}</span></td></tr>`}).join('')}</tbody></table></div>
    <div class="factions"><span class="muted"><i class="fa-solid fa-circle-info"></i> Mô phỏng thu hồi: khóa tồn trong kho để không xuất tiếp, xuất danh sách khách để thông báo.</span><div class="r">
     <button class="btn" onclick="${call('txRecallCSV', c.lot)}"><i class="fa-solid fa-file-csv"></i>Danh sách khách hàng</button>
     ${lockable.length ? bp('qc.hold', `Khóa ${lockable.length} lô còn trong kho`, call('txRecallLock', c.lot), 'dng', 'fa-lock') : ''}</div></div></div>`;
}
function txRecallLock(lot){
  if (!can('qc.hold')) return deny('qc.hold');
  const aff = txAffected(txCtx(lot), TR_SCOPE).filter(x => x.ls.some(l => l.status !== 'hold'));
  const why = prompt(`Khóa tồn kho của ${aff.length} lô bị ảnh hưởng. Lý do:`, `Sự cố nguồn nguyên liệu của lô ${lot} – chờ điều tra`); if (why === null) return;
  let n = 0, skip = 0;
  aff.forEach(x => x.ls.forEach(l => {if (l.status === 'hold') return; if (l.alloc > 0) {skip++; return} l.status = 'hold'; n++}));
  aff.forEach(x => audit('Tạm khóa lô (thu hồi)', `${x.lot} – ${why}`));
  toast(`Đã khóa <b>${n}</b> dòng tồn của ${aff.length} lô${skip ? ` · ${skip} dòng đang giữ cho phiếu xuất – cần hủy phiếu trước` : ''}`, 'warn'); render();
}
function txRecallCSV(lot){
  const aff = txAffected(txCtx(lot), TR_SCOPE);
  const rows = [['Lo thanh pham', 'Phieu xuat', 'Don hang', 'Khach hang', 'Container', 'Chi', 'Ngay', 'So luong', 'DVT']];
  aff.forEach(x => x.ships.forEach(s => rows.push([x.lot, s.i.id, s.i.so || '', txCus(s.i), s.i.container || '', s.i.seal || '', s.i.date, s.qty, IT(x.item).uom])));
  downloadText(`thu_hoi_${lot}.csv`, toCSV(rows)); audit('Xuất danh sách thu hồi', lot);
}

/* =========================================================
   XUẤT HỒ SƠ – JSON, GeoJSON, báo cáo in A4
   ========================================================= */
function txGeoJSON(c){
  return {type:'FeatureCollection', features:c.srcs.filter(s => s.geo && s.lat).map(s => {
    const k = 0.0009; const ring = txRing(s).map(([a, b]) => [+(s.lng + a * k).toFixed(6), +(s.lat - b * k).toFixed(6)]); ring.push(ring[0]);
    return {type:'Feature', properties:{id:s.id, name:s.name, area_ha:s.area, plots:s.plots, deforestation_free:!!s.eudr, legal:!!s.legal, lot:c.lot}, geometry:{type:'Polygon', coordinates:[ring]}}})};
}
function txGeo(lot){const c = txCtx(lot); downloadText(`EUDR_${lot}.geojson`, JSON.stringify(txGeoJSON(c), null, 2), 'application/geo+json'); audit('Tải GeoJSON vùng trồng', lot)}
function exportEUDR(lot){
  const c = txCtx(lot);
  const o = {
    dds_reference:c.dds, status:TX_LV[c.level][0], operator:'DAKLAORUCO', hs_code:c.latex ? '4001.10' : '4001.22', country_of_production:'LA',
    product:{code:c.item, name:IT(c.item).name, lot:c.lot, quantity:c.qty, unit:IT(c.item).uom, net_kg:Math.round(c.tpKg)},
    production:c.b ? {batch:c.b.id, line:c.b.line, date:c.b.date, input_dry_kg:Math.round(c.rawDry), yield_pct:+c.yld.toFixed(2)} : null,
    quality:c.qc ? {coa:c.qc.coa, date:c.qc.date, verdict:c.qc.verdict, results:c.qc.res} : null,
    raw_material:c.raws.map(r => {const d = txRaw(r); return {id:r.id, weigh_ticket:d.ticket, date:r.date, type:r.type, wet_kg:r.kg, drc:r.drc, dry_kg:Math.round(r.kg * r.drc / 100), source:r.src, tapping_plots:d.plots}}),
    plots:c.share.map(({s, pct}) => ({id:s.id, name:s.name, kind:s.kind, area_ha:s.area, lat:s.lat, lng:s.lng, share_pct:+pct.toFixed(1), geolocation:!!s.geo, deforestation_free_after_2020_12_31:!!s.eudr, legal:!!s.legal})),
    checks:c.gates.map(g => ({check:g[0], pass:!!g[1], note:g[2]})),
    shipments:c.ships.map(s => ({issue:s.i.id, so:s.i.so, customer:txCus(s.i), container:s.i.container, seal:s.i.seal, qty:s.qty, status:s.i.status})),
    geojson:txGeoJSON(c), generated:nowStr(), note:'Dữ liệu mẫu – bản trình bày; số tham chiếu DDS là mô phỏng'
  };
  downloadText(`EUDR_${lot}.json`, JSON.stringify(o, null, 2), 'application/json'); audit('Xuất hồ sơ EUDR', lot);
}
function txPrint(lot){
  const c = txCtx(lot), lv = TX_LV[c.level], it = IT(c.item), ev = txEvents(c);
  openModal(`<i class="fa-solid fa-route"></i>Báo cáo truy xuất ${esc(lot)}`, `<div class="vch">
   <div class="vch-h"><div class="vch-org"><span class="vch-logo"><i class="fa-solid fa-route"></i></span><div><b>DAKLAORUCO – Kho Thành phẩm</b><small>Hệ thống quản lý kho (WMS) · Truy xuất nguồn gốc & EUDR</small></div></div>
    <div class="vch-t"><h2>BÁO CÁO TRUY XUẤT NGUỒN GỐC</h2><div>Lô: <b class="mono">${esc(lot)}</b> · Ngày lập ${dmy(today())}</div><div class="vch-bc">${BC(lot, {h:38, m:1.1})}</div></div>
    <div class="vch-qr">${QR(Codes.payload('LOT', lot, [c.item, c.b?.id || '']), 96)}<small>Quét để truy xuất</small></div></div>
   <div class="vch-info"><div><small>Sản phẩm</small><b>${esc(it.name)}</b></div><div><small>Sản lượng</small><b>${fmt(c.qty)} ${esc(it.uom)} · ${fmt(c.tpKg)} kg</b></div><div><small>Mẻ · ngày SX</small><b>${esc(c.b?.id || '—')} · ${dmy(c.b?.date)}</b></div><div><small>Kết luận</small><b class="${c.level === 'ok' ? 'green' : 'red'}">${lv[0]}</b></div>
    <div><small>COA</small><b>${esc(c.qc?.coa || '—')}</b></div><div><small>Hiệu suất thu hồi</small><b>${fmt(c.yld, 1)}%</b></div><div><small>Số tham chiếu DDS</small><b class="mono">${c.dds || '—'}</b></div><div><small>Mã HS</small><b>${c.latex ? '4001.10' : '4001.22'}</b></div></div>
   <div class="vch-sub"><i class="fa-solid fa-link"></i> Chuỗi truy xuất</div>
   <div class="twrap"><table class="t"><thead><tr><th>#</th><th>Mắt xích</th><th>Dữ liệu</th><th>Tình trạng</th></tr></thead><tbody>
    ${TX_STEPS.map(([id, t], k) => {const s = txStepState(c, id); return `<tr><td>${k + 1}</td><td class="fw8">${t}</td><td>${txStepSub(c, id)}</td><td>${s === 'ok' ? '<span class="st">Đầy đủ</span>' : s === 'idle' ? '<span class="st gray">Chưa phát sinh</span>' : s === 'warn' ? '<span class="st warn">Cần xử lý</span>' : '<span class="st red">Thiếu</span>'}</td></tr>`}).join('')}</tbody></table></div>
   <div class="vch-sub"><i class="fa-solid fa-scale-balanced"></i> Nguyên liệu & cân bằng khối lượng</div>
   <div class="twrap"><table class="t"><thead><tr><th>Lô NL</th><th>Phiếu cân</th><th>Vùng trồng</th><th>Lô cạo</th><th class="tr">KL tươi</th><th class="tr">DRC</th><th class="tr">Quy khô</th><th>EUDR</th></tr></thead><tbody>
    ${c.raws.map(r => {const d = txRaw(r), s = SRC(r.src); return `<tr><td class="mono">${esc(r.id)}</td><td class="mono">${d.ticket}</td><td>${esc(r.src)}</td><td>${d.plots.join(', ')}</td><td class="tr">${fmt(r.kg)}</td><td class="tr">${r.drc}%</td><td class="tr">${fmt(r.kg * r.drc / 100)}</td><td>${s?.eudr ? '✓ Đạt' : '✗ Thiếu'}</td></tr>`}).join('')}
    <tr class="tx-tot"><td colspan="4">Tổng đầu vào → thành phẩm ${fmt(c.tpDry)} kg khô</td><td class="tr">${fmt(c.wet)}</td><td></td><td class="tr">${fmt(c.rawDry)}</td><td>${fmt(c.yld, 1)}%</td></tr></tbody></table></div>
   <div class="vch-sub"><i class="fa-solid fa-list-check"></i> Kiểm tra điều kiện</div>
   <div class="vch-att"><div class="att-grid">${c.gates.map(g => `<div class="att ${g[1] ? 'ok' : ''}"><i class="fa-solid ${g[1] ? 'fa-circle-check' : 'fa-circle-xmark'}"></i><span>${esc(g[0])} <small class="muted">– ${esc(g[2])}</small></span><b>${g[1] ? '<i class="fa-solid fa-check"></i>' : 'chưa đạt'}</b></div>`).join('')}</div></div>
   ${c.ships.length ? `<div class="vch-sub"><i class="fa-solid fa-ship"></i> Giao hàng</div><div class="twrap"><table class="t"><thead><tr><th>Phiếu xuất</th><th>Đơn hàng</th><th>Khách hàng</th><th>Container · chì</th><th class="tr">SL</th></tr></thead><tbody>${c.ships.map(s => `<tr><td class="mono">${esc(s.i.id)}</td><td class="mono">${esc(s.i.so || '—')}</td><td>${esc(txCus(s.i))}</td><td class="mono">${esc(s.i.container || '—')} ${esc(s.i.seal || '')}</td><td class="tr">${fmt(s.qty)} ${esc(it.uom)}</td></tr>`).join('')}</tbody></table></div>` : ''}
   <div class="vch-sub"><i class="fa-solid fa-timeline"></i> Mốc thời gian chính</div>
   <div class="trail">${ev.filter(e => e.k !== 'audit' || /COA|KCS|cổng|khóa|Duyệt/i.test(e.a)).slice(0, 14).map(e => `<div class="tr-i"><span class="mono">${esc(e.t)}</span><b>${esc(e.a)}</b><span class="muted">${esc(e.d || '')}</span></div>`).join('')}</div>
   ${signHTML(['Người lập báo cáo', 'Trưởng KCS', 'Phụ trách vùng trồng', 'Giám đốc nhà máy'])}
   <div class="vch-foot"><i class="fa-solid fa-shield-halved"></i> Báo cáo sinh tự động từ chứng từ trong WMS · Dữ liệu mẫu cho bản trình bày · Số tham chiếu DDS là mô phỏng</div></div>
   <div class="factions"><button class="btn" onclick="closeModal()">Đóng</button><div class="r"><button class="btn" onclick="${call('exportEUDR', lot)}"><i class="fa-solid fa-file-export"></i>Hồ sơ EUDR</button><button class="btn pri" onclick="printDoc()"><i class="fa-solid fa-print"></i>In báo cáo</button></div></div>`, {w:'min(1080px,100%)'});
}
