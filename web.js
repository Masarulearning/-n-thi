'use strict';
/* Bản web riêng của "Ôn thi M2" (để đặt trên GitHub Pages hay chỗ nào chứa được tệp tĩnh).
   Mọi nội dung và cả mã của app nằm trong các tệp d*.bin đã mã hóa AES-256; chỉ mở được bằng mật khẩu.
   Trang trên Claude mượn của Claude năm thứ: chỗ lưu tiến độ, tên người dùng, giọng đọc, nút lưu tệp, hỏi Claude. Ở đây làm lại cả năm, nói cùng một "thứ tiếng" nên mã của app giữ nguyên. */
(()=>{
const $w=s=>document.querySelector(s),TE=new TextEncoder(),TD=new TextDecoder(),cho=ms=>new Promise(r=>setTimeout(r,ms));
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},ub64=s=>Uint8Array.from(atob(String(s).replace(/\s/g,'')),c=>c.charCodeAt(0));
const kes=s=>esc(s);
/* ---------- kho nhỏ trong máy (IndexedDB): khóa đã mở, bản lưu tiến độ, mã nối GitHub ---------- */
let dbp=null;const idb=()=>dbp??=new Promise((ok,loi)=>{const r=indexedDB.open('on-thi-m2',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=()=>loi(r.error)});
const kv=async(m,f)=>{const d=await idb();return new Promise((ok,loi)=>{const t=d.transaction('k',m),q=f(t.objectStore('k'));t.oncomplete=()=>ok(q.result);t.onerror=()=>loi(t.error);t.onabort=()=>loi(t.error)})};
const lay=k=>kv('readonly',s=>s.get(k)).catch(()=>undefined),ghi=(k,v)=>kv('readwrite',s=>s.put(v,k)).catch(()=>{}),bo=k=>kv('readwrite',s=>s.delete(k)).catch(()=>{});
/* ---------- khóa ---------- */
let K=null,KH=null;   // K: khóa nội dung (không lấy ra được), KH: khoa.json
const gon=s=>s.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'');
async function moKhoa(mk){
  const g=await crypto.subtle.importKey('raw',TE.encode(gon(mk)),'PBKDF2',false,['deriveKey']),k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:ub64(KH.s),iterations:KH.n},g,{name:'AES-GCM',length:256},false,['unwrapKey']);
  return crypto.subtle.unwrapKey('raw',ub64(KH.k),k,{name:'AES-GCM',iv:ub64(KH.i)},{name:'AES-GCM'},false,['encrypt','decrypt'])}
const moGoi=async(u,ten,k=K)=>fflate.gunzipSync(new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12),additionalData:TE.encode(ten)},k,u.subarray(12))));
const dongGoi=async(u,ten)=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:TE.encode(ten)},K,fflate.gzipSync(u))),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return o};
/* ---------- nội dung: tên tệp cũ (index, l005...) nằm trong gói nào thì xem KH.m ---------- */
const goi={},url=p=>p+'.bin?v='+KH.h[p];
async function taiGoi(p,k){const r=await fetch(url(p));if(!r.ok)throw Error('HTTP '+r.status);
  if(!navigator.serviceWorker?.controller&&self.caches){const b=r.clone();caches.open('dl').then(c=>c.put(new URL(url(p),location).href,b)).catch(()=>{})}   // lần đầu mở trang, bộ giữ tệp chưa chạy
  return JSON.parse(TD.decode(await moGoi(new Uint8Array(await r.arrayBuffer()),p,k)))}
async function layTep(n,lan=0){const p=KH.m[n];if(!p)throw Error('không có '+n);const G=await(goi[p]??=taiGoi(p).catch(e=>{delete goi[p];throw e}));
  if(!(n in G)){if(lan)throw Error('thiếu '+n);delete goi[p];return layTep(n,1)}const o=G[n];delete G[n];return o}

/* ---------- giọng đọc có sẵn của máy ---------- */
const SS=self.speechSynthesis;let GV=[],tocDo=1;
const XAU=/\b(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/i;
const diem=v=>(/premium|enhanced|natural|neural|nâng cao|cao cấp/i.test(v.name+' '+v.voiceURI)?8:0)+(/anna|petra|viktor|markus|yannick|helena|martin|katja|hedda|conrad|killian|amala|seraphina|florian|linh|hoaimy|namminh|google|microsoft|siri/i.test(v.name)?4:0)+(v.localService?1:0)-(XAU.test(v.name)?20:0);
const cua=l=>GV.filter(v=>String(v.lang).replace('_','-').toLowerCase().startsWith(l)).sort((a,b)=>diem(b)-diem(a));
const nho=(k,v)=>{try{if(v===undefined)return localStorage.getItem('m2.'+k);localStorage.setItem('m2.'+k,v)}catch(e){return null}};
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Mac/.test(navigator.platform||'')&&navigator.maxTouchPoints>1);
/* iPhone có sẵn giọng Đức (Anna) và Việt (Linh) nhưng Safari hay giấu khỏi danh sách, có khi chỉ kể ra mấy giọng robot (Eddy, Flo...). Khi đó chỉ nói tên thứ tiếng, máy tự lấy giọng mặc định của tiếng đó. */
const chonGiong=l=>{const L=cua(l),t=nho('giong.'+l);if(t==='-')return null;return L.find(v=>v.voiceURI===t)||(L[0]&&diem(L[0])>=0?L[0]:null)};
const coGiong=l=>IOS||!GV.length||cua(l).length>0;
const giongSan=new Promise(r=>{if(!SS)return r();let n=0;const f=()=>{GV=SS.getVoices()||[];if(GV.length||++n>18)r();else setTimeout(f,150)};f();try{SS.addEventListener('voiceschanged',()=>{GV=SS.getVoices()||[]})}catch(e){}});
/* câu tiếng Việt trong app có lẫn thuật ngữ Đức: tách ra, chữ nào đọc bằng giọng nước đó.
   Âm tiết Việt không dấu có khuôn rất chặt; chữ không dấu mà không vừa khuôn thì là tiếng Đức. Chữ vừa cả hai (an, man, den) thì theo chữ đứng cạnh. */
const DAU=/[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i,PD='(?:ngh?|[ckgt]h|gi|ph|nh|tr|qu|[bcdghklmnrstvx])?',AMV=RegExp('^'+PD+'(?:oai|oay|uay|uya|ai|ao|au|ay|eo|ia|iu|oa|oe|oi|ua|ui|uy|[aeiouy])(?:ng|nh|[mn])?$'),AME=RegExp('^'+PD+'(?:éo|o?é(?:ng|[mnptc])?)$');
const HAI=/^(?:an|am|im|in|um|man|den|dem|von|so|da|du|hin|bin|eng|lang|gang|nun|gen|co|ca|[aeiouy])$/i;   // chữ vừa là tiếng Việt vừa là tiếng Đức hay La-tinh
const TRUNG=/^(?:[a-z]|[mµn]?gd?l?|[mµn]?gkg|[mµnd]?l(?:kg|min)?|[mµnp]?mol(?:l|kg)?|cm|mm|kg|nm|km|mmhg|ph|kpa|mosm(?:kg|l)?|min|ms|mv|db|hz|kj|kcal|virus|oxy|kali|natri|canxi|calci|acid|axit|insulin|glucose|test|stent|gout|polyp|hormone?|zona|amidan|protein|enzyme?|vitamin|iod|iot|ceton|eosin|lipid|gel|stress|laser|scan|catheter|xquang)$/i;   // số đo và từ mượn quen: đọc theo giọng đang đọc
function tach(s){
  const T=s.match(/\S+\s*/g)||[],L=T.map(w=>{const c=w.normalize('NFC').replace(/[^\p{L}\p{N}]/gu,'');if(!/\p{L}/u.test(c)||TRUNG.test(c))return 0;if(DAU.test(c)||AME.test(c.toLowerCase()))return 1;return HAI.test(c)?2:AMV.test(c.toLowerCase())?1:3});   // 0 theo giọng đang đọc; 1 Việt; 2 cả hai; 3 Đức
  const co=L.some(x=>x===1);
  for(let i=0;i<L.length;i++)if(L[i]===2){let a=i-1,b=i+1;while(a>=0&&!L[a])a--;while(b<L.length&&(L[b]===0||L[b]===2))b++;const t=a>=0?L[a]:null,p=b<L.length?L[b]:null;L[i]=(t===3||t===null)&&(p===3||(p===null&&!co))?3:1}
  let cu=L.find(x=>x)||1;const o=[];for(let i=0;i<T.length;i++){const x=L[i]||cu;cu=x;const l=x===3?'de':'vi',z=o[o.length-1];if(z&&z[0]===l)z[1]+=T[i];else o.push([l,T[i]])}
  return o}
const THAY={de:[[/⇒|→|➔/g,', '],[/≥/g,' mindestens '],[/≤/g,' höchstens '],[/ ?> ?(?=\d)/g,' über '],[/ ?< ?(?=\d)/g,' unter '],[/↑/g,' erhöht '],[/↓/g,' erniedrigt '],[/ = /g,' ist '],[/(\d) ?°C/g,'$1 Grad'],[/µg/g,'Mikrogramm'],[/±/g,' plus minus ']],vi:[[/⇒|→|➔/g,', '],[/≥/g,' từ '],[/≤/g,' tối đa '],[/ ?> ?(?=\d)/g,' trên '],[/ ?< ?(?=\d)/g,' dưới '],[/↑/g,' tăng '],[/↓/g,' giảm '],[/ = /g,' là '],[/(\d) ?°C/g,'$1 độ'],[/µg/g,'micrôgam'],[/±/g,' cộng trừ ']]};
/* cắt ngắn: nhiều máy tự ngừng nếu một đoạn đọc quá lâu */
function cau(s,D=190){const o=[];for(let x of s.replace(/([.!?;:\n])\s+/g,'$1\u0001').split('\u0001')){x=x.trim();while(x.length>D){let i=x.lastIndexOf(', ',D);if(i<D*.5)i=x.lastIndexOf(' ',D);if(i<30)i=D;o.push(x.slice(0,i+1).trim());x=x.slice(i+1).trim()}if(/[\p{L}\p{N}]/u.test(x))o.push(x)}return o}
const MA={de:'de-DE',vi:'vi-VN',en:'en-US'};let dang=null,nghe=()=>{},moi=0;
function doan(ds){const o=[],D=Object.fromEntries(['de','vi','en'].map(l=>[l,chonGiong(l)?.localService===false?110:190])),duc=coGiong('de');for(const d of[].concat(ds)){const t=typeof d==='string'?{text:d}:d,l=String(t.language||'de').slice(0,2),v=String(t.text).replace(/\u00ad/g,'');for(const[k,s]of l==='vi'&&duc?tach(v):[[l,v]]){let x=s;for(const[a,b]of THAY[k]||[])x=x.replace(a,b);for(const c of cau(x,D[k])){const z=o[o.length-1];if(z&&z[0]===k&&z[1].length+c.length<120&&!/[.!?]$/.test(z[1]))z[1]+=' '+c;else o.push([k,c])}}}return o}
function tiep(p){
  if(dang!==p)return;clearTimeout(p.w);if(p.i>=p.L.length){dang=null;sangMay(0);nghe({state:'idle',reason:'completed'});p.ok();return}
  const[l,s]=p.L[p.i++],u=new SpeechSynthesisUtterance(s),v=chonGiong(l),qua=()=>dang===p&&p.u===u;u.lang=v?String(v.lang).replace('_','-'):MA[l]||'de-DE';if(v)u.voice=v;u.rate=Math.min(2,Math.max(.4,p.r*tocDo));
  u.onend=()=>{if(qua())tiep(p)};u.onerror=e=>{if(!qua())return;if(e.error==='interrupted'||e.error==='canceled'){thoi('stopped');return}if(p.i<p.L.length&&++p.hong<3)tiep(p);else thoi('loi')};
  p.u=u;SS.speak(u);   // giữ lại u: Safari hay quên gọi onend nếu biến bị dọn
  /* máy quên báo đọc xong thì tự sang đoạn sau; kẹt hẳn thì ngắt đoạn đó rồi đi tiếp */
  const T=4000+s.length*110/u.rate;p.w=setTimeout(()=>{if(!qua())return;if(!SS.speaking&&!SS.pending){tiep(p);return}p.w=setTimeout(()=>{if(!qua())return;p.u=null;SS.cancel();p.w=setTimeout(()=>tiep(p),150)},T)},T)}
/* đang nghe thì giữ màn hình sáng: màn hình tắt là máy ngừng đọc */
let den=null;function sangMay(on){try{if(on)den??=navigator.wakeLock?.request('screen').catch(()=>null)||null;else{den?.then(d=>d?.release?.()).catch(()=>{});den=null}}catch(e){}}
function thoi(ma){const p=dang;dang=null;if(p){clearTimeout(p.w);sangMay(0);nghe({state:'idle',reason:'viewer_stopped'});p.loi({code:ma})}}
const docMay={languages:async()=>['de','vi'].filter(coGiong),onState:f=>{nghe=f},
  speak:(ds,o={})=>new Promise((ok,loi)=>{const ban=SS.speaking||SS.pending;thoi('stopped');if(ban)SS.cancel();const p=dang={L:doan(ds),i:0,r:o.rate||1,hong:0,ok,loi};nghe({state:'speaking'});sangMay(1);ban?setTimeout(()=>tiep(p),120):tiep(p)}),
  stop:async()=>{thoi('stopped');SS.cancel()}};
/* iPhone chỉ cho đọc sau một lần chạm: mồi sẵn ở lần chạm đầu tiên */
if(SS)document.addEventListener('click',()=>{if(moi)return;moi=1;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;if(!SS.speaking)SS.speak(u)}catch(e){}},{capture:true});

/* ---------- lưu tệp ---------- */
const luuTep={save:async({filename,data})=>{const f=new File([data],filename,{type:'application/json'});if(IOS&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}};

/* ---------- hỏi Claude: soạn sẵn câu hỏi kèm đoạn bài, chép rồi mở Claude ---------- */
function hop(p){$w('.hopc')?.remove();const d=document.createElement('div');d.className='hopc';d.innerHTML='<div class="panel solid" role="dialog" aria-modal="true" aria-label="Hỏi Claude"><h2>Câu hỏi đã soạn xong</h2><p>Kèm sẵn đoạn bài trong file của thầy. Bấm nút cam, rồi trong Claude chạm giữ ô chat, chọn <b>Dán</b> và gửi.</p><p><a class="btn go full" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer" data-h="mo">Chép và mở Claude</a></p><div class="row"><button class="link" data-h="chep">Chỉ chép</button><button class="link" data-h="dong">Đóng</button></div><p class="small">Claude không tự mở thì bấm Chỉ chép, rồi mở app Claude và dán.</p></div>';
  const chep=()=>{const cu=()=>{const t=document.createElement('textarea');t.value=p;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();const k=document.execCommand('copy');t.remove();return k};try{navigator.clipboard.writeText(p).then(()=>toast('Đã chép câu hỏi.'),()=>toast(cu()?'Đã chép câu hỏi.':'Máy không cho chép. Thử lại.'))}catch(e){toast(cu()?'Đã chép câu hỏi.':'Máy không cho chép. Thử lại.')}};
  d.addEventListener('click',e=>{const h=e.target.closest('[data-h]')?.dataset.h;if(h==='mo'||h==='chep')chep();if(h==='dong'||h==='mo'||e.target===d)setTimeout(()=>d.remove(),h==='mo'?400:0)});document.body.append(d);d.querySelector('a').focus()}
const hoi=async p=>{hop(String(p));throw{code:'app'}};

/* ---------- tiến độ: lưu trong máy; nối GitHub thì mọi máy dùng chung một bản, đã mã hóa ---------- */
const NH='tien-do',TEP='tien-do.bin',GH={o:'',r:'',t:''},NHIP=5*6e4;let kho={},ban=false,ban2=false,xoa=false,tt='',lan=0,lanGui=0,henG=0,noiXong=null,luotGui=0;
{const h=location.hostname.match(/^([^.]+)\.github\.io$/i);if(h){GH.o=h[1];GH.r=location.pathname.split('/').filter(Boolean).filter(x=>!/\.html?$/i.test(x))[0]||h[0]}}
const api=async(p,o={})=>{const r=await fetch('https://api.github.com/repos/'+encodeURIComponent(GH.o)+'/'+encodeURIComponent(GH.r)+p,{...o,cache:'no-store',headers:{Accept:o.raw?'application/vnd.github.raw+json':'application/vnd.github+json',...(GH.t?{Authorization:'Bearer '+GH.t}:{})}});if(!r.ok){const e=Error('GitHub '+r.status);e.st=r.status;throw e}return o.raw?new Uint8Array(await r.arrayBuffer()):r.json()};
async function layXa(){try{const x=await api('/contents/'+TEP+'?ref='+NH);const u=x.content?ub64(x.content):await api('/contents/'+TEP+'?ref='+NH,{raw:1}),T=TD.decode(await moGoi(u,TEP));return{sha:x.sha,T,D:JSON.parse(T)}}catch(e){if(e.st===404)return{sha:null,T:'',D:null};throw e}}
const guiTep=async(ten,u,sha,loi)=>api('/contents/'+ten,{method:'PUT',body:JSON.stringify({message:loi,content:b64(u),branch:NH,...(sha?{sha}:{})})});
const tai=D=>Object.entries(D).map(([id,v])=>({id,exists:true,data:()=>v}));
/* lấy bản trên GitHub, gộp với bản trong máy, ghi lại. Hai máy ghi cùng lúc thì máy sau lấy lại rồi gộp tiếp, không đè nhau */
async function dongBo(){
  if(!GH.t||!S.prof&&!xoa||ban2)return;ban2=true;clearTimeout(henG);henG=0;hien('gui');const x0=xoa;ban=false;
  try{for(let k=0;;k++){const x=await layXa();if(x.D&&!x0)merge(tai(x.D));const D={...(x0?{}:x.D||{}),...docs()},T=JSON.stringify(D);if(T!==x.T){try{await guiTep(TEP,await dongGoi(TE.encode(T),TEP),x.sha,'tien do');luotGui++;lanGui=Date.now()}catch(e){if((e.st===409||e.st===422)&&k<3){await cho(400+600*k);continue}throw e}}break}
    if(x0)xoa=false;lan=Date.now();hien('ok');try{localStorage.setItem(LK,JSON.stringify(S))}catch(e){}}
  catch(e){ban=true;hien(e.st===401||e.st===403?'ma':'loi');if(e.st!==401)hen(6e4)}
  ban2=false}
let henT=0;function hen(ms){const t=Date.now()+ms;if(!GH.t||henG&&henT<=t)return;clearTimeout(henG);henT=t;henG=setTimeout(()=>{henG=0;dongBo()},ms)}
const cot={async get(){await noiXong;if(GH.t)try{const x=await layXa();lan=Date.now();tt='ok';if(x.D){kho={...kho,...x.D};return{empty:false,metadata:{fromCache:false},docs:tai(x.D)}}}catch(e){tt=e.st===401||e.st===403?'ma':'loi'}
    return{empty:!Object.keys(kho).length,metadata:{fromCache:false},docs:tai(kho)}},
  doc:id=>({async set(v){kho[id]=JSON.parse(JSON.stringify(v));danhDau()},async delete(){delete kho[id];if(id==='prof')xoa=true;danhDau()}})};
let henK=0;function danhDau(){if(!henK)henK=setTimeout(()=>{henK=0;ghi('tiendo',kho)},900);if(GH.t){ban=true;hen(Math.max(2500,NHIP-(Date.now()-lanGui)))}}
addEventListener('pagehide',()=>{if(ban)dongBo()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&ban)dongBo()});
/* mã nối được khóa lại rồi để cùng nhánh với tiến độ: máy khác mở trang bằng mật khẩu là tự nối */
async function timNoi(){const m=await lay('noi');if(m?.t){Object.assign(GH,m);return}if(!GH.o)return;
  const mo=async u=>JSON.parse(TD.decode(await moGoi(u,'noi')));let j=null;
  try{const r=await Promise.race([fetch(`https://raw.githubusercontent.com/${GH.o}/${GH.r}/${NH}/noi.bin?${Date.now()}`,{cache:'no-store'}),cho(7000)]);if(r?.ok)j=await mo(new Uint8Array(await r.arrayBuffer()))}catch(e){}
  /* địa chỉ trên giữ bản cũ vài phút: vừa nối ở máy kia xong thì hỏi thẳng GitHub */
  if(!j)try{const x=await Promise.race([api('/contents/noi.bin?ref='+NH),cho(7000)]);if(x?.content)j=await mo(ub64(x.content))}catch(e){}
  if(j?.t){Object.assign(GH,j);await ghi('noi',j)}}
async function noi(t,o,r){
  const cu={...GH};Object.assign(GH,{t:t.trim(),o:o.trim(),r:r.trim()});
  try{const R=await api('');try{await api('/git/ref/heads/'+NH)}catch(e){if(e.st!==404)throw e;const g=await api('/git/ref/heads/'+encodeURIComponent(R.default_branch));await api('/git/refs',{method:'POST',body:JSON.stringify({ref:'refs/heads/'+NH,sha:g.object.sha})})}
    let sha=null;try{sha=(await api('/contents/noi.bin?ref='+NH)).sha}catch(e){if(e.st!==404)throw e}
    await guiTep('noi.bin',await dongGoi(TE.encode(JSON.stringify(GH)),'noi'),sha,'noi');await ghi('noi',{...GH});tt='ok';await dongBo();return tt==='ok'?'':'loi'}
  catch(e){Object.assign(GH,cu);return e.st===401?'Mã không đúng hoặc đã hết hạn.':e.st===404?'Không thấy kho này. Xem lại tên tài khoản, tên kho, và mã có được chọn đúng kho không.':e.st===403||e.st===422?'Mã này chưa có quyền ghi. Tạo lại mã, mục Contents chọn Read and write.':'Chưa nối được. Kiểm tra mạng rồi thử lại.'}}
function hien(x){if(x)tt=x;const e=$w('#ghtt');if(e)e.textContent=loiTT();try{badge()}catch(e){}}
const loiTT=()=>!GH.t?'':tt==='gui'?'Đang gửi…':tt==='ma'?'Mã nối đã hết hạn hoặc bị thu hồi. Tạo mã mới rồi nối lại. Tiến độ vẫn còn trong máy.':tt==='loi'?'Chưa gửi được, sẽ tự thử lại. Tiến độ vẫn còn trong máy.':lan?`Lần gửi gần nhất: ${new Date(lan).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})}.`:'Đã nối.';

/* ---------- học khi không có mạng ---------- */
const DS=()=>Object.keys(KH.h);let taiHet=null;
const daCo=async()=>{try{const c=await caches.open('dl');let n=0;for(const p of DS())if(await c.match(new URL(url(p),location).href))n++;return n}catch(e){return 0}};
async function taiSan(){if(taiHet)return;const L=DS();taiHet={n:0,N:L.length};const ve=()=>{const e=$w('#taitt');if(e)e.textContent=taiHet?`Đang tải ${taiHet.n} trên ${taiHet.N} phần…`:''};
  try{const c=await caches.open('dl');for(const p of L){const u=new URL(url(p),location).href;if(!await c.match(u)){const r=await fetch(u);if(!r.ok)throw 0;await c.put(u,r)}taiHet.n++;ve()}taiHet=null;nho('taixong',KH.v);veMuc();toast('Đã tải đủ. Mất mạng vẫn học được.')}catch(e){taiHet=null;veMuc();toast('Tải chưa xong. Kiểm tra mạng rồi bấm lại, phần đã tải vẫn giữ.')}}

/* bản nội dung mới thì bỏ các gói cũ còn nằm trong máy */
async function donCu(){try{const c=await caches.open('dl'),co=new Set(DS().map(p=>new URL(url(p),location).href));for(const q of await c.keys())if(!co.has(q.url))await c.delete(q)}catch(e){}}

/* ---------- các mục thêm trong Của tôi ---------- */
const chon=(l,ten)=>{if(!coGiong(l))return`<p class="small">Máy này chưa có giọng ${ten}. Trên máy tính thì mở trang bằng Edge, có sẵn giọng Đức và Việt.</p>`;const c=chonGiong(l);return`<label>Giọng ${ten}<select data-gv="${l}"><option value="-" ${c?'':'selected'}>Giọng mặc định của máy</option>${cua(l).map(v=>`<option value="${kes(v.voiceURI)}" ${v===c?'selected':''}>${kes(v.name)}</option>`).join('')}</select></label>`};
let loiNoi='',dangNoi=false,coGoi=-1;
function muc(){
  const link='https://github.com/settings/personal-access-tokens/new?name='+encodeURIComponent('On thi M2')+'&description='+encodeURIComponent('Luu tien do hoc')+'&expires_in=200&contents=write';
  return`<div id="muc"><h2 style="margin-top:1.6rem">Giọng đọc</h2>${SS?chon('de','tiếng Đức')+chon('vi','tiếng Việt')+`<p class="q-l">Tốc độ</p><div class="chips">${[[.8,'Chậm'],[1,'Vừa'],[1.2,'Nhanh']].map(([v,x])=>`<button class="chip" data-a="w_toc" data-v="${v}" aria-pressed="${tocDo===v}">${x}</button>`).join('')}</div><div class="tools"><button class="btn" data-a="w_thu"><span class="tk" data-t="Nghe thử">${talk?'Dừng đọc':'Nghe thử'}</span></button></div><p class="small">Đây là giọng có sẵn của máy, đọc không giới hạn. Không nghe thấy trên iPhone thì tắt chế độ im lặng.</p>`:'<p>Trình duyệt này không đọc được thành tiếng.</p>'}
  <h2 style="margin-top:1.6rem">Chung tiến độ giữa các máy</h2>${GH.t?`<p>Đã nối. Máy nào mở trang này bằng mật khẩu cũng tự dùng chung tiến độ.</p><p id="ghtt" class="num">${loiTT()}</p><div class="tools"><button class="btn" data-a="w_gui">Gửi và lấy ngay</button><button class="btn" data-a="w_cat">Ngắt trên máy này</button></div>`:''}${!GH.t||tt==='ma'?`<p>${GH.t?'':'Bây giờ tiến độ chỉ lưu trên máy này. '}Làm một lần trên một máy là đủ, các máy khác tự nối:</p><ol class="steps"><li><a href="${link}" target="_blank" rel="noopener noreferrer">Mở trang tạo mã của GitHub</a>. Tên, hạn và quyền đã điền sẵn.</li><li>Ở <b>Repository access</b> chọn <b>Only select repositories</b>, rồi chọn kho chứa trang này.</li><li>Bấm <b>Generate token</b>, chép mã, dán vào đây.</li></ol><label>Mã nối<input type="password" id="ght" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="github_pat_…"></label><div class="row" style="align-items:end"><label style="flex:1">Tài khoản<input id="gho" autocapitalize="none" autocorrect="off" spellcheck="false" value="${kes(GH.o)}"></label><label style="flex:1">Tên kho<input id="ghr" autocapitalize="none" autocorrect="off" spellcheck="false" value="${kes(GH.r)}"></label></div><p id="ghl" role="alert" class="small" style="color:var(--bad)">${kes(loiNoi)}</p><button class="btn" data-a="w_noi" ${dangNoi?'disabled':''}>${dangNoi?'Đang nối…':'Nối'}</button><p class="small">Mã chỉ ghi được vào đúng kho này. Tiến độ gửi lên đã mã hóa, người khác không đọc được.</p>`:''}
  <h2 style="margin-top:1.6rem">Học khi không có mạng</h2><p id="taitt">${taiHet?`Đang tải ${taiHet.n} trên ${taiHet.N} phần…`:coGoi>=DS().length?'Đã tải đủ. Mất mạng vẫn học được.':`Bài nào đã mở thì xem lại được khi mất mạng. Muốn có đủ thì tải hết một lần, khoảng ${KH.mb} MB.`}</p>${!taiHet&&coGoi<DS().length?'<button class="btn" data-a="w_tai">Tải hết về máy</button>':''}
  <p style="margin-top:1.6rem"><button class="link" data-a="w_khoa">Khóa trang trên máy này</button></p></div>`}
function veMuc(){daCo().then(n=>{coGoi=n;const e=$w('#muc');if(e&&!e.contains(document.activeElement&&/INPUT|SELECT/.test(document.activeElement.tagName)?document.activeElement:null))e.outerHTML=muc()})}
const HD={w_toc(d){tocDo=+d.v;nho('tocdo',d.v);veMuc()},
  w_thu(){say([['Die Therapie der Wahl ist die sofortige Operation.','de'],['Gặp ca này thì phải mổ ngay, không chờ thêm.','vi']])},
  async w_noi(){const t=$w('#ght').value,o=$w('#gho').value,r=$w('#ghr').value;if(!t.trim()||!o.trim()||!r.trim()){loiNoi='Điền đủ ba ô rồi bấm Nối.';$w('#ghl').textContent=loiNoi;return}dangNoi=true;document.activeElement?.blur();$w('#muc').outerHTML=muc();const l=await noi(t,o,r);dangNoi=false;loiNoi=l==='loi'?'Đã nối nhưng lần gửi đầu chưa xong, app sẽ tự thử lại.':l;if($w('#muc'))$w('#muc').outerHTML=muc();badge();if(!l)toast('Đã nối. Tiến độ dùng chung giữa các máy.')},
  w_gui(){dongBo().then(()=>{soft();if(tt==='ok')toast('Đã gửi và lấy bản mới nhất.')})},
  async w_cat(){await bo('noi');GH.t='';tt='';clearTimeout(henG);henG=0;veMuc();badge()},w_tai(){taiSan()},
  async w_khoa(){if(ban)await dongBo();await bo('khoa');location.reload()},
  /* nghe các thẻ đang hiện: thẻ còn che thì chỉ đọc dấu hiệu */
  async w_the(){const c=S.cur,G=c.ids.slice(c.i,c.i+(c.g||1)),vn=matV(c),mo=G[0][2]||c.on,P=[];for(const[a,js]of G)for(const j of js){const r=GD[a]?.t?.[j];if(!r)continue;const[p,q]=matT(r,vn);P.push([plain(p)+(mo?': '+plain(q):'')+'.',vn?'vi':'de'])}say(P)}};
document.addEventListener('change',e=>{const l=e.target.dataset?.gv;if(l){nho('giong.'+l,e.target.value);toast('Đã đổi giọng.')}});

/* ---------- mở trang ---------- */
self.M2W={muc,veMuc,layTep,get kho(){return kho},get gh(){return{...GH,t:GH.t?'có':''}},get tt(){return tt},get luot(){return luotGui},tach,doan,dongBo};
self.claude={use:n=>({db:async()=>({collection:()=>cot}),user:async()=>({id:async()=>'web'}),tts:async()=>{if(!SS)return null;await giongSan;return docMay},downloads:async()=>luuTep,sample:async()=>hoi})[n]?.()??Promise.resolve(null)};
const chay=s=>new Promise((ok,loi)=>{const e=document.createElement('script');e.src=URL.createObjectURL(new Blob([s],{type:'text/javascript'}));e.onload=()=>{URL.revokeObjectURL(e.src);ok()};e.onerror=()=>loi(Error('mã'));document.head.append(e)});
async function vao(k,nhoMay){
  const M=await taiGoi(KH.m['core.js'],k);K=k;if(nhoMay)await ghi('khoa',k);goi[KH.m['core.js']]=Promise.resolve(M);
  tocDo=+nho('tocdo')||1;kho=await lay('tiendo')||{};noiXong=timNoi();
  $w('#app').innerHTML='<p class="boot">Đang mở lịch học của bạn…</p>';
  await chay(await layTep('core.js'));self.getJ=layTep;
  self.badge=s=>{const e=$('#sync');if(e)e.textContent=s==='save'?'Đang lưu…':!GH.t?'Đã lưu trên máy này':tt==='gui'?'Đang gửi…':tt==='ma'?'Đã lưu trên máy, cần nối lại':tt==='loi'?'Đã lưu trên máy, chưa gửi được':'Đã lưu'};
  await chay(await layTep('views.js'));await chay((await layTep('app.js')));Object.assign(A,HD);
  for(const x of['bgv','bgon','bgl','home'])if(A[x]){const f=A[x];A[x]=(...z)=>{if(S.cur?.k==='bang')hush();return f(...z)}}
  try{navigator.storage?.persist?.()}catch(e){}donCu().then(daCo).then(n=>coGoi=n)}
function manKhoa(){
  $w('#app').innerHTML=`<main class="wrap khoa"><h1>Ôn thi M2</h1><form id="kf"><label>Mật khẩu mở trang<input id="mk" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go"></label><label class="nho"><input type="checkbox" id="hienmk"> Hiện chữ đang gõ</label><label class="nho"><input type="checkbox" id="nhomay" checked> Nhớ trên máy này</label><button class="btn go full" id="kb">Mở</button><p id="kl" role="alert"></p></form></main>`;
  $w('#hienmk').onchange=e=>{$w('#mk').type=e.target.checked?'text':'password'};
  $w('#kf').onsubmit=async e=>{e.preventDefault();const b=$w('#kb'),v=$w('#mk').value;if(!gon(v))return;b.disabled=true;b.textContent='Đang mở…';$w('#kl').textContent='';await cho(30);let k=null;
    try{k=await moKhoa(v)}catch(x){b.disabled=false;b.textContent='Mở';$w('#kl').textContent='Mật khẩu chưa đúng. Chép lại cả dòng rồi dán vào.';return}
    try{await vao(k,$w('#nhomay').checked)}catch(x){b.disabled=false;b.textContent='Mở';if($w('#kl'))$w('#kl').textContent='Đúng mật khẩu nhưng chưa tải được bài. Kiểm tra mạng rồi bấm lại.';else hong()}}}
const hong=()=>{$w('#app').innerHTML='<p class="boot">Chưa tải được trang. Kiểm tra mạng rồi mở lại.</p>'};
(async()=>{
  if('serviceWorker'in navigator&&location.protocol==='https:'||/^(localhost|127\.)/.test(location.hostname))navigator.serviceWorker?.register('sw.js').catch(()=>{});
  if(!self.crypto?.subtle){$w('#app').innerHTML='<p class="boot">Trang phải mở bằng địa chỉ https.</p>';return}
  try{const r=await fetch('khoa.json',{cache:'no-cache'});if(!r.ok)throw 0;KH=await r.json()}catch(e){hong();return}
  const k=await lay('khoa');if(k)try{await vao(k,false);return}catch(e){if(e?.name!=='OperationError'){hong();return}await bo('khoa')}
  manKhoa()})();
})();
