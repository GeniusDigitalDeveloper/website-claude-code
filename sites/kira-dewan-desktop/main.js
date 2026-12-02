// Kira Dewan untuk Windows: buka versi terkini aplikasi dari GitHub Pages.
// Setiap kali aplikasi web dikemas kini, EXE ini terus dapat versi baru (tiada butang update).
const {app,BrowserWindow,ipcMain,shell,Menu}=require('electron');
const path=require('path'),fs=require('fs');
const APP_URL=process.env.KIRA_URL||'https://geniusdigitaldeveloper.github.io/website-claude-code/sites/kira-dewan/index.html';
const ORIGIN=new URL(APP_URL).origin;
const SUBS=['Gambar','PDF','Excel','Backup'];
const clean=s=>String(s||'').replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').trim()||'Data Dewan';
const base=nama=>path.join(app.getPath('documents'),clean(nama));
function sediakan(nama){const b=base(nama);for(const s of SUBS)fs.mkdirSync(path.join(b,s),{recursive:true});return b}

if(!app.requestSingleInstanceLock())app.quit();
let win;
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});

ipcMain.handle('sediakan',(e,nama)=>sediakan(nama));
ipcMain.handle('simpan',(e,nama,sub,file,buf)=>{const d=sub&&SUBS.includes(sub)?path.join(sediakan(nama),sub):sediakan(nama);
  const f=path.join(d,clean(file));fs.writeFileSync(f,Buffer.from(buf));return f});
ipcMain.handle('buka',(e,nama)=>shell.openPath(sediakan(nama)));

function create(){
  sediakan('Data Dewan Permata Camar');
  Menu.setApplicationMenu(null);
  win=new BrowserWindow({width:1320,height:880,minWidth:380,backgroundColor:'#10223a',title:'Kira Dewan',icon:path.join(__dirname,'build','icon.png'),
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  // Pautan luar dibuka dalam pelayar biasa
  win.webContents.setWindowOpenHandler(({url})=>{if(!url.startsWith(ORIGIN))shell.openExternal(url);return {action:'deny'}});
  win.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith(ORIGIN)){e.preventDefault();shell.openExternal(url)}});
  // Muat turun fail (jika ada) terus ke folder data
  win.webContents.session.on('will-download',(e,item)=>{item.setSavePath(path.join(sediakan('Data Dewan Permata Camar'),clean(item.getFilename())))});
  win.webContents.on('did-fail-load',(e,code,desc,url,isMain)=>{if(isMain&&code!==-3)win.loadFile(path.join(__dirname,'offline.html'))});
  win.loadURL(APP_URL);
}
app.whenReady().then(create);
app.on('window-all-closed',()=>app.quit());
