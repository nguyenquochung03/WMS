/* =========================================================
   DAKLAORUCO WMS v1 – DỮ LIỆU MẪU (chỉ phục vụ trình bày)
   Mọi số liệu là giả lập; khi triển khai thật sẽ lấy từ khảo sát.
   ========================================================= */
'use strict';

const TODAY = '2026-12-19';

/* ---------- Vai trò & quyền ---------- */
const ROLES = [
  {id:'thukho',    name:'Thủ kho',                       ico:'fa-user-gear'},
  {id:'truongkho', name:'Trưởng kho',                    ico:'fa-user-tie'},
  {id:'admin',     name:'Ban Giám đốc / Quản trị',       ico:'fa-crown'},
  {id:'qc',        name:'Nhân viên KCS / QC',            ico:'fa-flask'},
  {id:'ktsx',      name:'Kỹ thuật sản xuất (nhà máy)',   ico:'fa-industry'},
  {id:'bvtv',      name:'Kỹ thuật nông trường / BVTV',   ico:'fa-seedling'},
  {id:'cokhi',     name:'Cơ khí – bảo trì',              ico:'fa-screwdriver-wrench'},
  {id:'baove',     name:'Bảo vệ cổng',                   ico:'fa-shield-halved'},
  {id:'kinhdoanh', name:'Kinh doanh – xuất khẩu',        ico:'fa-handshake'}
];

const PERM_LIST = [
  ['rc.create','Tạo phiếu nhập'],['rc.receive','Kiểm đếm nhận hàng'],['rc.qc','Kiểm tra chất lượng đầu vào'],['rc.putaway','Cất hàng vào ô'],
  ['is.create','Tạo đề nghị xuất'],['is.approve','Duyệt phiếu xuất'],['is.pick','Lấy hàng (pick)'],['is.pack','Đóng gói / container'],['is.gate','Xác nhận ra cổng'],
  ['st.transfer','Chuyển ô trong kho'],['ct.plan','Lập kế hoạch kiểm kê'],['ct.count','Nhập số đếm'],['ct.approve','Duyệt chênh lệch kiểm kê'],
  ['qc.result','Nhập kết quả KCS'],['qc.hold','Tạm khóa / mở khóa lô'],['md.edit','Sửa danh mục'],['sys.admin','Cấu hình hệ thống']
];

const PERMS = {
  thukho:    ['rc.create','rc.receive','rc.putaway','is.create','is.pick','st.transfer','ct.count','md.edit'],
  truongkho: ['rc.create','rc.receive','rc.qc','rc.putaway','is.create','is.approve','is.pick','is.pack','st.transfer','ct.plan','ct.count','ct.approve','qc.hold','md.edit'],
  admin:     PERM_LIST.map(p=>p[0]),
  qc:        ['rc.qc','qc.result','qc.hold'],
  ktsx:      ['is.create','rc.create'],
  bvtv:      ['is.create'],
  cokhi:     ['is.create'],
  baove:     ['is.gate'],
  kinhdoanh: ['is.create','is.pack']
};

/* ---------- Kho ---------- */
const WAREHOUSES = [
  {id:'NTSR', name:'Kho Nông trường Sầu riêng', short:'Kho NT Sầu riêng', kind:'vt', ico:'fa-seedling', place:'Nông trường sầu riêng – Champasak', keeper:'Thủ kho NT'},
  {id:'VTNM', name:'Kho Vật tư Nhà máy',        short:'Kho Vật tư NM',   kind:'vt', ico:'fa-toolbox',  place:'Nhà máy chế biến cao su', keeper:'Thủ kho VT'},
  {id:'TPNM', name:'Kho Thành phẩm Nhà máy',    short:'Kho Thành phẩm',  kind:'tp', ico:'fa-boxes-stacked', place:'Nhà máy chế biến cao su', keeper:'Thủ kho TP'}
];

/* ---------- 12 nhóm hàng ---------- */
const GROUPS = [
  {id:'PB',   name:'Phân bón',                 ico:'fa-sack-xmark',      color:'#16a34a'},
  {id:'BVTV', name:'Thuốc bảo vệ thực vật',    ico:'fa-spray-can-sparkles', color:'#dc2626'},
  {id:'GIONG',name:'Cây giống',                ico:'fa-seedling',        color:'#65a30d'},
  {id:'NL',   name:'Nhiên liệu – dầu mỡ',      ico:'fa-gas-pump',        color:'#0f766e'},
  {id:'TUOI', name:'Vật tư tưới',              ico:'fa-droplet',         color:'#0284c7'},
  {id:'PT',   name:'Máy móc – phụ tùng',       ico:'fa-gears',           color:'#475569'},
  {id:'BHLD', name:'Bảo hộ lao động',          ico:'fa-helmet-safety',   color:'#ea580c'},
  {id:'VTKT', name:'Vật tư khai thác mủ',      ico:'fa-bowl-food',       color:'#a16207'},
  {id:'HC',   name:'Hóa chất chế biến',        ico:'fa-flask-vial',      color:'#c026d3'},
  {id:'BB',   name:'Bao bì – pallet',          ico:'fa-box',             color:'#b45309'},
  {id:'TP',   name:'Thành phẩm cao su',        ico:'fa-cubes',           color:'#7c3aed'},
  {id:'VPP',  name:'Văn phòng phẩm',           ico:'fa-paperclip',       color:'#64748b'}
];

/* ---------- Đơn vị & quy đổi ---------- */
const UOMS = [
  {u:'bành', base:'kg', f:33.33, note:'1 bành SVR = 33,33 kg (chuẩn đóng gói xuất khẩu)'},
  {u:'pallet', base:'bành', f:36, note:'1 pallet = 36 bành ≈ 1,2 tấn'},
  {u:'container 20ft', base:'pallet', f:16, note:'Đóng 16 pallet ≈ 19,2 tấn / cont'},
  {u:'kg ướt (latex)', base:'kg khô', f:'× DRC', note:'kg khô = kg ướt × DRC% (VD: 10.000 kg × 60,2% = 6.020 kg khô)'},
  {u:'bao NPK', base:'kg', f:50, note:'Bao 50 kg'},
  {u:'can axit', base:'kg', f:25, note:'Can 25 kg, nồng độ 85%'},
  {u:'thùng thuốc', base:'chai', f:20, note:'Thùng 20 chai 1 lít'}
];

/* ---------- Mặt hàng ---------- */
/* manage: lot = quản lý theo lô; exp = có hạn dùng; serial = theo số máy; hz = hàng nguy hiểm (cần MSDS); qc = phải kiểm tra trước khi dùng */
const ITEMS = [
  {code:'NPK-16-16-8',  name:'Phân NPK 16-16-8 (bao 50kg)',      grp:'PB',   uom:'bao',  wh:'NTSR', min:40,  rop:80,  max:400, price:32,   abc:'A', lot:1},
  {code:'URE-46',       name:'Phân Urê 46%N (bao 50kg)',          grp:'PB',   uom:'bao',  wh:'NTSR', min:30,  rop:60,  max:300, price:28,   abc:'A', lot:1},
  {code:'VOI-BOT',      name:'Vôi bột nông nghiệp (bao 25kg)',    grp:'PB',   uom:'bao',  wh:'NTSR', min:20,  rop:40,  max:200, price:4,    abc:'C', lot:1},
  {code:'THUOC-KING93', name:'Thuốc trừ nấm KING 93 (chai 1L)',   grp:'BVTV', uom:'chai', wh:'NTSR', min:20,  rop:40,  max:200, price:12,   abc:'B', lot:1, exp:1, hz:1, qc:1},
  {code:'PH-THANTOC',   name:'Thuốc phòng thối thân, xì mủ',      grp:'BVTV', uom:'chai', wh:'NTSR', min:15,  rop:30,  max:150, price:15,   abc:'B', lot:1, exp:1, hz:1, qc:1},
  {code:'GIONG-MONTHONG',name:'Cây giống sầu riêng Monthong',     grp:'GIONG',uom:'cây',  wh:'NTSR', min:50,  rop:100, max:600, price:6,    abc:'B', lot:1, qc:1},
  {code:'BEC-TUOI-60',  name:'Béc tưới nhỏ giọt 60 L/h',          grp:'TUOI', uom:'cái',  wh:'NTSR', min:100, rop:200, max:2000,price:0.8,  abc:'C'},
  {code:'ONG-HDPE63',   name:'Ống HDPE D63 PN10',                  grp:'TUOI', uom:'mét',  wh:'NTSR', min:200, rop:400, max:3000,price:2.4,  abc:'B'},
  {code:'MAYBOM-22KW',  name:'Máy bơm tưới 22 kW',                 grp:'PT',   uom:'cái',  wh:'NTSR', min:1,   rop:1,   max:3,   price:1850, abc:'A', serial:1},
  {code:'DAU-DIESEL',   name:'Dầu Diesel 0,05S',                   grp:'NL',   uom:'lít',  wh:'NTSR', min:1000,rop:2000,max:8000,price:1.1,  abc:'A', hz:1},
  {code:'BHLD-BVTV',    name:'Bộ bảo hộ phun thuốc BVTV',         grp:'BHLD', uom:'bộ',   wh:'NTSR', min:10,  rop:20,  max:80,  price:18,   abc:'C'},
  {code:'AXIT-FORMIC',  name:'Axit formic 85% (can 25kg)',        grp:'HC',   uom:'can',  wh:'VTNM', min:20,  rop:40,  max:160, price:38,   abc:'A', lot:1, exp:1, hz:1, qc:1},
  {code:'NH3-LONG',     name:'Amoniac bảo quản latex (bình 50kg)',grp:'HC',   uom:'bình', wh:'VTNM', min:6,   rop:12,  max:40,  price:65,   abc:'B', lot:1, exp:1, hz:1, qc:1},
  {code:'CHEN-MU',      name:'Chén hứng mủ nhựa 650ml',           grp:'VTKT', uom:'cái',  wh:'VTNM', min:2000,rop:4000,max:20000,price:0.12,abc:'C'},
  {code:'MANG-MU',      name:'Máng hứng mủ inox',                 grp:'VTKT', uom:'cái',  wh:'VTNM', min:2000,rop:4000,max:20000,price:0.05,abc:'C'},
  {code:'BAO-PE',       name:'Túi PE bọc bành 0,03mm',            grp:'BB',   uom:'cái',  wh:'VTNM', min:3000,rop:6000,max:30000,price:0.04,abc:'B'},
  {code:'PALLET-GO',    name:'Pallet gỗ hun trùng 1,1×1,1m',      grp:'BB',   uom:'cái',  wh:'VTNM', min:60,  rop:120, max:600, price:9,    abc:'B'},
  {code:'LOC-DAU-XN',   name:'Lọc dầu xe nâng',                    grp:'PT',   uom:'cái',  wh:'VTNM', min:4,   rop:8,   max:30,  price:14,   abc:'C'},
  {code:'DAY-CUROA-B60',name:'Dây curoa B60 máy cán kéo',          grp:'PT',   uom:'sợi',  wh:'VTNM', min:6,   rop:10,  max:40,  price:11,   abc:'B'},
  {code:'GANG-TAY',     name:'Găng tay cao su chống hóa chất',    grp:'BHLD', uom:'đôi',  wh:'VTNM', min:50,  rop:100, max:600, price:1.5,  abc:'C'},
  {code:'VPP-A4',       name:'Giấy A4 70gsm',                      grp:'VPP',  uom:'ram',  wh:'VTNM', min:10,  rop:20,  max:100, price:3.2,  abc:'C'},
  {code:'SVR3L',        name:'Cao su SVR 3L (bành 33,33kg)',      grp:'TP',   uom:'bành', wh:'TPNM', min:0,   rop:0,   max:6000,price:57,   abc:'A', lot:1, qc:1},
  {code:'SVR10',        name:'Cao su SVR 10 (bành 33,33kg)',      grp:'TP',   uom:'bành', wh:'TPNM', min:0,   rop:0,   max:4000,price:52,   abc:'A', lot:1, qc:1},
  {code:'LATEX-HA',     name:'Mủ kem Latex HA 60% DRC',           grp:'TP',   uom:'kg',   wh:'TPNM', min:0,   rop:0,   max:60000,price:1.35,abc:'A', lot:1, qc:1}
];

/* MSDS – phiếu an toàn hóa chất */
const MSDS = {
  'THUOC-KING93':{cls:'Độc nhóm III', ico:'fa-skull-crossbones', ppe:'Khẩu trang than hoạt tính, găng nitrile, kính', store:'Phòng cách ly B, có khóa, xa nguồn nước', first:'Rửa da bằng nước sạch 15 phút; mang nhãn đến cơ sở y tế'},
  'PH-THANTOC':  {cls:'Độc nhóm III', ico:'fa-skull-crossbones', ppe:'Găng nitrile, áo bảo hộ', store:'Phòng cách ly B', first:'Súc miệng, không gây nôn'},
  'DAU-DIESEL':  {cls:'Dễ cháy loại 3', ico:'fa-fire', ppe:'Găng chịu dầu', store:'Bồn ngoài trời, có đê bao, cách 15m nguồn lửa', first:'Bình CO₂/bột; không dùng nước'},
  'AXIT-FORMIC': {cls:'Ăn mòn loại 8', ico:'fa-flask', ppe:'Kính che mặt, găng cao su, ủng', store:'Khu H, nền chống axit, thông gió', first:'Rửa nước 20 phút, không trung hòa trên da'},
  'NH3-LONG':    {cls:'Khí độc – ăn mòn', ico:'fa-wind', ppe:'Mặt nạ phòng độc, găng', store:'Khu H, xa axit ≥ 5m', first:'Đưa ra nơi thoáng khí; rửa mắt'}
};

/* ---------- Ô / vị trí (tọa độ sơ đồ, đơn vị px) ---------- */
/* type: ke (kệ), san (sàn/đống), hz (nguy hiểm), tank (bồn), qc (khu chờ kiểm), stage (khu tập kết xuất) */
const MAPS = {
  NTSR:{w:1120,h:560,
    zones:[{t:'A · PHÂN BÓN',x:40,y:50,w:420,h:250},{t:'B · THUỐC BVTV (CÁCH LY)',x:500,y:50,w:300,h:250},{t:'C · GIỐNG & VẬT TƯ TƯỚI',x:40,y:360,w:520,h:170},{t:'D · NHIÊN LIỆU',x:880,y:340,w:200,h:190}],
    walls:[{x:20,y:20,w:820,h:8},{x:20,y:20,w:8,h:525},{x:20,y:537,w:560,h:8},{x:832,y:20,w:8,h:300}],
    doors:[{t:'CỬA NHẬP',x:600,y:532,w:110,h:18},{t:'CỬA XUẤT',x:827,y:180,w:18,h:90}],
    aisles:[{t:'LỐI ĐI XE NÂNG',x:40,y:310,w:780,h:40}],
    rooms:[{t:'VĂN PHÒNG KHO',x:600,y:360,w:220,h:150,g:1}]},
  VTNM:{w:1120,h:560,
    zones:[{t:'H · HÓA CHẤT',x:40,y:50,w:330,h:220},{t:'K · KỆ PHỤ TÙNG',x:410,y:50,w:420,h:220},{t:'B · BAO BÌ – PALLET',x:40,y:350,w:440,h:180},{t:'V · BHLĐ – VPP – KHAI THÁC',x:520,y:350,w:310,h:180}],
    walls:[{x:20,y:20,w:1080,h:8},{x:20,y:20,w:8,h:525},{x:20,y:537,w:1080,h:8},{x:1092,y:20,w:8,h:525}],
    doors:[{t:'CỬA NHẬP / XUẤT',x:870,y:532,w:160,h:18}],
    aisles:[{t:'LỐI ĐI CHÍNH',x:40,y:285,w:800,h:50}],
    rooms:[{t:'QUẦY CẤP PHÁT',x:870,y:60,w:200,h:120},{t:'TỦ ĐỒ AN TOÀN',x:870,y:210,w:200,h:90,g:1}]},
  TPNM:{w:1120,h:560,
    zones:[{t:'P-A · SVR 3L',x:40,y:50,w:520,h:240},{t:'P-B · SVR 10',x:600,y:50,w:260,h:240},{t:'Q · CHỜ KIỂM (KCS)',x:40,y:360,w:300,h:170},{t:'X · TẬP KẾT XUẤT / ĐÓNG CONT',x:380,y:360,w:300,h:170},{t:'T · BỒN LATEX',x:900,y:60,w:190,h:300}],
    walls:[{x:20,y:20,w:860,h:8},{x:20,y:20,w:8,h:525},{x:20,y:537,w:860,h:8},{x:872,y:20,w:8,h:525}],
    doors:[{t:'CỬA TỪ DÂY CHUYỀN',x:15,y:180,w:18,h:90},{t:'DOCK XUẤT CONT',x:420,y:532,w:220,h:18}],
    aisles:[{t:'LỐI ĐI XE NÂNG',x:40,y:300,w:820,h:50}],
    rooms:[{t:'PHÒNG KCS',x:720,y:380,w:140,h:140,g:1},{t:'CÂN',x:900,y:400,w:190,h:60}]}
};

function _cellsGen(){
  const c=[];
  // NTSR – A: 6 ô sàn phân bón (2 hàng × 3)
  for(let r=0;r<2;r++)for(let k=0;k<3;k++)c.push({id:'A-0'+(r*3+k+1),wh:'NTSR',zone:'A',type:'san',x:58+k*135,y:72+r*112,w:120,h:98,cap:300,row:r+1,col:k+1});
  for(let k=0;k<3;k++)c.push({id:'B-0'+(k+1),wh:'NTSR',zone:'B',type:'hz',x:518+k*93,y:72,w:82,h:210,cap:200,row:1,col:k+1});
  for(let k=0;k<4;k++)c.push({id:'C-0'+(k+1),wh:'NTSR',zone:'C',type:'ke',x:58+k*125,y:384,w:112,h:128,cap:k<2?800:3000,row:1,col:k+1});
  c.push({id:'D-T1',wh:'NTSR',zone:'D',type:'tank',x:925,y:375,w:115,h:115,cap:10000,row:1,col:1});
  // VTNM
  for(let k=0;k<3;k++)c.push({id:'H-0'+(k+1),wh:'VTNM',zone:'H',type:'hz',x:58+k*102,y:72,w:90,h:180,cap:k<2?120:40,row:1,col:k+1});
  for(let r=0;r<2;r++)for(let k=0;k<4;k++)c.push({id:'K-0'+(r*4+k+1),wh:'VTNM',zone:'K',type:'ke',x:428+k*100,y:72+r*98,w:88,h:86,cap:60,row:r+1,col:k+1});
  for(let k=0;k<3;k++)c.push({id:'BB-0'+(k+1),wh:'VTNM',zone:'B',type:'san',x:58+k*140,y:372,w:128,h:140,cap:k===2?400:40000,row:1,col:k+1});
  for(let k=0;k<3;k++)c.push({id:'V-0'+(k+1),wh:'VTNM',zone:'V',type:'ke',x:538+k*96,y:372,w:86,h:140,cap:30000,row:1,col:k+1});
  // TPNM
  for(let r=0;r<2;r++)for(let k=0;k<4;k++)c.push({id:'PA-0'+(r*4+k+1),wh:'TPNM',zone:'P-A',type:'san',x:58+k*124,y:72+r*108,w:112,h:96,cap:288,row:r+1,col:k+1});
  for(let r=0;r<2;r++)for(let k=0;k<2;k++)c.push({id:'PB-0'+(r*2+k+1),wh:'TPNM',zone:'P-B',type:'san',x:618+k*118,y:72+r*108,w:106,h:96,cap:288,row:r+1,col:k+1});
  for(let k=0;k<2;k++)c.push({id:'Q-0'+(k+1),wh:'TPNM',zone:'Q',type:'qc',x:58+k*140,y:384,w:128,h:128,cap:288,row:1,col:k+1});
  for(let k=0;k<2;k++)c.push({id:'X-0'+(k+1),wh:'TPNM',zone:'X',type:'stage',x:398+k*140,y:384,w:128,h:128,cap:576,row:1,col:k+1});
  for(let k=0;k<2;k++)c.push({id:'T-0'+(k+1),wh:'TPNM',zone:'T',type:'tank',x:935,y:90+k*135,w:120,h:120,cap:30000,row:k+1,col:1});
  return c;
}

/* ---------- Vùng trồng / nguồn cung ---------- */
const SOURCES = [
  {id:'VT-CPS-01', name:'Vùng trồng CPS-01 (Champasak)', kind:'Vườn cây công ty', area:412.5, plots:38, geo:1, defor:'Không phát hiện mất rừng sau 31/12/2020', legal:1, eudr:1, lat:14.88, lng:106.05},
  {id:'VT-CPS-02', name:'Vùng trồng CPS-02 (Champasak)', kind:'Vườn cây công ty', area:286.0, plots:24, geo:1, defor:'Không phát hiện mất rừng sau 31/12/2020', legal:1, eudr:1, lat:14.95, lng:106.12},
  {id:'VT-SLV-01', name:'Vùng trồng SLV-01 (Salavan)',   kind:'Vườn cây công ty', area:198.4, plots:17, geo:1, defor:'Không phát hiện mất rừng sau 31/12/2020', legal:1, eudr:1, lat:15.71, lng:106.42},
  {id:'TM-HD-07',  name:'Hộ dân liên kết HD-07',          kind:'Thu mua tiểu điền', area:12.0, plots:3, geo:0, defor:'Chưa có ranh giới lô (polygon)', legal:1, eudr:0, lat:15.10, lng:106.20},
  {id:'NCC-PB-01', name:'NCC phân bón – Pakse (mẫu)',     kind:'Nhà cung cấp vật tư', area:0, plots:0, geo:0, defor:'—', legal:1, eudr:null},
  {id:'NCC-HC-02', name:'NCC hóa chất – Viêng Chăn (mẫu)',kind:'Nhà cung cấp vật tư', area:0, plots:0, geo:0, defor:'—', legal:1, eudr:null}
];

/* ---------- Tiêu chuẩn SVR (TCVN 3769) ---------- */
const SPECS = {
  SVR3L:{dirt:[null,0.03],ash:[null,0.50],vm:[null,0.80],n:[null,0.60],po:[35,null],pri:[60,null],color:[null,6]},
  SVR10:{dirt:[null,0.08],ash:[null,0.60],vm:[null,0.80],n:[null,0.60],po:[30,null],pri:[50,null]}
};
const SPEC_LABEL = {dirt:'Tạp chất (%)',ash:'Tro (%)',vm:'Chất bay hơi (%)',n:'Nitơ (%)',po:'Po',pri:'PRI',color:'Màu Lovibond',mooney:'Mooney ML(1+4)'};

/* ---------- Dữ liệu động (seed) ---------- */
function seedData(){
  const cells=_cellsGen();
  let sid=1;const L=(wh,item,lot,cell,qty,o={})=>Object.assign({id:'S'+(sid++),wh,item,lot,cell,qty,alloc:0,status:'ok',mfg:null,exp:null,src:null},o);
  const stock=[
    // NTSR
    L('NTSR','NPK-16-16-8','NPK-2611-01','A-01',180,{mfg:'2026-11-05',src:'NCC-PB-01'}),
    L('NTSR','NPK-16-16-8','NPK-2612-02','A-02',120,{mfg:'2026-12-02',src:'NCC-PB-01'}),
    L('NTSR','URE-46','URE-2610-01','A-03',52,{mfg:'2026-10-12',src:'NCC-PB-01'}),
    L('NTSR','VOI-BOT','VOI-2609-01','A-05',95,{mfg:'2026-09-20',src:'NCC-PB-01'}),
    L('NTSR','THUOC-KING93','K93-2604-A','B-01',36,{mfg:'2026-04-10',exp:'2027-02-10',src:'NCC-HC-02'}),
    L('NTSR','THUOC-KING93','K93-2609-B','B-01',60,{mfg:'2026-09-01',exp:'2028-09-01',src:'NCC-HC-02'}),
    L('NTSR','PH-THANTOC','PTT-2603-A','B-02',24,{mfg:'2026-03-05',exp:'2027-01-20',src:'NCC-HC-02'}),
    L('NTSR','GIONG-MONTHONG','GMT-2612-01','C-01',240,{mfg:'2026-12-01',src:'NCC-PB-01'}),
    L('NTSR','GIONG-MONTHONG','GMT-2612-02','C-02',85,{status:'qc',mfg:'2026-12-15',src:'NCC-PB-01'}),
    L('NTSR','BEC-TUOI-60',null,'C-03',1450),
    L('NTSR','ONG-HDPE63',null,'C-04',380),
    L('NTSR','MAYBOM-22KW','SN-22K-0391','C-03',2),
    L('NTSR','DAU-DIESEL',null,'D-T1',2650),
    L('NTSR','BHLD-BVTV',null,'B-03',14),
    // VTNM
    L('VTNM','AXIT-FORMIC','AF-2610-01','H-01',30,{mfg:'2026-10-01',exp:'2027-04-01',src:'NCC-HC-02'}),
    L('VTNM','AXIT-FORMIC','AF-2612-02','H-02',48,{mfg:'2026-12-03',exp:'2027-06-03',src:'NCC-HC-02'}),
    L('VTNM','NH3-LONG','NH3-2611-01','H-03',9,{mfg:'2026-11-10',exp:'2027-05-10',src:'NCC-HC-02'}),
    L('VTNM','CHEN-MU',null,'V-03',12500),
    L('VTNM','MANG-MU',null,'V-03',3600),
    L('VTNM','BAO-PE',null,'BB-01',21000),
    L('VTNM','PALLET-GO',null,'BB-03',142),
    L('VTNM','LOC-DAU-XN',null,'K-01',6),
    L('VTNM','DAY-CUROA-B60',null,'K-02',8),
    L('VTNM','GANG-TAY',null,'V-01',260),
    L('VTNM','VPP-A4',null,'V-02',34),
    // TPNM
    L('TPNM','SVR3L','LOT-SVR3L-1203','PA-01',288,{mfg:'2026-12-03',src:'ME-2612-03'}),
    L('TPNM','SVR3L','LOT-SVR3L-1203','PA-02',216,{mfg:'2026-12-03',src:'ME-2612-03'}),
    L('TPNM','SVR3L','LOT-SVR3L-1210','PA-03',288,{mfg:'2026-12-10',src:'ME-2612-10'}),
    L('TPNM','SVR3L','LOT-SVR3L-1210','PA-04',144,{mfg:'2026-12-10',src:'ME-2612-10'}),
    L('TPNM','SVR3L','LOT-SVR3L-1214','PA-05',252,{mfg:'2026-12-14',src:'ME-2612-14'}),
    L('TPNM','SVR10','LOT-SVR10-1208','PB-01',288,{mfg:'2026-12-08',src:'ME-2612-08'}),
    L('TPNM','SVR10','LOT-SVR10-1208','PB-02',180,{mfg:'2026-12-08',src:'ME-2612-08'}),
    L('TPNM','SVR3L','LOT-SVR3L-1218','Q-01',216,{status:'qc',mfg:'2026-12-18',src:'ME-2612-18'}),
    L('TPNM','SVR10','LOT-SVR10-1217','Q-02',144,{status:'hold',mfg:'2026-12-17',src:'ME-2612-17'}),
    L('TPNM','LATEX-HA','LTX-2612-01','T-01',22400,{mfg:'2026-12-05',src:'ME-2612-L1',drc:60.4,nh3:0.71,vfa:0.028}),
    L('TPNM','LATEX-HA','LTX-2612-02','T-02',13800,{status:'qc',mfg:'2026-12-16',src:'ME-2612-L2',drc:60.1,nh3:0.68,vfa:0.035})
  ];

  const batches=[
    {id:'ME-2607-22',date:'2026-07-22',line:'SVR 3L',src:['NL-2607-31','NL-2607-32'],out:'LOT-SVR3L-0726',qty:576},
    {id:'ME-2612-03',date:'2026-12-03',line:'SVR 3L',src:['NL-2612-04','NL-2612-05'],out:'LOT-SVR3L-1203',qty:504},
    {id:'ME-2612-08',date:'2026-12-08',line:'SVR 10',src:['NL-2612-11','NL-2612-13'],out:'LOT-SVR10-1208',qty:468},
    {id:'ME-2612-10',date:'2026-12-10',line:'SVR 3L',src:['NL-2612-14'],out:'LOT-SVR3L-1210',qty:432},
    {id:'ME-2612-14',date:'2026-12-14',line:'SVR 3L',src:['NL-2612-19'],out:'LOT-SVR3L-1214',qty:252},
    {id:'ME-2612-17',date:'2026-12-17',line:'SVR 10',src:['NL-2612-22'],out:'LOT-SVR10-1217',qty:144},
    {id:'ME-2612-18',date:'2026-12-18',line:'SVR 3L',src:['NL-2612-23','NL-2612-24'],out:'LOT-SVR3L-1218',qty:216},
    {id:'ME-2612-19',date:'2026-12-19',line:'SVR 3L',src:['NL-2612-25','NL-2612-26'],out:'LOT-SVR3L-1219',qty:144},
    {id:'ME-2612-L1',date:'2026-12-05',line:'Latex HA',src:['NL-2612-07'],out:'LTX-2612-01',qty:22400},
    {id:'ME-2612-L2',date:'2026-12-16',line:'Latex HA',src:['NL-2612-21'],out:'LTX-2612-02',qty:13800}
  ];
  const rawLots=[
    {id:'NL-2607-31',src:'VT-CPS-01',type:'Mủ nước',kg:11800,drc:32.1,date:'2026-07-21'},
    {id:'NL-2607-32',src:'VT-SLV-01',type:'Mủ nước',kg:9400,drc:31.4,date:'2026-07-21'},
    {id:'NL-2612-04',src:'VT-CPS-01',type:'Mủ nước',kg:15200,drc:33.0,date:'2026-12-02'},
    {id:'NL-2612-05',src:'VT-CPS-02',type:'Mủ nước',kg:12100,drc:32.6,date:'2026-12-02'},
    {id:'NL-2612-07',src:'VT-CPS-01',type:'Mủ nước (latex)',kg:38000,drc:35.2,date:'2026-12-04'},
    {id:'NL-2612-11',src:'VT-SLV-01',type:'Mủ đông',kg:14800,drc:55.0,date:'2026-12-07'},
    {id:'NL-2612-13',src:'VT-CPS-02',type:'Mủ đông',kg:11000,drc:54.2,date:'2026-12-07'},
    {id:'NL-2612-14',src:'VT-CPS-01',type:'Mủ nước',kg:25600,drc:32.8,date:'2026-12-09'},
    {id:'NL-2612-19',src:'VT-CPS-02',type:'Mủ nước',kg:15300,drc:33.1,date:'2026-12-13'},
    {id:'NL-2612-21',src:'VT-SLV-01',type:'Mủ nước (latex)',kg:23100,drc:35.0,date:'2026-12-15'},
    {id:'NL-2612-22',src:'TM-HD-07',type:'Mủ đông',kg:8800,drc:53.0,date:'2026-12-16'},
    {id:'NL-2612-23',src:'VT-CPS-01',type:'Mủ nước',kg:7200,drc:32.9,date:'2026-12-17'},
    {id:'NL-2612-24',src:'VT-SLV-01',type:'Mủ nước',kg:6000,drc:32.0,date:'2026-12-17'},
    {id:'NL-2612-25',src:'VT-CPS-02',type:'Mủ nước',kg:4000,drc:33.2,date:'2026-12-18'},
    {id:'NL-2612-26',src:'VT-SLV-02',type:'Mủ nước',kg:3000,drc:32.6,date:'2026-12-18'}
  ];
  const qc=[
    {lot:'LOT-SVR3L-0726',item:'SVR3L',date:'2026-07-24',res:{dirt:0.018,ash:0.32,vm:0.41,n:0.35,po:41,pri:78,color:4,mooney:78},verdict:'pass',coa:'COA-2607-022',by:'KCS'},
    {lot:'LOT-SVR3L-1203',item:'SVR3L',date:'2026-12-04',res:{dirt:0.021,ash:0.34,vm:0.45,n:0.38,po:40,pri:76,color:4,mooney:80},verdict:'pass',coa:'COA-2612-003',by:'KCS'},
    {lot:'LOT-SVR10-1208',item:'SVR10',date:'2026-12-09',res:{dirt:0.061,ash:0.48,vm:0.52,n:0.41,po:36,pri:62,mooney:82},verdict:'pass',coa:'COA-2612-008',by:'KCS'},
    {lot:'LOT-SVR3L-1210',item:'SVR3L',date:'2026-12-11',res:{dirt:0.024,ash:0.36,vm:0.47,n:0.40,po:39,pri:74,color:5,mooney:79},verdict:'pass',coa:'COA-2612-010',by:'KCS'},
    {lot:'LOT-SVR3L-1214',item:'SVR3L',date:'2026-12-15',res:{dirt:0.019,ash:0.31,vm:0.44,n:0.36,po:42,pri:79,color:4,mooney:81},verdict:'pass',coa:'COA-2612-014',by:'KCS'},
    {lot:'LTX-2612-01',item:'LATEX-HA',date:'2026-12-06',res:{drc:60.4,tsc:61.8,nh3:0.71,vfa:0.028,mst:850,koh:0.55},verdict:'pass',coa:'COA-2612-L01',by:'KCS'},
    {lot:'LOT-SVR10-1217',item:'SVR10',date:'2026-12-18',res:{dirt:0.074,ash:0.52,vm:0.61,n:0.44,po:33,pri:55,mooney:84},verdict:'hold',coa:null,by:'KCS',note:'Đủ chỉ tiêu SVR10 nhưng nguồn TM-HD-07 thiếu ranh giới lô EUDR → tạm khóa'}
  ];
  const receipts=[
    {id:'PN-2612-031',wh:'NTSR',type:'PO',partner:'NCC-PB-01',ref:'PO-2612-014',date:'2026-12-18',status:'wait',by:'Thủ kho NT',lines:[{item:'URE-46',doc:120,act:null,lot:'URE-2612-02'},{item:'VOI-BOT',doc:60,act:null,lot:'VOI-2612-02'}]},
    {id:'PN-2612-032',wh:'VTNM',type:'PO',partner:'NCC-HC-02',ref:'PO-2612-019',date:'2026-12-18',status:'qc',by:'Thủ kho VT',lines:[{item:'AXIT-FORMIC',doc:40,act:40,lot:'AF-2612-03',exp:'2027-06-18'},{item:'GANG-TAY',doc:200,act:200}]},
    {id:'PN-2612-034',wh:'NTSR',type:'TRF',partner:'Kho Vật tư NM',ref:'PX-2612-040',date:'2026-12-17',status:'wait',by:'Tự động từ PX-2612-040',lines:[{item:'GANG-TAY',doc:40,act:null,lot:null,exp:null,src:'VTNM'}]},
    {id:'PN-2612-033',wh:'TPNM',type:'SX',partner:'Dây chuyền SVR 3L',ref:'ME-2612-19',date:'2026-12-19',status:'putaway',by:'Thủ kho TP',lines:[{item:'SVR3L',doc:144,act:144,lot:'LOT-SVR3L-1219',src:'ME-2612-19'}]},
    {id:'PN-2612-029',wh:'NTSR',type:'PO',partner:'NCC-PB-01',ref:'PO-2612-011',date:'2026-12-02',status:'done',by:'Thủ kho NT',lines:[{item:'NPK-16-16-8',doc:120,act:120,lot:'NPK-2612-02',cell:'A-02'}]},
    {id:'PN-2612-030',wh:'TPNM',type:'SX',partner:'Dây chuyền SVR 3L',ref:'ME-2612-18',date:'2026-12-18',status:'done',by:'Thủ kho TP',lines:[{item:'SVR3L',doc:216,act:216,lot:'LOT-SVR3L-1218',cell:'Q-01'}]}
  ];
  const issues=[
    {id:'PX-2612-040',wh:'VTNM',type:'DC',toWh:'NTSR',dept:'Kho nhận: Kho NT Sầu riêng',purpose:'Cấp găng tay cho đội phun thuốc',date:'2026-12-17',status:'done',by:'Thủ kho VT',truck:'Xe nội bộ 43C-118.20',lines:[{item:'GANG-TAY',qty:40,picks:[{lot:null,cell:'V-01',qty:40}]}],recv:'PN-2612-034'},
    {id:'PX-2612-041',wh:'NTSR',type:'CAP',dept:'Đội sản xuất số 2',purpose:'Bón thúc đợt 2 – Lô SR-05 (12,4 ha)',date:'2026-12-18',status:'wait',by:'Kỹ thuật NT',lines:[{item:'NPK-16-16-8',qty:62},{item:'URE-46',qty:20}]},
    {id:'PX-2612-042',wh:'VTNM',type:'CAP',dept:'Xưởng cơ khí',purpose:'Bảo dưỡng định kỳ xe nâng FD30 #2',date:'2026-12-18',status:'approved',by:'Cơ khí',lines:[{item:'LOC-DAU-XN',qty:2,picks:[]}]},
    {id:'PX-2612-043',wh:'TPNM',type:'BAN',dept:'Kinh doanh – xuất khẩu',purpose:'SO-2026-024 · Khách hàng Singapore (mẫu)',so:'SO-2026-024',date:'2026-12-17',status:'picked',by:'Kinh doanh',lines:[{item:'SVR3L',qty:576,picks:[]}]},
    {id:'PX-2607-018',wh:'TPNM',type:'BAN',dept:'Kinh doanh – xuất khẩu',purpose:'SO-2026-018 · Khách hàng Thượng Hải (mẫu)',so:'SO-2026-018',date:'2026-07-28',status:'done',by:'Kinh doanh',container:'TGHU 845210-3',seal:'SL-0726-118',truck:'51C-428.19',lines:[{item:'SVR3L',qty:576,picks:[{lot:'LOT-SVR3L-0726',cell:'PA-01',qty:576}]}]}
  ];
  /* chuyển ô trong cùng kho (điều chuyển giữa kho đi qua phiếu xuất DC → phiếu nhập TRF) */
  const transfers=[
    {id:'CO-2612-004',date:'2026-12-16',from:'TPNM',to:'TPNM',status:'done',by:'Thủ kho TP',lines:[{item:'SVR3L',qty:36,lot:'LOT-SVR3L-1218'}],note:'PA-03 → PA-04 (gom pallet cùng lô)'}
  ];
  const counts=[
    {id:'KK-2612-03',wh:'VTNM',scope:'Nhóm A – Hóa chất (khu H)',kind:'ABC tuần',date:'2026-12-16',status:'review',by:'Trưởng kho',
     lines:[{sid:'S15',sys:30,c1:30,c2:null},{sid:'S16',sys:48,c1:47,c2:47},{sid:'S17',sys:9,c1:9,c2:null}]},
    {id:'KK-2612-02',wh:'NTSR',scope:'Toàn kho – cuối tháng 11',kind:'Toàn bộ',date:'2026-11-30',status:'approved',by:'Trưởng kho',
     lines:[{sid:'S1',sys:180,c1:180},{sid:'S3',sys:52,c1:52},{sid:'S5',sys:36,c1:36},{sid:'S8',sys:240,c1:240},{sid:'S13',sys:2662,c1:2650,c2:2650,adj:-12}]}
  ];
  const ledger=[
    {t:'2026-07-23 09:10',doc:'PN-2607-022',wh:'TPNM',item:'SVR3L',lot:'LOT-SVR3L-0726',cell:'PA-01',qin:576,qout:0,by:'Thủ kho TP',note:'Nhập từ mẻ ME-2607-22'},
    {t:'2026-07-29 14:02',doc:'PX-2607-018',wh:'TPNM',item:'SVR3L',lot:'LOT-SVR3L-0726',cell:'PA-01',qin:0,qout:576,by:'Bảo vệ cổng',note:'Ra cổng cont TGHU 845210-3'},
    {t:'2026-11-30 17:20',doc:'KK-2612-02',wh:'NTSR',item:'DAU-DIESEL',lot:null,cell:'D-T1',qin:0,qout:12,by:'Trưởng kho',note:'Điều chỉnh kiểm kê (hao hụt bay hơi)'},
    {t:'2026-12-02 10:15',doc:'PN-2612-029',wh:'NTSR',item:'NPK-16-16-8',lot:'NPK-2612-02',cell:'A-02',qin:120,qout:0,by:'Thủ kho NT',note:'Nhập mua PO-2612-011'},
    {t:'2026-12-03 16:40',doc:'PN-2612-024',wh:'TPNM',item:'SVR3L',lot:'LOT-SVR3L-1203',cell:'PA-01',qin:288,qout:0,by:'Thủ kho TP',note:'Nhập từ mẻ ME-2612-03'},
    {t:'2026-12-03 16:52',doc:'PN-2612-024',wh:'TPNM',item:'SVR3L',lot:'LOT-SVR3L-1203',cell:'PA-02',qin:216,qout:0,by:'Thủ kho TP',note:'Nhập từ mẻ ME-2612-03'},
    {t:'2026-12-12 08:30',doc:'PX-2612-036',wh:'NTSR',item:'THUOC-KING93',lot:'K93-2604-A',cell:'B-01',qin:0,qout:12,by:'Thủ kho NT',note:'Cấp phun phòng nấm lô SR-02 (FEFO)'},
    {t:'2026-12-15 09:05',doc:'PX-2612-039',wh:'VTNM',item:'AXIT-FORMIC',lot:'AF-2610-01',cell:'H-01',qin:0,qout:10,by:'Thủ kho VT',note:'Cấp xưởng đánh đông'},
    {t:'2026-12-18 15:30',doc:'PN-2612-030',wh:'TPNM',item:'SVR3L',lot:'LOT-SVR3L-1218',cell:'Q-01',qin:216,qout:0,by:'Thủ kho TP',note:'Nhập chờ kiểm từ ME-2612-18'}
  ];
  const audit=[
    {t:'2026-12-19 07:45',u:'Thủ kho TP',a:'Đăng nhập',d:'Kho Thành phẩm'},
    {t:'2026-12-18 16:10',u:'KCS',a:'Tạm khóa lô',d:'LOT-SVR10-1217 – thiếu hồ sơ EUDR nguồn TM-HD-07'},
    {t:'2026-12-18 15:30',u:'Thủ kho TP',a:'Cất hàng',d:'PN-2612-030 → Q-01 (216 bành)'},
    {t:'2026-12-18 11:02',u:'Kỹ thuật NT',a:'Tạo đề nghị xuất',d:'PX-2612-041 – Bón thúc lô SR-05'},
    {t:'2026-12-17 09:20',u:'Trưởng kho',a:'Duyệt phiếu xuất',d:'PX-2612-043 – SO-2026-024'}
  ];
  const seasons=[
    {id:'NV-2025',name:'Niên vụ 2025',from:'2025-01-01',to:'2025-12-31',status:'closed',lines:118,value:412300},
    {id:'NV-2026',name:'Niên vụ 2026',from:'2026-01-01',to:'2026-12-31',status:'open',lines:126,value:438900},
    {id:'NV-2027',name:'Niên vụ 2027',from:'2027-01-01',to:'2027-12-31',status:'draft',lines:0,value:0}
  ];
  const integrations=[
    {id:'can',name:'Trạm cân điện tử (cân xe mủ & xe xuất)',st:'ok',info:'Đồng bộ phiếu cân 5 phút/lần'},
    {id:'kcs',name:'Phòng KCS / Lab (kết quả Po, PRI, DRC…)',st:'ok',info:'Đẩy kết quả theo lô ngay khi duyệt'},
    {id:'sx',name:'Phần mềm quản lý sản xuất (mẻ, dây chuyền)',st:'ok',info:'Nhận lệnh nhập thành phẩm theo mẻ'},
    {id:'gis',name:'WebGIS vùng trồng / EUDR Trace',st:'ok',info:'Ranh giới lô, kiểm tra phá rừng'},
    {id:'mua',name:'Mua hàng (PO, nhà cung cấp)',st:'warn',info:'Kết nối 1 chiều – đang chờ API phía mua hàng'},
    {id:'kt',name:'Kế toán (giá trị nhập–xuất–tồn)',st:'plan',info:'Giai đoạn 6 – theo phần mềm kế toán khách hàng'}
  ];
  const flows=[
    {doc:'Phiếu xuất cấp phát vật tư',steps:['Người đề nghị','Trưởng bộ phận','Trưởng kho'],rule:'Giá trị > 2.000 USD thêm Giám đốc NT/NM'},
    {doc:'Phiếu xuất bán thành phẩm',steps:['Kinh doanh','Trưởng kho','KCS xác nhận COA'],rule:'Chỉ lô đã có COA & hồ sơ EUDR đầy đủ'},
    {doc:'Điều chuyển giữa các kho',steps:['Thủ kho kho đi (phiếu xuất DC)','Trưởng kho duyệt','Thủ kho kho nhận (phiếu nhập TRF)'],rule:'Ra cổng kho đi → hệ thống tự tạo phiếu nhập chờ kiểm đếm ở kho nhận'},
    {doc:'Chênh lệch kiểm kê',steps:['Tổ kiểm kê','Trưởng kho (≤ 100 USD)','Ban Giám đốc (> 100 USD)'],rule:'Bắt buộc đếm lại khi lệch ≠ 0'},
    {doc:'Hủy / thanh lý vật tư',steps:['Thủ kho','Trưởng kho','Ban Giám đốc'],rule:'Kèm biên bản và hình ảnh'}
  ];
  const monthly=[
    {m:'07/2026',vin:168,vout:182},{m:'08/2026',vin:174,vout:166},{m:'09/2026',vin:192,vout:188},
    {m:'10/2026',vin:205,vout:197},{m:'11/2026',vin:221,vout:214},{m:'12/2026',vin:186,vout:142}
  ];
  _extendSeed({L,stock,batches,rawLots,qc,receipts,issues,transfers,counts,ledger,audit});
  _massBalance(batches,rawLots,qc);
  return {
    ver:4, cells, stock, batches, rawLots, qc, receipts, issues, transfers, counts, ledger, audit, seasons, integrations, flows, monthly,
    cfg:{currency:'USD',lak:21900,fefo:1,varTier:100,expWarn:60,qcRequiredTP:1},
    seq:{PN:40,PX:50,CO:5,KK:5,COA:20,S:sid}
  };
}

/* =========================================================
   DỮ LIỆU MẪU MỞ RỘNG – lịch sử 6 tháng (07–12/2026)
   Tồn kho hiện tại vẫn là ảnh chụp ở seedData(); các chứng từ
   lịch sử dưới đây đã hoàn tất nên không làm thay đổi tồn.
   ========================================================= */
ITEMS.push(
  {code:'KALI-CL',       name:'Phân Kali clorua 60% (bao 50kg)',    grp:'PB',   uom:'bao',  wh:'NTSR', min:30,  rop:60,  max:300, price:26,  abc:'B', lot:1},
  {code:'HUUCO-VS',      name:'Phân hữu cơ vi sinh (bao 40kg)',     grp:'PB',   uom:'bao',  wh:'NTSR', min:40,  rop:80,  max:400, price:9,   abc:'B', lot:1, exp:1},
  {code:'TRICHO',        name:'Chế phẩm Trichoderma (gói 1kg)',     grp:'BVTV', uom:'gói',  wh:'NTSR', min:20,  rop:40,  max:200, price:3.5, abc:'C', lot:1, exp:1, qc:1},
  {code:'DAY-TUOI-16',   name:'Dây tưới nhỏ giọt PE 16mm',          grp:'TUOI', uom:'mét',  wh:'NTSR', min:1000,rop:2000,max:10000,price:0.18,abc:'C'},
  {code:'VAN-TUOI-60',   name:'Van tay PVC D60',                    grp:'TUOI', uom:'cái',  wh:'NTSR', min:10,  rop:20,  max:100, price:6.5, abc:'C'},
  {code:'NHOT-15W40',    name:'Nhớt động cơ 15W40',                 grp:'NL',   uom:'lít',  wh:'NTSR', min:60,  rop:120, max:600, price:3.2, abc:'B'},
  {code:'KEO-CAT-CANH',  name:'Kéo cắt cành chuyên dụng',           grp:'VTKT', uom:'cái',  wh:'NTSR', min:10,  rop:20,  max:80,  price:7,   abc:'C'},
  {code:'DAO-CAO',       name:'Dao cạo mủ cao su',                  grp:'VTKT', uom:'cái',  wh:'VTNM', min:150, rop:300, max:1500,price:1.8, abc:'B'},
  {code:'NATRI-BISULFIT',name:'Natri metabisulfit (bao 25kg)',      grp:'HC',   uom:'bao',  wh:'VTNM', min:6,   rop:12,  max:40,  price:42,  abc:'B', lot:1, exp:1, hz:1, qc:1},
  {code:'DAP-LATEX',     name:'DAP ổn định latex (bao 25kg)',       grp:'HC',   uom:'bao',  wh:'VTNM', min:10,  rop:20,  max:80,  price:30,  abc:'B', lot:1, exp:1, qc:1},
  {code:'VONG-BI-6205',  name:'Vòng bi 6205-2RS',                   grp:'PT',   uom:'vòng', wh:'VTNM', min:10,  rop:20,  max:80,  price:4.5, abc:'C'},
  {code:'BANG-TAI-B800', name:'Băng tải cao su B800',               grp:'PT',   uom:'mét',  wh:'VTNM', min:10,  rop:15,  max:60,  price:48,  abc:'A'},
  {code:'NHAN-BANH',     name:'Nhãn bành in mã lô',                 grp:'BB',   uom:'cái',  wh:'VTNM', min:5000,rop:10000,max:40000,price:0.02,abc:'C'},
  {code:'KHAU-TRANG',    name:'Khẩu trang than hoạt tính',          grp:'BHLD', uom:'cái',  wh:'VTNM', min:100, rop:200, max:1000,price:0.9, abc:'C'},
  {code:'UNG-CAO-SU',    name:'Ủng cao su bảo hộ',                  grp:'BHLD', uom:'đôi',  wh:'VTNM', min:20,  rop:40,  max:150, price:6,   abc:'C'},
  {code:'MUC-IN',        name:'Mực in laser',                       grp:'VPP',  uom:'hộp',  wh:'VTNM', min:4,   rop:6,   max:24,  price:38,  abc:'C'}
);
MSDS['NATRI-BISULFIT']={cls:'Độc – kích ứng hô hấp', ico:'fa-flask', ppe:'Khẩu trang, kính, găng', store:'Khu H, khô ráo, xa axit ≥ 3m', first:'Rửa nước sạch; đưa ra nơi thoáng khí'};
SOURCES.push(
  {id:'VT-CPS-03', name:'Vùng trồng CPS-03 (Champasak)', kind:'Vườn cây công ty', area:254.8, plots:21, geo:1, defor:'Không phát hiện mất rừng sau 31/12/2020', legal:1, eudr:1, lat:14.79, lng:105.98},
  {id:'VT-SLV-02', name:'Vùng trồng SLV-02 (Salavan)',   kind:'Vườn cây công ty', area:176.2, plots:15, geo:1, defor:'Không phát hiện mất rừng sau 31/12/2020', legal:1, eudr:1, lat:15.64, lng:106.55},
  {id:'TM-HD-11',  name:'Hộ dân liên kết HD-11',          kind:'Thu mua tiểu điền', area:8.5, plots:2, geo:1, defor:'Không phát hiện mất rừng sau 31/12/2020', legal:1, eudr:1, lat:15.22, lng:106.31},
  {id:'NCC-BB-03', name:'NCC bao bì – Pakse (mẫu)',       kind:'Nhà cung cấp vật tư', area:0, plots:0, geo:0, defor:'—', legal:1, eudr:null},
  {id:'NCC-PT-04', name:'NCC phụ tùng – Viêng Chăn (mẫu)',kind:'Nhà cung cấp vật tư', area:0, plots:0, geo:0, defor:'—', legal:1, eudr:null},
  {id:'NCC-GI-05', name:'Vườn ươm giống – Champasak (mẫu)',kind:'Nhà cung cấp vật tư', area:0, plots:0, geo:0, defor:'—', legal:1, eudr:null},
  {id:'NCC-NL-06', name:'Trạm xăng dầu – Pakse (mẫu)',    kind:'Nhà cung cấp vật tư', area:0, plots:0, geo:0, defor:'—', legal:1, eudr:null}
);

function _extendSeed(o){
  const {L,stock,batches,rawLots,qc,receipts,issues,transfers,counts,ledger,audit}=o;
  /* ---- tồn kho mặt hàng mới (thêm sau cùng để giữ nguyên mã dòng S1…S36) ---- */
  stock.push(
    L('NTSR','KALI-CL','KCL-2611-01','A-04',140,{mfg:'2026-11-18',src:'NCC-PB-01'}),
    L('NTSR','HUUCO-VS','HCVS-2612-01','A-06',160,{mfg:'2026-12-06',exp:'2027-12-06',src:'NCC-PB-01'}),
    L('NTSR','TRICHO','TRI-2610-01','C-02',60,{mfg:'2026-10-15',exp:'2027-04-15',src:'NCC-HC-02'}),
    L('NTSR','DAY-TUOI-16',null,'C-04',2400),
    L('NTSR','VAN-TUOI-60',null,'C-03',36),
    L('NTSR','NHOT-15W40',null,'C-03',120),
    L('NTSR','KEO-CAT-CANH',null,'C-02',25),
    L('VTNM','DAO-CAO',null,'V-02',420),
    L('VTNM','NATRI-BISULFIT','NMB-2611-01','H-03',12,{mfg:'2026-11-04',exp:'2027-11-04',src:'NCC-HC-02'}),
    L('VTNM','DAP-LATEX','DAP-2611-01','K-03',30,{mfg:'2026-11-12',exp:'2027-08-12',src:'NCC-HC-02'}),
    L('VTNM','VONG-BI-6205',null,'K-04',24),
    L('VTNM','BANG-TAI-B800',null,'K-05',18),
    L('VTNM','NHAN-BANH',null,'BB-02',15000),
    L('VTNM','KHAU-TRANG',null,'V-01',180),
    L('VTNM','UNG-CAO-SU',null,'V-01',45),
    L('VTNM','MUC-IN',null,'V-02',3)
  );

  const hm=(i,base)=>{const m=(base||480)+((i*37)%420);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
  const BY={NTSR:'Thủ kho NT',VTNM:'Thủ kho VT',TPNM:'Thủ kho TP'};
  const RCT={PO:'Nhập mua',SX:'Nhập từ mẻ',TRF:'Nhận điều chuyển từ',RET:'Nhập trả lại từ'};
  let k=0;
  /* phiếu nhập đã hoàn tất: [id,ngày,kho,loại,đối tác,chứng từ,[[mã,SL,lô,ô,HSD]],noLedger] */
  function RC(id,date,wh,type,partner,ref,lines,noLed){
    receipts.push({id,wh,type,partner,ref,date,status:'done',by:BY[wh],lines:lines.map(([item,q,lot,cell,exp])=>({item,doc:q,act:q,lot:lot||null,exp:exp||null,cell}))});
    if(!noLed)lines.forEach(([item,q,lot,cell])=>ledger.push({t:`${date} ${hm(k++)}`,doc:id,wh,item,lot:lot||null,cell,qin:q,qout:0,by:BY[wh],note:`${RCT[type]} ${ref}`}));
    audit.push({t:`${date} ${hm(k++,600)}`,u:BY[wh],a:'Cất hàng',d:`${id} → ${[...new Set(lines.map(l=>l[3]))].join(', ')}`});
  }
  /* phiếu xuất đã ra cổng: [id,ngày,kho,loại,bộ phận,mục đích,[[mã,SL,lô,ô]],extra,noLedger] */
  function IS(id,date,wh,type,dept,purpose,lines,ex,noLed){
    ex=ex||{};
    issues.push(Object.assign({id,wh,type,dept,purpose,date,status:'done',by:ex.by||BY[wh],approvedBy:'Trưởng kho',lines:lines.map(([item,q,lot,cell])=>({item,qty:q,picks:[{lot:lot||null,cell,qty:q}]}))},ex));
    if(!noLed)lines.forEach(([item,q,lot,cell])=>ledger.push({t:`${date} ${hm(k++,780)}`,doc:id,wh,item,lot:lot||null,cell,qin:0,qout:q,by:'Bảo vệ cổng',note:type==='BAN'?`Ra cổng ${ex.container||''}`:type==='DC'?`Điều chuyển đi ${ex.toWh}`:type==='KHAC'?purpose:`Cấp ${dept}`}));
    audit.push({t:`${date} ${hm(k++,520)}`,u:'Trưởng kho',a:'Duyệt phiếu xuất',d:`${id} – ${purpose}`});
    audit.push({t:`${date} ${hm(k++,900)}`,u:'Bảo vệ cổng',a:'Xác nhận ra cổng',d:id+(ex.container?` – ${ex.container} / ${ex.seal}`:'')});
  }

  /* ---------------- VẬT TƯ: NHẬP ---------------- */
  RC('PN-2607-008','2026-07-06','NTSR','PO','NCC-PB-01','PO-2607-003',[['NPK-16-16-8',200,'NPK-2607-01','A-01'],['URE-46',100,'URE-2607-01','A-03']]);
  RC('PN-2607-014','2026-07-15','VTNM','PO','NCC-HC-02','PO-2607-006',[['AXIT-FORMIC',60,'AF-2607-01','H-01','2028-01-15'],['NH3-LONG',12,'NH3-2607-01','H-03','2028-01-15']]);
  RC('PN-2607-019','2026-07-24','VTNM','PO','NCC-BB-03','PO-2607-009',[['BAO-PE',20000,null,'BB-01'],['PALLET-GO',200,null,'BB-03']]);
  RC('PN-2608-006','2026-08-05','NTSR','PO','NCC-GI-05','PO-2608-002',[['GIONG-MONTHONG',400,'GMT-2608-01','C-01']]);
  RC('PN-2608-013','2026-08-14','NTSR','PO','NCC-NL-06','PO-2608-005',[['DAU-DIESEL',6000,null,'D-T1']]);
  RC('PN-2608-020','2026-08-26','VTNM','PO','NCC-PT-04','PO-2608-008',[['LOC-DAU-XN',10,null,'K-01'],['DAY-CUROA-B60',12,null,'K-02'],['VONG-BI-6205',30,null,'K-04']]);
  RC('PN-2609-004','2026-09-03','NTSR','PO','NCC-HC-02','PO-2609-001',[['THUOC-KING93',60,'K93-2609-B','B-01','2028-09-01'],['PH-THANTOC',30,'PTT-2609-01','B-02','2028-03-01']]);
  RC('PN-2609-011','2026-09-12','NTSR','PO','NCC-PB-01','PO-2609-004',[['VOI-BOT',150,'VOI-2609-01','A-05'],['KALI-CL',120,'KCL-2609-01','A-04']]);
  RC('PN-2609-017','2026-09-22','VTNM','PO','NCC-BB-03','PO-2609-007',[['NHAN-BANH',30000,null,'BB-02'],['KHAU-TRANG',300,null,'V-01']]);
  RC('PN-2610-005','2026-10-04','NTSR','PO','NCC-PB-01','PO-2610-002',[['URE-46',80,'URE-2610-01','A-03']]);
  RC('PN-2610-009','2026-10-08','VTNM','PO','NCC-HC-02','PO-2610-004',[['AXIT-FORMIC',40,'AF-2610-01','H-01','2027-04-01']]);
  RC('PN-2610-016','2026-10-15','NTSR','PO','NCC-HC-02','PO-2610-007',[['TRICHO',100,'TRI-2610-01','C-02','2027-04-15']]);
  RC('PN-2610-022','2026-10-27','NTSR','RET','Đội sản xuất số 1','PX-2610-018',[['BHLD-BVTV',3,null,'B-03']]);
  RC('PN-2611-003','2026-11-05','NTSR','PO','NCC-PB-01','PO-2611-001',[['NPK-16-16-8',180,'NPK-2611-01','A-01']]);
  RC('PN-2611-008','2026-11-10','VTNM','PO','NCC-HC-02','PO-2611-003',[['NH3-LONG',10,'NH3-2611-01','H-03','2027-05-10'],['NATRI-BISULFIT',20,'NMB-2611-01','H-03','2027-11-04'],['DAP-LATEX',40,'DAP-2611-01','K-03','2027-08-12']]);
  RC('PN-2611-014','2026-11-18','NTSR','PO','NCC-PB-01','PO-2611-005',[['KALI-CL',160,'KCL-2611-01','A-04']]);
  RC('PN-2611-021','2026-11-24','VTNM','PO','NCC-PT-04','PO-2611-008',[['BANG-TAI-B800',24,null,'K-05'],['DAO-CAO',600,null,'V-02']]);
  RC('PN-2612-018','2026-12-01','NTSR','PO','NCC-GI-05','PO-2612-004',[['GIONG-MONTHONG',240,'GMT-2612-01','C-01']]);
  RC('PN-2612-021','2026-12-03','VTNM','PO','NCC-HC-02','PO-2612-007',[['AXIT-FORMIC',48,'AF-2612-02','H-02','2027-06-03']]);
  RC('PN-2612-026','2026-12-06','NTSR','PO','NCC-PB-01','PO-2612-009',[['HUUCO-VS',160,'HCVS-2612-01','A-06','2027-12-06']]);
  RC('PN-2612-027','2026-12-09','NTSR','PO','NCC-PB-01','PO-2612-010',[['DAY-TUOI-16',2400,null,'C-04'],['VAN-TUOI-60',40,null,'C-03']]);
  RC('PN-2612-028','2026-12-12','VTNM','PO','NCC-BB-03','PO-2612-012',[['KHAU-TRANG',200,null,'V-01'],['UNG-CAO-SU',60,null,'V-01']]);

  /* ---------------- VẬT TƯ: XUẤT ---------------- */
  IS('PX-2607-011','2026-07-10','NTSR','CAP','Đội sản xuất số 1','Bón thúc đợt 1 – Lô SR-01 (14 ha)',[['NPK-16-16-8',70,'NPK-2607-01','A-01'],['URE-46',22,'URE-2607-01','A-03']],{area:14});
  IS('PX-2607-021','2026-07-29','VTNM','CAP','Xưởng chế biến','Đánh đông mủ tạp tháng 7',[['AXIT-FORMIC',18,'AF-2607-01','H-01']]);
  IS('PX-2608-009','2026-08-08','NTSR','CAP','Đội sản xuất số 2','Trồng dặm lô SR-06',[['GIONG-MONTHONG',160,'GMT-2608-01','C-01']]);
  IS('PX-2608-015','2026-08-18','NTSR','CAP','Đội cơ giới','Nhiên liệu máy bơm & máy cày tháng 8',[['DAU-DIESEL',2200,null,'D-T1']]);
  IS('PX-2608-023','2026-08-28','VTNM','CAP','Xưởng chế biến','Đóng gói bành tháng 8',[['BAO-PE',6000,null,'BB-01'],['PALLET-GO',48,null,'BB-03']]);
  IS('PX-2609-007','2026-09-08','NTSR','CAP','Đội BVTV','Phun phòng nấm lô SR-03',[['THUOC-KING93',18,'K93-2604-A','B-01']],{area:9});
  IS('PX-2609-014','2026-09-16','VTNM','CAP','Xưởng cơ khí','Thay dây curoa máy cán kéo số 2',[['DAY-CUROA-B60',4,null,'K-02']]);
  IS('PX-2609-020','2026-09-25','NTSR','CAP','Đội sản xuất số 1','Cải tạo pH đất lô SR-04',[['VOI-BOT',55,'VOI-2609-01','A-05']],{area:13.5});
  IS('PX-2609-028','2026-09-29','VTNM','DC','Kho nhận: Kho Nông trường Sầu riêng','Bổ sung khẩu trang cho đội phun thuốc',[['KHAU-TRANG',60,null,'V-01']],{toWh:'NTSR',truck:'Xe nội bộ 43C-118.20',recv:'PN-2609-030'});
  RC('PN-2609-030','2026-09-29','NTSR','TRF','Kho Vật tư NM','PX-2609-028',[['KHAU-TRANG',60,null,'C-03']]);
  IS('PX-2610-006','2026-10-06','VTNM','CAP','Xưởng chế biến','Bảo quản latex bồn T-01',[['NH3-LONG',8,'NH3-2607-01','H-03']]);
  IS('PX-2610-018','2026-10-20','NTSR','CAP','Đội sản xuất số 1','Phun thuốc lô SR-01 – cấp BHLĐ',[['BHLD-BVTV',8,null,'B-03']]);
  IS('PX-2610-025','2026-10-29','VTNM','KHAC','Phòng KCS','Hủy 2 can axit formic rò rỉ nắp – biên bản BB-1029',[['AXIT-FORMIC',2,'AF-2607-01','H-01']]);
  IS('PX-2611-005','2026-11-06','NTSR','CAP','Đội sản xuất số 2','Bón kali nuôi trái lô SR-05',[['KALI-CL',25,'KCL-2609-01','A-04']],{area:12.4});
  IS('PX-2611-011','2026-11-13','VTNM','CAP','Đội khai thác số 1','Thay chén, máng hứng mủ vườn CPS-01',[['CHEN-MU',3500,null,'V-03'],['MANG-MU',1800,null,'V-03']]);
  IS('PX-2611-019','2026-11-21','NTSR','CAP','Đội cơ giới','Nhiên liệu tháng 11',[['DAU-DIESEL',1800,null,'D-T1']]);
  IS('PX-2611-026','2026-11-28','VTNM','CAP','Đội khai thác số 2','Cấp dao cạo đầu mùa cạo',[['DAO-CAO',180,null,'V-02']]);
  IS('PX-2611-031','2026-11-30','VTNM','DC','Kho nhận: Kho Thành phẩm Nhà máy','Cấp pallet cho khu đóng gói thành phẩm',[['PALLET-GO',72,null,'BB-03']],{toWh:'TPNM',truck:'Xe nâng nội bộ FD30 #1',recv:'PN-2611-033'});
  RC('PN-2611-033','2026-11-30','TPNM','TRF','Kho Vật tư NM','PX-2611-031',[['PALLET-GO',72,null,'X-02']]);
  IS('PX-2612-031','2026-12-04','NTSR','CAP','Đội sản xuất số 1','Bón kali lô SR-01',[['KALI-CL',30,'KCL-2611-01','A-04']],{area:14});
  IS('PX-2612-033','2026-12-08','NTSR','CAP','Đội sản xuất số 1','Phun thuốc lô SR-02 – cấp BHLĐ',[['BHLD-BVTV',6,null,'B-03']]);
  IS('PX-2612-035','2026-12-10','NTSR','CAP','Đội thủy lợi','Sửa tuyến tưới lô SR-03',[['VAN-TUOI-60',4,null,'C-03'],['ONG-HDPE63',60,null,'C-04']]);
  IS('PX-2612-036','2026-12-12','NTSR','CAP','Đội BVTV','Phun phòng nấm lô SR-02 (FEFO)',[['THUOC-KING93',12,'K93-2604-A','B-01']],{area:6},true);
  IS('PX-2612-037','2026-12-13','VTNM','CAP','Xưởng chế biến','Cấp BHLĐ ca đánh đông',[['KHAU-TRANG',120,null,'V-01'],['UNG-CAO-SU',15,null,'V-01']]);
  IS('PX-2612-038','2026-12-14','VTNM','CAP','Xưởng cơ khí','Bảo dưỡng băng tải dây chuyền SVR',[['BANG-TAI-B800',6,null,'K-05'],['VONG-BI-6205',6,null,'K-04']]);
  IS('PX-2612-039','2026-12-15','VTNM','CAP','Xưởng chế biến','Đánh đông mủ tạp',[['AXIT-FORMIC',10,'AF-2610-01','H-01']],{},true);

  /* ---------------- THÀNH PHẨM: mẻ → lô → KCS → xuất bán ---------------- */
  const TP=[
    // [mẻ, ngày SX, dây chuyền, lô, mã, SL, [[NL, nguồn, loại, kg, DRC]], kết quả KCS, COA, ngày KCS, PN, ô, PX, ngày xuất, SO, khách, cont, seal, xe]
    ['ME-2608-05','2026-08-05','SVR 3L','LOT-SVR3L-0805','SVR3L',576,[['NL-2608-07','VT-CPS-01','Mủ nước',14600,32.7],['NL-2608-08','VT-CPS-03','Mủ nước',11900,32.2]],{dirt:0.022,ash:0.35,vm:0.46,n:0.37,po:40,pri:75,color:4,mooney:79},'COA-2608-005','2026-08-06','PN-2608-007',['PA-01','PA-02'],'PX-2608-021','2026-08-20','SO-2026-019','Khách hàng Malaysia (mẫu)','MSKU 403118-7','SL-0820-044','51C-337.82'],
    ['ME-2608-19','2026-08-19','SVR 10','LOT-SVR10-0819','SVR10',576,[['NL-2608-24','VT-SLV-01','Mủ đông',16200,54.8],['NL-2608-25','VT-SLV-02','Mủ đông',13100,54.1]],{dirt:0.058,ash:0.47,vm:0.55,n:0.42,po:35,pri:61,mooney:83},'COA-2608-019','2026-08-20','PN-2608-022',['PB-01','PB-02'],'PX-2608-027','2026-08-31','SO-2026-020','Khách hàng Ấn Độ (mẫu)','TCLU 772019-4','SL-0831-061','51C-512.06'],
    ['ME-2609-11','2026-09-11','SVR 3L','LOT-SVR3L-0911','SVR3L',576,[['NL-2609-15','VT-CPS-02','Mủ nước',15800,33.2],['NL-2609-16','TM-HD-11','Mủ nước',9700,32.5]],{dirt:0.020,ash:0.33,vm:0.43,n:0.36,po:41,pri:77,color:4,mooney:80},'COA-2609-011','2026-09-12','PN-2609-012',['PA-03','PA-04'],'PX-2609-024','2026-09-26','SO-2026-021','Khách hàng Hàn Quốc (mẫu)','HDMU 615502-1','SL-0926-073','51C-428.19'],
    ['ME-2609-26','2026-09-26','SVR 3L','LOT-SVR3L-0926','SVR3L',576,[['NL-2609-33','VT-CPS-01','Mủ nước',16100,33.0],['NL-2609-34','VT-SLV-02','Mủ nước',9800,32.4]],{dirt:0.025,ash:0.38,vm:0.49,n:0.39,po:39,pri:73,color:5,mooney:78},'COA-2609-026','2026-09-27','PN-2609-027',['PA-05','PA-06'],'PX-2610-012','2026-10-14','SO-2026-022','Khách hàng Singapore (mẫu)','ONEU 238841-0','SL-1014-085','51C-337.82'],
    ['ME-2610-15','2026-10-15','SVR 10','LOT-SVR10-1015','SVR10',576,[['NL-2610-20','VT-CPS-03','Mủ đông',15400,54.6],['NL-2610-21','VT-SLV-01','Mủ đông',12800,55.1]],{dirt:0.064,ash:0.50,vm:0.58,n:0.43,po:34,pri:58,mooney:84},'COA-2610-015','2026-10-16','PN-2610-017',['PB-01','PB-03'],'PX-2610-029','2026-10-30','SO-2026-023','Khách hàng Thượng Hải (mẫu)','TGHU 902377-5','SL-1030-097','51C-512.06']
  ];
  TP.forEach(([me,d,line,lot,item,q,raws,res,coa,dq,pn,cells,px,dx,so,cus,cont,seal,truck])=>{
    raws.forEach(([id,src,type,kg,drc])=>rawLots.push({id,src,type,kg,drc,date:d}));
    batches.push({id:me,date:d,line,src:raws.map(r=>r[0]),out:lot,qty:q});
    qc.push({lot,item,date:dq,res,verdict:'pass',coa,by:'KCS'});
    audit.push({t:`${dq} ${hm(k++,840)}`,u:'KCS',a:'Duyệt KCS – cấp COA',d:`${lot} → ${coa}`});
    RC(pn,d,'TPNM','SX',`Dây chuyền ${line}`,me,cells.map(c=>[item,q/2,lot,c]));
    IS(px,dx,'TPNM','BAN','Kinh doanh – xuất khẩu',`${so} · ${cus}`,cells.map(c=>[item,q/2,lot,c]),{so,container:cont,seal,truck,by:'Kinh doanh'});
  });
  /* Latex – bán nội địa bằng xe bồn */
  rawLots.push({id:'NL-2611-02',src:'VT-CPS-01',type:'Mủ nước (latex)',kg:31000,drc:35.4,date:'2026-11-02'});
  batches.push({id:'ME-2611-L1',date:'2026-11-03',line:'Latex HA',src:['NL-2611-02'],out:'LTX-2611-01',qty:18200});
  qc.push({lot:'LTX-2611-01',item:'LATEX-HA',date:'2026-11-04',res:{drc:60.3,tsc:61.7,nh3:0.70,vfa:0.031,mst:820,koh:0.58},verdict:'pass',coa:'COA-2611-L01',by:'KCS'});
  RC('PN-2611-004','2026-11-03','TPNM','SX','Dây chuyền Latex HA','ME-2611-L1',[['LATEX-HA',18200,'LTX-2611-01','T-02']]);
  IS('PX-2611-024','2026-11-26','TPNM','BAN','Kinh doanh – nội địa','SO-2026-L03 · Khách hàng găng tay Bình Dương – VN (mẫu)',[['LATEX-HA',18200,'LTX-2611-01','T-02']],{so:'SO-2026-L03',container:'ISO tank TKLU 118204-2',seal:'SL-1126-102',truck:'51C-602.44',by:'Kinh doanh'});
  /* phiếu nhập SX đã có thẻ kho sẵn (PN-2612-024) */
  RC('PN-2612-024','2026-12-03','TPNM','SX','Dây chuyền SVR 3L','ME-2612-03',[['SVR3L',288,'LOT-SVR3L-1203','PA-01'],['SVR3L',216,'LOT-SVR3L-1203','PA-02']],true);
  RC('PN-2612-020','2026-12-08','TPNM','SX','Dây chuyền SVR 10','ME-2612-08',[['SVR10',288,'LOT-SVR10-1208','PB-01'],['SVR10',180,'LOT-SVR10-1208','PB-02']]);
  RC('PN-2612-023','2026-12-10','TPNM','SX','Dây chuyền SVR 3L','ME-2612-10',[['SVR3L',288,'LOT-SVR3L-1210','PA-03'],['SVR3L',144,'LOT-SVR3L-1210','PA-04']]);
  RC('PN-2612-025','2026-12-14','TPNM','SX','Dây chuyền SVR 3L','ME-2612-14',[['SVR3L',252,'LOT-SVR3L-1214','PA-05']]);
  RC('PN-2612-019','2026-12-05','TPNM','SX','Dây chuyền Latex HA','ME-2612-L1',[['LATEX-HA',22400,'LTX-2612-01','T-01']]);

  /* ---------------- PHIẾU ĐANG XỬ LÝ ---------------- */
  receipts.push(
    {id:'PN-2612-035',wh:'NTSR',type:'PO',partner:'NCC-PB-01',ref:'PO-2612-021',date:'2026-12-19',status:'wait',by:'Thủ kho NT',lines:[{item:'KALI-CL',doc:100,act:null,lot:'KCL-2612-02'},{item:'HUUCO-VS',doc:80,act:null,lot:'HCVS-2612-02',exp:'2027-12-10'}]},
    {id:'PN-2612-036',wh:'VTNM',type:'PO',partner:'NCC-PT-04',ref:'PO-2612-022',date:'2026-12-19',status:'wait',by:'Thủ kho VT',lines:[{item:'VONG-BI-6205',doc:20,act:null},{item:'BANG-TAI-B800',doc:12,act:null}]},
    {id:'PN-2612-037',wh:'NTSR',type:'PO',partner:'NCC-HC-02',ref:'PO-2612-020',date:'2026-12-18',status:'qc',by:'Thủ kho NT',lines:[{item:'TRICHO',doc:80,act:80,lot:'TRI-2612-02',exp:'2027-06-18'}]},
    {id:'PN-2612-038',wh:'NTSR',type:'RET',partner:'Đội sản xuất số 1',ref:'PX-2612-033',date:'2026-12-19',status:'putaway',by:'Thủ kho NT',lines:[{item:'BHLD-BVTV',doc:4,act:4}]}
  );
  issues.push(
    {id:'PX-2612-044',wh:'NTSR',type:'CAP',dept:'Đội BVTV',purpose:'Phun phòng nấm sinh học – Lô SR-07 (9,8 ha)',area:9.8,date:'2026-12-19',status:'wait',by:'Kỹ thuật NT',lines:[{item:'TRICHO',qty:20}]},
    {id:'PX-2612-045',wh:'VTNM',type:'CAP',dept:'Đội khai thác số 3',purpose:'Chuẩn bị mở miệng cạo vườn CPS-03',date:'2026-12-19',status:'wait',by:'Đội khai thác',lines:[{item:'DAO-CAO',qty:120},{item:'CHEN-MU',qty:2500},{item:'MANG-MU',qty:1200}]},
    {id:'PX-2612-046',wh:'TPNM',type:'BAN',dept:'Kinh doanh – xuất khẩu',purpose:'SO-2026-025 · Khách hàng Malaysia (mẫu)',so:'SO-2026-025',date:'2026-12-19',status:'wait',by:'Kinh doanh',lines:[{item:'SVR10',qty:288}]},
    {id:'PX-2612-047',wh:'VTNM',type:'DC',toWh:'TPNM',dept:'Kho nhận: Kho Thành phẩm Nhà máy',purpose:'Cấp túi PE, nhãn bành cho khu đóng gói',date:'2026-12-18',status:'approved',by:'Thủ kho VT',approvedBy:'Trưởng kho',lines:[{item:'BAO-PE',qty:3000,picks:[]},{item:'NHAN-BANH',qty:3000,picks:[]}]},
    {id:'PX-2612-048',wh:'NTSR',type:'CAP',dept:'Đội sản xuất số 1',purpose:'Bón hữu cơ + kali – Lô SR-02 (8 ha)',area:8,date:'2026-12-18',status:'picked',by:'Kỹ thuật NT',approvedBy:'Trưởng kho',lines:[{item:'HUUCO-VS',qty:48,picks:[]},{item:'KALI-CL',qty:16,picks:[]}]}
  );

  /* ---------------- KIỂM KÊ ---------------- */
  const CL=(item,cell,sys,c1,c2,lot)=>({sid:null,item,lot:lot||null,cell,price:(ITEMS.find(i=>i.code===item)||{}).price||0,sys,c1,c2:c2??null,adj:(c2??c1)-sys||undefined});
  counts.push(
    {id:'KK-2611-03',wh:'VTNM',scope:'Khu V – BHLĐ, VPP, khai thác',kind:'ABC quý',date:'2026-11-28',status:'approved',by:'Trưởng kho',approvedBy:'Ban Giám đốc',lines:[CL('CHEN-MU','V-03',12500,12460,12480),CL('MANG-MU','V-03',3600,3600),CL('GANG-TAY','V-01',300,300),CL('VPP-A4','V-02',40,38,38)]},
    {id:'KK-2610-04',wh:'NTSR',scope:'Nhóm B – Thuốc BVTV (khu B)',kind:'ABC tháng',date:'2026-10-31',status:'approved',by:'Trưởng kho',approvedBy:'Trưởng kho',lines:[CL('THUOC-KING93','B-01',114,114,null,'K93-2609-B'),CL('PH-THANTOC','B-02',54,54,null,'PTT-2609-01'),CL('BHLD-BVTV','B-03',23,22,22)]},
    {id:'KK-2609-02',wh:'TPNM',scope:'Toàn kho thành phẩm',kind:'Toàn bộ',date:'2026-09-30',status:'approved',by:'Trưởng kho',approvedBy:'Trưởng kho',lines:[CL('SVR3L','PA-05',288,288,null,'LOT-SVR3L-0926'),CL('SVR3L','PA-06',288,288,null,'LOT-SVR3L-0926')]},
    {id:'KK-2608-03',wh:'VTNM',scope:'Nhóm A – Hóa chất (khu H)',kind:'ABC tuần',date:'2026-08-29',status:'approved',by:'Trưởng kho',approvedBy:'Trưởng kho',lines:[CL('AXIT-FORMIC','H-01',42,42,null,'AF-2607-01'),CL('NH3-LONG','H-03',12,12,null,'NH3-2607-01')]},
    {id:'KK-2607-02',wh:'NTSR',scope:'Nhóm A – Phân bón (khu A)',kind:'ABC tuần',date:'2026-07-31',status:'approved',by:'Trưởng kho',approvedBy:'Trưởng kho',lines:[CL('NPK-16-16-8','A-01',130,130,null,'NPK-2607-01'),CL('URE-46','A-03',78,77,77,'URE-2607-01')]}
  );
  ledger.push({t:'2026-07-31 16:40',doc:'KK-2607-02',wh:'NTSR',item:'URE-46',lot:'URE-2607-01',cell:'A-03',qin:0,qout:1,by:'Trưởng kho',note:'Điều chỉnh kiểm kê (bao rách)'});
  ledger.push({t:'2026-10-31 17:05',doc:'KK-2610-04',wh:'NTSR',item:'BHLD-BVTV',lot:null,cell:'B-03',qin:0,qout:1,by:'Trưởng kho',note:'Điều chỉnh kiểm kê'});
  ledger.push({t:'2026-11-28 17:30',doc:'KK-2611-03',wh:'VTNM',item:'CHEN-MU',lot:null,cell:'V-03',qin:0,qout:20,by:'Ban Giám đốc',note:'Điều chỉnh kiểm kê (vỡ, hao hụt)'});
  ledger.push({t:'2026-11-28 17:31',doc:'KK-2611-03',wh:'VTNM',item:'VPP-A4',lot:null,cell:'V-02',qin:0,qout:2,by:'Ban Giám đốc',note:'Điều chỉnh kiểm kê'});
  // phiếu đang đếm: khu K kệ phụ tùng
  const kLines=stock.filter(l=>l.wh==='VTNM'&&/^K-/.test(l.cell)).map(l=>({sid:l.id,item:l.item,lot:l.lot,cell:l.cell,price:(ITEMS.find(i=>i.code===l.item)||{}).price||0,sys:l.qty,c1:null,c2:null}));
  counts.unshift({id:'KK-2612-04',wh:'VTNM',scope:'Khu K – kệ phụ tùng',kind:'ABC tháng',date:'2026-12-19',status:'counting',by:'Trưởng kho',lines:kLines});
  [['KK-2607-02','2026-07-31 16:42'],['KK-2608-03','2026-08-29 16:10'],['KK-2609-02','2026-09-30 17:00'],['KK-2610-04','2026-10-31 17:06'],['KK-2611-03','2026-11-28 17:32']].forEach(([id,t])=>audit.push({t,u:'Trưởng kho',a:'Duyệt chênh lệch kiểm kê',d:id}));

  /* ---------------- CHUYỂN Ô ---------------- */
  transfers.push(
    {id:'CO-2612-003',date:'2026-12-11',from:'TPNM',to:'TPNM',status:'done',by:'Thủ kho TP',lines:[{item:'SVR10',qty:72,lot:'LOT-SVR10-1208'}],note:'PB-02 → PB-01 (dồn pallet)'},
    {id:'CO-2612-002',date:'2026-12-07',from:'NTSR',to:'NTSR',status:'done',by:'Thủ kho NT',lines:[{item:'THUOC-KING93',qty:12,lot:'K93-2604-A'},],note:'B-02 → B-01 (gom lô cận hạn)'},
    {id:'CO-2612-001',date:'2026-12-02',from:'VTNM',to:'VTNM',status:'done',by:'Thủ kho VT',lines:[{item:'PALLET-GO',qty:60,lot:null}],note:'BB-02 → BB-03 (giải phóng lối đi)'},
    {id:'CO-2611-002',date:'2026-11-15',from:'NTSR',to:'NTSR',status:'done',by:'Thủ kho NT',lines:[{item:'GIONG-MONTHONG',qty:60,lot:'GMT-2608-01'}],note:'C-01 → C-02 (tách cây chờ KTCL)'},
    {id:'CO-2610-003',date:'2026-10-21',from:'VTNM',to:'VTNM',status:'done',by:'Thủ kho VT',lines:[{item:'DAY-CUROA-B60',qty:6,lot:null}],note:'K-06 → K-02 (đúng kệ quy định)'},
    {id:'CO-2609-001',date:'2026-09-10',from:'NTSR',to:'NTSR',status:'done',by:'Thủ kho NT',lines:[{item:'NPK-16-16-8',qty:40,lot:'NPK-2607-01'}],note:'A-02 → A-01 (gom lô NPK)'},
    {id:'CO-2608-002',date:'2026-08-30',from:'TPNM',to:'TPNM',status:'done',by:'Thủ kho TP',lines:[{item:'SVR10',qty:288,lot:'LOT-SVR10-0819'}],note:'PB-02 → X-01 (tập kết đóng cont)'},
    {id:'CO-2607-001',date:'2026-07-25',from:'TPNM',to:'TPNM',status:'done',by:'Thủ kho TP',lines:[{item:'SVR3L',qty:288,lot:'LOT-SVR3L-0726'}],note:'PA-02 → X-01 (tập kết đóng cont)'}
  );
  transfers.forEach(t=>{if(t.id==='CO-2612-004')return;audit.push({t:`${t.date} ${hm(k++,700)}`,u:t.by,a:'Chuyển ô',d:`${t.id}: ${t.lines[0].item} ${t.lines[0].qty} ${t.note}`})});

  /* ---------------- NHẬT KÝ khác ---------------- */
  audit.push(
    {t:'2026-12-19 07:30',u:'Thủ kho NT',a:'Đăng nhập',d:'Kho Nông trường Sầu riêng'},
    {t:'2026-12-19 07:38',u:'Thủ kho VT',a:'Đăng nhập',d:'Kho Vật tư Nhà máy'},
    {t:'2026-12-19 08:05',u:'Trưởng kho',a:'Lập kế hoạch kiểm kê',d:'KK-2612-04 – Khu K – kệ phụ tùng'},
    {t:'2026-12-19 08:20',u:'Kỹ thuật NT',a:'Tạo đề nghị xuất',d:'PX-2612-044 – Phun phòng nấm sinh học lô SR-07'},
    {t:'2026-12-19 08:41',u:'Kinh doanh',a:'Tạo đề nghị xuất',d:'PX-2612-046 – SO-2026-025'},
    {t:'2026-12-18 14:12',u:'Trưởng kho',a:'Duyệt phiếu xuất',d:'PX-2612-047 – điều chuyển bao bì sang kho TP'},
    {t:'2026-12-18 15:02',u:'Thủ kho NT',a:'Lấy hàng',d:'PX-2612-048'},
    {t:'2026-12-10 09:15',u:'Quản trị hệ thống',a:'Đổi cấu hình',d:'Ngưỡng cảnh báo hạn dùng: 60 ngày'},
    {t:'2026-11-20 10:00',u:'Quản trị hệ thống',a:'Phân quyền',d:'Thêm vai trò Đội khai thác số 3'},
    {t:'2026-10-01 08:00',u:'Quản trị hệ thống',a:'Mở niên vụ',d:'Chốt tồn đầu kỳ quý IV'}
  );
  ledger.sort((a,b)=>a.t.localeCompare(b.t));
  audit.sort((a,b)=>b.t.localeCompare(a.t));
  receipts.sort((a,b)=>(a.status==='done')-(b.status==='done')||b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
  issues.sort((a,b)=>(a.status==='done')-(b.status==='done')||b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
  counts.sort((a,b)=>(a.status==='approved')-(b.status==='approved')||b.date.localeCompare(a.date));
  transfers.sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
}


/* Cân bằng khối lượng: KL mủ quy khô đầu vào = KL khô thành phẩm / (1 − hao hụt chế biến).
   SVR: 1 bành = 33,33 kg (≈ khô) · Latex HA: kg mủ kem × DRC. Hao hụt 1,2–2,4% (SVR), 0,5–1,1% (latex). */
function _massBalance(batches, rawLots, qc){
  const h = s => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 9973; return x; };
  batches.forEach(b => {
    const raws = b.src.map(id => rawLots.find(r => r.id === id)).filter(Boolean); if (!raws.length) return;
    const latex = /latex/i.test(b.line);
    const q = qc.find(x => x.lot === b.out);
    const tpDry = latex ? b.qty * ((q && q.res && q.res.drc) || 60) / 100 : b.qty * 33.33;
    const loss = latex ? 0.005 + (h(b.id) % 7) / 1000 : 0.012 + (h(b.id) % 13) / 1000;
    const need = tpDry / (1 - loss);
    const cur = raws.reduce((a, r) => a + r.kg * r.drc / 100, 0);
    const f = need / cur;
    raws.forEach(r => { r.kg = Math.round(r.kg * f / 10) * 10; });
  });
}
