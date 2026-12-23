/* =========================================================
   ECOTECH 2A WMS v1 – THIẾT BỊ · DÂY CHUYỀN · TÀI SẢN
   Dây chuyền → công đoạn → thiết bị → động cơ → phụ tùng đang lắp
   + phụ tùng thay thế theo giờ chạy, định mức tiêu hao (QĐ 31/QĐ-HĐQTCSVN 2021),
     tài sản – CCDC, cấp phát BHLĐ, kiểm định – hiệu chuẩn.
   Danh mục thiết bị lấy theo bản vẽ mặt bằng công nghệ mẫu (Cao su Phú Riềng)
   và khung danh mục VRG; số liệu thực cập nhật khi khảo sát.
   ========================================================= */
'use strict';

/* ---------------- DÂY CHUYỀN ---------------- */
const LINES = [
  {id:'CN',name:'Dây chuyền mủ nước – SVR 3L',short:'DC mủ nước SVR 3L',prod:'SVR3L',cap:'3,5 tấn/giờ',rate:16,color:'#0b7046',ico:'fa-droplet',
   ref:'Bản vẽ mặt bằng công nghệ – Dây chuyền mủ nước, NM Trung tâm (Phú Riềng, 01/24)',norm:'Phụ lục 1 – SVR 3L, 5'},
  {id:'CT',name:'Dây chuyền mủ tạp – SVR 10/20',short:'DC mủ tạp SVR 10',prod:'SVR10',cap:'2 tấn/giờ',rate:18,color:'#a16207',ico:'fa-cubes-stacked',
   ref:'Bản vẽ mặt bằng công nghệ – Dây chuyền mủ tạp, NM Trung tâm (Phú Riềng)',norm:'Phụ lục 3 – SVR 10, 20'},
  {id:'LT',name:'Dây chuyền mủ ly tâm – Latex HA',short:'DC ly tâm Latex',prod:'LATEX-HA',cap:'8 máy ly tâm GEA LTC 200',rate:20,color:'#0284c7',ico:'fa-oil-well',
   ref:'Bản vẽ mặt bằng công nghệ sau cải tạo – DC chế biến mủ ly tâm (Phú Riềng, 06/26)',norm:'Phụ lục 5 – Ly tâm'},
  {id:'CH',name:'Dùng chung – cân, kho TP, KCS, tiện ích, nước thải',short:'Dùng chung nhà máy',prod:null,cap:'—',rate:10,color:'#475569',ico:'fa-building',
   ref:'Khung danh mục VRG – nhóm CH, KC, TI, XL',norm:'—'}
];
const STAGES = {
  CN:[['01','Tiếp nhận, xử lý mủ nước'],['02','Đánh đông (mương)'],['03','Gia công cơ (cán kéo, cán crếp, băm)'],['04','Gia công nhiệt (sấy)'],['05','Ép bành, dò kim loại, đóng gói']],
  CT:[['01','Tiếp nhận, cắt miếng'],['03','Gia công cơ (cắt, cán, băm)'],['04','Gia công nhiệt (sấy)'],['05','Ép bành, dò kim loại, đóng gói']],
  LT:[['01','Tiếp nhận, lọc, lắng'],['02','Ly tâm'],['03','Ổn định, tồn trữ']],
  CH:[['02','Trạm cân'],['03','Kho thành phẩm, xuất hàng'],['KC','Phòng KCS – thí nghiệm'],['TI','Tiện ích: điện, khí nén, nước'],['XL','Xử lý nước thải']]
};

/* ---------------- PHỤ TÙNG – VẬT TƯ BỔ SUNG CHO KHO VẬT TƯ NHÀ MÁY ----------------
   vrg = mã khung VRG; serial = động cơ/hộp số theo dõi theo số máy; kg = quy đổi kg/đơn vị; conc = nồng độ (%) */
const EQ_ITEMS = [
  {code:'PT-TRUC-CAN510',name:'Trục cán rãnh máy cán 510 (cặp)',grp:'PT',uom:'cặp',wh:'VTNM',min:1,rop:2,max:4,price:2400,abc:'A',vrg:'PT.CN.03.001'},
  {code:'PT-BD-22222',name:'Bạc đạn tang trống 22222 (trục cán, máy băm)',grp:'PT',uom:'vòng',wh:'VTNM',min:8,rop:12,max:40,price:85,abc:'B',vrg:'PT.CH.07.001'},
  {code:'PT-BD-6310',name:'Bạc đạn 6310-2RS (quạt, băng tải, khuấy)',grp:'PT',uom:'vòng',wh:'VTNM',min:10,rop:20,max:60,price:18,abc:'C',vrg:'PT.CH.07.001'},
  {code:'PT-CUROA-C120',name:'Dây curoa C120 (máy cán, quạt lò sấy)',grp:'PT',uom:'sợi',wh:'VTNM',min:12,rop:20,max:60,price:14,abc:'C',vrg:'PT.CH.07.005'},
  {code:'PT-DAO-BAM',name:'Dao băm máy cán cắt 510 (bộ)',grp:'PT',uom:'bộ',wh:'VTNM',min:2,rop:3,max:8,price:260,abc:'A',vrg:'PT.CN.03.002'},
  {code:'PT-LUOI-BAM',name:'Lưới sàng máy băm lỗ Ø8 mm',grp:'PT',uom:'tấm',wh:'VTNM',min:2,rop:4,max:10,price:95,abc:'B',vrg:'PT.CT.03.002'},
  {code:'PT-DAO-CM',name:'Dao máy cắt miếng mủ tạp (bộ)',grp:'PT',uom:'bộ',wh:'VTNM',min:1,rop:2,max:6,price:320,abc:'A',vrg:'PT.CT.03.002'},
  {code:'PT-CANH-BOM',name:'Cánh bơm cốm CS200 + phớt (bộ)',grp:'PT',uom:'bộ',wh:'VTNM',min:1,rop:2,max:5,price:180,abc:'B',vrg:'PT.CT.03.004'},
  {code:'PT-LUOI-THUNG',name:'Lưới đáy thùng sấy inox',grp:'PT',uom:'tấm',wh:'VTNM',min:6,rop:10,max:30,price:140,abc:'B',vrg:'PT.CT.04.001'},
  {code:'PT-BEC-DOT',name:'Béc đốt + điện cực đánh lửa đầu đốt gas',grp:'PT',uom:'bộ',wh:'VTNM',min:2,rop:3,max:8,price:65,abc:'C',vrg:'PT.CT.04.002'},
  {code:'PT-PHOT-EK',name:'Bộ gioăng phớt xi lanh máy ép kiện 150 tấn',grp:'PT',uom:'bộ',wh:'VTNM',min:1,rop:2,max:5,price:210,abc:'B',vrg:'PT.CT.05.002'},
  {code:'PT-BANGTAI-700',name:'Băng tải cao su B700 (thay thế)',grp:'PT',uom:'m',wh:'VTNM',min:20,rop:30,max:120,price:38,abc:'B',vrg:'PT.CT.03.005'},
  {code:'PT-DIA-MLT',name:'Bộ đĩa bát máy ly tâm GEA LTC 200',grp:'PT',uom:'bộ',wh:'VTNM',min:1,rop:1,max:3,price:1450,abc:'A',vrg:'PT.LT.02.001'},
  {code:'PT-BD-MLT',name:'Bạc đạn trục đứng máy ly tâm (bộ)',grp:'PT',uom:'bộ',wh:'VTNM',min:2,rop:3,max:8,price:320,abc:'A',vrg:'PT.LT.02.001'},
  {code:'PT-GIOANG-MLT',name:'Bộ gioăng máy ly tâm',grp:'PT',uom:'bộ',wh:'VTNM',min:4,rop:8,max:24,price:45,abc:'C',vrg:'PT.LT.02.001'},
  {code:'PT-HGT-ZQ750',name:'Hộp giảm tốc ZQ750 (dự phòng)',grp:'PT',uom:'cái',wh:'VTNM',min:1,rop:1,max:2,price:1650,abc:'A',vrg:'PT.CH.07.002',serial:1},
  {code:'PT-DC-50HP',name:'Động cơ điện 50 HP (37 kW) 4 cực – dự phòng',grp:'PT',uom:'cái',wh:'VTNM',min:1,rop:1,max:3,price:1900,abc:'A',vrg:'PT.CH.07.003',serial:1},
  {code:'PT-DC-75HP',name:'Động cơ điện 75 HP (55 kW) 4 cực – dự phòng',grp:'PT',uom:'cái',wh:'VTNM',min:1,rop:1,max:2,price:2600,abc:'A',vrg:'PT.CH.07.003',serial:1},
  {code:'PT-DC-5HP',name:'Động cơ điện 5 HP (3,7 kW) – dự phòng',grp:'PT',uom:'cái',wh:'VTNM',min:2,rop:2,max:6,price:210,abc:'B',vrg:'PT.CH.07.003',serial:1},
  {code:'VT-MO-CN',name:'Mỡ bôi trơn chịu nhiệt',grp:'NL',uom:'kg',wh:'VTNM',min:30,rop:50,max:200,price:4.5,abc:'C',vrg:'VT.CH.07.001'},
  {code:'VT-DAU-TL',name:'Dầu thủy lực VG68',grp:'NL',uom:'lít',wh:'VTNM',min:60,rop:100,max:400,price:2.8,abc:'C',vrg:'VT.CH.07.001'},
  {code:'HC-SMBS',name:'Natri metabisulfit – SMBS (bao 25kg)',grp:'HC',uom:'bao',wh:'VTNM',min:6,rop:10,max:40,price:22,abc:'B',lot:1,exp:1,hz:1,qc:1,kg:25,vrg:'HC.CN.01.001'},
  {code:'HC-PHOSPHORIC',name:'Axit phosphoric 85% (can 30kg)',grp:'HC',uom:'can',wh:'VTNM',min:4,rop:8,max:30,price:41,abc:'B',lot:1,exp:1,hz:1,qc:1,kg:30,vrg:'HC.CT.00.000'},
  {code:'BB-NHAN-BANH',name:'Nhãn tem bành SVR',grp:'BB',uom:'cái',wh:'VTNM',min:20000,rop:40000,max:200000,price:0.006,abc:'C',vrg:'BB.CH.03.003'},
  {code:'BB-DAI-THEP',name:'Đai thép niềng pallet 16×0,55 mm',grp:'BB',uom:'kg',wh:'VTNM',min:150,rop:250,max:1200,price:1.4,abc:'C',vrg:'BB.CH.03.004'},
  {code:'BHLD-QUANAO',name:'Quần áo bảo hộ công nhân (bộ)',grp:'BHLD',uom:'bộ',wh:'VTNM',min:40,rop:80,max:400,price:9,abc:'C',vrg:'AT.CH.05.002'},
  {code:'BHLD-UNG',name:'Ủng cao su chống nước',grp:'BHLD',uom:'đôi',wh:'VTNM',min:30,rop:60,max:300,price:4,abc:'C',vrg:'AT.CH.05.002'},
  {code:'BHLD-MU',name:'Mũ bảo hộ',grp:'BHLD',uom:'cái',wh:'VTNM',min:20,rop:30,max:150,price:3,abc:'C',vrg:'AT.CH.05.003'},
  {code:'BHLD-NUTTAI',name:'Nút tai chống ồn',grp:'BHLD',uom:'đôi',wh:'VTNM',min:100,rop:200,max:1200,price:0.4,abc:'C',vrg:'AT.CH.05.003'},
  {code:'BHLD-MATNA',name:'Mặt nạ phòng độc lọc NH₃',grp:'BHLD',uom:'cái',wh:'VTNM',min:4,rop:8,max:30,price:22,abc:'C',vrg:'AT.CH.05.004'},
  {code:'BHLD-PHIN',name:'Phin lọc khí NH₃ (thay định kỳ)',grp:'BHLD',uom:'cái',wh:'VTNM',min:10,rop:20,max:80,price:6,abc:'C',vrg:'AT.CH.05.004'},
  {code:'BHLD-AOMUA',name:'Áo mưa công nhân',grp:'BHLD',uom:'cái',wh:'NTSR',min:20,rop:40,max:200,price:3,abc:'C'},
  {code:'PT-XICH-80',name:'Xích tải bước 80 (xích đẩy thùng sấy, VST)',grp:'PT',uom:'m',wh:'VTNM',min:6,rop:10,max:40,price:45,abc:'B',vrg:'PT.CH.07.005'},
  {code:'PT-NHONG-Z17',name:'Nhông xích Z17/Z30 (bộ)',grp:'PT',uom:'bộ',wh:'VTNM',min:1,rop:2,max:6,price:60,abc:'C',vrg:'PT.CH.07.005'},
  {code:'PT-BD-6208',name:'Bạc đạn 6208-2RS (con lăn, động cơ nhỏ)',grp:'PT',uom:'vòng',wh:'VTNM',min:12,rop:24,max:80,price:7,abc:'C',vrg:'PT.CH.07.001'},
  {code:'PT-CONLAN-89',name:'Con lăn băng tải Ø89 × 600',grp:'PT',uom:'cái',wh:'VTNM',min:6,rop:10,max:30,price:22,abc:'C',vrg:'PT.CH.07.005'},
  {code:'PT-GIAC-RB',name:'Bộ tay gắp / giác hút robot',grp:'PT',uom:'bộ',wh:'VTNM',min:1,rop:1,max:3,price:380,abc:'A',vrg:'PT.CH.07.005'},
  {code:'PT-CB-QUANG',name:'Cảm biến quang / tiệm cận (robot, băng tải, dò KL)',grp:'PT',uom:'cái',wh:'VTNM',min:4,rop:6,max:20,price:55,abc:'B',vrg:'PT.CH.07.004'},
  {code:'PT-BT-PVC',name:'Băng tải PVC máy dò kim loại',grp:'PT',uom:'m',wh:'VTNM',min:4,rop:6,max:16,price:38,abc:'C',vrg:'PT.CT.03.005'},
  {code:'PT-DIA-CAT',name:'Đĩa cắt máy cắt mủ Ø400',grp:'PT',uom:'cái',wh:'VTNM',min:1,rop:2,max:5,price:120,abc:'B',vrg:'PT.CH.07.005'},
  {code:'PT-LOADCELL',name:'Loadcell cân (bành 50 kg / cân ô tô 30 t)',grp:'PT',uom:'cái',wh:'VTNM',min:1,rop:2,max:6,price:85,abc:'B',vrg:'PT.CH.07.004'},
  {code:'PT-MANG-BDL',name:'Màng + van bi bơm định lượng axit',grp:'PT',uom:'bộ',wh:'VTNM',min:2,rop:3,max:8,price:140,abc:'B',vrg:'PT.CT.03.004'},
  {code:'PT-PHOT-BOM',name:'Phớt cơ khí bơm (bộ)',grp:'PT',uom:'bộ',wh:'VTNM',min:3,rop:5,max:15,price:35,abc:'C',vrg:'PT.CT.03.004'},
  {code:'PT-PISTON-BCA',name:'Bộ piston + gioăng bơm cao áp',grp:'PT',uom:'bộ',wh:'VTNM',min:1,rop:1,max:3,price:95,abc:'C',vrg:'PT.LT.02.001'},
  {code:'PT-LOC-MN',name:'Bộ lọc gió + lọc dầu + lọc tách máy nén khí',grp:'PT',uom:'bộ',wh:'VTNM',min:1,rop:2,max:6,price:110,abc:'B',vrg:'VT.CH.07.001'},
  {code:'PT-LOC-MPD',name:'Bộ lọc nhớt + lọc nhiên liệu máy phát',grp:'PT',uom:'bộ',wh:'VTNM',min:1,rop:2,max:6,price:48,abc:'C',vrg:'VT.CH.07.001'},
  {code:'PT-BONG-GOM',name:'Bông gốm cách nhiệt lò sấy',grp:'PT',uom:'m²',wh:'VTNM',min:10,rop:20,max:60,price:18,abc:'C',vrg:'PT.CT.04.001'},
  {code:'PT-CONTACTOR',name:'Contactor + relay nhiệt tủ điện động cơ',grp:'PT',uom:'cái',wh:'VTNM',min:6,rop:10,max:40,price:42,abc:'B',vrg:'PT.CH.07.004'},
  {code:'DD-TAM-CHIA',name:'Tấm chia mương đánh đông (nhôm)',grp:'PT',uom:'tấm',wh:'VTNM',min:50,rop:100,max:400,price:6,abc:'C',vrg:'DD.CN.02.001'},
  {code:'PT-MANG-QT',name:'Bộ điện cực + dung dịch chuẩn trạm quan trắc',grp:'PT',uom:'bộ',wh:'VTNM',min:1,rop:1,max:3,price:260,abc:'B',vrg:'TN.KC.01.009'},
];
/* mã VRG cho các mặt hàng đã có */
const EQ_VRG_OLD = {'AXIT-FORMIC':'HC.CN.02.001','NH3-LONG':'HC.CH.01.001','BAO-PE':'BB.CH.03.001','PALLET-GO':'BB.CH.03.005','LOC-DAU-XN':'PT.CH.07.000','DAY-CUROA-B60':'PT.CH.07.005','GANG-TAY':'AT.CH.05.002'};
/* kg quy đổi cho mặt hàng cũ (định mức tính theo kg) */
const EQ_KG_OLD = {'AXIT-FORMIC':{kg:25,conc:85},'NH3-LONG':{kg:50}};

/* ---------------- MẪU PHỤ TÙNG LẮP TRÊN TỪNG LOẠI THIẾT BỊ ----------------
   life = định mức tuổi thọ (giờ chạy); mats = tuổi thọ theo vật liệu (định mức đề xuất – chốt khi khảo sát) */
const PTPL = {
  can510:[{it:'PT-TRUC-CAN510',q:1,life:4000,mats:[['Gang hợp kim Ni-Cr',4000],['Thép đúc 40Cr',2800]]},{it:'PT-BD-22222',q:4,life:6000},{it:'PT-CUROA-C120',q:5,life:2500}],
  cankeo:[{it:'DAY-CUROA-B60',q:4,life:2000},{it:'PT-BD-6310',q:2,life:8000}],
  bam:[{it:'PT-DAO-BAM',q:1,life:900,mats:[['Thép SKD11 tôi chân không',900],['Thép 65Mn',550]]},{it:'PT-LUOI-BAM',q:2,life:1200},{it:'PT-BD-22222',q:2,life:6000}],
  catmieng:[{it:'PT-DAO-CM',q:1,life:700,mats:[['Thép SKD11',700],['Thép 9CrSi',480]]},{it:'PT-BD-22222',q:2,life:6000}],
  bomcom:[{it:'PT-CANH-BOM',q:1,life:1800,mats:[['Inox 304 đúc',1800],['Gang cầu',1200]]}],
  bangtai:[{it:'PT-BANGTAI-700',q:8,life:9000},{it:'PT-BD-6310',q:2,life:8000}],
  sanrung:[{it:'PT-BD-6310',q:4,life:5000}],
  losay:[{it:'PT-LUOI-THUNG',q:10,life:12000}],
  quat:[{it:'PT-CUROA-C120',q:4,life:3000},{it:'PT-BD-6310',q:2,life:8000}],
  daudot:[{it:'PT-BEC-DOT',q:1,life:2000}],
  epkien:[{it:'PT-PHOT-EK',q:1,life:2500},{it:'VT-DAU-TL',q:120,life:4000}],
  lytam:[{it:'PT-DIA-MLT',q:1,life:9000},{it:'PT-BD-MLT',q:1,life:4500},{it:'PT-GIOANG-MLT',q:1,life:1200}],
  khuay:[{it:'PT-BD-6310',q:2,life:10000}],
  xenang:[{it:'LOC-DAU-XN',q:1,life:250}],
  maynen:[{it:'PT-BD-6310',q:2,life:8000}],
  xich:[{it:'PT-XICH-80',q:12,life:8000},{it:'PT-NHONG-Z17',q:1,life:6000},{it:'PT-BD-6208',q:4,life:9000}],
  vst:[{it:'PT-XICH-80',q:8,life:7000},{it:'PT-BD-6208',q:4,life:9000}],
  robot:[{it:'PT-GIAC-RB',q:1,life:3000},{it:'PT-CB-QUANG',q:4,life:6000}],
  conlan:[{it:'PT-CONLAN-89',q:6,life:10000},{it:'PT-BD-6208',q:12,life:9000}],
  dkl:[{it:'PT-BT-PVC',q:4,life:6000},{it:'PT-CB-QUANG',q:2,life:8000}],
  catmu:[{it:'PT-DIA-CAT',q:1,life:1500,mats:[['Thép SKD11',1500],['Thép 65Mn',950]]},{it:'VT-DAU-TL',q:40,life:4000}],
  can:[{it:'PT-LOADCELL',q:1,life:15000}],
  canoto:[{it:'PT-LOADCELL',q:4,life:30000}],
  dinhluong:[{it:'PT-MANG-BDL',q:2,life:3000},{it:'PT-PHOT-BOM',q:1,life:5000}],
  bom:[{it:'PT-PHOT-BOM',q:1,life:4000},{it:'PT-BD-6310',q:2,life:8000}],
  bomcao:[{it:'PT-PISTON-BCA',q:1,life:2500},{it:'PT-PHOT-BOM',q:1,life:4000}],
  maynenkhi:[{it:'PT-LOC-MN',q:1,life:2000},{it:'PT-BD-6310',q:2,life:16000}],
  mpd:[{it:'PT-LOC-MPD',q:1,life:250}],
  losay2:[{it:'PT-LUOI-THUNG',q:10,life:12000},{it:'PT-BONG-GOM',q:20,life:20000}],
  tkm:[{it:'PT-BD-6208',q:2,life:9000}],
  quantrac:[{it:'PT-MANG-QT',q:1,life:2000}],
  muong:[{it:'DD-TAM-CHIA',q:1950,life:16000}]
};
/* gán mẫu phụ tùng cho thiết bị chưa có (theo ký hiệu bản vẽ) */
const EQ_TPL_ADD={'XĐT':'xich','VST':'vst','RB1':'robot','RB2':'robot','BTCLÔV':'conlan','BTCLDĐ':'conlan','BTCB':'conlan','BTCL':'conlan','DKL':'dkl','MCM':'catmu',
  'W1-3':'can','W1-2':'can','HTĐĐ':'dinhluong','BCA':'bomcao','MNK1-2':'maynenkhi','MPD':'mpd','SCS':'losay2','TKM1-2':'tkm','QTTD':'quantrac','CANOTO':'canoto','MBM':'bom','MBH':'bom','MĐĐ':'muong'};

/* ---------------- THIẾT BỊ THEO BẢN VẼ ----------------
   E(dc, công đoạn, ký hiệu, tên, mã VRG, SL, động cơ [[HP, vai trò, truyền động]], tùy chọn)
   tùy chọn: spec, tpl (mẫu phụ tùng), fixed (thiết bị cố định không động cơ), insp:[loại, tháng], syms (ký hiệu từng máy), grp (số lượng gộp) */
const EQ_ROWS = [];
function E(dc,st,sym,name,vrg,qty,m,o){EQ_ROWS.push(Object.assign({dc,st,sym,name,vrg,qty,m:m||[]},o||{}))}
/* --- DC mủ nước SVR 3L --- */
E('CN','01','HTN1-2','Hồ tiếp nhận 5,8×5,8×1,9 m','TP.CN.01.001',2,[],{fixed:1});
E('CN','01','HTN3-5','Hồ tiếp nhận 6×6×1,9 m (hồ xây)','TP.CN.01.001',3,[],{fixed:1});
E('CN','01','MQM1-5','Máy quậy mủ','TP.CN.01.001',5,[[5.5,'Động cơ khuấy','i=1/60']],{tpl:'khuay'});
E('CN','01','BQA1','Bồn quậy axit 6 m³','TP.CN.01.003',1,[[2,'Động cơ khuấy','i=1/10']],{tpl:'khuay'});
E('CN','01','BQA2-3','Bồn quậy axit 4 m³','TP.CN.01.003',2,[[2,'Động cơ khuấy','i=1/10']],{tpl:'khuay'});
E('CN','01','BQA4','Bồn quậy axit 10 m³','TP.CN.01.003',1,[[2,'Động cơ khuấy','i=1/10']],{tpl:'khuay'});
E('CN','01','HTĐĐ','Hệ thống định lượng axit – đánh đông tự động','TP.CN.01.005',1,[],{spec:'Bơm định lượng, đường ống inox, van'});
E('CN','02','MĐĐ','Mương đánh đông (41 + 24 mương)','TP.CN.02.001',1,[],{fixed:1,grp:65,spec:'DRC ≥22%, pH ≤7; ~18 giờ đông hoàn toàn'});
E('CN','03','CKCS','Máy cán kéo','MB.CN.03.001',1,[[20,'Động cơ chính','Size 250 – i=1/60']],{spec:'Puly 120/160 · bánh răng Z43 · đĩa xích 17/30',tpl:'cankeo'});
E('CN','03','C1','Máy cán 510 số 1','MB.CN.03.002',1,[[50,'Động cơ chính','ZQ 750 – i=1/31,5']],{spec:'Puly 200/380 · Z27–Z36 · rãnh 4,5×4,5',tpl:'can510'});
E('CN','03','C2','Máy cán 510 số 2','MB.CN.03.003',1,[[50,'Động cơ chính','ZQ 750 – i=1/31,5']],{spec:'Puly 210/300 · Z28–Z35 · rãnh 3×3',tpl:'can510'});
E('CN','03','C3','Máy cán 510 số 3','MB.CN.03.004',1,[[50,'Động cơ chính','ZQ 750 – i=1/23,34']],{spec:'Puly 200/320 · Z28–Z35 · rãnh 3×3',tpl:'can510'});
E('CN','03','C4','Máy cán 510 số 4','MB.CN.03.005',1,[[50,'Động cơ chính','ZQ 750 – i=1/23,34']],{spec:'Puly 210/270 · Z29–Z34 · rãnh 2×2',tpl:'can510'});
E('CN','03','BT1','Băng tải cao su số 1','TP.CN.03.001',1,[[2,'Động cơ băng tải','Varvel i=1/20']],{spec:'Dài 4,5 m',tpl:'bangtai'});
E('CN','03','BT2-4','Băng tải cao su số 2–4','TP.CN.03.001',3,[[2,'Động cơ băng tải','Varvel i=1/20']],{spec:'Dài 3,5 m',tpl:'bangtai'});
E('CN','03','BT5','Băng tải cao su số 5','TP.CN.03.001',1,[[2,'Động cơ băng tải','Varvel i=1/20']],{spec:'Dài 4 m',tpl:'bangtai'});
E('CN','03','CC','Máy cán cắt 510 (băm cốm)','MB.CN.03.008',1,[[120,'Trục chính','Puly 250/350'],[10,'Trục tiếp liệu','Chenta 120 – i=1/10']],{spec:'Hạt cốm 5–8 mm',tpl:'bam'});
E('CN','03','BC','Bơm cốm CS200','TP.CN.03.002',1,[[25,'Động cơ bơm','2.900 v/phút']],{spec:'Puly 160/260',tpl:'bomcom'});
E('CN','03','H7','Hồ cán cắt 6×1×1 m (4,5 m³)','TP.CN.03.002',1,[],{fixed:1});
E('CN','03','SR','Sàn rung tách nước','TP.CN.03.002',1,[[3,'Động cơ rung','']],{tpl:'sanrung'});
E('CN','04','SCS','Lò sấy 3,5 tấn/giờ – 28 khoang, 10 thùng ngoài lò','MB.CN.04.001',1,[],{fixed:1,spec:'Dài 41.272 × Rộng 5.000 × Cao 1.450 mm · ≤120 °C',tpl:'losay'});
E('CN','04','QC1-2','Quạt chính lò sấy','TP.CT.04.002',2,[[100,'Động cơ quạt','Puly 240/400']],{spec:'Cánh D=1.500',tpl:'quat'});
E('CN','04','QK','Quạt khói','TP.CT.04.002',1,[[25,'Động cơ quạt','Puly 180/200']],{spec:'Cánh D=690',tpl:'quat'});
E('CN','04','QN1','Quạt nguội 1','TP.CT.04.005',1,[[15,'Động cơ quạt','Puly 160/160']],{spec:'Cánh D=750',tpl:'quat'});
E('CN','04','QN2','Quạt nguội 2','TP.CT.04.005',1,[[10,'Động cơ quạt','Puly 160/180']],{spec:'Cánh D=620',tpl:'quat'});
E('CN','04','QHL','Quạt hồi lưu','TP.CT.04.002',1,[[10,'Động cơ quạt','Puly 160/180']],{spec:'Cánh D=620',tpl:'quat'});
E('CN','04','ĐĐ1','Đầu đốt gas RS100','TP.CT.04.002',1,[[2,'Quạt đầu đốt','']],{tpl:'daudot'});
E('CN','04','ĐĐ2','Đầu đốt gas RS34','TP.CT.04.002',1,[[0.8,'Quạt đầu đốt','']],{tpl:'daudot'});
E('CN','04','XĐT','Xích đẩy thùng sấy','TP.CT.04.003',1,[[7.5,'Động cơ kéo xích','Hộp số size 200']],{});
E('CN','05','VST','Vệ sinh thùng sấy','TP.CT.04.001',1,[[3,'Nâng hạ thùng','i=1/8'],[2,'Di chuyển thùng','i=1/60']],{spec:'8,2 × 6 × 2,4 m'});
E('CN','05','RB1','Robot gắp mủ thùng sấy','MB.CN.05.002',1,[[60,'Công suất tổng','']],{spec:'12 × 9 m'});
E('CN','05','BTCLÔV','Băng tải con lăn ô van dẫn động','TP.CN.06.001',1,[[3,'Con lăn 1',''],[3,'Con lăn 2',''],[2,'Con lăn 3','']],{spec:'11,5 × 4,9 m'});
E('CN','05','EK1-2','Ép kiện 150 tấn','MB.CN.05.002',2,[[20,'Bơm thủy lực chính',''],[7.5,'Bơm phụ','']],{spec:'Bành 670×330×170 mm · giữ ép ≥7 giây',tpl:'epkien'});
E('CN','05','DKL','Máy dò kim loại','MB.CN.05.003',1,[[1,'Băng tải qua đầu dò','']],{insp:['Kiểm tra mẫu chuẩn Fe/non-Fe mỗi ca',0]});
E('CN','05','BTCLDĐ','Băng tải con lăn dẫn động','TP.CN.06.001',1,[[3,'Động cơ','']],{});
E('CN','05','MCM','Máy cắt mủ','MB.CN.05.002',1,[[3,'Động cơ thủy lực',''],[7.5,'Động cơ đĩa cắt','']],{});
E('CN','05','BTCL','Băng tải con lăn 3,9 m','TP.CN.06.001',1,[],{fixed:1});
E('CN','05','BTCB','Băng tải chuyển bành','TP.CN.06.001',1,[[3,'Động cơ','']],{spec:'Dài 3 m'});
E('CN','05','W1-3','Cân bành điện tử 33,33/35 kg','MB.CN.05.001',3,[],{insp:['Kiểm định PTĐ nhóm 2',12]});
/* --- DC mủ tạp SVR 10/20 --- */
E('CT','01','H1','Hồ tiếp nhận + đẩy mủ 1','TP.CT.01.001',1,[[6,'Động cơ đẩy mủ','Chenta i=1/100']],{tpl:'khuay'});
E('CT','01','BTTL1','Băng tải tiếp liệu 1','TP.CT.03.002',1,[[5,'Động cơ băng tải','Chenta i=1/60']],{spec:'Dài 7 m',tpl:'bangtai'});
E('CT','01','CM1','Máy cắt miếng 12 dao – 520','MB.CT.03.001',1,[[75,'Động cơ chính','ZQ 750 – i=1/31,5']],{spec:'Puly 200/320',tpl:'catmieng'});
E('CT','03','H2','Hồ tiếp nhận + đẩy mủ 2','TP.CT.01.001',1,[[6,'Động cơ đẩy mủ','Chenta i=1/100']],{tpl:'khuay'});
E('CT','03','BTTL2','Băng tải tiếp liệu 2','TP.CT.03.002',1,[[5,'Động cơ băng tải','Chenta i=1/60']],{spec:'Dài 7 m',tpl:'bangtai'});
E('CT','03','CM2','Máy cắt miếng 16 dao – 460','MB.CT.03.001',1,[[75,'Động cơ chính','ZQ 750 – i=1/31,5']],{spec:'Puly 250/380',tpl:'catmieng'});
E('CT','03','CM3','Máy cắt miếng 20 dao – 420','MB.CT.03.001',1,[[75,'Động cơ chính','GTV 350 – i=2/59']],{spec:'Puly 220/300',tpl:'catmieng'});
E('CT','03','H3-4','Hồ tròn 5 m + quậy','TP.CT.03.001',2,[[5,'Động cơ quậy','135 – i=1/60']],{tpl:'khuay'});
E('CT','03','VT1-2','Vít tải Ø420','TP.CT.03.003',2,[[5,'Động cơ vít tải','Hộp số vô cấp']],{tpl:'maynen'});
E('CT','03','C3T510-1','Máy cán 3 trục 510-1','MB.CT.03.003',1,[[60,'Động cơ chính','ZQ 750 – i=1/31,5']],{spec:'Puly 200/400 · Z27–Z36 · rãnh 4×4',tpl:'can510'});
E('CT','03','C510-1','Máy cán 510 số 1','MB.CT.03.003',1,[[60,'Động cơ chính','ZQ 750 – i=1/31,5']],{spec:'Puly 205/300 · Z26–Z37 · rãnh 3×3',tpl:'can510'});
E('CT','03','C510-2','Máy cán 510 số 2','MB.CT.03.003',1,[[60,'Động cơ chính','ZQ 750 – i=1/31,5']],{spec:'Puly 200/240 · Z26–Z37 · rãnh 3×3',tpl:'can510'});
E('CT','03','C3T510-2','Máy cán 3 trục 510-2','MB.CT.03.003',1,[[60,'Động cơ chính','ZQ 750 – i=1/31,5']],{spec:'Puly 200/400 · Z27–Z36 · rãnh 4×4',tpl:'can510'});
E('CT','03','C510-3','Máy cán 510 số 3','MB.CT.03.003',1,[[60,'Động cơ chính','ZQ 750 – i=1/31,5']],{spec:'Puly 205/300 · Z26–Z37 · rãnh 3×3',tpl:'can510'});
E('CT','03','C510-4','Máy cán 510 số 4','MB.CT.03.003',1,[[60,'Động cơ chính','ZQ 750 – i=1/31,5']],{spec:'Puly 200/240 · Z26–Z37 · rãnh 3×3',tpl:'can510'});
E('CT','03','C510-5','Máy cán 510 số 5','MB.CT.03.003',1,[[60,'Động cơ chính','ZQ 750 – i=1/23,23']],{spec:'Puly 200/260 · Z26–Z37 · rãnh 2×2',tpl:'can510'});
E('CT','03','BT-A','Băng tải cao su số 1, 2, 4, 5, 6','TP.CT.03.002',5,[[2,'Động cơ băng tải','Chenta i=1/20']],{spec:'Dài 3,5 m',tpl:'bangtai',syms:['BT1','BT2','BT4','BT5','BT6']});
E('CT','03','BT-B','Băng tải cao su số 3, 7','TP.CT.03.002',2,[[2,'Động cơ băng tải','Chenta i=1/20']],{spec:'Dài 4 m',tpl:'bangtai',syms:['BT3','BT7']});
E('CT','03','CC1-2','Máy cán cắt 510 (băm cốm)','MB.CT.03.004',2,[[120,'Trục chính',''],[10,'Trục tiếp liệu','Chenta 120 – i=1/10']],{spec:'Hạt cốm 5–8 mm',tpl:'bam'});
E('CT','03','BC1-2','Bơm cốm CS200','TP.CT.03.003',2,[[25,'Động cơ bơm','2.900 v/phút']],{spec:'Puly 160/260',tpl:'bomcom'});
E('CT','03','H5-6','Hồ cán cắt 6×1×1 m','TP.CT.03.003',2,[],{fixed:1});
E('CT','03','VTN','Vít tải ngang','TP.CT.03.003',1,[[5,'Động cơ vít tải','Chenta i=1/20']],{tpl:'maynen'});
E('CT','03','SR','Sàn rung tách nước','TP.CT.03.004',1,[[3,'Động cơ rung','']],{tpl:'sanrung'});
E('CT','04','SCS','Lò sấy 2 tấn/giờ – 21 khoang, 8 thùng ngoài lò','MB.CT.04.001',1,[],{fixed:1,spec:'Dài 30.955 × Rộng 5.000 × Cao 1.450 mm · ≤120 °C',tpl:'losay'});
E('CT','04','QC1-2','Quạt chính lò sấy','TP.CT.04.002',2,[[75,'Động cơ quạt','Puly 210/400']],{spec:'Cánh D=1.500',tpl:'quat'});
E('CT','04','QK','Quạt khói','TP.CT.04.002',1,[[15,'Động cơ quạt','Puly 180/180']],{spec:'Cánh D=690',tpl:'quat'});
E('CT','04','QN1','Quạt nguội 1','TP.CT.04.005',1,[[10,'Động cơ quạt','Puly 160/160']],{spec:'Cánh D=620',tpl:'quat'});
E('CT','04','QN2','Quạt nguội 2','TP.CT.04.005',1,[[10,'Động cơ quạt','Puly 160/180']],{spec:'Cánh D=620',tpl:'quat'});
E('CT','04','QHL','Quạt hồi lưu','TP.CT.04.002',1,[[10,'Động cơ quạt','Puly 160/180']],{spec:'Cánh D=620',tpl:'quat'});
E('CT','04','ĐĐ1','Đầu đốt gas RS100','TP.CT.04.002',1,[[2,'Quạt đầu đốt','']],{tpl:'daudot'});
E('CT','04','ĐĐ2','Đầu đốt gas RS28','TP.CT.04.002',1,[[0.8,'Quạt đầu đốt','']],{tpl:'daudot'});
E('CT','04','XĐT','Xích đẩy thùng sấy','TP.CT.04.003',1,[[5,'Động cơ kéo xích','Hộp số size 175']],{});
E('CT','04','TKM1-2','Tháp khử mùi','TP.XL.05.001',2,[[3,'Quạt hút','']],{});
E('CT','05','VST','Vệ sinh thùng sấy','TP.CT.04.001',1,[[3,'Nâng hạ thùng','i=1/8'],[2,'Di chuyển thùng','i=1/60']],{spec:'8,2 × 6 × 2,4 m'});
E('CT','05','RB1','Robot gắp mủ thùng sấy','MB.CT.05.002',1,[[60,'Công suất tổng','']],{spec:'12 × 9 m'});
E('CT','05','BTCLÔV','Băng tải con lăn ô van dẫn động','TP.CT.06.001',1,[[3,'Con lăn 1',''],[3,'Con lăn 2',''],[2,'Con lăn 3','']],{spec:'11,5 × 4,9 m'});
E('CT','05','EK1-2','Ép kiện 150 tấn','MB.CT.05.002',2,[[20,'Bơm thủy lực chính',''],[7.5,'Bơm phụ','']],{spec:'Bành 670×330×170 mm · giữ ép ≥7 giây',tpl:'epkien'});
E('CT','05','DKL','Máy dò kim loại','MB.CT.05.003',1,[[1,'Băng tải qua đầu dò','']],{insp:['Kiểm tra mẫu chuẩn Fe/non-Fe mỗi ca',0]});
E('CT','05','MCM','Máy cắt mủ','MB.CT.05.002',1,[[3,'Động cơ thủy lực',''],[7.5,'Động cơ đĩa cắt','']],{});
E('CT','05','BTCB','Băng tải chuyển bành','TP.CT.06.001',1,[[3,'Động cơ','']],{spec:'Dài 3 m'});
E('CT','05','RB2','Robot xếp mủ tự động vào pallet','MB.CT.05.002',1,[[30,'Công suất tổng','']],{spec:'8 × 6 × 3,5 m'});
E('CT','05','W1-2','Cân bành điện tử 33,33/35 kg','MB.CT.05.001',2,[],{insp:['Kiểm định PTĐ nhóm 2',12]});
/* --- DC mủ ly tâm --- */
E('LT','01','HTN','Hồ tiếp nhận 1×16×1 m','TP.LT.01.001',1,[],{fixed:1});
E('LT','01','MBM','Máy bơm mủ','TP.LT.02.001',1,[[12,'Động cơ bơm','']],{tpl:'khuay'});
E('LT','01','BTN1-5','Bồn tiếp nhận 5×5×2,3 m','TP.LT.01.003',5,[],{fixed:1});
E('LT','01','BKA','Bồn khuấy axit 1,5×Ø1 m','TP.LT.01.004',1,[[1,'Động cơ khuấy','15–18 v/phút']],{tpl:'khuay'});
E('LT','01','MBH','Máy bơm hơi','TP.LT.01.004',1,[[10,'Động cơ bơm','']],{tpl:'khuay'});
E('LT','02','MLT1-8','Máy ly tâm GEA LTC 200','MB.LT.02.001',8,[[20,'Động cơ chính','max 7.050 v/phút – không gắn biến tần trực tiếp']],{spec:'1,5 × 1 × 1,6 m',tpl:'lytam'});
E('LT','02','QLM1-10','Quạt làm mát máy ly tâm','TP.LT.02.001',10,[[3,'Động cơ quạt','900–16.000 m³/giờ']],{spec:'0,42 × Ø0,62 m',tpl:'khuay'});
E('LT','02','BCA','Bơm cao áp rửa chén ly tâm','DD.LT.02.001',1,[[3,'Động cơ bơm','']],{spec:'0,4 × 0,2 × 0,35 m'});
E('LT','02','MBB','Máy bắn bi','TP.LT.02.001',1,[[10,'Động cơ','i=1/59, Dolin']],{spec:'0,95 × Ø0,75 m',tpl:'khuay'});
E('LT','03','BTC1-2','Bồn trung chuyển 4 m³','TP.LT.03.001',2,[[5,'Động cơ khuấy','i=1/80, SEW']],{spec:'3,4 × Ø1,3 m',tpl:'khuay'});
E('LT','03','BTT1-10','Bồn tồn trữ latex 130 m³','TP.LT.03.001',10,[[3,'Khuấy 1','15–18 v/phút'],[3,'Khuấy 2','15–18 v/phút']],{spec:'11 × Ø3,8 m',tpl:'khuay'});
/* --- Dùng chung --- */
E('CH','02','CANOTO','Cân ô tô 80 tấn','MB.CH.02.001',1,[],{insp:['Kiểm định PTĐ nhóm 2',12],spec:'Đầu cân RS232/Modbus TCP'});
E('CH','02','PLC-CAN','Bộ chuyển đổi tín hiệu cân sang PLC/máy tính','SO.CH.02.001',1,[],{spec:'Modbus TCP qua PLC Delta'});
E('CH','02','CAM-CAN','Camera trạm cân, đọc biển số','SO.CH.02.002',1,[],{spec:'IP camera, lưu ≥ 90 ngày'});
E('CH','03','XN1-2','Xe nâng hàng 2,5 tấn (diesel)','MB.CH.03.001',2,[],{insp:['Kiểm định ATVSLĐ (TT 36/2019)',12],tpl:'xenang',spec:'Động cơ diesel – theo dõi giờ máy'});
E('CH','03','LOG-KHO','Datalogger nhiệt độ kho thành phẩm','SO.CH.03.001',1,[],{insp:['Hiệu chuẩn',12],spec:'Kho ≤40 °C'});
E('CH','KC','MOONEY','Máy đo độ nhớt Mooney','TN.KC.02.006',1,[],{insp:['Hiệu chuẩn',12]});
E('CH','KC','PRI','Máy đo độ dẻo nhanh + tủ lão hóa PRI','TN.KC.02.005',1,[],{insp:['Hiệu chuẩn',12]});
E('CH','KC','LONUNG','Lò nung (tro)','TN.KC.02.003',1,[],{insp:['Hiệu chuẩn',12]});
E('CH','KC','CANPT','Cân phân tích 0,1 mg','TN.KC.02.009',1,[],{insp:['Kiểm định PTĐ nhóm 2',12]});
E('CH','KC','LOVI','Bộ so màu Lovibond','TN.KC.02.008',1,[],{});
E('CH','TI','TBA','Trạm biến áp, tủ phân phối hạ thế, tụ bù','MB.TI.01.001',1,[],{insp:['Thí nghiệm định kỳ',12]});
E('CH','TI','MPD','Máy phát điện dự phòng','MB.TI.01.002',1,[],{spec:'Theo dõi giờ máy, thay nhớt'});
E('CH','TI','MNK1-2','Máy nén khí + bình tích khí','MB.TI.03.001',2,[[30,'Động cơ máy nén','']],{insp:['Kiểm định bình áp lực (TT 36/2019)',12],tpl:'maynen'});
E('CH','TI','BONGAS','Bồn gas LPG lò sấy','TP.TI.04.001',1,[],{fixed:1,insp:['Kiểm định bồn áp lực (TT 36/2019)',12]});
E('CH','TI','BONNH3','Bồn chứa NH₃, hệ châm NH₃','TP.LT.01.004',1,[],{fixed:1,insp:['Kiểm định bình áp lực (TT 36/2019)',12]});
E('CH','TI','BOMNUOC','Trạm bơm nước thô','MB.TI.02.001',1,[[15,'Động cơ bơm','']],{tpl:'maynen'});
E('CH','XL','MTK1-2','Máy thổi khí bể hiếu khí','TP.XL.02.002',2,[[20,'Động cơ máy thổi','']],{tpl:'maynen'});
E('CH','XL','MEB','Máy ép bùn','MB.XL.03.001',1,[[5.5,'Động cơ','']],{tpl:'khuay'});
E('CH','XL','QTTD','Trạm quan trắc nước thải tự động','SO.XL.04.001',1,[],{insp:['Kiểm định, hiệu chuẩn thiết bị quan trắc',12]});

/* ---------------- ĐỊNH MỨC KINH TẾ – KỸ THUẬT (QĐ 31/QĐ-HĐQTCSVN ngày 02/03/2021) ----------------
   lo–hi theo đơn vị/tấn sản phẩm; max = chỉ có trần (≤); src: kho = trừ từ phiếu xuất kho, dh = đồng hồ đo */
const FNORMS = {
  CN:[
    {k:'Acid formic (quy về 98%)',u:'kg/tấn',lo:4,hi:5,it:'AXIT-FORMIC',src:'kho',note:'Axit 85% quy đổi: kg × 85/98'},
    {k:'Amoniac',u:'kg/tấn',lo:0.25,hi:0.5,it:'NH3-LONG',src:'kho',note:'Mùa khô thấp, mùa mưa cao'},
    {k:'Sodium metabisulfit (SMBS)',u:'kg/tấn',lo:0.2,hi:0.4,it:'HC-SMBS',src:'kho',note:'Mức cao cho cây bôi kích thích'},
    {k:'Nhãn tem',u:'cái/tấn',lo:120,hi:120,it:'BB-NHAN-BANH',src:'kho'},
    {k:'Pallet',u:'cái/tấn',lo:0.8,hi:0.8,it:'PALLET-GO',src:'kho'},
    {k:'Gas LPG (lò sấy)',u:'kg/tấn',lo:19,hi:21,src:'dh',note:'Đồng hồ lưu lượng nhiên liệu lò sấy'},
    {k:'Mỡ bôi trơn',u:'kg/tấn',lo:0,hi:0.02,it:'VT-MO-CN',src:'kho'},
    {k:'Dầu thủy lực',u:'kg/tấn',lo:0,hi:0.1,it:'VT-DAU-TL',src:'kho'},
    {k:'Điện',u:'kWh/tấn',lo:0,hi:95,src:'dh',note:'Công tơ theo dây chuyền'},
    {k:'Nước',u:'m³/tấn',lo:0,hi:10,src:'dh'},
    {k:'Nhân công trực tiếp',u:'công/tấn',lo:2.2,hi:2.2,src:'cc',note:'Bảng chấm công'}
  ],
  CT:[
    {k:'Acid phosphoric',u:'kg/tấn',lo:0.4,hi:0.6,it:'HC-PHOSPHORIC',src:'kho'},
    {k:'Nhãn tem',u:'cái/tấn',lo:120,hi:120,it:'BB-NHAN-BANH',src:'kho'},
    {k:'Pallet',u:'cái/tấn',lo:0.8,hi:0.8,it:'PALLET-GO',src:'kho'},
    {k:'Gas LPG (lò sấy)',u:'kg/tấn',lo:0,hi:24,src:'dh'},
    {k:'Mỡ bôi trơn',u:'kg/tấn',lo:0.05,hi:0.1,it:'VT-MO-CN',src:'kho'},
    {k:'Nhớt thủy lực',u:'kg/tấn',lo:0,hi:0.1,it:'VT-DAU-TL',src:'kho'},
    {k:'Điện',u:'kWh/tấn',lo:0,hi:180,src:'dh'},
    {k:'Nước',u:'m³/tấn',lo:0,hi:16,src:'dh'},
    {k:'Nhân công trực tiếp',u:'công/tấn',lo:4,hi:4.5,src:'cc'}
  ],
  LT:[
    {k:'Amoniac gaz (HA)',u:'kg/tấn',lo:0,hi:30,src:'dh',note:'LA 22 / HA 30 kg/tấn · đồng hồ châm NH₃ từ bồn chứa'},
    {k:'Mỡ bôi trơn',u:'kg/tấn',lo:0,hi:0.01,it:'VT-MO-CN',src:'kho'},
    {k:'Điện',u:'kWh/tấn',lo:0,hi:90,src:'dh'},
    {k:'Nước',u:'m³/tấn',lo:0,hi:8,src:'dh'},
    {k:'Nhân công trực tiếp',u:'công/tấn',lo:2,hi:3,src:'cc'}
  ]
};
const PROD_MONTHS = ['07/2026','08/2026','09/2026','10/2026','11/2026','12/2026'];
const PROD = {CN:[612,655,701,742,768,540],CT:[388,402,431,455,472,350],LT:[210,226,240,252,260,185]};

/* ---------------- ĐƠN VỊ SỬ DỤNG TÀI SẢN ---------------- */
const UNITS = [
  {id:'NM-SX',name:'Nhà máy – Xưởng chế biến',kind:'nm'},{id:'NM-CD',name:'Nhà máy – Tổ cơ điện',kind:'nm'},{id:'NM-KCS',name:'Nhà máy – Phòng KCS',kind:'nm'},
  {id:'NM-KHO',name:'Nhà máy – Kho & trạm cân',kind:'nm'},{id:'NT-D1',name:'Nông trường SR – Đội 1',kind:'nt'},{id:'NT-D2',name:'Nông trường SR – Đội 2',kind:'nt'},
  {id:'NT-VP',name:'Nông trường SR – Văn phòng',kind:'vp'},{id:'CT-VP',name:'Văn phòng công ty',kind:'vp'}
];
const AS_ST = {use:['Đang sử dụng',''],repair:['Đang sửa chữa','warn'],idle:['Chưa sử dụng / dự phòng','blue'],liq:['Chờ thanh lý','red']};
/* tổ đội & định mức cấp phát BHLĐ (số lượng/người/năm) */
const PPE_TEAMS = [
  {id:'T-TN',name:'Tổ tiếp nhận – đánh đông',unit:'NM-SX',n:14,items:{'BHLD-QUANAO':2,'BHLD-UNG':2,'GANG-TAY':12,'BHLD-MU':1}},
  {id:'T-CAN',name:'Tổ cán – băm (2 dây chuyền)',unit:'NM-SX',n:22,items:{'BHLD-QUANAO':2,'BHLD-UNG':2,'GANG-TAY':12,'BHLD-NUTTAI':12,'BHLD-MU':1}},
  {id:'T-SAY',name:'Tổ sấy – ép bành – đóng gói',unit:'NM-SX',n:18,items:{'BHLD-QUANAO':2,'GANG-TAY':6,'BHLD-NUTTAI':12,'BHLD-MU':1}},
  {id:'T-LT',name:'Tổ ly tâm',unit:'NM-SX',n:10,items:{'BHLD-QUANAO':2,'BHLD-UNG':2,'GANG-TAY':12,'BHLD-MATNA':1,'BHLD-PHIN':4}},
  {id:'T-CD',name:'Tổ cơ điện – bảo trì',unit:'NM-CD',n:8,items:{'BHLD-QUANAO':2,'GANG-TAY':6,'BHLD-MU':1,'BHLD-NUTTAI':6}},
  {id:'D-1',name:'Đội 1 – nông trường sầu riêng',unit:'NT-D1',n:26,items:{'BHLD-AOMUA':1,'BHLD-BVTV':1}},
  {id:'D-2',name:'Đội 2 – nông trường sầu riêng',unit:'NT-D2',n:24,items:{'BHLD-AOMUA':1,'BHLD-BVTV':1}}
];

/* ---------------- TIỆN ÍCH ---------------- */
const EQ_ST = {run:['Đang chạy',''],idle:['Dừng chờ','gray'],maint:['Đang bảo trì','warn'],fault:['Hỏng – chờ sửa','red']};
const MOTOR_ST = {ok:['Bình thường',''],warn:['Rung / nóng cao','warn'],swap:['Mới thay từ kho','blue']};
const LN = id => LINES.find(l=>l.id===id) || {name:id,short:id,color:'#475569',rate:10};
const EQ = id => (S.eq||[]).find(e=>e.id===id);
const hpKw = hp => hp*0.746;
function _hs(s){let x=7;for(const c of String(s))x=(x*31+c.charCodeAt(0))%100003;return x}
function _addDays(d,n){const t=new Date(d+'T00:00:00');t.setDate(t.getDate()+Math.round(n));return `${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`}
function stageName(dc,st){const s=(STAGES[dc]||[]).find(x=>x[0]===st);return s?s[1]:st}
function partLeftH(p){return p.life-p.hours}
function partPct(p){return p.hours/p.life*100}
function partDue(p){const l=LN(EQ(p.eq)?.dc);return _addDays(today(),Math.max(0,partLeftH(p))/(l.rate||16))}
function partLevel(p){const x=partPct(p);return x>=100?['Quá hạn thay','red']:x>=90?['Sắp đến hạn','warn']:x>=75?['Theo dõi','blue']:['Tốt','']}
function eqMotors(e){return (S.motors||[]).filter(m=>m.eq===e.id)}
function eqParts(e){return (S.parts||[]).filter(p=>p.eq===e.id)}
function eqHp(e){return eqMotors(e).reduce((a,m)=>a+m.hp,0)}
function eqDisplay(e){return `${e.sym} · ${e.name}`}
function lineEqs(dc){return (S.eq||[]).filter(e=>e.dc===dc)}
function inspNext(e){return e.insp&&e.insp[1]?_addDays(e.inspLast,e.insp[1]*30.4):null}
function eqFind(code){const K=String(code||'').toUpperCase().trim();return (S.eq||[]).find(e=>e.id.toUpperCase()===K||e.serial?.toUpperCase()===K)}

/* ---------------- SINH DỮ LIỆU (gọi sau seedData) ---------------- */
function eqSeed(S){
  /* phụ tùng, vật tư mới vào danh mục */
  EQ_ITEMS.forEach(i=>{if(!S.items.some(x=>x.code===i.code))S.items.push(clone(i))});
  S.items.forEach(i=>{if(EQ_VRG_OLD[i.code])i.vrg=EQ_VRG_OLD[i.code];if(EQ_KG_OLD[i.code])Object.assign(i,EQ_KG_OLD[i.code])});
  /* kho vật tư nhà máy: kệ phụ tùng nhiều ngăn + khu động cơ / phụ tùng lớn */
  S.cells.forEach(c=>{if(c.wh==='VTNM'&&c.zone==='K')c.cap=400});
  if(!S.cells.some(c=>c.id==='M-01'))for(let k=0;k<2;k++)S.cells.push({id:'M-0'+(k+1),wh:'VTNM',zone:'M',type:'ke',x:878+k*104,y:356,w:94,h:150,cap:200,row:1,col:k+1});
  const put=(wh,item,cell,qty,o)=>addStock(Object.assign({wh,item,cell,qty},o||{}));
  put('VTNM','PT-BD-22222','K-03',14);put('VTNM','PT-BD-6310','K-03',36);
  put('VTNM','PT-CUROA-C120','K-04',26);put('VTNM','PT-BEC-DOT','K-04',3);
  put('VTNM','PT-DAO-BAM','K-05',2);put('VTNM','PT-LUOI-BAM','K-05',5);put('VTNM','PT-DAO-CM','K-05',2);
  put('VTNM','PT-CANH-BOM','K-06',2);put('VTNM','PT-PHOT-EK','K-06',2);put('VTNM','PT-GIOANG-MLT','K-06',9);
  put('VTNM','PT-BD-MLT','K-07',1);put('VTNM','PT-DIA-MLT','K-07',1);
  put('VTNM','PT-LUOI-THUNG','K-08',12);put('VTNM','VT-MO-CN','K-08',85);put('VTNM','VT-DAU-TL','K-08',180);
  put('VTNM','PT-TRUC-CAN510','M-01',1);put('VTNM','PT-HGT-ZQ750','M-01',1,{lot:'SN-ZQ750-2208'});
  put('VTNM','PT-DC-50HP','M-02',1,{lot:'SN-DC50-2405-021'});put('VTNM','PT-DC-5HP','M-02',3);put('VTNM','PT-BANGTAI-700','M-02',60);
  put('VTNM','HC-SMBS','H-02',14,{lot:'SMBS-2611-01',mfg:'2026-11-12',exp:'2027-11-12',src:'NCC-HC-02'});
  put('VTNM','HC-PHOSPHORIC','H-03',6,{lot:'H3PO4-2610-01',mfg:'2026-10-05',exp:'2028-10-05',src:'NCC-HC-02'});
  put('VTNM','BB-NHAN-BANH','V-02',52000);put('VTNM','BB-DAI-THEP','BB-02',260);
  put('VTNM','BHLD-QUANAO','V-01',120);put('VTNM','BHLD-UNG','V-01',70);put('VTNM','BHLD-MU','V-01',45);put('VTNM','BHLD-NUTTAI','V-01',150);
  put('VTNM','BHLD-MATNA','V-01',6);put('VTNM','BHLD-PHIN','V-01',10);
  put('NTSR','BHLD-AOMUA','C-03',40);
  /* phụ tùng bổ sung theo danh mục VRG */
  put('VTNM','PT-XICH-80','K-02',24);put('VTNM','PT-NHONG-Z17','K-02',3);put('VTNM','PT-BD-6208','K-03',48);put('VTNM','PT-CONLAN-89','M-02',14);
  put('VTNM','PT-GIAC-RB','K-06',1);put('VTNM','PT-CB-QUANG','K-01',9);put('VTNM','PT-BT-PVC','M-02',8);put('VTNM','PT-DIA-CAT','K-05',3);
  put('VTNM','PT-LOADCELL','K-01',3);put('VTNM','PT-MANG-BDL','K-06',4);put('VTNM','PT-PHOT-BOM','K-06',7);put('VTNM','PT-PISTON-BCA','K-07',1);
  put('VTNM','PT-LOC-MN','K-07',2);put('VTNM','PT-LOC-MPD','K-07',3);put('VTNM','PT-BONG-GOM','M-01',30);put('VTNM','PT-CONTACTOR','K-01',16);put('VTNM','PT-MANG-QT','K-07',1);put('VTNM','DD-TAM-CHIA','BB-03',320);

  /* thiết bị – động cơ – phụ tùng đang lắp */
  const eq=[],motors=[],parts=[],hist=[];
  const install = {CN:'2019-03-15',CT:'2018-06-20',LT:'2021-02-10',CH:'2019-01-10'};
  const forced = { /* các tình huống trình diễn */
    'CN-CC|PT-DAO-BAM':0.98,'LT-MLT6|PT-BD-MLT':1.04,'CN-C2|PT-TRUC-CAN510':0.91,'CT-CM2|PT-DAO-CM':1.01,'CN-ĐĐ1|PT-BEC-DOT':0.93,
    'CT-C510-3|PT-TRUC-CAN510':0.82,'LT-MLT2|PT-GIOANG-MLT':0.95,'CN-EK1|PT-PHOT-EK':0.88,'CH-XN1|LOC-DAU-XN':0.96
  };
  EQ_ROWS.forEach(r=>{
    const syms=r.syms||(r.qty>1?_expand(r.sym,r.qty):[r.sym]);
    syms.forEach((sym,k)=>{
      const id=`${r.dc}-${sym}`;const h=_hs(id);
      const yrs=(new Date(today())-new Date(install[r.dc]))/31557600000;
      const runH=Math.round(yrs*LN(r.dc).rate*230*(0.82+(h%30)/100));
      const e={id,dc:r.dc,st:r.st,sym,name:r.name,vrg:r.vrg,kind:r.vrg.slice(0,2),fixed:r.fixed?1:0,grp:r.grp||1,spec:r.spec||'',tpl:r.tpl||null,
        asset:(r.vrg.startsWith('MB')?'TSCĐ':'TSCĐ/CCDC')+'-'+r.dc+'-'+String(eq.length+1).padStart(3,'0'),
        serial:r.m.length||r.vrg.startsWith('MB')?`SN-${sym.replace(/[^A-Z0-9]/gi,'')}-${String(1000+h%9000)}`:null,
        since:install[r.dc],hours:r.fixed?null:runH,status:'run',insp:r.insp||null,inspLast:null,note:''};
      if(r.insp&&r.insp[1]){const back=[40,95,150,210,250,300,330,355,20][h%9];e.inspLast=_addDays(today(),-back)}
      eq.push(e);
      r.m.forEach((m,j)=>{
        const mid=`${id}-M${j+1}`;const mh=_hs(mid);
        motors.push({id:mid,eq:id,hp:m[0],kw:+hpKw(m[0]).toFixed(1),role:m[1]||'Động cơ',drive:m[2]||'',serial:`ĐC-${m[0]}HP-${String(2000+mh%7000)}`,
          hours:runH,since:install[r.dc],st:'ok',megger:_addDays(today(),-(20+mh%160)),ins:+(40+mh%180).toFixed(0)});
      });
      const tpl=r.tpl&&!EQ_TPL_ADD[r.sym]?r.tpl:(EQ_TPL_ADD[r.sym]||r.tpl);e.tpl=tpl;
      [...(PTPL[tpl]||[]),...(r.m.length?[{it:'PT-CONTACTOR',q:r.m.length,life:15000}]:[])].forEach((t,j)=>{
        const mats=t.mats||null;const mat=mats?mats[(h+j)%3===2?1:0]:null;const life=mat?mat[1]:t.life;
        const key=id+'|'+t.it;const f=forced[key]??(0.12+((h*(j+3))%70)/100);
        const hours=Math.round(life*f);
        parts.push({id:`${id}-P${j+1}`,eq:id,it:t.it,q:t.q,life,mat:mat?mat[0]:null,hours,inst:_addDays(today(),-hours/LN(r.dc).rate)});
        /* lịch sử thay trước đó: tuổi thọ thực tế đạt được */
        const nPrev=2+(h+j)%3;let d=_addDays(today(),-hours/LN(r.dc).rate);
        for(let n=0;n<nPrev&&d>install[r.dc];n++){const act=Math.round(life*(0.84+((h+n*13+j*7)%32)/100));
          const pm=(n===1&&mats&&(h%2))?mats[1]:mat;
          hist.push({date:d,eq:id,it:t.it,q:t.q,mat:pm?pm[0]:null,life:pm?pm[1]:life,act:pm&&pm!==mat?Math.round(pm[1]*(0.84+((h+n*13+j*7)%32)/100)):act,by:['Tổ cơ điện','Tổ cơ khí','Tổ cơ điện – ca 2'][(h+n)%3],doc:null,note:pm&&pm!==mat?'Đổi sang '+mat[0]+' do tuổi thọ vật liệu cũ thấp':n?'Thay theo kế hoạch':'Thay theo giờ chạy'});
          d=_addDays(d,-act/LN(r.dc).rate)}
      });
    });
  });
  /* trạng thái thực tế (tình huống trình diễn) */
  const set=(id,o)=>{const e=eq.find(x=>x.id===id);if(e)Object.assign(e,o)};
  set('LT-MLT6',{status:'fault',note:'Rung cao, nhiệt độ ổ đỡ 82 °C – chờ thay bạc đạn trục đứng (kho chỉ còn 1 bộ)'});
  set('CT-CM2',{status:'maint',note:'Đang thay bộ dao cắt – dự kiến chạy lại ca 2'});
  set('CN-QN2',{status:'idle',note:'Dừng theo lịch – lò chạy 1 quạt nguội khi mẻ nhỏ'});
  set('LT-MLT8',{status:'idle',note:'Dự phòng – luân phiên 7/8 máy'});
  set('CH-XN2',{status:'maint',note:'Bảo dưỡng 250 giờ máy'});
  const mset=(id,o)=>{const m=motors.find(x=>x.id===id);if(m)Object.assign(m,o)};
  mset('LT-MLT6-M1',{st:'warn',ins:18});
  mset('CN-QC1-M1',{st:'warn',ins:25});
  /* CT-CM3: động cơ 75 HP vừa thay từ kho (phụ tùng → động cơ của thiết bị) */
  mset('CT-CM3-M1',{st:'swap',serial:'SN-DC75-2309-114',since:'2026-11-20',hours:Math.round(29*18),ins:210});
  hist.push({date:'2026-11-20',eq:'CT-CM3',it:'PT-DC-75HP',q:1,mat:null,life:30000,act:28640,by:'Tổ cơ điện',doc:'PX-2611-037',note:'Động cơ cũ cháy cuộn dây – gửi quấn lại, nhập lại kho khi sửa xong'});
  /* các phiếu xuất thay thế đã hoàn tất (có thẻ kho) */
  const histIss=[
    {id:'PX-2611-037',date:'2026-11-20',eq:'CT-CM3',item:'PT-DC-75HP',qty:1,cell:'M-02',lot:'SN-DC75-2309-114',p:'Thay động cơ chính máy cắt miếng CM3 – DC mủ tạp'},
    {id:'PX-2612-091',date:'2026-12-04',eq:'CN-C4',item:'PT-CUROA-C120',qty:5,cell:'K-04',p:'Thay bộ curoa máy cán 510 số 4 – DC mủ nước'},
    {id:'PX-2612-092',date:'2026-12-09',eq:'LT-MLT3',item:'PT-BD-MLT',qty:1,cell:'K-07',p:'Thay bạc đạn trục đứng máy ly tâm MLT3'},
    {id:'PX-2612-093',date:'2026-12-14',eq:'CT-CC1',item:'PT-LUOI-BAM',qty:2,cell:'K-05',p:'Thay lưới sàng máy cán cắt CC1 – DC mủ tạp'}
  ];
  histIss.forEach(x=>{
    S.issues.push({id:x.id,wh:'VTNM',type:'BT',dept:'Tổ cơ điện – bảo trì',purpose:x.p,date:x.date,status:'done',doneAt:x.date+' 15:30',by:'Tổ cơ điện',
      lines:[{item:x.item,qty:x.qty,picks:[{sid:null,lot:x.lot||null,cell:x.cell,qty:x.qty}]}],eqReq:{eq:x.eq,it:x.item}});
    S.ledger.push({t:x.date+' 15:30',doc:x.id,wh:'VTNM',item:x.item,lot:x.lot||null,cell:x.cell,qin:0,qout:x.qty,by:'Thủ kho VT',note:`Cấp thay thế ${x.eq}`});
  });
  /* phiếu xuất BT đã hoàn tất cho các lần thay trong 240 ngày gần đây (có thẻ kho) */
  const cellOf=it=>(S.stock.find(l=>l.wh==='VTNM'&&l.item===it)||{}).cell||'K-01';
  const monthSeq={};
  (()=>{const w=hist.filter(x=>!x.doc&&x.date>=_addDays(today(),-240)&&x.date<today());const has=new Set(w.map(x=>x.eq));
    eq.forEach(e=>{if(has.has(e.id))return;const last=hist.filter(x=>x.eq===e.id&&!x.doc&&x.date<today()).sort((a,b)=>b.date.localeCompare(a.date))[0];if(last)w.push(last)});return w})().sort((a,b)=>a.date.localeCompare(b.date)).forEach(x=>{
    const ym=x.date.slice(2,4)+x.date.slice(5,7);monthSeq[ym]=(monthSeq[ym]||100)+1;const id=`PX-${ym}-${monthSeq[ym]}`;x.doc=id;
    const e=eq.find(q=>q.id===x.eq);const it=S.items.find(i=>i.code===x.it)||{name:x.it};const c=cellOf(x.it);
    S.issues.push({id,wh:'VTNM',type:'BT',dept:'Tổ cơ điện – bảo trì',purpose:`Thay ${it.name.split('(')[0].trim()} – ${e.sym} ${e.name} (${LN(e.dc).short})`,date:x.date,status:'done',doneAt:x.date+' 14:'+String(10+_hs(id)%49).padStart(2,'0'),by:x.by,
      lines:[{item:x.it,qty:x.q,picks:[{sid:null,lot:null,cell:c,qty:x.q}]}],eqReq:{eq:x.eq,it:x.it}});
    S.ledger.push({t:x.date+' 14:00',doc:id,wh:'VTNM',item:x.it,lot:null,cell:c,qin:0,qout:x.q,by:'Thủ kho VT',note:`Cấp thay thế ${x.eq}`});
  });
  /* nhật ký bảo dưỡng – kiểm tra – sửa chữa 12 tháng */
  const maint=[];const M=(date,e,kind,work,by,dur,o)=>maint.push(Object.assign({date,eq:e.id,kind,work,by,dur},o||{}));
  eq.forEach(e=>{const h=_hs(e.id+'bd');const ms=motors.filter(m=>m.eq===e.id);const off=h%28;
    for(let k=0;k<12;k++){const d=_addDays(today(),-(off+k*30));if(d<e.since)break;
      if(ms.length){if(k%3===0)M(d,e,'BD','Tra mỡ ổ bi động cơ, vệ sinh quạt làm mát','Tổ cơ điện',1,{it:'VT-MO-CN',q:+(0.2*ms.length).toFixed(1)});
        if(k%6===1)M(d,e,'KT',`Đo cách điện ${ms.length} động cơ (megger 500 V) – đạt ≥ 20 MΩ`,'Tổ cơ điện',0.5);
        if(k%3===2&&e.tpl)M(d,e,'BD',['can510','cankeo','quat','bangtai'].includes(e.tpl)?'Kiểm tra, căng chỉnh curoa – khe hở trục':e.tpl==='xich'||e.tpl==='vst'?'Kiểm tra độ chùng xích, bôi trơn xích':'Kiểm tra rung, tiếng ồn, siết bulông chân đế','Tổ cơ khí',1)}
      else if(e.fixed){if(k%3===0)M(d,e,'BD',/Hồ|Mương|Bồn/.test(e.name)?'Vệ sinh, súc rửa, kiểm tra rò rỉ':/Lò/.test(e.name)?'Vệ sinh khoang sấy, kiểm tra bông gốm, cửa lò':'Kiểm tra tổng quát','Tổ sản xuất',2);
        if(k===7&&/Hồ|Mương/.test(e.name))M(d,e,'BD','Sơn lại lớp epoxy chống axit thành hồ / mương','Tổ cơ khí',16)}
      else if(k%3===0)M(d,e,'KT',e.insp?'Kiểm tra mẫu chuẩn / hiệu chuẩn nội bộ – đạt':'Kiểm tra tình trạng hoạt động – bình thường','Phòng KCS / Tổ điện',0.5)}
    if(e.inspLast)M(e.inspLast,e,'HC',`${e.insp[0]} – đạt, cấp tem kiểm định`,'Đơn vị kiểm định được cấp phép',2);
    if(ms.length&&h%3!==0){const n=1+h%2;for(let k=0;k<n;k++){const d=_addDays(today(),-(15+(h*(k+7))%330));
      const sc=[['Kẹt vật liệu, dừng máy xử lý',1.5],['Nhảy relay nhiệt động cơ – kiểm tra, reset, đo dòng',1],['Rò dầu hộp số – thay phớt, châm dầu',3],['Đứt curoa giữa ca – thay mới',1],['Mất tín hiệu cảm biến – vệ sinh, chỉnh lại',0.5],['Bulông chân đế lỏng gây rung – siết lại, căn chỉnh',2]][(h+k)%6];
      M(d,e,'SC',sc[0],'Tổ cơ điện – trực ca',sc[1],{down:sc[1]})}}
  });
  S.eqMaint=maint.sort((a,b)=>b.date.localeCompare(a.date));

  /* đề nghị thay thế đang chờ duyệt (đến hạn 98%) */
  S.issues.unshift({id:'PX-2612-049',wh:'VTNM',type:'BT',dept:'Tổ cơ điện – bảo trì',purpose:'Thay dao băm máy cán cắt CC – DC mủ nước (đã chạy 98% định mức giờ)',
    date:'2026-12-19',status:'wait',by:'Cơ khí – bảo trì',lines:[{item:'PT-DAO-BAM',qty:1}],eqReq:{eq:'CN-CC',it:'PT-DAO-BAM'}});
  S.audit.unshift({t:'2026-12-19 07:55',u:'Cơ khí – bảo trì',a:'Đề nghị thay phụ tùng',d:'PX-2612-049 – dao băm CN-CC (98% giờ chạy)'});
  S.seq.PX=Math.max(S.seq.PX,50);

  /* tài sản – CCDC */
  const A=(id,name,cat,cls,unit,holder,since,cost,lifeY,st,o)=>Object.assign({id,name,cat,cls,unit,holder,since,cost,lifeY,st},o||{});
  const assets=[
    A('TS-0001','Xe tải chở mủ đông 8 tấn','Phương tiện vận tải','TSCĐ','NM-KHO','Tổ điều vận','2020-04-12',38500,8,'use',{serial:'BKS 16C-0412',insp:['Đăng kiểm phương tiện',12],inspLast:'2026-05-02'}),
    A('TS-0002','Xe bồn chở mủ nước 3 tank × 4.500 lít','Phương tiện vận tải','TSCĐ','NM-KHO','Tổ điều vận','2021-02-01',46200,8,'use',{serial:'BKS 16C-0877',insp:['Đăng kiểm; niêm phong theo chuyến',12],inspLast:'2026-02-18'}),
    A('TS-0003','Máy cày 4 bánh 75 HP','Thiết bị nông nghiệp','TSCĐ','NT-D1','Đội trưởng Đội 1','2022-09-10',24800,10,'use',{serial:'MC-75-22091'}),
    A('TS-0004','Máy cày 4 bánh 50 HP','Thiết bị nông nghiệp','TSCĐ','NT-D2','Đội trưởng Đội 2','2023-03-05',18600,10,'repair',{serial:'MC-50-23034',note:'Hỏng bơm thủy lực – chờ phụ tùng'}),
    A('TS-0005','Máy bơm tưới 22 kW – trạm bơm số 1','Thiết bị nông nghiệp','TSCĐ','NT-D1','Tổ tưới Đội 1','2023-11-20',1850,8,'use',{serial:'SN-22K-0388'}),
    A('TS-0006','Máy bơm tưới 22 kW – trạm bơm số 2','Thiết bị nông nghiệp','TSCĐ','NT-D2','Tổ tưới Đội 2','2023-11-20',1850,8,'use',{serial:'SN-22K-0389'}),
    A('TS-0007','Hệ thống tưới nhỏ giọt lô SR-01 → SR-08','Thiết bị nông nghiệp','TSCĐ','NT-D1','Tổ tưới Đội 1','2023-12-15',41200,10,'use'),
    A('CC-0101','Bình phun thuốc động cơ 25 lít','Dụng cụ sản xuất','CCDC','NT-D1','Tổ BVTV Đội 1','2025-06-01',145,3,'use',{q:6}),
    A('CC-0102','Bình phun thuốc động cơ 25 lít','Dụng cụ sản xuất','CCDC','NT-D2','Tổ BVTV Đội 2','2025-06-01',145,3,'use',{q:5}),
    A('CC-0103','Máy cắt cỏ cầm tay','Dụng cụ sản xuất','CCDC','NT-D2','Đội 2','2024-08-20',260,3,'use',{q:4}),
    A('CC-0104','Thang nhôm thu hoạch 5 m','Dụng cụ sản xuất','CCDC','NT-D1','Đội 1','2025-05-10',85,3,'use',{q:12}),
    A('TS-0101','Máy tính để bàn – phòng kế toán','Thiết bị văn phòng','TSCĐ','CT-VP','Phòng Kế toán','2024-02-15',1380,5,'use',{q:4,serial:'PC-KT-01..04'}),
    A('CC-0201','Máy tính xách tay','Thiết bị văn phòng','CCDC','NT-VP','Văn phòng nông trường','2025-01-08',920,3,'use',{q:2}),
    A('CC-0202','Máy in laser A4','Thiết bị văn phòng','CCDC','NM-KHO','Kho thành phẩm','2024-07-01',310,3,'use',{q:2}),
    A('CC-0203','Máy in tem QR nhiệt','Thiết bị số','CCDC','NM-KHO','Kho thành phẩm','2026-10-01',480,3,'use',{q:2,vrg:'SO.CH.06.002'}),
    A('CC-0204','Máy tính bảng công nghiệp IP65','Thiết bị số','CCDC','NM-KHO','Thủ kho','2026-10-01',690,3,'use',{q:3,vrg:'SO.CH.06.001'}),
    A('TS-0102','Máy chiếu phòng họp + màn chiếu','Thiết bị văn phòng','TSCĐ','CT-VP','Phòng Hành chính','2023-05-20',1450,5,'use'),
    A('CC-0205','Tủ lạnh 250 lít – bếp tập thể','Thiết bị văn phòng','CCDC','NM-SX','Nhà ăn ca','2024-03-12',420,5,'use'),
    A('CC-0206','Tủ lạnh 180 lít – phòng KCS (bảo quản mẫu)','Thiết bị đo – thí nghiệm','CCDC','NM-KCS','Phòng KCS','2023-08-01',360,5,'use'),
    A('CC-0207','Điều hòa 18.000 BTU','Thiết bị văn phòng','CCDC','CT-VP','Phòng Giám đốc','2024-04-02',780,5,'use',{q:3}),
    A('CC-0301','Bộ bàn ghế họp 12 chỗ','Nội thất – dụng cụ quản lý','CCDC','CT-VP','Phòng Hành chính','2022-11-15',640,5,'use'),
    A('CC-0302','Bàn ghế làm việc nhân viên','Nội thất – dụng cụ quản lý','CCDC','NT-VP','Văn phòng nông trường','2023-01-05',120,5,'use',{q:8}),
    A('CC-0303','Tủ hồ sơ sắt 4 ngăn','Nội thất – dụng cụ quản lý','CCDC','CT-VP','Phòng Kế toán','2022-11-15',210,5,'use',{q:4}),
    A('CC-0304','Két sắt chống cháy','Nội thất – dụng cụ quản lý','CCDC','CT-VP','Phòng Kế toán','2022-11-15',560,8,'use'),
    A('CC-0208','Camera giám sát kho & cổng','Thiết bị số','CCDC','NM-KHO','Bảo vệ','2025-09-01',95,3,'use',{q:10}),
    A('CC-0209','Máy tính để bàn cũ – hỏng main','Thiết bị văn phòng','CCDC','NT-VP','Văn phòng nông trường','2019-06-01',540,3,'liq',{note:'Hết khấu hao, đề nghị thanh lý'}),
    A('TS-0103','Máy phát điện 15 kVA – văn phòng nông trường','Máy móc thiết bị','TSCĐ','NT-VP','Văn phòng nông trường','2021-07-20',6200,8,'idle',{note:'Dự phòng mất điện lưới'})
  ];
  /* sổ cấp phát BHLĐ (đợt gần nhất) */
  const ppeLog=[
    {date:'2026-07-05',team:'T-CAN',item:'GANG-TAY',qty:132,doc:'PX-2607-012'},{date:'2026-07-05',team:'T-TN',item:'GANG-TAY',qty:84,doc:'PX-2607-012'},
    {date:'2026-07-06',team:'T-LT',item:'BHLD-PHIN',qty:10,doc:'PX-2607-014'},{date:'2026-10-03',team:'T-LT',item:'BHLD-PHIN',qty:10,doc:'PX-2610-006'},
    {date:'2026-06-20',team:'D-1',item:'BHLD-AOMUA',qty:26,doc:'PX-2606-021'},{date:'2026-06-20',team:'D-2',item:'BHLD-AOMUA',qty:24,doc:'PX-2606-021'},
    {date:'2026-07-01',team:'T-CAN',item:'BHLD-QUANAO',qty:22,doc:'PX-2607-003'},{date:'2026-07-01',team:'T-SAY',item:'BHLD-QUANAO',qty:18,doc:'PX-2607-003'}
  ];
  Object.assign(S,{eq,motors,parts,eqHist:hist.sort((a,b)=>b.date.localeCompare(a.date)),assets,ppeLog,ver:6});
  S.cfg.ppeNext='2027-01-05';S.cfg.tscdMin=1200;
}
function _expand(sym,qty){
  const m=sym.match(/^(.*?)(\d+)-(\d+)$/);if(!m)return Array.from({length:qty},(_,k)=>sym+(k+1));
  const a=+m[2],b=+m[3];return Array.from({length:b-a+1},(_,k)=>m[1]+(a+k));
}

/* ---------------- QUYỀN BỔ SUNG ---------------- */
PERM_LIST.push(['eq.req','Đề nghị thay thế phụ tùng thiết bị'],['eq.edit','Cập nhật thiết bị – giờ chạy – trạng thái'],['as.edit','Quản lý tài sản – CCDC – cấp phát BHLĐ']);
PERMS.admin.push('eq.req','eq.edit','as.edit');PERMS.truongkho.push('eq.req','as.edit');PERMS.cokhi.push('eq.req','eq.edit');PERMS.ktsx.push('eq.req','eq.edit');
IS_TYPE.BT='Xuất thay thế – bảo trì thiết bị';
MAPS.VTNM.zones.push({t:'M · ĐỘNG CƠ – PHỤ TÙNG LỚN',x:860,y:330,w:230,h:190});

/* =========================================================
   TRANG THIẾT BỊ – TÀI SẢN
   ========================================================= */
let EQ_LINE='CN',EQ_Q='',EQ_F='',EQ_ST_F='',EQ_DC_F='',AS_U='',AS_C='',VRG_G='',VRG_L='',VRG_Q='';
RENDER.equip = function(){
  const tab=tabOf('equip','line');let b='';
  const due=(S.parts||[]).filter(p=>partPct(p)>=90).length;
  const insp=(S.eq||[]).concat(S.assets||[]).filter(x=>{const n=x.insp&&x.insp[1]?_addDays(x.inspLast,x.insp[1]*30.4):null;return n&&daysTo(n)<=30}).length;
  if(tab==='line')b=eqLines();if(tab==='eq')b=eqList();if(tab==='part')b=eqPartsTab();if(tab==='norm')b=eqNorms();if(tab==='asset')b=asList();if(tab==='ppe')b=ppeTab();if(tab==='insp')b=inspTab();
  return guide('Hướng dẫn thiết bị – tài sản',`Nhìn vào <b>một dây chuyền</b> là thấy ngay: có những thiết bị, động cơ nào – đang chạy hay dừng – phụ tùng nào sắp đến hạn thay – kho còn bao nhiêu. <b class="r">Phụ tùng</b> nằm trong kho; xuất lắp vào máy thì trở thành <b>bộ phận đang lắp</b> của thiết bị đó và bắt đầu tính giờ chạy. Danh mục thiết bị lấy theo bản vẽ công nghệ mẫu, sẽ thay bằng số liệu khảo sát thực tế.`,'equip','tb')+
   pills('equip',[{id:'line',name:'Dây chuyền'},{id:'eq',name:'Thiết bị – động cơ'},{id:'part',name:'Phụ tùng thay thế',cnt:due},{id:'norm',name:'Định mức'},{id:'asset',name:'Tài sản – CCDC'},{id:'ppe',name:'Cấp phát BHLĐ'},{id:'insp',name:'Kiểm định – hiệu chuẩn',cnt:insp}])+b;
};

/* ---------- 1. Dây chuyền ---------- */
function lineStats(dc){
  const es=lineEqs(dc);const ms=(S.motors||[]).filter(m=>EQ(m.eq)?.dc===dc);const ps=(S.parts||[]).filter(p=>EQ(p.eq)?.dc===dc);
  const short=[...new Set(ps.filter(p=>partPct(p)>=90).map(p=>p.it))].filter(it=>availOf(it,'VTNM')<ps.filter(p=>p.it===it&&partPct(p)>=90).reduce((a,p)=>a+p.q,0));
  return {es,ms,ps,n:es.reduce((a,e)=>a+(e.grp>1?1:1),0),hp:ms.reduce((a,m)=>a+m.hp,0),run:es.filter(e=>e.status==='run').length,
    bad:es.filter(e=>e.status==='fault').length,maint:es.filter(e=>e.status==='maint').length,due:ps.filter(p=>partPct(p)>=90).length,short};
}
function eqLines(){
  const L=LN(EQ_LINE);const s=lineStats(EQ_LINE);
  return `<div class="grid g4 mb12">${LINES.map(l=>{const t=lineStats(l.id);return `<div class="cell eqline ${l.id===EQ_LINE?'on':''}" onclick="EQ_LINE='${l.id}';render()" style="cursor:pointer">
    <div class="cell-h" style="background:${l.color}"><i class="fa-solid ${l.ico}"></i>${esc(l.short)}<span class="sp"></span><span class="typ">${esc(l.cap)}</span></div>
    <div class="cell-r"><b><i class="fa-solid fa-gears"></i>Thiết bị</b><span>${t.es.length}</span></div>
    <div class="cell-r"><b><i class="fa-solid fa-bolt"></i>Động cơ</b><span>${t.ms.length} · ${fmt(t.hp,1)} HP (${fmt(hpKw(t.hp),0)} kW)</span></div>
    <div class="cell-r"><b><i class="fa-solid fa-circle-play"></i>Đang chạy</b><span>${t.run}/${t.es.length}${t.bad?` · <b class="red">${t.bad} hỏng</b>`:''}${t.maint?` · <b class="orange">${t.maint} bảo trì</b>`:''}</span></div>
    <div class="cell-r"><b><i class="fa-solid fa-wrench"></i>Phụ tùng đến hạn</b><span>${t.due?`<span class="st warn">${t.due}</span>`:'<span class="st">0</span>'}${t.short.length?` <span class="st red">thiếu kho ${t.short.length} mã</span>`:''}</span></div></div>`}).join('')}</div>
  <div class="card mb12"><h3><i class="fa-solid ${L.ico}" style="color:${L.color}"></i>${esc(L.name)}<span class="sp"></span><span class="muted" style="font-weight:500;font-size:12px">${esc(L.ref)}</span><button class="btn pri sm" style="margin-left:10px" onclick="eqmOpen('${EQ_LINE}')"><i class="fa-solid fa-map-location-dot"></i>Quản lý trên sơ đồ dây chuyền</button></h3>
   <div class="eqflow">${(STAGES[EQ_LINE]||[]).map((sg,i)=>{const es=s.es.filter(e=>e.st===sg[0]);const hp=es.reduce((a,e)=>a+eqHp(e),0);const warn=es.some(e=>e.status==='fault')?'red':es.some(e=>e.status==='maint'||eqParts(e).some(p=>partPct(p)>=90))?'warn':'';
     return (i?'<i class="fa-solid fa-chevron-right eqarr"></i>':'')+`<a class="eqstage ${warn}" href="#eqst-${sg[0]}" onclick="event.preventDefault();document.getElementById('eqst-${EQ_LINE}-${sg[0]}')?.scrollIntoView({behavior:'smooth',block:'start'})"><small>Công đoạn ${sg[0]}</small><b>${esc(sg[1])}</b><span>${es.length} thiết bị · ${fmt(hp,1)} HP</span></a>`}).join('')}</div>
   ${L.prod?`<div class="muted mt12" style="font-size:12.5px"><i class="fa-solid fa-scale-balanced"></i> Định mức tiêu hao áp dụng: <b>${esc(L.norm)}</b> – QĐ 31/QĐ-HĐQTCSVN ngày 02/03/2021 · <a class="doclink" onclick="${call('setTab','equip','norm')}">xem định mức</a></div>`:''}</div>
  ${(STAGES[EQ_LINE]||[]).map(sg=>{const es=s.es.filter(e=>e.st===sg[0]);if(!es.length)return '';return `<div class="card mb12" id="eqst-${EQ_LINE}-${sg[0]}"><h3><span class="st blue">${sg[0]}</span>${esc(sg[1])}<span class="sp"></span><span class="cntb">${es.length} thiết bị</span></h3>${eqTable(es,1)}</div>`}).join('')}`;
}
function eqTable(es,compact){
  return `<div class="twrap"><table class="t"><thead><tr><th>Ký hiệu</th><th>Thiết bị</th>${compact?'':'<th>Dây chuyền</th>'}<th>Loại</th><th>Động cơ</th><th class="tr">Giờ chạy</th><th>Phụ tùng đang lắp</th><th>Tồn kho phụ tùng</th><th>Trạng thái</th><th></th></tr></thead><tbody>
  ${es.map(e=>{const ms=eqMotors(e),ps=eqParts(e);const worst=ps.slice().sort((a,b)=>partPct(b)-partPct(a))[0];
    const stock=[...new Set(ps.map(p=>p.it))].map(it=>{const av=availOf(it,'VTNM');const need=ps.filter(p=>p.it===it).reduce((a,p)=>a+p.q,0);return `<span class="tag" style="${av<need?'border-color:#dc2626;color:#dc2626':''}" title="${esc(IT(it).name)}">${esc(it.replace(/^PT-/,''))}: ${fmt(av)}</span>`}).join('');
    return `<tr class="${e.status==='fault'?'rowbad':''}"><td class="mono fw8">${esc(e.sym)}</td><td><b>${esc(e.name)}</b>${e.grp>1?` <span class="tag">${e.grp} mương</span>`:''}<br><small class="muted">${esc(e.spec||'')}</small></td>
     ${compact?'':`<td>${esc(LN(e.dc).short)}</td>`}
     <td>${e.fixed?'<span class="tag">Cố định</span>':ms.length?'<span class="tag eudr">Có động cơ</span>':'<span class="tag">Thiết bị</span>'}<br><small class="muted mono">${esc(e.vrg)}</small></td>
     <td>${ms.length?ms.map(m=>`<span class="nowrap">${fmt(m.hp,1)} HP${m.st!=='ok'?` <span class="st ${MOTOR_ST[m.st][1]}">${MOTOR_ST[m.st][0]}</span>`:''}</span>`).join('<br>'):'<span class="muted">—</span>'}</td>
     <td class="tr">${e.hours!=null?fmt(e.hours):'—'}</td>
     <td>${worst?`<div class="pbar ${partLevel(worst)[1]}"><i style="width:${Math.min(100,partPct(worst))}%"></i></div><small>${esc(IT(worst.it).name.split('(')[0])} · ${fmt(partPct(worst),0)}%</small>${ps.length>1?`<small class="muted"> · +${ps.length-1} loại</small>`:''}`:'<span class="muted">—</span>'}</td>
     <td>${stock||'<span class="muted">—</span>'}</td>
     <td>${st(EQ_ST,e.status)}${e.note?`<br><small class="muted">${esc(e.note)}</small>`:''}</td>
     <td><button class="btn sm" onclick="${call('eqModal',e.id)}"><i class="fa-solid fa-circle-info"></i>Chi tiết</button></td></tr>`}).join('')}</tbody></table></div>`;
}

/* ---------- chi tiết thiết bị ---------- */
function eqModal(id){
  const e=EQ(id);if(!e)return toast('Không tìm thấy thiết bị '+esc(id),'err');
  const ms=eqMotors(e),ps=eqParts(e),hs=(S.eqHist||[]).filter(h=>h.eq===id);const L=LN(e.dc);
  const issues=S.issues.filter(i=>i.eqReq&&i.eqReq.eq===id);
  openModal(`<i class="fa-solid fa-gears"></i>${esc(e.sym)} – ${esc(e.name)}`,`
   <div class="grid g4 mb12">
    <div class="kpi blue"><i class="fa-solid ${L.ico}"></i><div><small>Dây chuyền · công đoạn</small><strong style="font-size:15px">${esc(L.short)}</strong><span>${esc(e.st)} · ${esc(stageName(e.dc,e.st))}</span></div></div>
    <div class="kpi ${e.status==='fault'?'red':e.status==='run'?'grn':'yel'}"><i class="fa-solid fa-circle-play"></i><div><small>Trạng thái</small><strong style="font-size:16px">${EQ_ST[e.status][0]}</strong><span>${e.hours!=null?fmt(e.hours)+' giờ chạy lũy kế':'Thiết bị cố định'}</span></div></div>
    <div class="kpi pur"><i class="fa-solid fa-bolt"></i><div><small>Động cơ</small><strong>${ms.length}</strong><span>${fmt(eqHp(e),1)} HP · ${fmt(hpKw(eqHp(e)),1)} kW</span></div></div>
    <div class="card tc" style="padding:8px">${typeof QR==='function'?QR(Codes.payload('EQ',e.id,[]),70):''}<div class="mono fw8" style="font-size:12px">${esc(e.id)}</div></div></div>
   ${e.note?`<div class="alert ${e.status==='fault'?'err':'warn'}"><b>Ghi chú vận hành:</b> ${esc(e.note)}</div>`:''}
   <div class="grid g2 mb12"><div class="card"><h3><i class="fa-solid fa-id-card"></i>Hồ sơ thiết bị</h3>
     <div class="kv">${[['Mã tài sản',e.asset],['Mã danh mục VRG',e.vrg+' – '+(VRG_GROUPS[e.kind]||'')],['Phân loại',e.fixed?'Thiết bị cố định (kết cấu, hồ, bồn, lò) – theo dõi theo vị trí, không xuất kho':ms.length?'Thiết bị có động cơ – theo dõi giờ chạy, động cơ, phụ tùng đang lắp':'Thiết bị / dụng cụ – theo dõi theo serial'],['Số máy / serial',e.serial||'—'],['Thông số',e.spec||'—'],['Đưa vào sử dụng',dmy(e.since)],['Kiểm định / hiệu chuẩn',e.insp?`${e.insp[0]}${e.insp[1]?` · lần cuối ${dmy(e.inspLast)} · hạn ${dmy(inspNext(e))}`:''}`:'Không thuộc danh mục bắt buộc']].map(r=>`<div><small>${r[0]}</small><b>${esc(r[1])}</b></div>`).join('')}</div></div>
    <div class="card"><h3><i class="fa-solid fa-bolt"></i>Động cơ gắn trên thiết bị<span class="sp"></span><span class="cntb">${ms.length}</span></h3>${ms.length?`<div class="twrap"><table class="t" style="min-width:0"><thead><tr><th>Mã động cơ</th><th class="tr">Công suất</th><th>Vai trò · truyền động</th><th class="tr">Cách điện</th><th>Tình trạng</th></tr></thead><tbody>${ms.map(m=>`<tr><td class="mono"><b>${esc(m.id)}</b><br><small class="muted">${esc(m.serial)}</small></td><td class="tr nowrap"><b>${fmt(m.hp,1)} HP</b><br><small class="muted">${fmt(m.kw,1)} kW</small></td><td>${esc(m.role)}<br><small class="muted">${esc(m.drive||'—')}</small></td><td class="tr"><span class="${m.ins<30?'red fw8':''}">${fmt(m.ins)} MΩ</span><br><small class="muted">đo ${dmy(m.megger)}</small></td><td>${st(MOTOR_ST,m.st)}${m.st==='swap'?`<br><small class="muted">lắp ${dmy(m.since)} từ kho</small>`:''}</td></tr>`).join('')}</tbody></table></div>
     <div class="muted mt12" style="font-size:12px">Động cơ dự phòng nằm trong kho là <b>phụ tùng</b> (mã PT.CH.07.003). Khi xuất lắp vào máy, hệ thống chuyển thành <b>động cơ của thiết bị</b>; động cơ cũ tháo ra gửi sửa / quấn lại rồi nhập lại kho.</div>`:empty('Thiết bị không có động cơ')}</div></div>
   <div class="card mb12"><h3><i class="fa-solid fa-screwdriver-wrench"></i>Phụ tùng đang lắp – định mức thay thế<span class="sp"></span><span class="muted" style="font-size:12px;font-weight:500">Tốc độ chạy bình quân ${L.rate} giờ/ngày</span></h3>
    ${ps.length?`<div class="twrap"><table class="t"><thead><tr><th>Phụ tùng</th><th class="tr">SL lắp</th><th>Vật liệu</th><th class="tr">Định mức</th><th class="tr">Đã chạy</th><th>Mức sử dụng</th><th>Ngày lắp</th><th>Hạn thay dự kiến</th><th class="tr">Tồn kho</th><th></th></tr></thead><tbody>
    ${ps.map(p=>{const lv=partLevel(p);const av=availOf(p.it,'VTNM');const pend=issues.find(i=>i.eqReq.it===p.it&&i.status!=='done'&&i.status!=='reject');
      return `<tr><td><b>${esc(IT(p.it).name)}</b><br><small class="muted mono">${esc(p.it)} · ${esc(IT(p.it).vrg||'')}</small></td><td class="tr">${fmt(p.q)} ${esc(IT(p.it).uom)}</td><td>${esc(p.mat||'—')}</td><td class="tr">${fmt(p.life)} h</td><td class="tr">${fmt(p.hours)} h</td>
       <td style="min-width:120px"><div class="pbar ${lv[1]}"><i style="width:${Math.min(100,partPct(p))}%"></i></div><small>${fmt(partPct(p),0)}% · <span class="st ${lv[1]}">${lv[0]}</span></small></td>
       <td>${dmy(p.inst)}</td><td class="${partPct(p)>=100?'red fw8':''}">${partPct(p)>=100?'Quá hạn':dmy(partDue(p))}</td>
       <td class="tr ${av<p.q?'red fw8':'green fw8'}">${fmt(av)} ${esc(IT(p.it).uom)}</td>
       <td class="nowrap">${pend?`<span class="st blue">${esc(pend.id)} · ${IS_ST[pend.status][0]}</span>`:partPct(p)>=75?bp('eq.req','Đề nghị thay',call('eqReq',p.id),'sm org','fa-file-circle-plus'):''}</td></tr>`}).join('')}</tbody></table></div>`:empty('Không có phụ tùng thay thế theo giờ chạy')}</div>
   ${eqMaintCard(e)}
   <div class="grid g2"><div class="card"><h3><i class="fa-solid fa-clock-rotate-left"></i>Lịch sử thay thế<span class="sp"></span><span class="cntb">${hs.length}</span></h3>${hs.length?`<div class="twrap" style="max-height:230px"><table class="t" style="min-width:0"><thead><tr><th>Ngày</th><th>Phụ tùng</th><th class="tr">Tuổi thọ thực tế</th><th>Chứng từ</th></tr></thead><tbody>${hs.map(h=>`<tr><td>${dmy(h.date)}</td><td>${esc(IT(h.it).name)}${h.mat?`<br><small class="muted">${esc(h.mat)}</small>`:''}</td><td class="tr"><b class="${h.act<h.life*0.9?'red':h.act>h.life?'green':''}">${fmt(h.act)} h</b><br><small class="muted">ĐM ${fmt(h.life)} h · ${fmt(h.act/h.life*100,0)}%</small></td><td>${h.doc?docLink(h.doc):'<span class="muted">Sổ bảo trì</span>'}${h.note?`<br><small class="muted">${esc(h.note)}</small>`:''}</td></tr>`).join('')}</tbody></table></div>`:empty()}</div>
    <div class="card"><h3><i class="fa-solid fa-file-export"></i>Phiếu xuất kho cho thiết bị<span class="sp"></span><span class="cntb">${issues.length}</span></h3>${issues.length?`<div class="tasks">${issues.map(i=>`<div class="task ${i.status==='done'?'':'warn'}"><span class="dot"></span><div class="bd"><b>${docLink(i.id)} · ${esc(i.lines.map(l=>l.item+' × '+fmt(l.qty)).join(', '))}</b><small>${dmy(i.date)} · ${esc(i.purpose)}</small></div>${st(IS_ST,i.status)}</div>`).join('')}</div>`:empty('Chưa có phiếu xuất cho thiết bị này')}</div></div>
   <div class="factions"><span class="muted"><i class="fa-solid fa-qrcode"></i> Tem QR dán trên thân máy – quét để mở nhanh thiết bị</span><div class="r">${typeof eqmOpen==='function'?`<button class="btn out" onclick="eqmOpen('${e.dc}','${e.id}')"><i class="fa-solid fa-map-location-dot"></i>Xem trên sơ đồ</button>`:''}${bp('eq.edit',e.status==='run'?'Báo hỏng / dừng máy':'Xác nhận chạy lại',call('eqToggle',e.id),e.status==='run'?'dng':'grn',e.status==='run'?'fa-triangle-exclamation':'fa-circle-play')}<button class="btn" onclick="closeModal()">Đóng</button></div></div>`,{w:'min(1180px,100%)'});
}
function eqToggle(id){
  if(!can('eq.edit'))return deny('eq.edit');const e=EQ(id);
  if(e.status==='run'){const why=prompt('Mô tả sự cố / lý do dừng máy:','Rung bất thường – chờ kiểm tra');if(why===null)return;e.status='fault';e.note=why;audit('Báo hỏng thiết bị',`${id} – ${why}`);toast(`Đã ghi nhận <b>${esc(e.sym)}</b> dừng máy – Tổ cơ điện nhận thông báo`,'warn')}
  else{e.status='run';e.note='';audit('Thiết bị chạy lại',id);toast(`<b>${esc(e.sym)}</b> đã chạy lại`)}
  save();eqModal(id);render();
}
/* đề nghị xuất kho thay phụ tùng → phiếu xuất loại BT chờ Trưởng kho duyệt */
function eqReq(pid){
  if(!can('eq.req'))return deny('eq.req');
  const p=(S.parts||[]).find(x=>x.id===pid);const e=EQ(p.eq);const it=IT(p.it);const av=availOf(p.it,'VTNM');
  const open=S.issues.find(i=>i.type==='BT'&&i.eqReq&&i.eqReq.eq===p.eq&&i.eqReq.it===p.it&&!['done','cancel','reject'].includes(i.status));
  if(open){toast(`Đã có phiếu <b>${open.id}</b> đang xử lý cho ${esc(e.sym)} – ${esc(it.code)}, không tạo trùng.`,'warn');closeModal();return isView(open.id)}
  if(av<p.q){toast(`Kho chỉ còn <b>${fmt(av)} ${esc(it.uom)}</b> ${esc(it.code)} – cần ${fmt(p.q)}. Đã tạo đề xuất mua bổ sung.`,'err');audit('Đề xuất mua',`${it.code} – ${p.q-av} ${it.uom} (thay cho ${e.id})`);return}
  const id=nextId('PX');
  S.issues.unshift({id,wh:'VTNM',type:'BT',dept:'Tổ cơ điện – bảo trì',purpose:`Thay ${it.name} – ${e.sym} ${e.name} (${LN(e.dc).short}) · đã chạy ${fmt(partPct(p),0)}% định mức`,date:today(),status:'wait',by:ROLEO(ROLE).name,lines:[{item:p.it,qty:p.q}],eqReq:{eq:e.id,it:p.it,pid:p.id},isNew:1});
  audit('Đề nghị thay phụ tùng',`${id} – ${p.it} cho ${e.id}`);save();
  toast(`Đã tạo <b>${id}</b> – xuất ${fmt(p.q)} ${esc(it.uom)} ${esc(it.code)} cho ${esc(e.sym)}. Ra cổng xong hệ thống tự cập nhật ngày lắp & reset giờ chạy.`);
  eqModal(e.id);render();
}
/* sau khi phiếu BT ra cổng: cập nhật phụ tùng đang lắp + lịch sử; phiếu cấp tài sản có serial → ghi tăng tài sản */
function eqAfterGate(i){
  if(i.type==='BT'&&i.eqReq){
    const ps=(S.parts||[]).filter(p=>p.eq===i.eqReq.eq&&p.it===i.eqReq.it);
    ps.forEach(p=>{S.eqHist.unshift({date:today(),eq:p.eq,it:p.it,q:p.q,mat:p.mat,life:p.life,act:p.hours,by:'Tổ cơ điện',doc:i.id,note:'Thay theo đề nghị – phụ tùng cũ thu hồi chờ đánh giá sửa / thanh lý'});p.hours=0;p.inst=today()});
    const e=EQ(i.eqReq.eq);if(e&&e.status!=='run'&&!eqParts(e).some(p=>partPct(p)>=100)){e.status='run';e.note=''}
    audit('Cập nhật thiết bị',`${i.eqReq.eq} – lắp ${i.eqReq.it} theo ${i.id}`);
    toast(`Thiết bị <b>${esc(i.eqReq.eq)}</b>: đã cập nhật ngày lắp ${dmy(today())}, giờ chạy phụ tùng về 0`,'');
  }
  if(i.type==='CAP')i.lines.forEach(l=>{const it=IT(l.item);if(!it.serial)return;(l.picks||[]).forEach(pk=>{
    const n=(S.assets||[]).length+1;S.assets.push({id:'TS-'+String(200+n).padStart(4,'0'),name:it.name,cat:it.grp==='PT'?'Máy móc thiết bị':'Thiết bị nông nghiệp',cls:(it.price>=S.cfg.tscdMin?'TSCĐ':'CCDC'),unit:i.wh==='NTSR'?'NT-D1':'NM-CD',holder:i.dept,since:today(),cost:it.price,lifeY:8,st:'use',serial:pk.lot||'',from:i.id,q:pk.qty});
    toast(`Đã ghi tăng tài sản <b>${esc(it.name)}</b> cho ${esc(i.dept)} (từ phiếu ${i.id})`)})});
}
(function(){const _g=isGateDone;isGateDone=function(id){const i=S.issues.find(x=>x.id===id);_g(id);if(i&&i.status==='done'){eqAfterGate(i);save();render()}}})();

/* ---------- 2. Danh sách thiết bị – động cơ ---------- */
function eqList(){
  const es=(S.eq||[]).filter(e=>(!EQ_DC_F||e.dc===EQ_DC_F)&&(!EQ_ST_F||e.status===EQ_ST_F)&&(!EQ_F||(EQ_F==='fixed'?e.fixed:EQ_F==='motor'?eqMotors(e).length:EQ_F==='insp'?e.insp:1))&&(!EQ_Q||(e.id+' '+e.name+' '+e.vrg+' '+(e.serial||'')).toLowerCase().includes(EQ_Q.toLowerCase())));
  const ms=(S.motors||[]).filter(m=>es.some(e=>e.id===m.eq));const hp=ms.reduce((a,m)=>a+m.hp,0);
  return `<div class="grid g4 mb12"><div class="kpi blue"><i class="fa-solid fa-gears"></i><div><small>Thiết bị</small><strong>${es.length}</strong><span>${es.filter(e=>e.fixed).length} cố định · ${es.filter(e=>eqMotors(e).length).length} có động cơ</span></div></div>
   <div class="kpi pur"><i class="fa-solid fa-bolt"></i><div><small>Động cơ</small><strong>${ms.length}</strong><span>${fmt(hp,1)} HP · ${fmt(hpKw(hp),0)} kW lắp đặt</span></div></div>
   <div class="kpi ${es.some(e=>e.status==='fault')?'red':'grn'}"><i class="fa-solid fa-triangle-exclamation"></i><div><small>Hỏng / bảo trì</small><strong>${es.filter(e=>e.status==='fault').length} / ${es.filter(e=>e.status==='maint').length}</strong><span>đang dừng ${es.filter(e=>e.status==='idle').length}</span></div></div>
   <div class="kpi yel"><i class="fa-solid fa-temperature-high"></i><div><small>Động cơ cần theo dõi</small><strong>${ms.filter(m=>m.st==='warn'||m.ins<30).length}</strong><span>rung / nóng / cách điện &lt; 30 MΩ</span></div></div></div>
  <div class="fbar"><input class="inp" placeholder="Tìm ký hiệu, tên, mã VRG, serial…" value="${esc(EQ_Q)}" onchange="EQ_Q=this.value;render()">
   <select class="sel" onchange="EQ_DC_F=this.value;render()"><option value="">— Tất cả dây chuyền —</option>${LINES.map(l=>`<option value="${l.id}" ${l.id===EQ_DC_F?'selected':''}>${esc(l.short)}</option>`).join('')}</select>
   <select class="sel" onchange="EQ_F=this.value;render()">${[['','— Tất cả loại —'],['motor','Có động cơ'],['fixed','Thiết bị cố định'],['insp','Thuộc diện kiểm định']].map(o=>`<option value="${o[0]}" ${o[0]===EQ_F?'selected':''}>${o[1]}</option>`).join('')}</select>
   <select class="sel" onchange="EQ_ST_F=this.value;render()"><option value="">— Mọi trạng thái —</option>${Object.entries(EQ_ST).map(([k,v])=>`<option value="${k}" ${k===EQ_ST_F?'selected':''}>${v[0]}</option>`).join('')}</select>
   <span class="sp"></span><button class="btn" onclick="exportEq()"><i class="fa-solid fa-file-csv"></i>Xuất CSV</button></div>
  ${eqTable(es,0)}`;
}
function exportEq(){const rows=[['Ma thiet bi','Day chuyen','Cong doan','Ky hieu','Ten','Ma VRG','Serial','Dong co (HP)','Gio chay','Trang thai']];(S.eq||[]).forEach(e=>rows.push([e.id,e.dc,e.st,e.sym,e.name,e.vrg,e.serial||'',eqMotors(e).map(m=>m.hp).join('+'),e.hours??'',EQ_ST[e.status][0]]));downloadText('thiet_bi.csv',toCSV(rows))}

/* ---------- 3. Phụ tùng thay thế ---------- */
function eqPartsTab(){
  const ps=(S.parts||[]).slice().sort((a,b)=>partPct(b)-partPct(a));
  const due90=ps.filter(p=>partPct(p)>=100||daysTo(partDue(p))<=90);
  const need={};due90.forEach(p=>{need[p.it]=(need[p.it]||0)+p.q});
  const plan=Object.keys(need).map(it=>{const av=availOf(it,'VTNM');const i=IT(it);return {it,i,need:need[it],av,short:Math.max(0,need[it]-av),buy:Math.max(0,need[it]-av)+(i.min||0)}}).sort((a,b)=>b.short-a.short);
  return `<div class="lifecycle mb12">${[['fa-boxes-stacked','Phụ tùng trong kho','Mã PT · số lượng / lô · ô kệ · min–ROP'],['fa-file-export','Xuất lắp cho thiết bị','Phiếu xuất BT ghi rõ máy nhận'],['fa-gears','Bộ phận đang lắp','Ngày lắp · giờ chạy · % định mức · hạn thay'],['fa-rotate','Tháo ra','Mài lại / sửa → nhập lại kho; hỏng → thanh lý']].map((s,i)=>(i?'<i class="fa-solid fa-arrow-right"></i>':'')+`<div><i class="fa-solid ${s[0]}"></i><b>${s[1]}</b><small>${s[2]}</small></div>`).join('')}</div>
  <div class="grid g64"><div class="card"><h3><i class="fa-solid fa-calendar-days"></i>Kế hoạch thay theo giờ chạy<span class="sp"></span><span class="cntb">${ps.filter(p=>partPct(p)>=75).length} cần theo dõi</span></h3>
   <div class="twrap" style="max-height:560px"><table class="t"><thead><tr><th>Thiết bị</th><th>Phụ tùng</th><th class="tr">Đã chạy / ĐM</th><th>Mức sử dụng</th><th>Hạn thay</th><th class="tr">Tồn</th><th></th></tr></thead><tbody>
   ${ps.filter(p=>partPct(p)>=60).map(p=>{const e=EQ(p.eq);const lv=partLevel(p);const av=availOf(p.it,'VTNM');const pend=S.issues.find(i=>i.eqReq&&i.eqReq.eq===p.eq&&i.eqReq.it===p.it&&!['done','reject'].includes(i.status));
    return `<tr><td><a class="doclink" onclick="${call('eqModal',e.id)}"><b>${esc(e.sym)}</b></a> <small class="muted">${esc(LN(e.dc).short)}</small><br><small>${esc(e.name)}</small></td><td>${esc(IT(p.it).name)}${p.mat?`<br><small class="muted">${esc(p.mat)}</small>`:''}</td><td class="tr nowrap">${fmt(p.hours)} / ${fmt(p.life)} h</td>
     <td style="min-width:110px"><div class="pbar ${lv[1]}"><i style="width:${Math.min(100,partPct(p))}%"></i></div><small>${fmt(partPct(p),0)}% · ${lv[0]}</small></td><td class="${partPct(p)>=100?'red fw8':''}">${partPct(p)>=100?'Quá hạn':dmy(partDue(p))}</td>
     <td class="tr ${av<p.q?'red fw8':''}">${fmt(av)}</td><td class="nowrap">${pend?`<span class="st blue">${esc(pend.id)}</span>`:bp('eq.req','Đề nghị thay',call('eqReq',p.id),'sm org','fa-file-circle-plus')}</td></tr>`}).join('')}</tbody></table></div></div>
   <div><div class="card mb12"><h3><i class="fa-solid fa-cart-shopping red"></i>Nhu cầu 90 ngày so với tồn kho</h3>
    <div class="twrap"><table class="t" style="min-width:0"><thead><tr><th>Phụ tùng</th><th class="tr">Cần</th><th class="tr">Tồn</th><th class="tr">Thiếu</th><th></th></tr></thead><tbody>${plan.map(r=>`<tr><td><b>${esc(r.it)}</b><br><small class="muted">${esc(r.i.name)}</small></td><td class="tr">${fmt(r.need)}</td><td class="tr">${fmt(r.av)}</td><td class="tr ${r.short?'red fw8':'green'}">${r.short?fmt(r.short):'Đủ'}</td><td>${r.short?bp('rc.create','Đề xuất mua',call('makePR',r.it,r.buy),'sm out'):''}</td></tr>`).join('')}</tbody></table></div>
    <div class="muted mt12" style="font-size:12px">Cần = tổng số lượng phụ tùng đến hạn thay trong 90 ngày theo tốc độ chạy từng dây chuyền. Đề xuất mua = thiếu + tồn tối thiểu.</div></div>
    <div class="card"><h3><i class="fa-solid fa-sitemap"></i>Phân định trong kho</h3><div class="tasks">${[['Thiết bị cố định (TSCĐ)','Thân máy, lò sấy, hồ, mương, bồn – theo dõi theo mã tài sản & vị trí, khấu hao, không xuất kho.'],['Động cơ','Có serial, công suất, hộp số; theo dõi giờ chạy, đo cách điện. Động cơ dự phòng trong kho là phụ tùng PT.CH.07.003.'],['Phụ tùng thay thế (PT)','Trong kho theo số lượng; xuất lắp thì thành bộ phận của máy, có hạn thay theo giờ chạy & vật liệu.'],['Vật tư tiêu hao (VT, HC, BB)','Dầu mỡ, hóa chất, bao bì – xuất theo định mức trên tấn sản phẩm.']].map((r,i)=>`<div class="task ${i===2?'warn':''}"><span class="dot"></span><div class="bd"><b>${r[0]}</b><small>${r[1]}</small></div></div>`).join('')}</div></div></div></div>`;
}

/* ---------- 4. Định mức ---------- */
/* số liệu tiêu hao mẫu: nằm trong định mức, trừ vài tháng cố ý vượt để minh họa cảnh báo */
const CONS_FORCE = {'CN|Gas LPG (lò sấy)|3':1.08,'CT|Điện|4':1.04,'CN|Pallet|4':1.06,'LT|Amoniac gaz (HA)|1':1.05};
function consSeries(dc,n){
  const h=_hs(dc+n.k);
  return PROD[dc].map((p,m)=>{const u=((h+m*37)%80)/100+0.1;let per;
    if(n.lo===n.hi)per=n.hi*(1+(u-0.5)*0.04);
    else if(n.lo)per=n.lo+(n.hi-n.lo)*u;
    else per=n.hi*(0.78+u*0.18);
    const f=CONS_FORCE[`${dc}|${n.k}|${m}`];if(f)per=n.hi*f;
    return {m:PROD_MONTHS[m],prod:p,per:+per.toFixed(n.hi>=10?1:3),tot:per*p}});
}
function normCls(n,v){const tol=n.lo===n.hi?0.03:0.0001;if(n.hi&&v>n.hi*(1+tol))return ['Vượt ĐM','red'];if(n.lo&&v<n.lo*(1-tol))return ['Dưới ĐM','blue'];return ['Trong ĐM','']}
function eqNorms(){
  const dc=['CN','CT','LT'].includes(EQ_LINE)?EQ_LINE:'CN';const L=LN(dc);const ns=FNORMS[dc];
  /* tuổi thọ phụ tùng theo vật liệu: định mức vs thực tế */
  const grp={};(S.eqHist||[]).filter(h=>h.life<30000).forEach(h=>{const k=h.it+'|'+(h.mat||'—');(grp[k]=grp[k]||{it:h.it,mat:h.mat,life:h.life,a:[]}).a.push(h.act)});
  const life=Object.values(grp).map(g=>({...g,avg:g.a.reduce((x,y)=>x+y,0)/g.a.length,n:g.a.length})).sort((a,b)=>a.it.localeCompare(b.it)||b.life-a.life);
  return `<div class="sbar"><h3><i class="fa-solid fa-scale-balanced"></i>Định mức kinh tế – kỹ thuật chế biến</h3><label class="fw7">Dây chuyền:</label>${['CN','CT','LT'].map(x=>`<button class="btn ${x===dc?'pri':''}" onclick="EQ_LINE='${x}';render()">${esc(LN(x).short)}</button>`).join('')}<span class="spacer"></span><span class="muted" style="font-size:12px">QĐ 31/QĐ-HĐQTCSVN ngày 02/03/2021 – ${esc(L.norm)}</span></div>
  <div class="card mb12"><h3><i class="fa-solid fa-chart-line"></i>Tiêu hao thực tế trên tấn sản phẩm – 6 tháng<span class="sp"></span><span class="muted" style="font-size:12px;font-weight:500">Sản lượng: ${PROD[dc].map((p,i)=>PROD_MONTHS[i].slice(0,2)+': '+fmt(p)+' t').join(' · ')}</span></h3>
   <div class="twrap"><table class="t"><thead><tr><th>Hạng mục</th><th>Đơn vị</th><th class="tr">Định mức</th>${PROD_MONTHS.map(m=>`<th class="tr">${m.slice(0,5)}</th>`).join('')}<th>Nguồn số liệu</th><th class="tr">Tồn kho đủ</th></tr></thead><tbody>
   ${ns.map(n=>{const ser=consSeries(dc,n);const it=n.it?IT(n.it):null;
     let cover='—';if(it){const av=availOf(n.it,'VTNM');const kgPer=(it.kg||1)*(it.conc?it.conc/98:1);const perMonth=ser[4].per*PROD[dc][4]/kgPer;cover=perMonth>0?`<span class="${av/perMonth*30<15?'red fw8':''}">${fmt(av/perMonth*30,0)} ngày</span>`:'—'}
     return `<tr><td><b>${esc(n.k)}</b>${n.note?`<br><small class="muted">${esc(n.note)}</small>`:''}</td><td>${esc(n.u)}</td><td class="tr fw8 nowrap">${n.lo&&n.lo!==n.hi?fmt(n.lo,3)+' – '+fmt(n.hi,3):n.lo?fmt(n.hi,3):'≤ '+fmt(n.hi,3)}</td>
      ${ser.map(s=>{const c=normCls(n,s.per);return `<td class="tr"><span class="st ${c[1]}" title="${c[0]} · tổng ${fmt(s.tot,0)}">${fmt(s.per,n.hi>=10?1:3)}</span></td>`}).join('')}
      <td><small>${n.src==='kho'?`<i class="fa-solid fa-warehouse"></i> Phiếu xuất kho · <span class="mono">${esc(n.it)}</span>`:n.src==='dh'?'<i class="fa-solid fa-gauge"></i> Đồng hồ / công tơ':'<i class="fa-solid fa-user-clock"></i> Chấm công'}</small></td><td class="tr">${cover}</td></tr>`}).join('')}</tbody></table></div>
   <div class="muted mt12" style="font-size:12px"><span class="st">Trong ĐM</span> <span class="st red">Vượt ĐM</span> phải giải trình (VD: tháng 10 mưa nhiều, mẻ nhỏ → gas/tấn tăng) · <span class="st blue">Dưới ĐM</span> kiểm tra lại chất lượng / ghi chép. Hóa chất quy đổi nồng độ theo ghi chú của QĐ 31 (axit 85% → quy về 98%). Số liệu tiêu hao trên là mẫu minh họa.</div></div>
  <div class="card"><h3><i class="fa-solid fa-hourglass-half"></i>Định mức tuổi thọ phụ tùng theo vật liệu – so với thực tế<span class="sp"></span><span class="muted" style="font-size:12px;font-weight:500">Tính từ lịch sử thay thế</span></h3>
   <div class="twrap"><table class="t"><thead><tr><th>Phụ tùng</th><th>Vật liệu</th><th class="tr">Định mức</th><th class="tr">Thực tế bình quân</th><th class="tr">Số lần thay</th><th>Đánh giá</th></tr></thead><tbody>
   ${life.map(g=>{const r=g.avg/g.life;return `<tr><td><b>${esc(IT(g.it).name)}</b><br><small class="muted mono">${esc(g.it)}</small></td><td>${esc(g.mat||'—')}</td><td class="tr">${fmt(g.life)} h</td><td class="tr fw8">${fmt(g.avg,0)} h</td><td class="tr">${g.n}</td>
    <td>${r<0.92?`<span class="st red">Thấp hơn ĐM ${fmt((1-r)*100,0)}%</span> <small class="muted">– kiểm tra vật liệu / nhà cung cấp, cân nhắc giảm ĐM</small>`:r>1.05?`<span class="st blue">Cao hơn ĐM ${fmt((r-1)*100,0)}%</span> <small class="muted">– có thể nâng ĐM</small>`:'<span class="st">Sát định mức</span>'}</td></tr>`}).join('')}</tbody></table></div>
   <div class="muted mt12" style="font-size:12px">Định mức tuổi thọ theo vật liệu là số đề xuất ban đầu; hệ thống tự tính lại theo tuổi thọ thực tế mỗi lần thay để Ban kỹ thuật điều chỉnh.</div></div>`;
}

/* ---------- 5. Tài sản – CCDC ---------- */
function asList(){
  const lineAs=LINES.map(l=>{const es=lineEqs(l.id);return {id:'DC-'+l.id,name:'Thiết bị '+l.name,cat:'Máy móc thiết bị',cls:'TSCĐ',unit:l.id==='CH'?'NM-CD':'NM-SX',holder:'Quản đốc / Tổ cơ điện',since:es[0]?.since,q:es.length,st:es.some(e=>e.status==='fault')?'repair':'use',line:l.id}});
  let as=lineAs.concat(S.assets||[]);
  as=as.filter(a=>(!AS_U||a.unit===AS_U)&&(!AS_C||a.cat===AS_C));
  const cats=[...new Set(lineAs.concat(S.assets||[]).map(a=>a.cat))];
  const byU=UNITS.map(u=>({u,n:lineAs.concat(S.assets||[]).filter(a=>a.unit===u.id).length,v:(S.assets||[]).filter(a=>a.unit===u.id).reduce((x,a)=>x+(a.cost||0)*(a.q||1),0)}));
  return `<div class="cats mb12">${byU.map(x=>`<div class="cat ${AS_U===x.u.id?'on':''}" onclick="AS_U=AS_U==='${x.u.id}'?'':'${x.u.id}';render()"><i class="fa-solid ${x.u.kind==='nm'?'fa-industry':x.u.kind==='nt'?'fa-seedling':'fa-building'}" style="color:#0b7046;background:#0b704618"></i><div><b>${esc(x.u.name)}</b><small>${x.n} tài sản / nhóm${x.v?` · ${money(x.v)}`:''}</small></div></div>`).join('')}</div>
  <div class="fbar"><select class="sel" onchange="AS_C=this.value;render()"><option value="">— Tất cả loại tài sản —</option>${cats.map(c=>`<option ${c===AS_C?'selected':''}>${esc(c)}</option>`).join('')}</select><span class="cntb">${as.length} dòng</span>${AS_U?`<button class="btn sm" onclick="AS_U='';render()">Bỏ lọc đơn vị</button>`:''}<span class="sp"></span><span class="muted" style="font-size:12px">TSCĐ: nguyên giá ≥ ${money(S.cfg.tscdMin)} và dùng &gt; 1 năm (ngưỡng cấu hình được) · dưới ngưỡng là CCDC phân bổ</span></div>
  <div class="twrap"><table class="t"><thead><tr><th>Mã</th><th>Tài sản</th><th>Loại</th><th>Đơn vị sử dụng</th><th>Người / bộ phận giữ</th><th class="tr">SL</th><th>Đưa vào dùng</th><th class="tr">Nguyên giá</th><th class="tr">Còn lại</th><th>Kiểm định</th><th>Trạng thái</th><th></th></tr></thead><tbody>
  ${as.map(a=>{const yrs=a.since?(new Date(today())-new Date(a.since))/31557600000:0;const rem=a.cost&&a.lifeY?Math.max(0,a.cost*(1-yrs/a.lifeY)):null;const nx=a.insp&&a.insp[1]?_addDays(a.inspLast,a.insp[1]*30.4):null;
   return `<tr><td class="mono fw8">${esc(a.id)}</td><td><b>${esc(a.name)}</b>${a.serial?`<br><small class="muted">${esc(a.serial)}</small>`:''}${a.from?`<br><small class="muted">Cấp từ kho: ${docLink(a.from)}</small>`:''}${a.note?`<br><small class="muted">${esc(a.note)}</small>`:''}</td>
    <td><span class="tag ${a.cls==='TSCĐ'?'eudr':''}">${a.cls}</span><br><small class="muted">${esc(a.cat)}</small></td><td>${esc((UNITS.find(u=>u.id===a.unit)||{}).name||a.unit)}</td><td>${esc(a.holder||'—')}</td><td class="tr">${fmt(a.q||1)}</td><td>${dmy(a.since)}</td>
    <td class="tr">${a.cost?money(a.cost*(a.q||1)):'—'}</td><td class="tr">${rem!=null?money(rem*(a.q||1)):'—'}</td><td>${nx?`<span class="st ${daysTo(nx)<0?'red':daysTo(nx)<=30?'warn':''}">${dmy(nx)}</span>`:'—'}</td><td>${st(AS_ST,a.st)}</td>
    <td class="nowrap">${a.line?`<button class="btn sm" onclick="EQ_LINE='${a.line}';setTab('equip','line')"><i class="fa-solid fa-industry"></i>Xem dây chuyền</button>`:bp('as.edit',a.st==='use'?'Báo hỏng':'Đưa vào dùng',call('asToggle',a.id),'sm outg')}</td></tr>`}).join('')}</tbody></table></div>
  <div class="alert info mt12"><i class="fa-solid fa-circle-info"></i> Tài sản mua về được <b>nhập kho như hàng hóa (có serial)</b>; khi lập phiếu xuất cấp phát cho đơn vị và ra cổng, hệ thống <b>tự ghi tăng tài sản đang sử dụng</b> tại đơn vị nhận. VD: máy bơm tưới 22 kW đang nằm ở kho Nông trường (ô C-03).</div>`;
}
function asToggle(id){if(!can('as.edit'))return deny('as.edit');const a=S.assets.find(x=>x.id===id);if(!a)return;a.st=a.st==='use'?'repair':'use';audit(a.st==='repair'?'Báo hỏng tài sản':'Tài sản dùng lại',`${a.id} – ${a.name}`);save();toast(`${esc(a.id)}: ${AS_ST[a.st][0]}`);render()}

/* ---------- 6. Cấp phát BHLĐ ---------- */
function ppeTab(){
  const next=S.cfg.ppeNext;const need={};
  PPE_TEAMS.forEach(t=>Object.entries(t.items).forEach(([it,q])=>{const n=Math.ceil(t.n*(q>=12?q/4:q>=2?q/2:q));need[it]=(need[it]||0)+n}));
  return `<div class="grid g64"><div class="card"><h3><i class="fa-solid fa-helmet-safety"></i>Định mức cấp phát theo tổ / đội<span class="sp"></span><span class="muted" style="font-size:12px;font-weight:500">số lượng / người / năm</span></h3>
   <div class="twrap"><table class="t"><thead><tr><th>Tổ / đội</th><th class="tr">Người</th>${['BHLD-QUANAO','BHLD-UNG','GANG-TAY','BHLD-MU','BHLD-NUTTAI','BHLD-MATNA','BHLD-PHIN','BHLD-AOMUA','BHLD-BVTV'].map(c=>`<th class="tr" title="${esc(IT(c).name)}">${esc(IT(c).name.split(' ').slice(0,2).join(' '))}</th>`).join('')}<th></th></tr></thead><tbody>
   ${PPE_TEAMS.map(t=>`<tr><td><b>${esc(t.name)}</b><br><small class="muted">${esc((UNITS.find(u=>u.id===t.unit)||{}).name)}</small></td><td class="tr">${t.n}</td>${['BHLD-QUANAO','BHLD-UNG','GANG-TAY','BHLD-MU','BHLD-NUTTAI','BHLD-MATNA','BHLD-PHIN','BHLD-AOMUA','BHLD-BVTV'].map(c=>`<td class="tr">${t.items[c]||''}</td>`).join('')}<td>${bp('is.create','Lập phiếu cấp',call('ppeIssue',t.id),'sm out')}</td></tr>`).join('')}</tbody></table></div>
   <div class="muted mt12" style="font-size:12px">Định mức mẫu theo tính chất công việc (ướt, ồn, hóa chất NH₃) – chốt theo quy chế BHLĐ của đơn vị khi khảo sát.</div></div>
   <div><div class="card mb12"><h3><i class="fa-solid fa-calendar-check"></i>Đợt cấp phát tới: ${dmy(next)}</h3><div class="twrap"><table class="t" style="min-width:0"><thead><tr><th>Mặt hàng</th><th class="tr">Cần cấp</th><th class="tr">Tồn kho</th><th class="tr">Thiếu</th></tr></thead><tbody>
    ${Object.entries(need).map(([it,n])=>{const av=availOf(it);return `<tr><td>${esc(IT(it).name)}</td><td class="tr">${fmt(n)}</td><td class="tr">${fmt(av)}</td><td class="tr ${av<n?'red fw8':'green'}">${av<n?fmt(n-av):'Đủ'}</td></tr>`}).join('')}</tbody></table></div>
    <div class="muted mt12" style="font-size:12px">Đợt cấp = số người × định mức năm chia theo số đợt (từ 12 cái/năm trở lên: 4 đợt; 2–6 cái/năm: 2 đợt; 1 cái/năm: 1 đợt).</div></div>
    <div class="card"><h3><i class="fa-solid fa-book"></i>Sổ cấp phát gần nhất</h3><div class="tasks">${(S.ppeLog||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).map(l=>`<div class="task"><span class="dot"></span><div class="bd"><b>${esc((PPE_TEAMS.find(t=>t.id===l.team)||{}).name)} · ${esc(IT(l.item).name)} × ${fmt(l.qty)}</b><small>${dmy(l.date)} · ${esc(l.doc)}</small></div></div>`).join('')}</div></div></div></div>`;
}
function ppeIssue(tid){
  if(!can('is.create'))return deny('is.create');const t=PPE_TEAMS.find(x=>x.id===tid);
  const wh=t.unit.startsWith('NT')?'NTSR':'VTNM';
  const lines=Object.entries(t.items).map(([it,q])=>({item:it,qty:Math.ceil(t.n*(q>=12?q/4:q>=2?q/2:q))})).filter(l=>IT(l.item).wh===wh);
  const lack=lines.filter(l=>availOf(l.item,wh)<l.qty);if(lack.length)return toast(`Không đủ tồn: ${lack.map(l=>`<b>${esc(l.item)}</b> cần ${fmt(l.qty)} còn ${fmt(availOf(l.item,wh))}`).join('; ')}`,'err');
  const id=nextId('PX');
  S.issues.unshift({id,wh,type:'CAP',dept:t.name,purpose:`Cấp phát BHLĐ đợt ${dmy(S.cfg.ppeNext)} – ${t.n} người`,date:today(),status:'wait',by:ROLEO(ROLE).name,lines,isNew:1});
  audit('Tạo đề nghị xuất',`${id} – BHLĐ ${t.name}`);save();toast(`Đã lập <b>${id}</b> cấp BHLĐ cho ${esc(t.name)} – chờ Trưởng kho duyệt`);render();
}

/* ---------- 7. Kiểm định – hiệu chuẩn ---------- */
function inspTab(){
  const rows=(S.eq||[]).filter(e=>e.insp).map(e=>({code:e.id,name:e.name,where:LN(e.dc).short,kind:e.insp[0],m:e.insp[1],last:e.inspLast,next:inspNext(e),eq:e.id}))
    .concat((S.assets||[]).filter(a=>a.insp).map(a=>({code:a.id,name:a.name,where:(UNITS.find(u=>u.id===a.unit)||{}).name,kind:a.insp[0],m:a.insp[1],last:a.inspLast,next:_addDays(a.inspLast,a.insp[1]*30.4)})))
    .sort((a,b)=>(a.next||'9999').localeCompare(b.next||'9999'));
  const over=rows.filter(r=>r.next&&daysTo(r.next)<0).length,soon=rows.filter(r=>r.next&&daysTo(r.next)>=0&&daysTo(r.next)<=30).length;
  return `<div class="grid g3 mb12"><div class="kpi ${over?'red':'grn'}"><i class="fa-solid fa-circle-exclamation"></i><div><small>Quá hạn kiểm định</small><strong>${over}</strong><span>phải dừng sử dụng</span></div></div>
   <div class="kpi yel"><i class="fa-solid fa-hourglass-half"></i><div><small>Đến hạn trong 30 ngày</small><strong>${soon}</strong><span>lập kế hoạch mời đơn vị kiểm định</span></div></div>
   <div class="kpi blue"><i class="fa-solid fa-list-check"></i><div><small>Thiết bị, phương tiện theo dõi</small><strong>${rows.length}</strong><span>cân, xe nâng, bình áp lực, thiết bị KCS…</span></div></div></div>
  <div class="twrap"><table class="t"><thead><tr><th>Mã</th><th>Thiết bị / phương tiện</th><th>Nơi sử dụng</th><th>Yêu cầu</th><th class="tr">Chu kỳ</th><th>Lần cuối</th><th>Hạn tiếp theo</th><th>Tình trạng</th></tr></thead><tbody>
  ${rows.map(r=>{const d=r.next?daysTo(r.next):null;return `<tr><td class="mono fw8">${r.eq?`<a class="doclink" onclick="${call('eqModal',r.eq)}">${esc(r.code)}</a>`:esc(r.code)}</td><td>${esc(r.name)}</td><td>${esc(r.where||'')}</td><td>${esc(r.kind)}</td><td class="tr">${r.m?r.m+' tháng':'Mỗi ca'}</td><td>${r.last?dmy(r.last):'—'}</td><td>${r.next?dmy(r.next):'—'}</td>
   <td>${d==null?'<span class="st">Kiểm tra hằng ca</span>':`<span class="st ${d<0?'red':d<=30?'warn':''}">${d<0?'Quá hạn '+(-d)+' ngày':'Còn '+d+' ngày'}</span>`}</td></tr>`}).join('')}</tbody></table></div>
  <div class="muted mt12" style="font-size:12px">Căn cứ: Thông tư 36/2019/TT-BLĐTBXH (máy, thiết bị có yêu cầu nghiêm ngặt về ATVSLĐ), Thông tư 23/2013/TT-BKHCN và văn bản sửa đổi (phương tiện đo nhóm 2) – theo cột “Kiểm định / hiệu chuẩn” của danh mục VRG; áp dụng quy định tương ứng tại Lào khi triển khai.</div>`;
}

/* ---------- Danh mục chuẩn VRG (tab trong Danh mục) ---------- */
function mdVrg(){
  if(typeof VRG_CAT==='undefined')return empty('Chưa nạp danh mục VRG');
  const used=c=>(S.eq||[]).filter(e=>e.vrg===c).length+(S.items||[]).filter(i=>i.vrg===c).length;
  const rows=VRG_CAT.filter(r=>(!VRG_G||r[0].startsWith(VRG_G+'.'))&&(!VRG_L||r[0].split('.')[1]===VRG_L)&&(!VRG_Q||(r[0]+' '+r[1]+' '+r[3]).toLowerCase().includes(VRG_Q.toLowerCase())));
  return `<div class="alert info"><i class="fa-solid fa-sitemap"></i> Cấu trúc mã <b class="mono">[Nhóm].[Dây chuyền].[Công đoạn].[STT]</b> – VD <b class="mono">MB.CN.03.004</b> = Máy & thiết bị chính · Cốm tinh · Gia công cơ · máy thứ 4. Khi nhập kho thêm cấp mã chi tiết theo model / quy cách (VD <span class="mono">MB.CN.03.004-01</span>). ${VRG_CAT.length} dòng khung danh mục VRG – mức tin cậy A: văn bản VRG/TCVN, B: tài liệu hướng dẫn, C: thực tiễn ngành cần xác nhận.</div>
  <div class="fbar"><input class="inp" placeholder="Tìm mã, tên, thông số…" value="${esc(VRG_Q)}" onchange="VRG_Q=this.value;render()">
   <select class="sel" onchange="VRG_G=this.value;render()"><option value="">— Tất cả nhóm —</option>${Object.entries(VRG_GROUPS).map(([k,v])=>`<option value="${k}" ${k===VRG_G?'selected':''}>${k} · ${esc(v)}</option>`).join('')}</select>
   <select class="sel" onchange="VRG_L=this.value;render()"><option value="">— Tất cả dây chuyền / khu vực —</option>${Object.entries(VRG_LINES).map(([k,v])=>`<option value="${k}" ${k===VRG_L?'selected':''}>${k} · ${esc(v)}</option>`).join('')}</select>
   <span class="cntb">${rows.length} dòng</span></div>
  <div class="twrap" style="max-height:620px"><table class="t"><thead><tr><th>Mã danh mục</th><th>Tên vật tư, máy, thiết bị</th><th>Công đoạn</th><th>Thông số tham chiếu</th><th>ĐVT</th><th>Loại quản lý kho</th><th>Theo dõi</th><th>Kiểm định / hiệu chuẩn</th><th>Tin cậy</th><th class="tr">Đang dùng</th></tr></thead><tbody>
  ${rows.map(r=>{const u=used(r[0]);return `<tr><td class="mono fw8 nowrap">${esc(r[0])}</td><td><b>${esc(r[1])}</b><br><small class="muted">${esc(r[2])}</small></td><td><small>${esc(r[10])}</small></td><td><small>${esc(r[3])}</small></td><td>${esc(r[4])}</td><td>${esc(r[6])}</td><td><small>${esc(r[7])}</small></td><td><small>${esc(r[8])}</small></td><td><span class="st ${r[9]==='A'?'':r[9]==='B'?'blue':'warn'}">${esc(r[9])}</span></td><td class="tr">${u?`<span class="st">${u}</span>`:''}</td></tr>`}).join('')}</tbody></table></div>`;
}

/* ---------- quét mã thiết bị ---------- */
(function(){
  const _do=scanDo;scanDo=function(v){const p=scanParse(v);const e=eqFind(p.id);if(e){SCAN_LOG=[p.raw].concat(SCAN_LOG.filter(x=>x!==p.raw)).slice(0,8);audit('Quét mã',`EQ · ${e.id}`);toast(`Đã quét thiết bị <b>${esc(e.sym)}</b>`);return eqModal(e.id)}return _do(v)};
  const _op=scanOpen;scanOpen=function(){_op();const box=document.querySelector('.scan-samples');if(box&&typeof Codes!=='undefined')box.insertAdjacentHTML('beforeend',`<button class="smp" onclick="${call('scanDo',Codes.payload('EQ','LT-MLT6',[]))}"><i class="fa-solid fa-gears"></i>Tem thiết bị LT-MLT6</button>`)};
})();

/* ---------- việc cần làm ---------- */
(function(){
  const _t=myTasks;myTasks=function(){const T=_t();
    if(can('eq.req')||can('eq.edit')){
      (S.eq||[]).filter(e=>e.status==='fault').forEach(e=>T.unshift({cls:'red',ico:'fa-triangle-exclamation',t:`Thiết bị hỏng: ${e.sym} – ${LN(e.dc).short}`,s:e.note,page:'equip',tab:'line'}));
      const od=(S.parts||[]).filter(p=>partPct(p)>=100);if(od.length)T.push({cls:'red',ico:'fa-screwdriver-wrench',t:`${od.length} phụ tùng quá hạn thay`,s:od.slice(0,3).map(p=>EQ(p.eq).sym+' · '+p.it).join(', '),page:'equip',tab:'part'});
    }
    if(can('as.edit')||can('eq.edit')){const n=(S.eq||[]).concat(S.assets||[]).filter(x=>x.insp&&x.insp[1]&&daysTo(_addDays(x.inspLast,x.insp[1]*30.4))<=30).length;if(n)T.push({cls:'warn',ico:'fa-certificate',t:`${n} thiết bị đến hạn kiểm định ≤ 30 ngày`,s:'Cân, xe nâng, bình áp lực, thiết bị KCS',page:'equip',tab:'insp'})}
    return T};
})();

/* nhật ký bảo dưỡng – kiểm tra – hiệu chuẩn – sửa chữa của thiết bị */
const MT_KIND={BD:['Bảo dưỡng','blue'],KT:['Kiểm tra',''],HC:['Kiểm định / hiệu chuẩn','pur'],SC:['Sửa chữa sự cố','red']};
function eqMaintCard(e){
  const ms=(S.eqMaint||[]).filter(m=>m.eq===e.id);const y1=_addDays(today(),-365);const yr=ms.filter(m=>m.date>=y1);
  const down=yr.reduce((a,m)=>a+(m.down||0),0);const nSC=yr.filter(m=>m.kind==='SC').length;const mh=yr.reduce((a,m)=>a+(m.dur||0),0);
  const runY=e.hours!=null?LN(e.dc).rate*300:null;
  return `<div class="card mb12"><h3><i class="fa-solid fa-toolbox"></i>Nhật ký bảo dưỡng – kiểm tra – sửa chữa (12 tháng)<span class="sp"></span>
   ${Object.entries(MT_KIND).map(([k,v])=>`<span class="st ${v[1]}" style="margin-left:6px">${v[0]}: ${yr.filter(m=>m.kind===k).length}</span>`).join('')}</h3>
   <div class="grid g4 mb12" style="gap:8px">
    <div class="kpi blue"><i class="fa-solid fa-list-check"></i><div><small>Lượt công việc</small><strong>${yr.length}</strong><span>${fmt(mh,1)} giờ công</span></div></div>
    <div class="kpi ${nSC>1?'red':'grn'}"><i class="fa-solid fa-triangle-exclamation"></i><div><small>Sự cố dừng máy</small><strong>${nSC}</strong><span>${fmt(down,1)} giờ dừng</span></div></div>
    <div class="kpi grn"><i class="fa-solid fa-gauge-high"></i><div><small>Độ sẵn sàng</small><strong>${runY?fmt(100-down/runY*100,1)+'%':'—'}</strong><span>theo giờ kế hoạch</span></div></div>
    <div class="kpi pur"><i class="fa-solid fa-hourglass-half"></i><div><small>MTBF</small><strong>${runY&&nSC?fmt(runY/nSC,0)+' h':'—'}</strong><span>thời gian giữa 2 sự cố</span></div></div></div>
   ${ms.length?`<div class="twrap" style="max-height:240px"><table class="t"><thead><tr><th>Ngày</th><th>Loại</th><th>Nội dung công việc</th><th>Vật tư dùng</th><th class="tr">Giờ công</th><th class="tr">Giờ dừng</th><th>Thực hiện</th></tr></thead><tbody>
   ${ms.map(m=>`<tr><td class="nowrap">${dmy(m.date)}</td><td><span class="st ${MT_KIND[m.kind][1]}">${MT_KIND[m.kind][0]}</span></td><td>${esc(m.work)}</td><td>${m.it?`${esc(IT(m.it).name.split('(')[0])} · ${fmt(m.q,1)} ${esc(IT(m.it).uom)}`:'—'}</td><td class="tr">${fmt(m.dur,1)}</td><td class="tr ${m.down?'red fw8':''}">${m.down?fmt(m.down,1):'—'}</td><td><small>${esc(m.by)}</small></td></tr>`).join('')}</tbody></table></div>`:empty('Chưa có nhật ký')}
  </div>`;
}
