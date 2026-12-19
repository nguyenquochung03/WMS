/* =========================================================
   MÃ VẠCH CODE 128 & QR CODE (thật – quét được bằng điện thoại / máy quét)
   QR: chế độ byte (UTF-8), mức sửa lỗi M, phiên bản 1–10
   Code 128: bộ B (ký tự ASCII in được)
   ========================================================= */
const Codes = (function(){
  /* ---------------- Code 128 ---------------- */
  const C128 = ['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];
  function code128(text, o){
    o=Object.assign({h:46,m:1.6,label:true},o||{});
    const s=String(text).replace(/[^\x20-\x7E]/g,'?');
    const vals=[104];for(const ch of s)vals.push(ch.charCodeAt(0)-32);
    let sum=104;for(let i=1;i<vals.length;i++)sum+=vals[i]*i;vals.push(sum%103);vals.push(106);
    const q=10;let x=q,bars='';
    vals.forEach(v=>{const p=C128[v];for(let i=0;i<p.length;i++){const w=+p[i];if(i%2===0)bars+=`<rect x="${x}" y="0" width="${w}" height="${o.h}"/>`;x+=w}});
    const W=x+q;const th=o.label?14:0;
    return `<svg class="bc" viewBox="0 0 ${W} ${o.h+th}" width="${W*o.m}" height="${(o.h+th)*o.m}" preserveAspectRatio="none" style="background:#fff"><g fill="#000">${bars}</g>${o.label?`<text x="${W/2}" y="${o.h+11}" text-anchor="middle" font-family="Roboto Mono,Consolas,monospace" font-size="10" fill="#111">${esc0(s)}</text>`:''}</svg>`;
  }

  /* ---------------- QR Code ---------------- */
  // [số mã EC mỗi khối, số khối] – mức M, phiên bản 1–10 (khối nhóm 2 dài hơn 1 byte)
  const ECC_M=[null,[10,1],[16,1],[26,1],[18,2],[24,2],[16,4],[18,4],[22,4],[22,5],[26,5]];
  const TOTAL=[null,26,44,70,100,134,172,196,242,292,346];
  const ALIGN=[null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
  const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z&255};
  function rsDiv(deg){const r=new Array(deg).fill(0);r[deg-1]=1;let root=1;for(let i=0;i<deg;i++){for(let j=0;j<deg;j++){r[j]=mul(r[j],root);if(j+1<deg)r[j]^=r[j+1]}root=mul(root,2)}return r}
  function rsRem(data,div){const r=new Array(div.length).fill(0);for(const b of data){const f=b^r.shift();r.push(0);div.forEach((c,i)=>r[i]^=mul(c,f))}return r}
  function utf8(s){return Array.from(new TextEncoder().encode(s))}
  function encode(text){
    const bytes=utf8(text);let ver=1;
    for(;ver<=10;ver++){const dcw=TOTAL[ver]-ECC_M[ver][0]*ECC_M[ver][1];if(4+(ver<10?8:16)+bytes.length*8<=dcw*8)break}
    if(ver>10)throw new Error('QR: nội dung quá dài');
    const [ecLen,nb]=ECC_M[ver];const dcw=TOTAL[ver]-ecLen*nb;
    const bits=[];const put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1)};
    put(4,4);put(bytes.length,ver<10?8:16);bytes.forEach(b=>put(b,8));
    put(0,Math.min(4,dcw*8-bits.length));while(bits.length%8)bits.push(0);
    const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8).join(''),2));
    for(let p=0xEC;data.length<dcw;p^=0xEC^0x11)data.push(p);
    // chia khối + Reed–Solomon + xen kẽ
    const shortLen=Math.floor(TOTAL[ver]/nb)-ecLen,numShort=nb-TOTAL[ver]%nb;const div=rsDiv(ecLen);const blocks=[];
    for(let i=0,k=0;i<nb;i++){const len=shortLen+(i<numShort?0:1);const d=data.slice(k,k+len);k+=len;blocks.push({d,e:rsRem(d,div)})}
    const out=[];for(let i=0;i<=shortLen;i++)blocks.forEach(b=>{if(i<b.d.length)out.push(b.d[i])});
    for(let i=0;i<ecLen;i++)blocks.forEach(b=>out.push(b.e[i]));
    // ma trận
    const n=17+4*ver;const M=[...Array(n)].map(()=>new Array(n).fill(false));const F=[...Array(n)].map(()=>new Array(n).fill(false));
    const set=(x,y,d)=>{M[y][x]=d;F[y][x]=true};
    const finder=(cx,cy)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=n||y>=n)continue;const d=Math.max(Math.abs(dx),Math.abs(dy));set(x,y,d!==2&&d!==4)}};
    for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
    finder(3,3);finder(n-4,3);finder(3,n-4);
    const al=ALIGN[ver];al.forEach((a,i)=>al.forEach((b,j)=>{if((i===0&&j===0)||(i===0&&j===al.length-1)||(i===al.length-1&&j===0))return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}));
    const fmt=m=>{const d=(0<<3)|m;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);return ((d<<10)|r)^0x5412};
    const drawFmt=m=>{const b=fmt(m),g=i=>((b>>>i)&1)===1;
      for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
      for(let i=0;i<8;i++)set(n-1-i,8,g(i));for(let i=8;i<15;i++)set(8,n-15+i,g(i));set(8,n-8,true)};
    const drawVer=()=>{if(ver<7)return;let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(ver<<12)|r;for(let i=0;i<18;i++){const d=((b>>>i)&1)===1,a=n-11+i%3,c=Math.floor(i/3);set(a,c,d);set(c,a,d)}};
    drawFmt(0);drawVer();
    let i=0;for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let v=0;v<n;v++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?n-1-v:v;if(!F[y][x]&&i<out.length*8){M[y][x]=((out[i>>>3]>>>(7-(i&7)))&1)===1;i++}}}
    // chọn mặt nạ có điểm phạt thấp nhất
    const MASKS=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
    const apply=m=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!F[y][x]&&MASKS[m](x,y))M[y][x]=!M[y][x]};
    const penalty=()=>{let p=0;
      for(let y=0;y<n;y++){let run=1;for(let x=1;x<n;x++){if(M[y][x]===M[y][x-1]){run++;if(run===5)p+=3;else if(run>5)p++}else run=1}}
      for(let x=0;x<n;x++){let run=1;for(let y=1;y<n;y++){if(M[y][x]===M[y-1][x]){run++;if(run===5)p+=3;else if(run>5)p++}else run=1}}
      for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3}
      let dark=0;M.forEach(r=>r.forEach(c=>dark+=c));p+=Math.floor(Math.abs(dark*20-n*n*10)/(n*n))*10;return p};
    let best=0,bp=Infinity;for(let m=0;m<8;m++){apply(m);drawFmt(m);const p=penalty();if(p<bp){bp=p;best=m}apply(m)}
    apply(best);drawFmt(best);
    return M;
  }
  function qr(text, size, o){
    o=o||{};const M=encode(String(text));const n=M.length,q=4,N=n+q*2;let d='';
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(M[y][x])d+=`M${x+q} ${y+q}h1v1h-1z`;
    return `<svg class="qr" viewBox="0 0 ${N} ${N}" width="${size}" height="${size}" shape-rendering="crispEdges" style="background:#fff${o.style?';'+o.style:''}"><path d="${d}" fill="#000"/></svg>`;
  }
  function esc0(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
  /* nội dung chuẩn hóa: tiền tố hệ thống | loại | mã | thông tin phụ */
  function payload(kind, id, extra){return ['DLR-WMS',kind,id].concat(extra||[]).join('|')}
  return {code128, qr, encode, payload};
})();
