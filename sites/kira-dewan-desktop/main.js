// Kira Dewan (Windows) — PEMULA. Fail ini kecil dan tidak perlu berubah lagi.
// Ia memuatkan TERAS (desktop/core.js) daripada versi terkini yang telah dimuat turun dari GitHub.
// Jika versi itu rosak, ia guna salinan yang dibawa dalam EXE. Jadi semua kemas kini masuk sendiri.
const {app,protocol}=require('electron');
const path=require('path'),fs=require('fs');
app.commandLine.appendSwitch('lang','ms-MY'); // tarikh hh/bb/tttt, minggu bermula Isnin
protocol.registerSchemesAsPrivileged([{scheme:'kira',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
if(!app.requestSingleInstanceLock()){app.quit()}else{
  const BUNDLE=path.join(__dirname,'app');
  let root=BUNDLE;
  try{const s=JSON.parse(fs.readFileSync(path.join(app.getPath('userData'),'kemaskini','semasa.json'),'utf8'));
    if(s&&s.dir&&fs.existsSync(path.join(s.dir,'index.html'))&&fs.existsSync(path.join(s.dir,'desktop','core.js')))root=s.dir}catch(e){}
  let ok=false;
  if(root!==BUNDLE){try{require(path.join(root,'desktop','core.js')).mula({root,bundle:BUNDLE});ok=true}catch(e){console.error('Teras versi terkini gagal, guna salinan EXE:',e)}}
  if(!ok)require(path.join(BUNDLE,'desktop','core.js')).mula({root:BUNDLE,bundle:BUNDLE});
}
