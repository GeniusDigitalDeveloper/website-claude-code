{
'use strict';
// ================= Simpanan =================
const KEY='kiraDewan.v1';
const uid=()=>Math.random().toString(36).slice(2,10);
const JENIS_KOS={pax:'RM seorang (pax)',majlis:'RM sekali setiap majlis',unit:'RM seunit',peratus:'% daripada jualan'};
const JENIS_BAYAR=['Deposit','Bayaran ke-2','Bayaran penuh','Bayaran lain'];
const BULAN=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'];
const HARI=['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'];

function defaults(){
  const k=(nama,jenis,nilai)=>({id:uid(),nama,jenis,nilai});
  const kos=[k('Katering','pax',''),k('Bridal (pelamin, andaman, baju)','majlis',''),k('DJ / Sistem PA','majlis',''),
    k('Homestay','unit',''),k('Operasi dewan (elektrik, air, pekerja, pembersihan)','majlis',''),k('Kos operasi (% harga)','peratus','')];
  const id=n=>kos.find(x=>x.nama.startsWith(n)).id;
  const produk=[
    {id:uid(),nama:'Kahwin Pakej Penuh',harga:'',kos:[id('Katering'),id('Bridal'),id('DJ'),id('Homestay'),id('Operasi dewan')]},
    {id:uid(),nama:'Kahwin Dewan Sahaja',harga:'',kos:[id('Operasi dewan'),id('Homestay')]},
    {id:uid(),nama:'Graduasi',harga:'',kos:[id('Kos operasi')]},
    {id:uid(),nama:'Program / NGO / Jabatan',harga:'',kos:[id('Kos operasi')]},
  ];
  return {v:3,nama:'Dewan Permata Camar',negeri:'Pahang',kos,produk,kosTetap:[{id:uid(),nama:'Kos tetap (penyelenggaraan, insurans, bil asas, gaji)',jumlah:'',kekerapan:'bulan'}],tempahan:[]};
}
let DB,VIEW=null,DB_ASAL=null; // VIEW: simpanan yang sedang dibuka (baca sahaja)
function load(){try{DB=JSON.parse(localStorage.getItem(KEY))}catch(e){DB=null}if(!DB||!DB.kos)DB=defaults();if(!DB.negeri)DB.negeri='Pahang';if((DB.v||1)<2)migrasi2();if(DB.v<3)migrasi3()}
// Versi 3: import Excel versi lama (sebelum 02/12/2026) menyimpan tarikh lari sehari ke belakang di waktu Malaysia.
// Dikesan secara automatik: jika kebanyakan majlis jatuh pada Jumaat/Sabtu tetapi tambah sehari menjadikannya Sabtu/Ahad,
// tarikh tempahan (dan tarikh bayaran) yang belum direkod masa "dibuat" diganjak +1 hari. Berlaku sekali sahaja.
function migrasi3(){const tambah=s=>{if(!s||!/^\d{4}-\d{2}-\d{2}$/.test(s))return s;const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)};
  const hujung=s=>{const g=new Date(s+'T00:00:00Z').getUTCDay();return g===6||g===0};
  const cek=ts=>{const L=ts.filter(t=>!t.dibuat&&t.tarikh);if(L.length<5)return null;const now=L.filter(t=>hujung(t.tarikh)).length,lepas=L.filter(t=>hujung(tambah(t.tarikh))).length;
    return lepas>=L.length*0.6&&lepas>now*1.5?L:null};
  const betul=L=>{for(const t of L){t.tarikh=tambah(t.tarikh);for(const p of t.bayaran||[])p.tarikh=tambah(p.tarikh)}};
  const L=cek(DB.tempahan);if(L){betul(L);DB._tarikhDibetulkan=L.length}
  for(const s of DB.arkib||[]){const X=cek(s.data.tempahan||[]);if(X)betul(X)}
  DB.v=3;try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){}}
// Versi 2: kos tidak lagi diisi dengan nilai andaian. Nilai andaian lama yang belum diubah dikosongkan.
function migrasi2(){const LAMA={'Katering':12,'Bridal (pelamin, andaman, baju)':2500,'DJ / Sistem PA':700,'Homestay':150,'Operasi dewan (elektrik, air, pekerja, pembersihan)':1200,'Kos operasi (% harga)':35};
  const HP={'Kahwin Pakej Penuh':20000,'Kahwin Dewan Sahaja':6000,'Graduasi':3000,'Program / NGO / Jabatan':1500};
  for(const k of DB.kos)if(LAMA[k.nama]!==undefined&&num(k.nilai)===LAMA[k.nama])k.nilai='';
  for(const p of DB.produk)if(HP[p.nama]!==undefined&&num(p.harga)===HP[p.nama])p.harga='';
  for(const k of DB.kosTetap)if(k.nama.startsWith('Kos tetap (penyelenggaraan')&&num(k.jumlah)===2000)k.jumlah='';
  for(const t of DB.tempahan)for(const l of t.kos||[])if(LAMA[l.nama]!==undefined&&num(l.nilai)===LAMA[l.nama])l.nilai='';
  DB.v=2;try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){}}
function save(){if(VIEW)return;DB.dikemaskini=nowMs();try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){toast('Tak dapat simpan dalam pelayar ini. Guna Backup.')}}

// ================= Utiliti =================
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(String(v??'').replace(/,/g,''));return isFinite(n)?n:0};
const rm=v=>(v<0?'-RM':'RM')+Math.abs(Math.round(v)).toLocaleString('en-MY');
const pct=v=>isFinite(v)?(v*100).toFixed(1)+'%':'-';
const fdate=s=>{if(!s)return '';const[y,m,d]=s.split('-');return `${d}/${m}/${y}`};
// ===== Waktu Malaysia (Asia/Kuala_Lumpur, GMT+8) =====
// Semua tarikh & masa ikut waktu Malaysia, tidak kira zon waktu komputer.
// OFFSET = beza jam peranti dengan jam pelayan internet, supaya masa tepat walaupun jam komputer salah.
const TZ='Asia/Kuala_Lumpur';let OFFSET=0;
const nowMs=()=>Date.now()+OFFSET;
const partsMY=ms=>Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)).map(p=>[p.type,p.value]));
const hari=s=>s?HARI[new Date(s+'T00:00:00Z').getUTCDay()]:'';
const today=()=>{const p=partsMY(nowMs());return `${p.year}-${p.month}-${p.day}`};
const masaMY=(ms=nowMs())=>{if(!ms)return '';const p=partsMY(ms);const d=`${p.year}-${p.month}-${p.day}`;return `${hari(d)}, ${p.day}/${p.month}/${p.year} • ${p.hour}:${p.minute}:${p.second}`};
// ===== Negeri: hari bekerja & hujung minggu (zon waktu sama di seluruh Malaysia, GMT+8) =====
const NEGERI=['Johor','Kedah','Kelantan','Melaka','Negeri Sembilan','Pahang','Perak','Perlis','Pulau Pinang','Sabah','Sarawak','Selangor','Terengganu','WP Kuala Lumpur','WP Labuan','WP Putrajaya'];
const HUJUNG_JUMAAT=['Kedah','Kelantan','Terengganu']; // hujung minggu Jumaat & Sabtu, minggu kerja bermula Ahad
const negeri=()=>DB.negeri||'Pahang';
const hujungMinggu=()=>HUJUNG_JUMAAT.includes(negeri())?[5,6]:[6,0];       // 0=Ahad … 6=Sabtu
const hariMula=()=>HUJUNG_JUMAAT.includes(negeri())?0:1;                     // Pahang: Isnin
const isHujung=s=>hujungMinggu().includes(new Date(s+'T00:00:00Z').getUTCDay());
async function syncMasa(){try{let d=null;
  if(window.kiraDesktop&&window.kiraDesktop.masa)d=await window.kiraDesktop.masa();
  else if(/^https?:$/.test(location.protocol)){const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});d=r.headers.get('date')}
  const s=d&&Date.parse(d);if(s){const o=s-Date.now();if(Math.abs(o)>2000)OFFSET=o;else OFFSET=0}}catch(e){}}
load();
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2600)}
const I={
 home:'<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
 cost:'<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.4 0-2.6-.6-3.1-1.6M12 6v2m0 8v2"/>',
 rep:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',data:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',dl:'<path d="M12 4v12m0 0 5-5m-5 5-5-5M4 20h16"/>',up:'<path d="M12 20V8m0 0 5 5m-5-5-5 5M4 4h16"/>',
 save:'<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',arkib:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',cal:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',print:'<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/>',copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>'};
const ic=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

// ================= Kiraan =================
function kosBaris(l,t){const v=num(l.nilai),q=num(l.kuantiti)||0;
  switch(l.jenis){case 'pax':return v*num(t.pax);case 'unit':return v*q;case 'peratus':return v/100*jualan(t);default:return v}}
function jualan(t){return num(t.harga)+(t.addon||[]).reduce((a,x)=>a+num(x.harga),0)-num(t.diskaun)}
function kosT(t){return (t.kos||[]).reduce((a,l)=>a+kosBaris(l,t),0)}
function dibayar(t){return (t.bayaran||[]).reduce((a,b)=>a+num(b.jumlah),0)}
function kira(t){const j=jualan(t),k=kosT(t),b=dibayar(t);
  return {jualan:j,kos:k,untung:j-k,margin:j?((j-k)/j):NaN,dibayar:b,baki:t.status==='tempah'?Math.max(j-b,0):0}}
const prodName=id=>(DB.produk.find(p=>p.id===id)||{}).nama||'Lain-lain';
const aktif=t=>t.status!=='batal';
function kosTetapTahun(){return DB.kosTetap.reduce((a,k)=>a+num(k.jumlah)*(k.kekerapan==='bulan'?12:1),0)}
function tahunList(){const s=new Set(DB.tempahan.map(t=>(t.tarikh||'').slice(0,4)).filter(Boolean));s.add(today().slice(0,4));return [...s].sort().reverse()}
function ringkas(yr){
  const ts=DB.tempahan.filter(t=>aktif(t)&&(t.tarikh||'').startsWith(yr));
  const r={n:ts.length,jualan:0,kos:0,untung:0,baki:0,dibayar:0,pax:0,bulan:BULAN.map(()=>({n:0,jualan:0,kos:0,untung:0})),produk:{},kosItem:{}};
  for(const t of ts){const c=kira(t);r.jualan+=c.jualan;r.kos+=c.kos;r.untung+=c.untung;r.baki+=c.baki;r.dibayar+=c.dibayar;r.pax+=num(t.pax);
    const m=+t.tarikh.slice(5,7)-1,b=r.bulan[m];b.n++;b.jualan+=c.jualan;b.kos+=c.kos;b.untung+=c.untung;
    const p=r.produk[t.produkId]||(r.produk[t.produkId]={n:0,jualan:0,kos:0,untung:0});p.n++;p.jualan+=c.jualan;p.kos+=c.kos;p.untung+=c.untung;
    for(const l of t.kos||[]){r.kosItem[l.nama]=(r.kosItem[l.nama]||0)+kosBaris(l,t)}}
  r.tetap=kosTetapTahun();r.bersih=r.untung-r.tetap;return r}

// ================= Navigasi =================
const TABS=[['utama','Utama','home'],['tempahan','Tempahan','list'],['kos','Kos & Produk','cost'],['laporan','Laporan','rep'],['simpanan','Simpanan','arkib'],['data','Data','data']];
let cur=(location.hash.slice(1)||'utama');if(!TABS.some(t=>t[0]===cur))cur='utama';
let YR=tahunList().includes(today().slice(0,4))?today().slice(0,4):tahunList()[0];
let FILTER={q:'',status:'',produk:''};
let PAPAR='senarai',BLN=null;
function nav(){ const s=$('#btnSimpan');if(s)s.classList.toggle('hide',!!VIEW);
  $('#tabs').innerHTML=TABS.map(([id,l,i])=>`<button data-tab="${id}" ${id===cur?'aria-current="page"':''}>${ic(i)}<span>${l}</span></button>`).join('');
  $('#bizName').textContent=DB.nama||'Kira Dewan'}
function go(t){cur=t;history.replaceState(null,'','#'+t);render()}
function render(){nav();const v=$('#view');
  const bar=VIEW?`<div class="viewbar"><div class="wrap"><span>${ic('arkib')} Anda sedang melihat simpanan <b>${esc(VIEW.nama)}</b> (disimpan ${esc(masaMY(VIEW.dibuat))}). Data ini <b>baca sahaja</b>.</span><button class="btn sm" data-act="arkTutup">Kembali ke data semasa</button></div></div>`:'';
  v.classList.remove('masuk');void v.offsetWidth;v.classList.add('masuk');
  v.innerHTML=bar+{utama:vUtama,tempahan:vTempahan,kos:vKos,laporan:vLaporan,simpanan:vSimpanan,data:vData}[cur]();label(v);window.scrollTo(0,0);if(cur==='tempahan'&&PAPAR==='kalendar')requestAnimationFrame(muatKalendar)}
function label(root){for(const tb of root.querySelectorAll('table.stack')){const hs=[...tb.querySelectorAll('thead th')].map(h=>h.textContent);
  for(const tr of tb.querySelectorAll('tbody tr,tfoot tr'))[...tr.cells].forEach((c,i)=>c.dataset.l=hs[i]||'')}
  for(const tr of root.querySelectorAll('tr[data-edit]')){tr.tabIndex=0;tr.setAttribute('role','button')}}
const yrSel=()=>`<select id="yr" aria-label="Tahun" style="width:auto">${tahunList().map(y=>`<option ${y===YR?'selected':''}>${y}</option>`).join('')}</select>`;

// ================= Paparan: Utama =================
function vUtama(){const r=ringkas(YR),mx=Math.max(1,...r.bulan.map(b=>b.jualan));
  const up=DB.tempahan.filter(t=>t.status==='tempah'&&t.tarikh>=today()).sort((a,b)=>a.tarikh.localeCompare(b.tarikh)).slice(0,6);
  const prod=Object.entries(r.produk).sort((a,b)=>b[1].untung-a[1].untung);
  const ki=Object.entries(r.kosItem).sort((a,b)=>b[1]-a[1]);
  return `<section class="hero"><div class="wrap">
   <div class="toolbar" style="margin:0 0 10px"><span class="lbl">Tahun</span>${yrSel()}<div class="sp"></div>${VIEW?'':`<button class="btn pri" data-act="baru">${ic('plus')}Tempahan baru</button>`}</div>
   <div class="lbl">Untung bersih ${esc(YR)} (selepas semua kos)</div>
   <div class="big ${r.bersih<0?'neg':''}">${rm(r.bersih)}</div>
   <div class="row">
    <div class="mini"><span>Jualan</span><b>${rm(r.jualan)}</b></div>
    <div class="mini"><span>Kos majlis</span><b>${rm(r.kos)}</b></div>
    <div class="mini"><span>Untung kasar</span><b class="pos">${rm(r.untung)}</b><span>margin ${pct(r.jualan?r.untung/r.jualan:NaN)}</span></div>
    <div class="mini"><span>Kos tetap setahun</span><b>${rm(r.tetap)}</b></div>
    <div class="mini"><span>Majlis</span><b>${r.n}</b></div>
   </div></div></section>
  <main class="wrap grid">
   ${DB.kos.every(k=>!num(k.nilai))?`<div class="card" style="border-color:var(--red)"><p class="note" style="margin:0 0 10px"><b>Harga kos belum diisi.</b> Untung yang dipaparkan belum menolak kos majlis. Isi harga kos di tab Kos &amp; Produk.</p><button class="btn sm" data-tab="kos">Isi harga kos</button></div>`:''}
   <div class="kpis">
    <div class="card kpi"><div class="l">Wang diterima</div><div class="v">${rm(r.dibayar)}</div><div class="s">semua bayaran direkod</div></div>
    <div class="card kpi"><div class="l">Baki belum dibayar</div><div class="v ${r.baki?'neg':''}">${rm(r.baki)}</div><div class="s">tempahan belum selesai</div></div>
    <div class="card kpi"><div class="l">Purata jualan / majlis</div><div class="v">${rm(r.n?r.jualan/r.n:0)}</div><div class="s">untung ${rm(r.n?r.untung/r.n:0)} / majlis</div></div>
    <div class="card kpi"><div class="l">Tetamu (pax)</div><div class="v">${r.pax.toLocaleString('en-MY')}</div><div class="s">jumlah pax ${esc(YR)}</div></div>
   </div>
   <div class="two">
    <div class="card"><h3>Jualan & untung setiap bulan</h3>
     <div class="legend"><span><i style="background:var(--sky)"></i>Jualan</span><span><i style="background:var(--grn)"></i>Untung kasar</span></div>
     <div class="bars">${r.bulan.map((b,i)=>`<div class="brow"><span>${BULAN[i]}</span><div class="btrack"><div class="bfill j" style="width:${b.jualan/mx*100}%"></div><div class="bfill u" style="width:${Math.max(0,b.untung)/mx*100}%"></div></div><span class="n" style="text-align:right">${b.jualan?rm(b.jualan):'-'}</span></div>`).join('')}</div></div>
    <div class="grid" style="align-content:start">
     <div class="card"><h3>Ikut produk</h3>${prod.length?`<div class="scroll"><table class="stack"><thead><tr><th>Produk</th><th class="n">Bil.</th><th class="n">Jualan</th><th class="n">Untung</th><th class="n">Margin</th></tr></thead><tbody>
      ${prod.map(([id,p])=>`<tr><td>${esc(prodName(id))}</td><td class="n">${p.n}</td><td class="n">${rm(p.jualan)}</td><td class="n">${rm(p.untung)}</td><td class="n">${pct(p.jualan?p.untung/p.jualan:NaN)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Belum ada tempahan tahun ini.</div>'}</div>
     <div class="card"><h3>Ke mana kos pergi</h3>${ki.length?`<table><tbody>${ki.map(([n,v])=>`<tr><td>${esc(n)}</td><td class="n">${rm(v)}</td><td class="n" style="width:70px">${pct(r.kos?v/r.kos:NaN)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">Tiada kos lagi.</div>'}</div>
    </div>
   </div>
   <div class="card"><h3>Majlis akan datang</h3>${up.length?`<div class="scroll"><table class="stack"><thead><tr><th>Tarikh</th><th>Pemohon</th><th>Produk</th><th class="n">Jualan</th><th class="n">Baki</th></tr></thead><tbody>
    ${up.map(t=>{const c=kira(t);return `<tr class="click" data-edit="${t.id}"><td>${fdate(t.tarikh)} <span class="sub">${hari(t.tarikh)}</span></td><td>${esc(t.pemohon)}</td><td>${esc(prodName(t.produkId))}</td><td class="n">${rm(c.jualan)}</td><td class="n ${c.baki?'neg':''}">${rm(c.baki)}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">Tiada majlis akan datang berstatus "Tempah".</div>'}</div>
  </main>`}

// ================= Paparan: Tempahan =================
function vTempahan(){
  const q=FILTER.q.toLowerCase();
  const ts=DB.tempahan.filter(t=>(t.tarikh||'').startsWith(YR)&&(!FILTER.status||t.status===FILTER.status)&&(!FILTER.produk||t.produkId===FILTER.produk)
     &&(!q||[t.pemohon,t.telefon,t.pengantin,t.catatan].join(' ').toLowerCase().includes(q))).sort((a,b)=>(a.tarikh||'').localeCompare(b.tarikh||''));
  const tot={j:0,k:0,u:0,b:0};
  const rows=ts.map(t=>{const c=kira(t);if(aktif(t)){tot.j+=c.jualan;tot.k+=c.kos;tot.u+=c.untung;tot.b+=c.baki}
    return `<tr class="click" data-edit="${t.id}"><td>${fdate(t.tarikh)} <span class="sub">${hari(t.tarikh)}</span></td><td><b>${esc(t.pemohon)}</b>${t.pengantin?`<div class="sub">${esc(t.pengantin)}</div>`:''}</td><td>${esc(prodName(t.produkId))}</td><td class="n">${num(t.pax)||''}</td>
    <td class="n">${rm(c.jualan)}</td><td class="n">${rm(c.kos)}</td><td class="n ${c.untung<0?'neg':'pos'}">${rm(c.untung)}</td><td class="n ${c.baki?'neg':''}">${c.baki?rm(c.baki):'-'}</td><td><span class="pill p-${t.status}">${{tempah:'Tempah',selesai:'Selesai',batal:'Batal'}[t.status]}</span>${t.dikemaskini?`<div class="sub" style="white-space:nowrap">${masaMY(t.dikemaskini).split(', ')[1]}</div>`:''}</td></tr>`}).join('');
  const tog=`<div class="seg" role="group" aria-label="Paparan"><button class="btn sm ${PAPAR==='senarai'?'on':''}" data-act="papSenarai">${ic('list')}Senarai</button><button class="btn sm ${PAPAR==='kalendar'?'on':''}" data-act="papKalendar">${ic('cal')}Kalendar</button></div>`;
  if(PAPAR==='kalendar')return `<main class="wrap kal"><div class="toolbar"><h2 style="margin:0">Tempahan</h2>${tog}<div class="sp"></div>${VIEW?'':`<button class="btn pri" data-act="baru">${ic('plus')}Tempahan baru</button>`}</div>${vKalendar()}</main>`;
  return `<main class="wrap"><div class="toolbar"><h2 style="margin:0">Tempahan</h2>${yrSel()}${tog}<div class="sp"></div>${VIEW?'':`<button class="btn pri" data-act="baru">${ic('plus')}Tempahan baru</button>`}</div>
  <div class="toolbar"><input type="search" id="q" placeholder="Cari nama, telefon, pengantin…" value="${esc(FILTER.q)}" style="max-width:320px" aria-label="Cari">
   <select id="fs" style="width:auto" aria-label="Status"><option value="">Semua status</option>${['tempah','selesai','batal'].map(s=>`<option value="${s}" ${FILTER.status===s?'selected':''}>${s[0].toUpperCase()+s.slice(1)}</option>`).join('')}</select>
   <select id="fp" style="width:auto" aria-label="Produk"><option value="">Semua produk</option>${DB.produk.map(p=>`<option value="${p.id}" ${FILTER.produk===p.id?'selected':''}>${esc(p.nama)}</option>`).join('')}</select></div>
  <div class="card scroll">${ts.length?`<table class="stack"><thead><tr><th>Tarikh</th><th>Pemohon</th><th>Produk</th><th class="n">Pax</th><th class="n">Jualan</th><th class="n">Kos</th><th class="n">Untung</th><th class="n">Baki</th><th>Status</th></tr></thead>
  <tbody>${rows}</tbody><tfoot><tr><td>Jumlah</td><td>${ts.length} tempahan</td><td></td><td></td><td class="n">${rm(tot.j)}</td><td class="n">${rm(tot.k)}</td><td class="n">${rm(tot.u)}</td><td class="n">${rm(tot.b)}</td><td></td></tr></tfoot></table>`
  :`<div class="empty">Tiada tempahan untuk ${esc(YR)}.<br><br><button class="btn pri" data-act="baru">${ic('plus')}Tambah tempahan pertama</button><br><br><span class="note">Atau import fail Excel tempahan di tab Data.</span></div>`}</div>
  <p class="note">Majlis berstatus Batal tidak dikira dalam jumlah. Klik mana-mana baris untuk lihat & ubah.</p></main>`}

function vKalendar(){
  if(!BLN)BLN=today().slice(0,7);const [y,m]=BLN.split('-').map(Number);
  const pad=n=>String(n).padStart(2,'0'),mula=hariMula(),hm=hujungMinggu(),hariIni=today();
  const first=new Date(Date.UTC(y,m-1,1)).getUTCDay(),dim=new Date(Date.UTC(y,m,0)).getUTCDate();
  const lead=(first-mula+7)%7,cells=[];
  for(let i=0;i<lead;i++)cells.push(null);for(let d=1;d<=dim;d++)cells.push(`${y}-${pad(m)}-${pad(d)}`);while(cells.length%7)cells.push(null);
  const byDay={};for(const t of DB.tempahan)if((t.tarikh||'').startsWith(BLN))(byDay[t.tarikh]=byDay[t.tarikh]||[]).push(t);
  const ord=[...Array(7)].map((_,i)=>(mula+i)%7);
  const NAMA=['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember'];
  const bulanJ=DB.tempahan.filter(t=>aktif(t)&&(t.tarikh||'').startsWith(BLN)).reduce((s,t)=>{const c=kira(t);s.n++;s.j+=c.jualan;s.u+=c.untung;return s},{n:0,j:0,u:0});
  return `<div class="toolbar"><button class="btn sm" data-act="blnPrev" aria-label="Bulan sebelum">‹</button><h3 style="margin:0;min-width:170px;text-align:center">${NAMA[m-1]} ${y}</h3><button class="btn sm" data-act="blnNext" aria-label="Bulan seterusnya">›</button><button class="btn sm" data-act="blnIni">Bulan ini</button>
   <div class="sp"></div><span class="sub">${bulanJ.n} majlis • jualan ${rm(bulanJ.j)} • untung ${rm(bulanJ.u)}</span></div>
  <div class="cal card"><div class="cal-h">${ord.map(d=>`<div class="${hm.includes(d)?'we':''}">${HARI[d]}</div>`).join('')}</div>
   <div class="cal-g" style="grid-template-rows:repeat(${cells.length/7},minmax(0,1fr))">${cells.map(s=>{if(!s)return '<div class="cal-d kosong"></div>';const L=byDay[s]||[];
     return `<div class="cal-d ${hm.includes(new Date(s+'T00:00:00Z').getUTCDay())?'we':''} ${s===hariIni?'today':''} ${L.length?'ada':''}" data-hari="${s}" role="button" tabindex="0" aria-label="${fdate(s)} ${hari(s)}, ${L.length} tempahan"><span class="cal-n">${+s.slice(8)}</span>
     ${L.slice(0,2).map(t=>`<span class="chip p-${t.status}">${esc(t.pemohon)}</span>`).join('')}${L.length>2?`<span class="chip lagi">+${L.length-2} lagi</span>`:''}</div>`}).join('')}</div></div>
  <p class="note cal-nota">${esc(negeri())}: hujung minggu ${hm.map(d=>HARI[d]).join(' & ')}. Klik tarikh untuk maklumat hari itu.</p>`}
function infoHari(s){const L=DB.tempahan.filter(t=>t.tarikh===s).sort((a,b)=>(a.pemohon||'').localeCompare(b.pemohon||''));
  const we=isHujung(s),tot=L.filter(aktif).reduce((x,t)=>{const c=kira(t);x.j+=c.jualan;x.u+=c.untung;x.b+=c.baki;return x},{j:0,u:0,b:0});
  $('#dlg').innerHTML=`<div class="dh"><h2>${hari(s)}, ${fdate(s)}</h2><button type="button" class="ib" data-act="tutupDlg" aria-label="Tutup">${ic('x')}</button></div><div class="db">
   <p class="sub" style="margin:0">${we?'Hujung minggu':'Hari bekerja'} (${esc(negeri())})${s===today()?' • Hari ini':''} • ${L.length?`${L.length} tempahan`:'Tiada tempahan'}</p>
   ${L.length?`<div class="sum"><div><span>Jualan</span><b>${rm(tot.j)}</b></div><div><span>Untung</span><b class="pos">${rm(tot.u)}</b></div><div><span>Baki belum bayar</span><b class="${tot.b?'neg':''}">${rm(tot.b)}</b></div></div>
   ${L.map(t=>{const c=kira(t);return `<div class="card hari-t"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><b style="font-size:17px">${esc(t.pemohon)}</b> <span class="pill p-${t.status}">${{tempah:'Tempah',selesai:'Selesai',batal:'Batal'}[t.status]}</span>
      ${t.pengantin?`<div class="sub">${esc(t.pengantin)}</div>`:''}</div>${VIEW?'':`<button class="btn sm sky" data-edit="${t.id}">Buka tempahan</button>`}</div>
     <table style="margin-top:8px"><tbody><tr><td>Pakej</td><td class="n">${esc(prodName(t.produkId))}</td></tr>${num(t.pax)?`<tr><td>Tetamu</td><td class="n">${num(t.pax)} pax</td></tr>`:''}${t.telefon?`<tr><td>Telefon</td><td class="n">${esc(t.telefon)}</td></tr>`:''}
      <tr><td>Jualan</td><td class="n">${rm(c.jualan)}</td></tr><tr><td>Kos</td><td class="n">${rm(c.kos)}</td></tr><tr><td>Untung</td><td class="n pos">${rm(c.untung)}</td></tr><tr><td>Dibayar</td><td class="n">${rm(c.dibayar)}</td></tr>${c.baki?`<tr><td>Baki</td><td class="n neg">${rm(c.baki)}</td></tr>`:''}</tbody></table></div>`}).join('')}`
   :`<div class="empty">Tiada tempahan pada tarikh ini.</div>`}</div>
   <div class="df"><div class="sp"></div><button class="btn" data-act="tutupDlg">Tutup</button>${VIEW?'':`<button class="btn pri" data-act="baruPada" data-tarikh="${s}">${ic('plus')}Tempahan baru pada tarikh ini</button>`}</div>`;
  bukaDlg()}
// Kalendar memenuhi satu skrin tanpa skrol
function muatKalendar(){const g=document.querySelector('.cal-g');if(!g)return;const z=parseFloat(getComputedStyle(document.documentElement).zoom)||1;
  const el=document.documentElement;let h=Math.max(260,(innerHeight-g.getBoundingClientRect().top)/z-60);g.style.height=h+'px';
  // laras sehingga kalendar muat tepat dalam satu skrin (tiada skrol)
  for(let i=0;i<6;i++){const lebih=el.scrollHeight-innerHeight;if(Math.abs(lebih)<=2)break;
    const baru=Math.max(260,h-lebih/z);if(baru===h)break;h=baru;g.style.height=h+'px'}}
addEventListener('resize',()=>{if(cur==='tempahan'&&PAPAR==='kalendar')muatKalendar()});

// ================= Borang tempahan =================
let ED=null;
function lineFromKos(k,t){return {kosId:k.id,nama:k.nama,jenis:k.jenis,nilai:k.nilai,kuantiti:k.jenis==='unit'?1:(k.jenis==='majlis'?1:'')}}
function openForm(id,tarikhAwal){
  const src=id?DB.tempahan.find(t=>t.id===id):null;
  if(src)ED=JSON.parse(JSON.stringify(src));
  else{const p=DB.produk[0]||{kos:[]};ED={id:uid(),tarikh:tarikhAwal||today(),pemohon:'',telefon:'',produkId:p.id,pengantin:'',tema:'',pax:'',harga:p.harga||'',diskaun:'',status:'tempah',catatan:'',
    addon:[],bayaran:[],kos:p.kos.map(kid=>DB.kos.find(k=>k.id===kid)).filter(Boolean).map(k=>lineFromKos(k))}}
  drawForm(!src);bukaDlg()}
function drawForm(isNew){const t=ED,c=kira(t);
  const kosOpts=DB.kos.map(k=>`<option value="${k.id}">${esc(k.nama)}</option>`).join('');
  $('#dlg').innerHTML=`<form id="frm" method="dialog">
  <div class="dh"><h2>${isNew?'Tempahan baru':'Ubah tempahan'}</h2><button type="button" class="ib" data-act="tutup" aria-label="Tutup">${ic('x')}</button></div>
  <div class="db">
   <div class="sum" id="sum">${sumHtml(c)}</div>
   ${t.dibuat?`<p class="sub" style="margin:-6px 0 0">Dibuat: ${masaMY(t.dibuat)} &nbsp;•&nbsp; Kemas kini terakhir: ${masaMY(t.dikemaskini||t.dibuat)} (waktu Malaysia)</p>`:''}
   <div class="card"><h3>Maklumat majlis</h3><div class="fr">
    <label class="f"><span>Tarikh majlis</span><input type="date" data-k="tarikh" value="${esc(t.tarikh)}" required></label>
    <label class="f"><span>Pakej</span><select data-k="produkId" id="selProd">${DB.produk.map(p=>`<option value="${p.id}" ${p.id===t.produkId?'selected':''}>${esc(p.nama)}</option>`).join('')}</select></label>
    <label class="f"><span>Status</span><select data-k="status">${[['tempah','Tempah (belum selesai)'],['selesai','Selesai'],['batal','Batal']].map(([v,l])=>`<option value="${v}" ${t.status===v?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="f"><span>Nama pemohon</span><input type="text" data-k="pemohon" value="${esc(t.pemohon)}" required></label>
    <label class="f"><span>No. telefon</span><input type="tel" data-k="telefon" value="${esc(t.telefon)}"></label>
    <label class="f"><span>Nama pengantin / masa majlis</span><input type="text" data-k="pengantin" value="${esc(t.pengantin)}"></label>
    <label class="f"><span>Tema / warna</span><input type="text" data-k="tema" value="${esc(t.tema)}"></label>
    <label class="f"><span>Pax (tetamu)</span><input type="number" inputmode="numeric" min="0" data-k="pax" value="${esc(t.pax)}"></label>
   </div><label class="f" style="margin-top:12px"><span>Catatan</span><textarea data-k="catatan">${esc(t.catatan)}</textarea></label></div>

   <div class="card"><h3>Jualan</h3><div class="fr">
    <label class="f"><span>Harga pakej (RM)</span><input type="number" inputmode="decimal" min="0" step="0.01" data-k="harga" value="${esc(t.harga)}"></label>
    <label class="f"><span>Diskaun (RM)</span><input type="number" inputmode="decimal" min="0" step="0.01" data-k="diskaun" value="${esc(t.diskaun)}"></label></div>
    <p class="note" style="margin:12px 0 6px">Caj tambahan kepada pelanggan (kek, kanopi, kompang, homestay tambahan…)</p>
    <div class="lines">${t.addon.map((a,i)=>`<div class="line" style="grid-template-columns:minmax(0,3fr) minmax(0,1fr) 40px"><input type="text" data-arr="addon" data-i="${i}" data-f="nama" value="${esc(a.nama)}" placeholder="Nama tambahan" aria-label="Nama tambahan"><input type="number" step="0.01" data-arr="addon" data-i="${i}" data-f="harga" value="${esc(a.harga)}" placeholder="RM" aria-label="Harga tambahan"><button type="button" class="ib" data-del="addon" data-i="${i}" aria-label="Buang tambahan">${ic('trash')}</button></div>`).join('')}</div>
    <button type="button" class="btn sm" data-add="addon" style="margin-top:8px">${ic('plus')}Tambah caj tambahan</button></div>

   <div class="card"><h3>Kos majlis</h3><p class="note" style="margin-top:0">Diisi automatik ikut pakej. Harga boleh diubah untuk majlis ini sahaja, atau tambah kos lain.</p>
    <div class="lines"><div class="line lh"><span>Kos</span><span>Cara kira</span><span>Harga</span><span>Unit</span><span style="text-align:right">Jumlah</span><span></span></div>
    ${t.kos.map((l,i)=>`<div class="line"><input type="text" data-arr="kos" data-i="${i}" data-f="nama" value="${esc(l.nama)}" aria-label="Nama kos">
     <select data-arr="kos" data-i="${i}" data-f="jenis" aria-label="Jenis kos">${Object.entries(JENIS_KOS).map(([v,lb])=>`<option value="${v}" ${l.jenis===v?'selected':''}>${lb}</option>`).join('')}</select>
     <input type="number" step="0.01" min="0" placeholder="0" data-arr="kos" data-i="${i}" data-f="nilai" value="${esc(l.nilai)}" aria-label="Harga">
     <input type="number" step="1" data-arr="kos" data-i="${i}" data-f="kuantiti" value="${l.jenis==='unit'?esc(l.kuantiti):''}" ${l.jenis!=='unit'?'disabled placeholder="-"':''} aria-label="Bilangan unit">
     <span class="amt" data-amt="${i}">${rm(kosBaris(l,t))}</span><button type="button" class="ib" data-del="kos" data-i="${i}" aria-label="Buang kos">${ic('trash')}</button></div>`).join('')}</div>
    <div class="toolbar" style="margin:10px 0 0"><select id="addKosSel" style="width:auto;max-width:260px" aria-label="Pilih kos">${kosOpts}<option value="">Kos lain (taip sendiri)</option></select><button type="button" class="btn sm" data-add="kos">${ic('plus')}Tambah kos</button>
    <button type="button" class="btn sm" data-act="ikutProduk">Isi semula kos ikut pakej</button></div></div>

   <div class="card"><h3>Bayaran diterima</h3>
    <div class="lines">${t.bayaran.map((b,i)=>`<div class="line" style="grid-template-columns:minmax(0,1.3fr) minmax(0,1.3fr) minmax(0,1fr) 40px"><select data-arr="bayaran" data-i="${i}" data-f="jenis" aria-label="Jenis bayaran">${JENIS_BAYAR.map(j=>`<option ${b.jenis===j?'selected':''}>${j}</option>`).join('')}</select>
     <input type="date" data-arr="bayaran" data-i="${i}" data-f="tarikh" value="${esc(b.tarikh)}" aria-label="Tarikh bayaran"><input type="number" step="0.01" data-arr="bayaran" data-i="${i}" data-f="jumlah" value="${esc(b.jumlah)}" placeholder="RM" aria-label="Jumlah bayaran">
     <button type="button" class="ib" data-del="bayaran" data-i="${i}" aria-label="Buang bayaran">${ic('trash')}</button></div>`).join('')}</div>
    <button type="button" class="btn sm" data-add="bayaran" style="margin-top:8px">${ic('plus')}Tambah bayaran</button></div>
  </div>
  <div class="df">${VIEW?`<span class="note">Paparan simpanan: baca sahaja.</span><div class="sp"></div><button type="button" class="btn" data-act="tutup">Tutup</button></div></form>`:''}${VIEW?'':`${isNew?'':`<button type="button" class="btn dan" data-act="padam">${ic('trash')}Padam</button><button type="button" class="btn" data-act="salin">${ic('copy')}Salin</button>`}<div class="sp"></div>
   <button type="button" class="btn" data-act="tutup">Batal</button><button type="button" class="btn pri" data-act="simpan">Simpan</button></div></form>`}`}
function sumHtml(c){return `<div><span>Jualan</span><b>${rm(c.jualan)}</b></div><div><span>Kos</span><b>${rm(c.kos)}</b></div><div><span>Untung</span><b class="${c.untung<0?'neg':'pos'}">${rm(c.untung)}</b></div><div><span>Margin</span><b>${pct(c.margin)}</b></div><div><span>Dibayar</span><b>${rm(c.dibayar)}</b></div><div><span>Baki${ED&&ED.status!=='tempah'?' (selesai)':''}</span><b class="${c.baki>0?'neg':''}">${rm(c.baki)}</b></div>`}
function liveSum(){const c=kira(ED);$('#sum').innerHTML=sumHtml(c);ED.kos.forEach((l,i)=>{const e=document.querySelector(`[data-amt="${i}"]`);if(e)e.textContent=rm(kosBaris(l,ED))})}

// ================= Paparan: Kos & Produk =================
function vKos(){
  return `<main class="wrap grid"><div><h2>Kos & Produk</h2><p class="note" style="margin-top:-6px">Isi harga kos sebenar di bawah. Harga ini dimasukkan secara automatik ke dalam setiap tempahan baru. Tempahan lama tidak berubah.</p></div>
  <div class="card"><h3>Langkah 1: Isi harga kos</h3><div class="lines"><div class="line lh" style="grid-template-columns:minmax(0,3fr) minmax(0,1.3fr) minmax(0,1fr) 40px"><span>Nama kos</span><span>Cara kira</span><span>Harga</span><span></span></div>
   ${DB.kos.map((k,i)=>`<div class="line" style="grid-template-columns:minmax(0,3fr) minmax(0,1.3fr) minmax(0,1fr) 40px"><input type="text" data-set="kos" data-i="${i}" data-f="nama" value="${esc(k.nama)}" placeholder="Nama kos (contoh: Kanopi)" aria-label="Nama kos">
    <select data-set="kos" data-i="${i}" data-f="jenis" aria-label="Jenis">${Object.entries(JENIS_KOS).map(([v,l])=>`<option value="${v}" ${k.jenis===v?'selected':''}>${l}</option>`).join('')}</select>
    <input type="number" step="0.01" min="0" placeholder="0" data-set="kos" data-i="${i}" data-f="nilai" value="${esc(k.nilai)}" aria-label="Harga"><button class="ib" data-sdel="kos" data-i="${i}" aria-label="Buang kos">${ic('trash')}</button></div>`).join('')}</div>
   <button class="btn sm" data-sadd="kos" style="margin-top:10px">${ic('plus')}Tambah jenis kos</button>
   <p class="note">Cara kira: <b>RM seorang</b> didarab dengan bilangan tetamu. <b>RM sekali setiap majlis</b> dikira sekali. <b>RM seunit</b> didarab dengan bilangan unit (contoh homestay). <b>% daripada jualan</b> ialah peratus daripada harga jualan.</p></div>

  <div class="card"><h3>Langkah 2: Pakej dan kos yang termasuk</h3><p class="note" style="margin-top:0">Tandakan kos yang termasuk dalam setiap pakej. Tambah pakej baru untuk jualan lain (contoh: sewa homestay sahaja, katering luar, sewa kanopi).</p>
   <div class="grid">${DB.produk.map((p,i)=>`<div style="border:1px solid var(--line);border-radius:12px;padding:12px">
    <div class="fr"><label class="f"><span>Nama pakej</span><input type="text" data-set="produk" data-i="${i}" data-f="nama" value="${esc(p.nama)}"></label>
    <label class="f"><span>Harga jualan biasa (RM)</span><input type="number" step="0.01" min="0" placeholder="0" data-set="produk" data-i="${i}" data-f="harga" value="${esc(p.harga)}"></label></div>
    <div style="display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:10px">${DB.kos.map(k=>`<label style="display:flex;gap:6px;align-items:center;min-height:36px"><input type="checkbox" data-pk="${i}" value="${k.id}" ${p.kos.includes(k.id)?'checked':''} style="width:20px;height:20px">${esc(k.nama)}</label>`).join('')}</div>
    <div style="text-align:right"><button class="btn sm dan" data-sdel="produk" data-i="${i}">${ic('trash')}Buang pakej</button></div></div>`).join('')}</div>
   <button class="btn sm" data-sadd="produk" style="margin-top:10px">${ic('plus')}Tambah pakej</button></div>

  <div class="card"><h3>Langkah 3: Kos tetap (bukan setiap majlis)</h3><p class="note" style="margin-top:0">Contoh: penyelenggaraan, insurans, bil asas, gaji tetap, iklan. Kos ini ditolak daripada untung kasar untuk mendapat untung bersih. Biarkan kosong jika tiada.</p>
   <div class="lines">${DB.kosTetap.map((k,i)=>`<div class="line" style="grid-template-columns:minmax(0,3fr) minmax(0,1fr) minmax(0,1.2fr) 40px"><input type="text" data-set="kosTetap" data-i="${i}" data-f="nama" value="${esc(k.nama)}" placeholder="Nama kos tetap (contoh: Bil elektrik)" aria-label="Nama kos tetap">
    <input type="number" step="0.01" min="0" placeholder="0" data-set="kosTetap" data-i="${i}" data-f="jumlah" value="${esc(k.jumlah)}" aria-label="Jumlah"><select data-set="kosTetap" data-i="${i}" data-f="kekerapan" aria-label="Kekerapan"><option value="bulan" ${k.kekerapan==='bulan'?'selected':''}>sebulan</option><option value="tahun" ${k.kekerapan==='tahun'?'selected':''}>setahun</option></select>
    <button class="ib" data-sdel="kosTetap" data-i="${i}" aria-label="Buang">${ic('trash')}</button></div>`).join('')}</div>
   <button class="btn sm" data-sadd="kosTetap" style="margin-top:10px">${ic('plus')}Tambah kos tetap</button>
   <p><b>Jumlah kos tetap setahun: ${rm(kosTetapTahun())}</b></p></div>
  <div class="card"><h3>Nama perniagaan & negeri</h3><div class="fr"><label class="f"><span>Nama perniagaan</span><input type="text" data-set="nama" value="${esc(DB.nama)}" aria-label="Nama perniagaan"></label><label class="f"><span>Negeri</span><select data-set="negeri" aria-label="Negeri">${NEGERI.map(n=>`<option ${n===negeri()?'selected':''}>${n}</option>`).join('')}</select></label></div><p class="note" style="margin:8px 0 0">Tarikh dan masa ikut waktu Malaysia (GMT+8). Kalendar ikut negeri: ${HUJUNG_JUMAAT.includes(negeri())?'minggu bermula Ahad, hujung minggu Jumaat & Sabtu':'minggu bermula Isnin, hujung minggu Sabtu & Ahad'}.</p></div></main>`}

// ================= Paparan: Laporan =================
function vLaporan(){const r=ringkas(YR),ys=tahunList();
  const prod=Object.entries(r.produk).sort((a,b)=>b[1].jualan-a[1].jualan);
  const cmp=ys.slice(0,4).map(y=>[y,ringkas(y)]);
  return `<main class="wrap grid"><div class="toolbar"><h2 style="margin:0">Laporan</h2>${yrSel()}<div class="sp"></div>
   <button class="btn sky" data-act="pdf">${ic('dl')}PDF</button><button class="btn" data-act="xlsx">${ic('dl')}Excel</button><button class="btn" data-act="gambar">${ic('dl')}Gambar</button><button class="btn" data-act="print">${ic('print')}Cetak</button></div>
  <div class="card"><h3>Untung rugi ${esc(YR)}</h3><table><tbody>
   <tr><td>Jualan (harga + add-on − diskaun)</td><td class="n">${rm(r.jualan)}</td></tr>
   ${Object.entries(r.kosItem).sort((a,b)=>b[1]-a[1]).map(([n,v])=>`<tr><td>(−) ${esc(n)}</td><td class="n">${rm(v)}</td></tr>`).join('')}
   <tr><td><b>Untung kasar</b> <span class="sub">margin ${pct(r.jualan?r.untung/r.jualan:NaN)}</span></td><td class="n"><b>${rm(r.untung)}</b></td></tr>
   ${DB.kosTetap.map(k=>`<tr><td>(−) ${esc(k.nama)}</td><td class="n">${rm(num(k.jumlah)*(k.kekerapan==='bulan'?12:1))}</td></tr>`).join('')}
   <tr><td><b>Untung bersih</b> <span class="sub">margin ${pct(r.jualan?r.bersih/r.jualan:NaN)}</span></td><td class="n"><b class="${r.bersih<0?'neg':'pos'}">${rm(r.bersih)}</b></td></tr></tbody></table></div>
  <div class="card scroll"><h3>Ikut produk</h3><table class="stack"><thead><tr><th>Produk</th><th class="n">Bil.</th><th class="n">Jualan</th><th class="n">Kos</th><th class="n">Untung</th><th class="n">Margin</th></tr></thead><tbody>
   ${prod.map(([id,p])=>`<tr><td>${esc(prodName(id))}</td><td class="n">${p.n}</td><td class="n">${rm(p.jualan)}</td><td class="n">${rm(p.kos)}</td><td class="n">${rm(p.untung)}</td><td class="n">${pct(p.jualan?p.untung/p.jualan:NaN)}</td></tr>`).join('')}</tbody>
   <tfoot><tr><td>Jumlah</td><td class="n">${r.n}</td><td class="n">${rm(r.jualan)}</td><td class="n">${rm(r.kos)}</td><td class="n">${rm(r.untung)}</td><td class="n">${pct(r.jualan?r.untung/r.jualan:NaN)}</td></tr></tfoot></table></div>
  <div class="card scroll"><h3>Ikut bulan</h3><table class="stack"><thead><tr><th>Bulan</th><th class="n">Majlis</th><th class="n">Jualan</th><th class="n">Kos</th><th class="n">Untung kasar</th></tr></thead><tbody>
   ${r.bulan.map((b,i)=>`<tr><td>${BULAN[i]}</td><td class="n">${b.n}</td><td class="n">${rm(b.jualan)}</td><td class="n">${rm(b.kos)}</td><td class="n">${rm(b.untung)}</td></tr>`).join('')}</tbody></table></div>
  <div class="card scroll"><h3>Banding tahun</h3><table class="stack"><thead><tr><th>Tahun</th><th class="n">Majlis</th><th class="n">Jualan</th><th class="n">Untung kasar</th><th class="n">Untung bersih</th></tr></thead><tbody>
   ${cmp.map(([y,x])=>`<tr><td>${esc(y)}</td><td class="n">${x.n}</td><td class="n">${rm(x.jualan)}</td><td class="n">${rm(x.untung)}</td><td class="n">${rm(x.bersih)}</td></tr>`).join('')}</tbody></table></div></main>`}

// ================= Paparan: Data =================
function vData(){return `<main class="wrap grid"><h2>Data & backup</h2>
 <div class="card" id="kadVersi"><h3>Versi & kemas kini</h3>${versiHtml()}
  <div class="toolbar" style="margin:10px 0 0"><button class="btn sky" data-act="semakKini">Semak kemas kini sekarang</button></div>
  <p class="note">Kemas kini dibuat automatik: aplikasi menyemak versi terkini setiap 30 saat dan setiap kali dibuka. F5 atau Ctrl+R juga menyemak dan memuat semula. Tiada muat turun semula diperlukan.</p></div>
 <div class="card"><h3>Folder ${esc(FOLDER())}</h3>${DESK?`<p style="margin-top:0">Semua fail disimpan terus ke <b>Desktop \\ ${esc(FOLDER())}</b> (Gambar, PDF, Excel, Backup). Backup automatik setiap kali tempahan disimpan.</p><button class="btn sm" data-act="bukaFolder">${ic('data')}Buka folder</button>`:canFS&&!isMobile?(DIRSTATE==='sedia'?`<p style="margin-top:0">Folder disambung. PDF, Excel, Gambar dan Backup disimpan terus ke folder <b>${esc(FOLDER())}</b>. Backup dibuat automatik setiap kali tempahan disimpan.</p><button class="btn sm" data-act="buatFolder">Tukar lokasi folder</button>`
   :DIRSTATE==='perlu'?`<p style="margin-top:0">Pelayar minta kebenaran semula untuk tulis ke folder.</p><button class="btn sky" data-act="sambungFolder">Sambung semula folder</button>`
   :`<p style="margin-top:0">Belum ada folder. Pilih lokasi, dan aplikasi akan buat folder <b>${esc(FOLDER())}</b> (Gambar, PDF, Excel, Backup).</p><button class="btn sky" data-act="buatFolder">Pilih lokasi & buat folder</button>`)
   :`<p style="margin-top:0">Di telefon, setiap fail dibuka dengan menu simpan. ${isIOS?'Gambar: <b>Save Image</b> (masuk Photos). PDF/Excel: <b>Save to Files</b> → folder <b>'+esc(FOLDER())+'</b>.':'Gambar boleh disimpan ke <b>Galeri</b>. PDF/Excel masuk ke <b>Files → Download</b>.'}</p><button class="btn sm" data-act="setupBuka">Lihat panduan setup</button>`}
  <div class="toolbar" style="margin:12px 0 0"><button class="btn" data-act="pdf">${ic('dl')}PDF</button><button class="btn" data-act="xlsx">${ic('dl')}Excel</button><button class="btn" data-act="gambar">${ic('dl')}Gambar</button></div></div>
 <div class="card"><h3>Import fail Excel tempahan</h3><p class="note" style="margin-top:0">Pilih fail Excel tempahan dewan (format TEMPAHAN DEWAN: satu sheet setiap tahun, lajur TARIKH, PEMOHON … HARGA PAKEJ, BAYARAN). Kos diisi automatik ikut produk. Tempahan sedia ada pada tarikh & nama yang sama tidak diduplikasi.</p>
  <div class="toolbar" style="margin:0"><button class="btn sky" data-act="impXls">${ic('up')}Import Excel</button><button class="btn" data-act="gantiXls">${ic('up')}Ganti semua tempahan dengan fail Excel</button></div>
  <p class="note">"Ganti semua tempahan" memadam semua tempahan dalam sistem dan memasukkan semula dari fail Excel. Harga kos dan pakej tidak berubah. Guna butang ini jika tarikh tempahan yang diimport sebelum ini lari sehari.</p></div>
 <div class="card"><h3>Backup</h3><p class="note" style="margin-top:0">Data disimpan dalam peranti ini sahaja. Buat backup selalu, dan guna fail backup untuk pindah ke telefon/komputer lain.</p>
  <div class="toolbar"><button class="btn" data-act="expJson">${ic('dl')}Simpan backup (.json)</button><button class="btn" data-act="impJson">${ic('up')}Buka backup</button></div></div>
 <div class="card"><h3>Mula semula</h3><p class="note" style="margin-top:0">Padam semua tempahan dan tetapan. Tidak boleh diundur — simpan backup dulu.</p><button class="btn dan" data-act="reset">${ic('trash')}Padam semua data</button></div>
 <div class="card"><h3>Buku panduan</h3><p class="note" style="margin-top:0">Pautan muat turun EXE, cara pasang, peraturan paparan dan soalan lazim.</p><a class="btn" href="https://geniusdigitaldeveloper.github.io/website-claude-code/sites/kira-dewan/panduan.html" target="_blank" rel="noopener">Buka buku panduan</a></div>
 <p class="sub">Ada ${DB.tempahan.length} tempahan dalam sistem.${DB.dikemaskini?` Data dikemas kini terakhir: ${masaMY(DB.dikemaskini)} (waktu Malaysia).`:''}</p></main>`}

// ================= Simpanan (arkib data) =================
// Butang Simpan utama: data tempahan semasa disimpan sebagai satu simpanan, kemudian data semasa dikosongkan.
// Harga kos, pakej, kos tetap, nama & negeri kekal. Simpanan boleh dibuka semula (baca sahaja), dipulihkan, dimuat turun atau dibuang.
function ringkasTempahan(ts){const r={n:0,jualan:0,kos:0,untung:0,tahun:''};const ys=new Set();
  for(const t of ts||[]){if(t.status==='batal')continue;const c=kira(t);r.n++;r.jualan+=c.jualan;r.kos+=c.kos;r.untung+=c.untung;if(t.tarikh)ys.add(t.tarikh.slice(0,4))}
  const y=[...ys].sort();r.tahun=y.length?(y.length>1?`${y[0]}–${y[y.length-1]}`:y[0]):'';return r}
function snapshot(){const {arkib,...rest}=DB;return JSON.parse(JSON.stringify(rest))}
function openSimpanUtama(){if(VIEW)return toast('Kembali ke data semasa dahulu');
  const r=ringkasTempahan(DB.tempahan);if(!DB.tempahan.length)return toast('Tiada data tempahan untuk disimpan');
  const nama=`Data ${r.tahun||today().slice(0,4)}`;
  $('#dlg').innerHTML=`<div class="dh"><h2>Simpan data</h2><button type="button" class="ib" data-act="tutupDlg" aria-label="Tutup">${ic('x')}</button></div><div class="db">
   <div class="sum"><div><span>Tempahan</span><b>${r.n}</b></div><div><span>Jualan</span><b>${rm(r.jualan)}</b></div><div><span>Kos</span><b>${rm(r.kos)}</b></div><div><span>Untung kasar</span><b class="pos">${rm(r.untung)}</b></div></div>
   <label class="f"><span>Nama simpanan</span><input type="text" id="arkNama" value="${esc(nama)}"></label>
   <p class="sub" style="margin:0">Disimpan pada ${esc(masaMY())} (waktu Malaysia)</p>
   <label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="arkKosong" checked style="width:22px;height:22px"> Kosongkan data semasa selepas simpan (mula data baru)</label>
   <p class="note" style="margin:0">Semua ${DB.tempahan.length} tempahan akan disimpan dalam tab Simpanan. Jika ditanda, data semasa menjadi kosong (RM0). Harga kos dan pakej tidak berubah. Simpanan boleh dibuka semula bila-bila masa.</p></div>
   <div class="df"><div class="sp"></div><button class="btn" data-act="tutupDlg">Batal</button><button class="btn pri" data-act="simpanSah">${ic('save')}Simpan</button></div>`;
  bukaDlg()}
async function simpanArkib(nama,kosongkan){
  const arc={id:uid(),nama:nama||'Simpanan',dibuat:nowMs(),ringkas:ringkasTempahan(DB.tempahan),data:snapshot()};
  DB.arkib=[arc,...(DB.arkib||[])];if(kosongkan)DB.tempahan=[];save();
  try{const blob=new Blob([JSON.stringify(arc)],{type:'application/json'});if(DESK)await DESK.simpan(FOLDER(),'Backup',`Simpanan - ${arc.nama} - ${today()}.json`,await blob.arrayBuffer())}catch(e){}
  return arc}
function vSimpanan(){const L=(VIEW?DB_ASAL:DB).arkib||[];const sem=ringkasTempahan((VIEW?DB_ASAL:DB).tempahan);
  return `<main class="wrap grid"><div class="toolbar"><h2 style="margin:0">Simpanan</h2><div class="sp"></div>${VIEW?'':`<button class="btn pri" data-act="simpanUtama">${ic('save')}Simpan data semasa</button>`}</div>
  <div class="card"><h3>Data semasa</h3><p style="margin:0">${sem.n} tempahan${sem.tahun?` (${esc(sem.tahun)})`:''} • jualan ${rm(sem.jualan)} • untung kasar ${rm(sem.untung)}</p></div>
  ${L.length?L.map(s=>`<div class="card ark ${VIEW&&VIEW.id===s.id?'on':''}"><div class="ark-t"><div><h3 style="margin:0 0 4px">${esc(s.nama)}</h3><div class="sub">Disimpan ${esc(masaMY(s.dibuat))}</div></div>
     <div class="ark-n"><span>${s.ringkas.n} tempahan</span><span>Jualan <b>${rm(s.ringkas.jualan)}</b></span><span>Untung <b class="pos">${rm(s.ringkas.untung)}</b></span></div></div>
    <div class="toolbar" style="margin:12px 0 0"><button class="btn sky" data-act="arkBuka" data-id="${s.id}">Buka</button><button class="btn" data-act="arkMuat" data-id="${s.id}">${ic('dl')}Muat turun</button>
     ${VIEW?'':`<button class="btn" data-act="arkPulih" data-id="${s.id}">Jadikan data semasa</button><button class="btn dan" data-act="arkPadam" data-id="${s.id}">${ic('trash')}Buang</button>`}</div></div>`).join('')
   :`<div class="card empty">Belum ada simpanan. Tekan <b>Simpan</b> di bahagian atas untuk menyimpan data semasa dan mula data baru.</div>`}
  <p class="note">"Buka" memaparkan simpanan dalam mod baca sahaja. "Jadikan data semasa" menggantikan data semasa dengan simpanan itu (data semasa disimpan dahulu secara automatik). Salinan setiap simpanan juga disimpan dalam folder Data Dewan Camar \\ Backup.</p></main>`}
function bukaArkib(id){const asal=VIEW?DB_ASAL:DB;const s=(asal.arkib||[]).find(x=>x.id===id);if(!s)return;
  DB_ASAL=asal;VIEW=s;DB={...JSON.parse(JSON.stringify(s.data)),arkib:asal.arkib,setupDone:true};
  const ys=tahunList();YR=ys.includes(YR)?YR:(ys.find(y=>DB.tempahan.some(t=>(t.tarikh||'').startsWith(y)))||ys[0]);cur='utama';render();toast('Simpanan dibuka: '+s.nama)}
function tutupArkib(){if(!VIEW)return;DB=DB_ASAL;DB_ASAL=null;VIEW=null;const ys=tahunList();YR=ys.includes(today().slice(0,4))?today().slice(0,4):ys[0];render();toast('Kembali ke data semasa')}

// ================= Versi & kemas kini =================
let VSTAT=null,VLOKAL='';
function versiHtml(){const s=VSTAT||{};const kead={terkini:'Terkini',menyemak:'Sedang menyemak…','memuat turun':'Sedang memuat turun versi baru…','dikemas kini':'Baru dikemas kini',gagal:'Gagal menyemak',belum:'Belum disemak'}[s.keadaan]||'-';
  return `<table><tbody><tr><td>Versi aplikasi</td><td class="n"><b>${esc(VLOKAL||'-')}</b></td></tr>${DESK?`<tr><td>Versi EXE</td><td class="n">${esc(s.exe||'-')}</td></tr>`:''}
   <tr><td>Status</td><td class="n ${s.keadaan==='gagal'?'neg':s.keadaan==='terkini'?'pos':''}">${kead}</td></tr>
   <tr><td>Semakan terakhir</td><td class="n">${s.semakan?esc(masaMY(s.semakan)):'-'}</td></tr>
   ${s.ralat?`<tr><td>Sebab gagal</td><td class="n neg">${esc(s.ralat)}</td></tr>`:''}</tbody></table>`}
async function muatVersi(){try{VLOKAL=(await (await fetch('version.json?t='+Date.now(),{cache:'no-store'})).json()).v}catch(e){}
  if(DESK&&DESK.statusKemaskini){try{VSTAT=await DESK.statusKemaskini()}catch(e){}}
  const k=$('#kadVersi table');if(k)k.outerHTML=versiHtml();
  // beritahu bila aplikasi baru dikemas kini
  try{const lama=localStorage.getItem('kiraDewan.versi');if(VLOKAL&&lama&&lama!==VLOKAL)toast('Aplikasi dikemas kini ke versi '+VLOKAL);if(VLOKAL)localStorage.setItem('kiraDewan.versi',VLOKAL)}catch(e){}}
async function semakKini(){toast('Menyemak versi terkini…');
  if(DESK&&DESK.kemaskini){try{VSTAT=await DESK.kemaskini()}catch(e){}await muatVersi();
    toast(VSTAT&&VSTAT.keadaan==='gagal'?'Gagal menyemak: '+(VSTAT.ralat||'tiada internet'):VSTAT&&VSTAT.keadaan==='dikemas kini'?'Versi baru dipasang. Memuat semula…':'Aplikasi sudah versi terkini');return}
  try{const v=(await (await fetch('version.json?t='+Date.now(),{cache:'no-store'})).json()).v;if(v!==VLOKAL){location.reload();return}toast('Aplikasi sudah versi terkini')}catch(e){toast('Gagal menyemak: tiada internet')}}

// ================= Import / Eksport =================
function download(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function exportXlsx(){if(!window.XLSX)return toast('Modul Excel belum dimuat. Cuba lagi.');
  const wb=XLSX.utils.book_new();
  const rows=DB.tempahan.slice().sort((a,b)=>(a.tarikh||'').localeCompare(b.tarikh||'')).map(t=>{const c=kira(t);return {Tarikh:fdate(t.tarikh),Hari:hari(t.tarikh),Pemohon:t.pemohon,Telefon:t.telefon,Produk:prodName(t.produkId),'Pengantin/Masa':t.pengantin,Pax:num(t.pax),'Harga Pakej':num(t.harga),'Add-on':(t.addon||[]).reduce((a,x)=>a+num(x.harga),0),Diskaun:num(t.diskaun),Jualan:c.jualan,
    ...Object.fromEntries((t.kos||[]).map(l=>['Kos: '+l.nama,Math.round(kosBaris(l,t)*100)/100])),'Jumlah Kos':c.kos,Untung:c.untung,'Margin %':isFinite(c.margin)?+(c.margin*100).toFixed(1):'',Dibayar:c.dibayar,Baki:c.baki,Status:t.status,Catatan:t.catatan}});
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),'Tempahan');
  const ys=tahunList().sort();const sum=[];
  for(const y of ys){const r=ringkas(y);sum.push({Tahun:y,Majlis:r.n,Jualan:r.jualan,'Kos Majlis':r.kos,'Untung Kasar':r.untung,'Kos Tetap':r.tetap,'Untung Bersih':r.bersih,'Baki Belum Bayar':r.baki})}
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(sum),'Ringkasan');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(DB.kos.map(k=>({Kos:k.nama,Jenis:JENIS_KOS[k.jenis],Nilai:k.nilai}))),'Senarai Kos');
  const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});return simpan('excel',`Tempahan & Laporan ${today()}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))}

function xDate(v,yr){if(v==null||v==='')return '';if(v instanceof Date&&!isNaN(v))return new Date(v.getTime()-v.getTimezoneOffset()*6e4).toISOString().slice(0,10);
  if(typeof v==='number'){const d=XLSX.SSF.parse_date_code(v);return d?`${d.y}-${String(d.m).padStart(2,'0')}-${String(d.d).padStart(2,'0')}`:''}
  const m=String(v).match(/(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*\.?(\d{4,5})/);if(m){let y=m[3];if(y.length===5)y=y.slice(0,1)+y.slice(2);return `${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}return ''}
function xMoney(v){if(v==null)return 0;if(typeof v==='number')return v;const s=String(v);if(s.includes('/'))return 0;return (s.match(/\d[\d,]*(\.\d+)?/g)||[]).reduce((a,n)=>a+parseFloat(n.replace(/,/g,'')),0)}
function xHas(v){if(v==null)return null;const s=String(v).trim().toLowerCase();if(!s||s==='-')return false;return !/sendiri|luar|shj/.test(s)}
function xUnits(v){if(v==null||v==='')return 0;if(typeof v==='number')return 1;const s=String(v).toLowerCase().trim();if(s==='-'||s.includes('nikah'))return 0;
  const m=s.match(/(\d+)\s*(unit|homestay)/)||s.match(/^(\d)$/);return m?+m[1]:1}
function ensureProduk(nama,base){let p=DB.produk.find(x=>x.nama.toLowerCase()===nama.toLowerCase());if(!p){const d=defaults(),q=d.produk.find(x=>x.nama===base);
  p={id:uid(),nama,harga:q?q.harga:0,kos:q?q.kos.map(id=>{const kn=d.kos.find(k=>k.id===id).nama;const mine=DB.kos.find(k=>k.nama===kn);return mine&&mine.id}).filter(Boolean):[]};DB.produk.push(p)}return p}
let GANTI=false;
function importXls(file){const rd=new FileReader();rd.onload=e=>{try{
  // Tarikh dibaca sebagai nombor siri Excel (bukan objek Date) supaya tidak lari sehari ikut zon waktu
  const wb=XLSX.read(e.target.result,{type:'array',cellDates:false});let added=0,skip=0;if(GANTI){DB.tempahan=[];GANTI=false}
  const pKP=ensureProduk('Kahwin Pakej Penuh','Kahwin Pakej Penuh'),pDS=ensureProduk('Kahwin Dewan Sahaja','Kahwin Dewan Sahaja'),pG=ensureProduk('Graduasi','Graduasi'),pP=ensureProduk('Program / NGO / Jabatan','Program / NGO / Jabatan');
  for(const name of wb.SheetNames){const ws=wb.Sheets[name];const A=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null});
    const hdr=(A[2]||[]).map(x=>String(x||'').toUpperCase());if(!hdr[0]||!hdr[0].includes('TARIKH'))continue;
    const hasDisc=hdr.some(h=>h.includes('DISKAUN'));
    for(let r=4;r<A.length;r++){const R=A[r];const g=c=>R['ABCDEFGHIJKLMNOPQRSTUVWXY'.indexOf(c)];
      const pem=g('C');if(!pem||/SUB TOTAL/i.test(String(g('A'))))continue;const tarikh=xDate(g('A'));if(!tarikh)continue;
      const pemohon=String(pem).trim();
      if(DB.tempahan.some(t=>t.tarikh===tarikh&&t.pemohon===pemohon)){skip++;continue}
      const harga=typeof g('P')==='number'?g('P'):0,pax=typeof g('O')==='number'?g('O'):'';
      const txt=`${g('E')||''} ${pemohon}`.toLowerCase(),pas=String(g('F')||'').includes('&');
      let prod;if(!/kursus/.test(txt)&&(pas||/kahwin|kawin|khawin|menantu|full pakej/.test(txt)))prod=harga>=12000?pKP:pDS;else if(/gr?a?duasi|gtraduasi/.test(txt))prod=pG;else prod=pP;
      const full=prod===pKP;const flag=c=>{const h=xHas(g(c));return h===null?full:h};
      const kos=prod.kos.map(id=>DB.kos.find(k=>k.id===id)).filter(Boolean).map(k=>lineFromKos(k)).filter(l=>{
        if(/^katering/i.test(l.nama))return flag('I');if(/^bridal/i.test(l.nama))return flag('J');if(/^dj/i.test(l.nama))return flag('K');
        if(/^homestay/i.test(l.nama)){l.kuantiti=xUnits(g('L'));return l.kuantiti>0}return true});
      const bay=[];const add=(j,v,d)=>{const m=xMoney(v);if(m)bay.push({jenis:j,jumlah:m,tarikh:xDate(d)})};
      add('Deposit',g('Q'),g('R'));add('Bayaran ke-2',g('S'),g('U'));add('Bayaran ke-2',g('T'),g('U'));add('Bayaran penuh',g('V'),g('W'));
      const y=String(g('Y')||'').toLowerCase();let status=/selesai/.test(y)||tarikh<today()?'selesai':'tempah';if(/cancel|batal/.test(y)&&!/deposit/.test(y))status='batal';
      DB.tempahan.push({id:uid(),dibuat:nowMs(),dikemaskini:nowMs(),tarikh,pemohon,telefon:String(g('D')||''),produkId:prod.id,pengantin:String(g('F')||''),tema:String(g('G')||''),pax,harga,
        diskaun:hasDisc?xMoney(g('X')):0,status,catatan:[g('E'),g('N')?'Add-on: '+g('N'):''].filter(Boolean).join(' • '),addon:[],bayaran:bay,kos});added++}}
  save();const ys=tahunList();YR=ys.includes(YR)?YR:ys[0];render();toast(`${added} tempahan diimport${skip?`, ${skip} sudah ada`:''}`)}
  catch(err){console.error(err);toast('Gagal baca fail Excel: '+err.message)}};rd.readAsArrayBuffer(file)}


// ================= Folder "Data <nama dewan>" =================
const FOLDER=()=>'Data Dewan Camar';
const SUB={gambar:'Gambar',pdf:'PDF',excel:'Excel',backup:'Backup'};
const canFS='showDirectoryPicker' in window;
const isMobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform));
const isIOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform));
let DIR=null,DIRSTATE='tiada';
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('kiraDewanFS',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function idbGet(k){try{const d=await idb();return await new Promise(r=>{const q=d.transaction('h').objectStore('h').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)})}catch(e){return null}}
async function idbSet(k,v){try{const d=await idb();await new Promise(r=>{const t=d.transaction('h','readwrite');t.objectStore('h').put(v,k);t.oncomplete=r;t.onerror=r})}catch(e){}}
async function dirOK(ask){if(!DIR)return false;try{const o={mode:'readwrite'};let p=await DIR.queryPermission(o);if(p!=='granted'&&ask)p=await DIR.requestPermission(o);DIRSTATE=p==='granted'?'sedia':'perlu';return p==='granted'}catch(e){return false}}
async function writeFile(sub,name,blob){let d=DIR;if(sub)d=await DIR.getDirectoryHandle(SUB[sub],{create:true});const fh=await d.getFileHandle(name,{create:true});const w=await fh.createWritable();await w.write(blob);await w.close()}
const backupBlob=()=>new Blob([JSON.stringify(DB,null,1)],{type:'application/json'});
async function setupFolder(){
  if(!canFS)return false;
  try{const parent=await window.showDirectoryPicker({id:'kiraDewan',mode:'readwrite',startIn:'desktop'});
    DIR=await parent.getDirectoryHandle(FOLDER(),{create:true});
    for(const s of Object.values(SUB))await DIR.getDirectoryHandle(s,{create:true});
    await idbSet('dir',DIR);DIRSTATE='sedia';
    await writeFile('','BACA SAYA.txt',new Blob([`Folder ${FOLDER()}\r\n\r\nDibuat oleh aplikasi Kira Dewan.\r\n- Gambar : ringkasan laporan (PNG)\r\n- PDF    : laporan jualan, kos & untung\r\n- Excel  : senarai tempahan & ringkasan\r\n- Backup : salinan data aplikasi (buka semula melalui tab Data > Buka backup)\r\n`],{type:'text/plain'}));
    await writeFile('backup','backup-terkini.json',backupBlob());
    DB.setupDone=true;save();toast(`Folder "${FOLDER()}" siap dibuat`);return true}
  catch(e){if(e.name!=='AbortError')toast('Tak dapat buat folder: '+e.message);return false}}
async function autoBackup(){if(DESK){try{await DESK.simpan(FOLDER(),'Backup','backup-terkini.json',await backupBlob().arrayBuffer());await DESK.simpan(FOLDER(),'Backup',`backup-${today()}.json`,await backupBlob().arrayBuffer())}catch(e){}return}if(DIR&&await dirOK(false)){try{await writeFile('backup','backup-terkini.json',backupBlob());await writeFile('backup',`backup-${today()}.json`,backupBlob())}catch(e){}}}
const DESK=window.kiraDesktop||null;
async function simpan(sub,name,blob){
  const full=`${FOLDER()} - ${name}`;
  if(DESK){try{const p=await DESK.simpan(FOLDER(),SUB[sub],name,await blob.arrayBuffer());return toast('Disimpan: '+p)}catch(e){toast('Gagal simpan: '+e.message);return}}
  if(DIR&&await dirOK(true)){try{await writeFile(sub,name,blob);return toast(`Disimpan: ${FOLDER()} / ${SUB[sub]} / ${name}`)}catch(e){}}
  const file=new File([blob],full,{type:blob.type||'application/octet-stream'});
  if(isMobile&&navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:full});return toast(sub==='gambar'?'Pilih "Simpan Imej / Save Image" untuk masuk Galeri':'Pilih "Simpan ke Fail / Save to Files"')}
    catch(e){if(e.name==='AbortError')return}}
  download(full,blob);toast('Dimuat turun: '+full)}
(async()=>{if(DESK){try{await DESK.sediakan(FOLDER());DIRSTATE='sedia'}catch(e){}return}DIR=await idbGet('dir');if(DIR){DIRSTATE=(await dirOK(false))?'sedia':'perlu'};if(cur==='data')render()})();

// ---- PDF laporan ----
async function exportPdf(){if(!window.jspdf)return toast('Modul PDF belum dimuat. Cuba lagi.');
  const {jsPDF}=window.jspdf,doc=new jsPDF({unit:'pt',format:'a4'}),r=ringkas(YR),W=doc.internal.pageSize.getWidth();
  const R=v=>rm(v).replace('−','-');const P=v=>pct(v);
  doc.setFillColor(16,34,58);doc.rect(0,0,W,96,'F');doc.setTextColor(255);doc.setFont('helvetica','bold');doc.setFontSize(18);
  doc.text(`${DB.nama||'Dewan'} - Laporan ${YR}`,40,40);doc.setFont('helvetica','normal');doc.setFontSize(10);doc.text(`Jualan, kos & untung  |  Dicetak ${masaMY()} (waktu Malaysia)`,40,58);
  doc.setFontSize(11);doc.text(`Untung bersih: ${R(r.bersih)}     Jualan: ${R(r.jualan)}     Majlis: ${r.n}`,40,80);
  const th={headStyles:{fillColor:[16,34,58],textColor:255},styles:{fontSize:9},columnStyles:{}};
  const body=[['Jualan (harga + add-on - diskaun)',R(r.jualan)],...Object.entries(r.kosItem).sort((a,b)=>b[1]-a[1]).map(([n,v])=>['(-) '+n,R(v)]),
    [{content:`Untung kasar (margin ${P(r.jualan?r.untung/r.jualan:NaN)})`,styles:{fontStyle:'bold'}},{content:R(r.untung),styles:{fontStyle:'bold'}}],
    ...DB.kosTetap.map(k=>['(-) '+k.nama,R(num(k.jumlah)*(k.kekerapan==='bulan'?12:1))]),
    [{content:`Untung bersih (margin ${P(r.jualan?r.bersih/r.jualan:NaN)})`,styles:{fontStyle:'bold',fillColor:[223,243,232]}},{content:R(r.bersih),styles:{fontStyle:'bold',fillColor:[223,243,232]}}]];
  doc.autoTable({...th,startY:116,head:[['Untung rugi '+YR,'RM']],body,columnStyles:{1:{halign:'right'}}});
  const prod=Object.entries(r.produk).sort((a,b)=>b[1].jualan-a[1].jualan);
  doc.autoTable({...th,startY:doc.lastAutoTable.finalY+18,head:[['Produk','Bil.','Jualan','Kos','Untung','Margin']],
    body:[...prod.map(([id,p])=>[prodName(id),p.n,R(p.jualan),R(p.kos),R(p.untung),P(p.jualan?p.untung/p.jualan:NaN)]),[{content:'Jumlah',styles:{fontStyle:'bold'}},r.n,R(r.jualan),R(r.kos),R(r.untung),P(r.jualan?r.untung/r.jualan:NaN)]],
    columnStyles:{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'},5:{halign:'right'}}});
  doc.autoTable({...th,startY:doc.lastAutoTable.finalY+18,head:[['Bulan','Majlis','Jualan','Kos','Untung kasar']],
    body:r.bulan.map((b,i)=>[BULAN[i],b.n,R(b.jualan),R(b.kos),R(b.untung)]),columnStyles:{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'}}});
  const ts=DB.tempahan.filter(t=>aktif(t)&&(t.tarikh||'').startsWith(YR)).sort((a,b)=>a.tarikh.localeCompare(b.tarikh));
  doc.addPage();doc.setTextColor(16,34,58);doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text(`Senarai tempahan ${YR}`,40,44);
  doc.autoTable({...th,startY:58,head:[['Tarikh','Pemohon','Produk','Pax','Jualan','Kos','Untung','Baki']],styles:{fontSize:8},
    body:ts.map(t=>{const c=kira(t);return [fdate(t.tarikh),t.pemohon,prodName(t.produkId),num(t.pax)||'',R(c.jualan),R(c.kos),R(c.untung),c.baki?R(c.baki):'-']}),
    columnStyles:{3:{halign:'right'},4:{halign:'right'},5:{halign:'right'},6:{halign:'right'},7:{halign:'right'}}});
  await simpan('pdf',`Laporan ${YR}.pdf`,doc.output('blob'))}

// ---- Gambar ringkasan (PNG) ----
async function exportGambar(){if(!window.html2canvas)return toast('Modul gambar belum dimuat. Cuba lagi.');
  const r=ringkas(YR),prod=Object.entries(r.produk).sort((a,b)=>b[1].untung-a[1].untung),mx=Math.max(1,...r.bulan.map(b=>b.jualan));
  const el=document.createElement('div');
  el.style.cssText='position:fixed;left:-10000px;top:0;width:1080px;padding:56px;background:#10223a;color:#fff;font-family:Inter,system-ui,sans-serif;color-scheme:light';
  el.innerHTML=`<img src="logo-192.png" style="width:96px;height:96px;float:right"><div style="font:700 34px Outfit,Inter,sans-serif">${esc(DB.nama||'Dewan')}</div><div style="color:#a9c7e2;font-size:20px;margin-bottom:28px">Ringkasan jualan, kos & untung ${esc(YR)}</div>
   <div style="color:#a9c7e2;font-size:20px">Untung bersih</div><div style="font:700 88px/1 Outfit,Inter,sans-serif;margin:6px 0 28px">${rm(r.bersih)}</div>
   <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:28px">${[['Jualan',rm(r.jualan)],['Kos majlis',rm(r.kos)],['Untung kasar',rm(r.untung)],['Majlis',r.n]].map(([l,v])=>`<div style="background:#1b3556;border-radius:14px;padding:16px"><div style="color:#a9c7e2;font-size:17px">${l}</div><div style="font:700 30px Outfit,Inter,sans-serif">${v}</div></div>`).join('')}</div>
   <div style="background:#fff;color:#10223a;border-radius:18px;padding:24px;margin-bottom:20px"><div style="font:700 22px Outfit,Inter,sans-serif;margin-bottom:12px">Jualan setiap bulan</div>
    ${r.bulan.map((b,i)=>`<div style="display:grid;grid-template-columns:56px 1fr 130px;gap:10px;align-items:center;font-size:17px;margin:5px 0"><span>${BULAN[i]}</span><div style="height:20px;background:#eaf4fb;border-radius:6px"><div style="height:20px;width:${b.jualan/mx*100}%;background:#4fb3e8;border-radius:6px"></div></div><span style="text-align:right">${b.jualan?rm(b.jualan):'-'}</span></div>`).join('')}</div>
   <div style="background:#fff;color:#10223a;border-radius:18px;padding:24px"><div style="font:700 22px Outfit,Inter,sans-serif;margin-bottom:10px">Ikut produk</div>
    ${prod.map(([id,p])=>`<div style="display:flex;justify-content:space-between;font-size:18px;padding:8px 0;border-bottom:1px solid #dbe3ec"><span>${esc(prodName(id))} (${p.n})</span><span><b>${rm(p.untung)}</b> untung dari ${rm(p.jualan)}</span></div>`).join('')}</div>
   <div style="color:#a9c7e2;font-size:15px;margin-top:20px">Dijana ${masaMY()} (waktu Malaysia) • Kira Dewan</div>`;
  document.body.appendChild(el);
  try{const cv=await html2canvas(el,{backgroundColor:"#10223a",scale:1});const blob=await new Promise(r=>cv.toBlob(r,'image/png'));await simpan('gambar',`Ringkasan ${YR}.png`,blob)}
  finally{el.remove()}}

// ---- Skrin setup pertama ----
function setupDesk(){return `<div class="dh"><h2>Selamat datang ke Kira Dewan</h2></div><div class="db">
   <div class="card"><h3>1. Nama dewan</h3><input type="text" id="setNama" value="${esc(DB.nama)}" aria-label="Nama dewan"><p class="note">Folder data: <b>Desktop \\ <span id="setFolder">${esc(FOLDER())}</span></b></p><div style="margin-top:12px"><label class="f"><span>Negeri</span><select data-set="negeri" aria-label="Negeri">${NEGERI.map(n=>`<option ${n===negeri()?'selected':''}>${n}</option>`).join('')}</select></label><p class="note" style="margin:8px 0 0">Tarikh dan masa ikut waktu Malaysia (GMT+8). Kalendar ikut negeri: ${HUJUNG_JUMAAT.includes(negeri())?'minggu bermula Ahad, hujung minggu Jumaat & Sabtu':'minggu bermula Isnin, hujung minggu Sabtu & Ahad'}.</p></div></div>
   <div class="card"><h3>2. Folder data (automatik)</h3><p style="margin-top:0">Folder <b>${esc(FOLDER())}</b> sudah dibuat di <b>Desktop</b>, dengan sub-folder Gambar, PDF, Excel dan Backup. Semua fail disimpan terus ke situ. Backup dibuat automatik setiap kali tempahan disimpan.</p>
    <button class="btn" data-act="bukaFolder">${ic('data')}Buka folder</button></div>
   <div class="card"><h3>3. Data tempahan (pilihan)</h3><p style="margin-top:0" class="note">Ada fail Excel tempahan? Import sekarang atau kemudian di tab Data.</p><button class="btn" data-act="impXls">${ic('up')}Import Excel</button></div>
  </div><div class="df"><div class="sp"></div><button class="btn pri" data-act="setupSiap">Mula guna</button></div>`}
function openSetup(){const d=$('#dlg');
  const desk=canFS&&!isMobile;
  d.innerHTML=DESK?setupDesk():`<div class="dh"><h2>Selamat datang ke Kira Dewan</h2></div><div class="db">
   <div class="card"><h3>1. Nama dewan</h3><input type="text" id="setNama" value="${esc(DB.nama)}" aria-label="Nama dewan"><p class="note">Folder data: <b id="setFolder">${esc(FOLDER())}</b></p><div style="margin-top:12px"><label class="f"><span>Negeri</span><select data-set="negeri" aria-label="Negeri">${NEGERI.map(n=>`<option ${n===negeri()?'selected':''}>${n}</option>`).join('')}</select></label><p class="note" style="margin:8px 0 0">Tarikh dan masa ikut waktu Malaysia (GMT+8). Kalendar ikut negeri: ${HUJUNG_JUMAAT.includes(negeri())?'minggu bermula Ahad, hujung minggu Jumaat & Sabtu':'minggu bermula Isnin, hujung minggu Sabtu & Ahad'}.</p></div></div>
   <div class="card"><h3>2. Folder data</h3>
    ${desk?`<p style="margin-top:0">Pilih lokasi (cadangan: <b>Desktop</b>). Aplikasi akan terus buat folder ini, dan semua fail selepas ini disimpan ke situ secara automatik:</p>
      <pre style="background:var(--soft);padding:12px;border-radius:10px;margin:0 0 12px">${esc(FOLDER())}/\n  Gambar/   ringkasan (PNG)\n  PDF/      laporan\n  Excel/    tempahan & ringkasan\n  Backup/   salinan data (auto)</pre>
      <button class="btn sky" data-act="buatFolder">${ic('data')}Pilih lokasi & buat folder</button> <span id="folderOk" class="note"></span>`
    :`<p style="margin-top:0">Telefon tidak membenarkan aplikasi web membuat folder sendiri. Jadi setiap fail akan dibuka dengan menu simpan telefon:</p>
      <ul style="margin:0;padding-left:20px;line-height:1.7">${isIOS?`<li><b>Gambar</b>: pilih <b>Save Image</b>, dan gambar masuk ke <b>Photos</b></li><li><b>PDF / Excel / Backup</b>: pilih <b>Save to Files</b> → buat folder <b>${esc(FOLDER())}</b> (kali pertama sahaja) → Save</li>`
        :`<li><b>Gambar</b>: pilih <b>Simpan ke Galeri / Photos</b>, atau ia masuk ke folder Download dan nampak dalam Galeri</li><li><b>PDF / Excel / Backup</b>: disimpan dalam <b>Files → Download</b>, dengan nama bermula "${esc(FOLDER())} - …"</li>`}</ul>
      <p><button class="btn sky" data-act="backupPertama">${ic('dl')}Simpan backup pertama sekarang</button></p>`}
   </div>
   <div class="card"><h3>3. Data tempahan (pilihan)</h3><p style="margin-top:0" class="note">Ada fail Excel tempahan? Import sekarang atau kemudian di tab Data.</p><button class="btn" data-act="impXls">${ic('up')}Import Excel</button></div>
  </div><div class="df"><div class="sp"></div><button class="btn pri" data-act="setupSiap">Mula guna</button></div>`;
  d.showModal()}

// ================= Pop-up dengan animasi (fade + skala, gaya iOS) =================
function bukaDlg(){const d=$('#dlg');d.classList.remove('tutup');if(!d.open)d.showModal()}
function tutupDlg(){const d=$('#dlg');if(!d.open)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){d.close();return}
  d.classList.add('tutup');const done=()=>{d.classList.remove('tutup');if(d.open)d.close()};d.addEventListener('animationend',done,{once:true});setTimeout(done,400)}

// ================= Acara =================
document.addEventListener('click',e=>{const cd=e.target.closest('.cal-d[data-hari]');if(cd)return infoHari(cd.dataset.hari);
  const b=e.target.closest('button,tr[data-edit]');if(!b)return;
  if(b.dataset.tab)return go(b.dataset.tab);
  if(b.dataset.edit)return openForm(b.dataset.edit);
  const a=b.dataset.act;
  if(b.dataset.add&&ED){const k=b.dataset.add;
    if(k==='kos'){const id=$('#addKosSel').value,kk=DB.kos.find(x=>x.id===id);ED.kos.push(kk?lineFromKos(kk):{nama:'',jenis:'majlis',nilai:0,kuantiti:1})}
    else if(k==='addon')ED.addon.push({nama:'',harga:''});else ED.bayaran.push({jenis:ED.bayaran.length?'Bayaran ke-2':'Deposit',tarikh:today(),jumlah:''});
    return drawForm(!DB.tempahan.some(t=>t.id===ED.id))}
  if(b.dataset.del&&ED){ED[b.dataset.del].splice(+b.dataset.i,1);return drawForm(!DB.tempahan.some(t=>t.id===ED.id))}
  if(b.dataset.sadd){const k=b.dataset.sadd;
    if(k==='kos')DB.kos.push({id:uid(),nama:'',jenis:'majlis',nilai:''});
    if(k==='produk')DB.produk.push({id:uid(),nama:'Pakej baru',harga:'',kos:[]});
    if(k==='kosTetap')DB.kosTetap.push({id:uid(),nama:'',jumlah:'',kekerapan:'bulan'});save();return render()}
  if(b.dataset.sdel){const k=b.dataset.sdel,i=+b.dataset.i;
    if(k==='produk'&&DB.tempahan.some(t=>t.produkId===DB.produk[i].id))return toast('Produk ini ada tempahan. Tukar produk tempahan itu dulu.');
    const gone=DB[k].splice(i,1)[0];if(k==='kos')DB.produk.forEach(p=>p.kos=p.kos.filter(x=>x!==gone.id));save();render();return toast('Dibuang')}
  switch(a){
   case 'semakKini':return semakKini();
   case 'simpanUtama':return openSimpanUtama();
   case 'baruPada':{const s=b.dataset.tarikh;const d=$('#dlg');d.classList.remove('tutup');d.close();return openForm(null,s)}
   case 'tutupDlg':return tutupDlg();
   case 'simpanSah':{const nm=($('#arkNama').value||'').trim()||'Simpanan';const k=$('#arkKosong').checked;tutupDlg();
     simpanArkib(nm,k).then(()=>{cur='simpanan';render();toast(k?`Disimpan sebagai "${nm}". Data semasa kini kosong.`:`Disimpan sebagai "${nm}".`)});return}
   case 'arkBuka':return bukaArkib(b.dataset.id);
   case 'arkTutup':return tutupArkib();
   case 'arkMuat':{const s=((VIEW?DB_ASAL:DB).arkib||[]).find(x=>x.id===b.dataset.id);if(s)simpan('backup',`Simpanan - ${s.nama}.json`,new Blob([JSON.stringify(s,null,1)],{type:'application/json'}));return}
   case 'arkPulih':{if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Pasti? Tekan sekali lagi';return}
     const s=(DB.arkib||[]).find(x=>x.id===b.dataset.id);if(!s)return;
     (DB.tempahan.length?simpanArkib('Auto-simpan sebelum pulih',false):Promise.resolve()).then(()=>{DB.tempahan=JSON.parse(JSON.stringify(s.data.tempahan||[]));save();cur='utama';
       const ys=tahunList();YR=ys.find(y=>DB.tempahan.some(t=>(t.tarikh||'').startsWith(y)))||ys[0];render();toast(`"${s.nama}" kini data semasa`)});return}
   case 'arkPadam':{if(b.dataset.ok!=='1'){b.dataset.ok='1';b.innerHTML=ic('trash')+'Pasti? Tekan sekali lagi';return}
     DB.arkib=(DB.arkib||[]).filter(x=>x.id!==b.dataset.id);save();render();return toast('Simpanan dibuang')}
   case 'baru':if(VIEW)return toast('Simpanan ini baca sahaja. Kembali ke data semasa untuk tambah tempahan.');return openForm();
   case 'papSenarai':PAPAR='senarai';return render();
   case 'papKalendar':PAPAR='kalendar';return render();
   case 'blnPrev':case 'blnNext':{const [y,m]=BLN.split('-').map(Number);const d=new Date(Date.UTC(y,m-1+(a==='blnNext'?1:-1),1));BLN=`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}`;return render()}
   case 'blnIni':BLN=today().slice(0,7);return render();
   case 'tutup':ED=null;return tutupDlg();
   case 'simpan':{if(!ED.pemohon.trim())return toast('Isi nama pemohon');if(!ED.tarikh)return toast('Isi tarikh majlis');
     ED.dikemaskini=nowMs();if(!ED.dibuat)ED.dibuat=ED.dikemaskini;
     const i=DB.tempahan.findIndex(t=>t.id===ED.id);if(i>=0)DB.tempahan[i]=ED;else DB.tempahan.push(ED);
     const y=ED.tarikh.slice(0,4);save();autoBackup();ED=null;tutupDlg();YR=y;render();return toast('Tempahan disimpan')}
   case 'padam':{if(b.dataset.ok!=='1'){b.dataset.ok='1';b.innerHTML=ic('trash')+'Tekan sekali lagi untuk padam';return}
     DB.tempahan=DB.tempahan.filter(t=>t.id!==ED.id);save();ED=null;tutupDlg();render();return toast('Tempahan dipadam')}
   case 'salin':{ED=JSON.parse(JSON.stringify(ED));ED.id=uid();ED.bayaran=[];ED.status='tempah';ED.dibuat=null;ED.dikemaskini=null;ED.pemohon+=' (salinan)';return drawForm(true)}
   case 'ikutProduk':{const p=DB.produk.find(x=>x.id===ED.produkId);if(p){ED.kos=p.kos.map(id=>DB.kos.find(k=>k.id===id)).filter(Boolean).map(k=>lineFromKos(k))}return drawForm(!DB.tempahan.some(t=>t.id===ED.id))}
   case 'xlsx':return exportXlsx();
   case 'pdf':return exportPdf();
   case 'gambar':return exportGambar();
   case 'print':return window.print();
   case 'expJson':return simpan('backup',`backup-${today()}.json`,backupBlob());
   case 'buatFolder':return setupFolder().then(ok=>{const s=$('#folderOk');if(ok&&s)s.textContent='✓ Folder siap: '+FOLDER();if(cur==='data')render()});
   case 'sambungFolder':return dirOK(true).then(ok=>{toast(ok?'Folder disambung semula':'Kebenaran tidak diberi');render()});
   case 'backupPertama':return simpan('backup',`backup-${today()}.json`,backupBlob());
   case 'bukaFolder':return DESK&&DESK.sediakan(FOLDER()).then(()=>DESK.buka(FOLDER()));
   case 'setupSiap':{DB.setupDone=true;save();if(DESK)DESK.sediakan(FOLDER());tutupDlg();return render()}
   case 'setupBuka':return openSetup();
   case 'impJson':return $('#fileJson').click();
   case 'impXls':if(VIEW)return toast('Kembali ke data semasa dahulu');GANTI=false;return $('#fileXls').click();
   case 'gantiXls':{if(b.dataset.ok!=='1'){b.dataset.ok='1';b.innerHTML=ic('up')+'Pasti? Tekan sekali lagi dan pilih fail';return}GANTI=true;return $('#fileXls').click()}
   case 'reset':{if(b.dataset.ok!=='1'){b.dataset.ok='1';b.innerHTML=ic('trash')+'Pasti? Tekan sekali lagi';return}DB=defaults();save();render();return toast('Semua data dipadam')}
  }});
document.addEventListener('input',e=>{const el=e.target;
  if(el.dataset.k&&ED){ED[el.dataset.k]=el.value;if(el.dataset.k==='status'){$('#sum').innerHTML=sumHtml(kira(ED));return}if(el.dataset.k==='produkId'){const p=DB.produk.find(x=>x.id===el.value);if(p){if(!num(ED.harga))ED.harga=p.harga;ED.kos=p.kos.map(id=>DB.kos.find(k=>k.id===id)).filter(Boolean).map(k=>lineFromKos(k))}return drawForm(!DB.tempahan.some(t=>t.id===ED.id))}return liveSum()}
  if(el.dataset.arr&&ED){ED[el.dataset.arr][+el.dataset.i][el.dataset.f]=el.value;if(el.dataset.f==='jenis'&&el.dataset.arr==='kos')return drawForm(!DB.tempahan.some(t=>t.id===ED.id));return liveSum()}
  if(el.dataset.set){if(el.dataset.set==='negeri'){DB.negeri=el.value;save();jam();if(!$('#dlg').open)render();return}if(el.dataset.set==='nama'){DB.nama=el.value;nav()}else DB[el.dataset.set][+el.dataset.i][el.dataset.f]=el.value;save()}
  if(el.dataset.pk){const p=DB.produk[+el.dataset.pk];p.kos=el.checked?[...new Set([...p.kos,el.value])]:p.kos.filter(x=>x!==el.value);save()}
  if(el.id==='setNama'){DB.nama=el.value;save();nav();const f=$('#setFolder');if(f)f.textContent=FOLDER();return}
  if(el.id==='q'){FILTER.q=el.value;const pos=el.selectionStart;render();const q=$('#q');q.focus();q.setSelectionRange(pos,pos)}});
document.addEventListener('change',e=>{const el=e.target;
  if(el.id==='yr'){YR=el.value;render()}if(el.id==='fs'){FILTER.status=el.value;render()}if(el.id==='fp'){FILTER.produk=el.value;render()}
  if(el.dataset.set&&el.dataset.f==='jenis')render();
  if(el.id==='fileJson'&&el.files[0]){const rd=new FileReader();rd.onload=()=>{try{const d=JSON.parse(rd.result);if(!d.kos||!d.tempahan)throw new Error('bukan fail backup');DB=d;save();YR=tahunList()[0];render();toast('Backup dibuka')}catch(err){toast('Fail tidak sah: '+err.message)}};rd.readAsText(el.files[0]);el.value=''}
  if(el.id==='fileXls'&&el.files[0]){if(!window.XLSX){toast('Modul Excel belum dimuat');return}importXls(el.files[0]);el.value=''}});
$('#dlg').addEventListener('cancel',e=>{e.preventDefault();ED=null;tutupDlg()});
document.addEventListener('keydown',e=>{const cdk=e.target.closest&&e.target.closest('.cal-d[data-hari]');if(cdk&&(e.key==='Enter'||e.key===' ')){e.preventDefault();return infoHari(cdk.dataset.hari)}
  const tr=e.target.closest&&e.target.closest('tr[data-edit]');if(tr&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openForm(tr.dataset.edit)}});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(TABS.some(t=>t[0]===h)&&h!==cur){cur=h;render()}});
render();
// Jam masa nyata waktu Malaysia di kepala aplikasi
const jam=()=>{const e=$('#jam');if(e)e.textContent=`${negeri()} • ${masaMY()}`};
jam();setInterval(jam,1000);
syncMasa().then(()=>{jam();render()});muatVersi();setInterval(muatVersi,15000);setInterval(syncMasa,10*60*1000);
if(!DB.setupDone)openSetup();
if(DB._tarikhDibetulkan){const n=DB._tarikhDibetulkan;delete DB._tarikhDibetulkan;save();setTimeout(()=>toast(`Tarikh ${n} tempahan dibetulkan ikut fail Excel (sebelum ini lari sehari)`),800)}
// ---- Kemas kini automatik: semak versi setiap 60 saat, muat semula sendiri bila ada versi baru ----
let VER=null;
async function semakVersi(){if(location.protocol==='file:')return;try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const v=(await r.json()).v;
  if(VER===null){VER=v;return}if(v!==VER)muatSemula()}catch(e){}}
let PENDING=false;
function muatSemula(){if($('#dlg').open){if(!PENDING)toast('Versi baru sedia — dimuat selepas borang ditutup');PENDING=true;return}location.reload()}
window.__kiraReload=muatSemula;
$('#dlg').addEventListener('close',()=>{if(PENDING)setTimeout(()=>location.reload(),300)});
semakVersi();setInterval(semakVersi,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)semakVersi()});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
}
