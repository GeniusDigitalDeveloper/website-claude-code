// Kira Dewan (Windows) — TERAS aplikasi. Fail ini sendiri dikemas kini automatik dari GitHub,
// jadi perubahan pada EXE (folder, ikon, kemas kini, dll.) sampai tanpa muat turun semula.
// Dimuatkan oleh main.js (pemula) daripada versi terkini yang telah dimuat turun, atau salinan dalam EXE.
const {app,BrowserWindow,ipcMain,shell,Menu,protocol,net}=require('electron');
const path=require('path'),fs=require('fs'),crypto=require('crypto');
const BRANCH='claude/practical-hamilton-jv46p1';
const RAW=process.env.KIRA_RAW||`https://raw.githubusercontent.com/GeniusDigitalDeveloper/website-claude-code/${BRANCH}/sites/kira-dewan/`;
const API=process.env.KIRA_API||'https://api.github.com/repos/GeniusDigitalDeveloper/website-claude-code/contents/sites/kira-dewan/';
const SUBS=['Gambar','PDF','Excel','Backup'];
const FOLDER_NAMA='Data Dewan Camar';
const clean=s=>String(s||'').replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').trim()||'fail';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css'};

exports.mula=function(ctx){ // ctx: {root: folder versi semasa, bundle: salinan dalam EXE}
let ROOT=ctx.root,win=null;
const UPD=()=>path.join(app.getPath('userData'),'kemaskini');
const readVer=d=>{try{return JSON.parse(fs.readFileSync(path.join(d,'version.json'),'utf8')).v}catch(e){return ''}};
const hashFail=f=>{try{return crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex')}catch(e){return ''}};
const STATUS={versi:readVer(ROOT),exe:app.getVersion(),semakan:null,keadaan:'belum',ralat:'',sumber:''};

// ---------- Folder data & pasang sendiri ----------
const base=()=>path.join(app.getPath('desktop'),FOLDER_NAMA);
function sediakan(){const b=base();for(const s of SUBS)fs.mkdirSync(path.join(b,s),{recursive:true});
  const r=path.join(b,'BACA SAYA.txt');if(!fs.existsSync(r))fs.writeFileSync(r,`Folder ${FOLDER_NAMA}\r\n\r\nDibuat oleh aplikasi Kira Dewan (PCM).\r\n- Gambar : ringkasan laporan (PNG)\r\n- PDF    : laporan jualan, kos & untung\r\n- Excel  : senarai tempahan & ringkasan\r\n- Backup : salinan data aplikasi (automatik)\r\n`);
  return b}
function pasang(){if(process.platform!=='win32')return;
  try{const src=process.env.PORTABLE_EXECUTABLE_FILE||process.execPath;
    const dir=path.join(process.env.LOCALAPPDATA||path.join(app.getPath('home'),'AppData','Local'),'Programs','Kira Dewan');
    const dst=path.join(dir,'Kira Dewan.exe');let target=src;
    if(process.env.PORTABLE_EXECUTABLE_FILE&&path.resolve(src).toLowerCase()!==path.resolve(dst).toLowerCase()){
      fs.mkdirSync(dir,{recursive:true});
      const s=fs.statSync(src),d=fs.existsSync(dst)?fs.statSync(dst):null;
      if(!d||d.size!==s.size||d.mtimeMs<s.mtimeMs){try{fs.copyFileSync(src,dst)}catch(e){}}
      if(fs.existsSync(dst))target=dst}
    const opts={target,icon:target,iconIndex:0,description:'Kira Dewan - jualan, kos & untung (PCM)',appUserModelId:'my.dewanpermatacamar.kiradewan'};
    for(const l of [path.join(app.getPath('desktop'),'Kira Dewan.lnk'),path.join(app.getPath('appData'),'Microsoft','Windows','Start Menu','Programs','Kira Dewan.lnk')]){
      try{fs.mkdirSync(path.dirname(l),{recursive:true});shell.writeShortcutLink(l,fs.existsSync(l)?'replace':'create',opts)}catch(e){}}
  }catch(e){}}

// ---------- Kemas kini automatik ----------
// Sumber 1: raw.githubusercontent.com. Sumber 2 (jika 1 disekat/gagal): api.github.com.
// Versi baru disimpan dalam folder BARU (tiada tukar nama folder, jadi tidak disekat antivirus),
// kemudian penunjuk "semasa.json" ditukar. Versi lama dibuang kemudian.
async function ambil(f,sumber){const u=sumber==='api'?`${API}${f.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(BRANCH)}&t=${Date.now()}`
    :`${RAW}${f.split('/').map(encodeURIComponent).join('/')}?t=${Date.now()}`;
  const r=await net.fetch(u,{cache:'no-store',headers:sumber==='api'?{Accept:'application/vnd.github.raw','User-Agent':'KiraDewan'}:{}});
  if(!r.ok)throw new Error(`${r.status} ${f}`);return Buffer.from(await r.arrayBuffer())}
let busy=null,apiSeterus=0;
function semak(paksa){if(busy)return busy;busy=(async()=>{
  STATUS.keadaan='menyemak';STATUS.ralat='';
  const cuba=['raw'];if(paksa||Date.now()>apiSeterus)cuba.push('api');
  let terakhir=null;
  for(const s of cuba){try{
      const v=JSON.parse((await ambil('version.json',s)).toString('utf8')).v;STATUS.semakan=Date.now();STATUS.sumber=s;
      if(s==='api')apiSeterus=Date.now()+5*60e3;
      if(!v){throw new Error('versi kosong')}
      if(v===readVer(ROOT)){STATUS.keadaan='terkini';STATUS.versi=v;return STATUS}
      STATUS.keadaan='memuat turun';
      const files=JSON.parse((await ambil('files.json',s)).toString('utf8'));
      const dir=path.join(UPD(),clean(v)+'-'+Date.now());
      for(const f of files){const buf=await ambil(f,s);const out=path.join(dir,...f.split('/'));fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,buf)}
      fs.writeFileSync(path.join(dir,'version.json'),JSON.stringify({v}));
      if(!fs.existsSync(path.join(dir,'index.html')))throw new Error('fail tidak lengkap');
      const terasBerubah=['core.js','preload.js'].some(x=>hashFail(path.join(dir,'desktop',x))!==hashFail(path.join(ROOT,'desktop',x)));
      fs.writeFileSync(path.join(UPD(),'semasa.json'),JSON.stringify({v,dir}));
      const lama=ROOT;ROOT=dir;STATUS.versi=v;STATUS.keadaan='dikemas kini';
      if(win&&!win.isDestroyed()){
        if(terasBerubah){ // teras EXE berubah: mula semula aplikasi (tunggu borang ditutup)
          const buka=await win.webContents.executeJavaScript("!!(document.querySelector('#dlg')||{}).open").catch(()=>false);
          if(!buka&&mulaSemula())return STATUS
          PERLU_MULA_SEMULA=true}
        win.webContents.executeJavaScript('window.__kiraReload?window.__kiraReload():location.reload()').catch(()=>{})}
      return STATUS
    }catch(e){terakhir=e}}
  STATUS.keadaan='gagal';STATUS.ralat=terakhir?String(terakhir.message||terakhir):'';return STATUS
})().finally(()=>{busy=null});return busy}
let PERLU_MULA_SEMULA=false;
// Buka semula aplikasi menggunakan fail EXE sebenar (bukan salinan sementara). Jika tidak pasti, teras baru
// digunakan bila aplikasi dibuka kali seterusnya.
function mulaSemula(){const exe=process.env.PORTABLE_EXECUTABLE_FILE;if(!exe||!fs.existsSync(exe))return false;
  try{app.relaunch({execPath:exe,args:[]});app.exit(0);return true}catch(e){return false}}
function bersihLama(simpan){try{for(const d of fs.readdirSync(UPD())){const p=path.join(UPD(),d);if(p!==simpan&&d!=='semasa.json'&&fs.statSync(p).isDirectory()){try{fs.rmSync(p,{recursive:true,force:true})}catch(e){}}}}catch(e){}}

// ---------- IPC untuk halaman ----------
ipcMain.handle('sediakan',()=>sediakan());
ipcMain.handle('simpan',(e,nama,sub,file,buf)=>{const d=sub&&SUBS.includes(sub)?path.join(sediakan(),sub):sediakan();
  const f=path.join(d,clean(file));fs.writeFileSync(f,Buffer.from(buf));return f});
ipcMain.handle('buka',()=>shell.openPath(sediakan()));
ipcMain.handle('masa',async()=>{for(const u of [RAW+'version.json?t='+Date.now(),'https://api.github.com/']){try{const r=await net.fetch(u,{method:'HEAD',cache:'no-store',headers:{'User-Agent':'KiraDewan'}});const d=r.headers.get('date');if(d)return d}catch(e){}}return null});
ipcMain.handle('kemaskini',()=>semak(true));
ipcMain.handle('statusKemaskini',()=>STATUS);

// ---------- Tetingkap ----------
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();semak(true)}});
app.whenReady().then(()=>{
  protocol.handle('kira',req=>{let p=decodeURIComponent(new URL(req.url).pathname);if(p==='/'||!p)p='/index.html';
    for(const root of [ROOT,ctx.bundle]){const f=path.normalize(path.join(root,p));
      if(f.startsWith(path.normalize(root))&&fs.existsSync(f))return new Response(fs.readFileSync(f),{headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-store'}})}
    return new Response('Tiada',{status:404})});
  try{sediakan()}catch(e){}pasang();
  Menu.setApplicationMenu(null);
  // Versi lama dibuang hanya semasa aplikasi dibuka (bukan semasa sedang digunakan)
  bersihLama(ROOT);
  // Salin preload ke lokasi tetap supaya tetingkap sentiasa ada jambatan ke folder data, walaupun versi bertukar
  const preSrc=[path.join(ROOT,'desktop','preload.js'),path.join(ctx.bundle,'desktop','preload.js')].find(f=>fs.existsSync(f));
  let pre=path.join(app.getPath('userData'),'preload-aktif.js');
  try{fs.mkdirSync(path.dirname(pre),{recursive:true});fs.copyFileSync(preSrc,pre)}catch(e){pre=preSrc}
  win=new BrowserWindow({width:1320,height:880,minWidth:380,backgroundColor:'#10223a',title:'Kira Dewan — PCM',icon:path.join(ctx.bundle,'logo-256.png'),
    webPreferences:{preload:pre,contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https?:/.test(url))shell.openExternal(url);return {action:'deny'}});
  win.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith('kira://')){e.preventDefault();if(/^https?:/.test(url))shell.openExternal(url)}});
  win.webContents.session.on('will-download',(e,item)=>{item.setSavePath(path.join(sediakan(),clean(item.getFilename())))});
  // F5 / Ctrl+R / Ctrl+Shift+R: semak versi terkini di GitHub, kemudian muat semula
  win.webContents.on('before-input-event',(e,i)=>{if(i.type!=='keyDown')return;const k=(i.key||'').toLowerCase();
    if(k==='f5'||((i.control||i.meta)&&k==='r')){e.preventDefault();semak(true).finally(()=>{if(!(PERLU_MULA_SEMULA&&mulaSemula())&&!win.isDestroyed())win.webContents.reload()})}
    if(k==='f12'&&i.control&&i.shift)win.webContents.openDevTools({mode:'detach'})});
  win.on('focus',()=>semak(false));
  win.loadURL('kira://app/index.html');
  semak(false);setInterval(()=>semak(false),30000);
});
app.on('window-all-closed',()=>app.quit());
};
