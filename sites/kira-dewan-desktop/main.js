// Kira Dewan untuk Windows.
// - Aplikasi dibawa sekali dalam EXE (boleh buka tanpa internet).
// - Kemas kini automatik: setiap 30 saat EXE semak versi terkini di GitHub; jika ada versi baru,
//   fail dimuat turun dan aplikasi dimuat semula sendiri (tiada butang update).
// - Folder Documents\Data Dewan Permata Camar (Gambar, PDF, Excel, Backup) dibuat automatik.
const {app,BrowserWindow,ipcMain,shell,Menu,protocol,net}=require('electron');
const path=require('path'),fs=require('fs');
const RAW=process.env.KIRA_RAW||'https://raw.githubusercontent.com/GeniusDigitalDeveloper/website-claude-code/claude/practical-hamilton-jv46p1/sites/kira-dewan/';
const BUNDLE=path.join(__dirname,'app');
const SUBS=['Gambar','PDF','Excel','Backup'];
const clean=s=>String(s||'').replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').trim()||'Data Dewan';
const base=nama=>path.join(app.getPath('documents'),clean(nama));
function sediakan(nama){const b=base(nama);for(const s of SUBS)fs.mkdirSync(path.join(b,s),{recursive:true});return b}
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml','.css':'text/css'};

protocol.registerSchemesAsPrivileged([{scheme:'kira',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
if(!app.requestSingleInstanceLock())app.quit();
let win,LIVE;
const appDir=()=>fs.existsSync(path.join(LIVE,'index.html'))?LIVE:BUNDLE;
const readVer=d=>{try{return JSON.parse(fs.readFileSync(path.join(d,'version.json'),'utf8')).v}catch(e){return ''}};

async function getText(u){const r=await net.fetch(u+(u.includes('?')?'&':'?')+'t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error(r.status+' '+u);return r}
let busy=false;
async function semakKemasKini(){if(busy)return;busy=true;
  try{const v=(await (await getText(RAW+'version.json')).json()).v;if(!v||v===readVer(appDir()))return;
    const files=await (await getText(RAW+'files.json')).json();
    const tmp=LIVE+'-baru';fs.rmSync(tmp,{recursive:true,force:true});
    for(const f of files){const r=await getText(RAW+f.split('/').map(encodeURIComponent).join('/'));const buf=Buffer.from(await r.arrayBuffer());
      const out=path.join(tmp,f);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,buf)}
    fs.writeFileSync(path.join(tmp,'version.json'),JSON.stringify({v}));
    const old=LIVE+'-lama';fs.rmSync(old,{recursive:true,force:true});
    if(fs.existsSync(LIVE))fs.renameSync(LIVE,old);fs.renameSync(tmp,LIVE);fs.rmSync(old,{recursive:true,force:true});
    // Muat semula halaman (halaman tunggu jika borang sedang dibuka supaya data tidak hilang)
    if(win&&!win.isDestroyed())win.webContents.executeJavaScript('window.__kiraReload?window.__kiraReload():location.reload()').catch(()=>{});
  }catch(e){if(process.env.KIRA_DEBUG)console.error("KEMASKINI",e)/* tiada internet: cuba lagi kemudian */}
  finally{busy=false}}

ipcMain.handle('sediakan',(e,nama)=>sediakan(nama));
ipcMain.handle('simpan',(e,nama,sub,file,buf)=>{const d=sub&&SUBS.includes(sub)?path.join(sediakan(nama),sub):sediakan(nama);
  const f=path.join(d,clean(file));fs.writeFileSync(f,Buffer.from(buf));return f});
ipcMain.handle('buka',(e,nama)=>shell.openPath(sediakan(nama)));

app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.whenReady().then(()=>{
  LIVE=path.join(app.getPath('userData'),'app-live');
  protocol.handle('kira',req=>{let p=decodeURIComponent(new URL(req.url).pathname);if(p==='/'||!p)p='/index.html';
    const root=appDir(),f=path.normalize(path.join(root,p));
    if(!f.startsWith(root)||!fs.existsSync(f))return new Response('Tiada',{status:404});
    return new Response(fs.readFileSync(f),{headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-store'}})});
  sediakan('Data Dewan Permata Camar');
  Menu.setApplicationMenu(null);
  win=new BrowserWindow({width:1320,height:880,minWidth:380,backgroundColor:'#10223a',title:'Kira Dewan — PCM',icon:path.join(__dirname,'build','icon.png'),
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https?:/.test(url))shell.openExternal(url);return {action:'deny'}});
  win.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith('kira://')){e.preventDefault();if(/^https?:/.test(url))shell.openExternal(url)}});
  win.webContents.session.on('will-download',(e,item)=>{item.setSavePath(path.join(sediakan('Data Dewan Permata Camar'),clean(item.getFilename())))});
  win.loadURL('kira://app/index.html');
  semakKemasKini();setInterval(semakKemasKini,30000);
});
app.on('window-all-closed',()=>app.quit());
