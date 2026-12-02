// Tetapkan ikon logo PCM pada "Kira Dewan.exe" tanpa Wine (guna resedit, JavaScript tulen)
const fs=require('fs'),path=require('path');
exports.default=async ctx=>{
  if(ctx.electronPlatformName!=='win32')return;
  const RE=await import('resedit');const ResEdit=RE.default||RE;
  const exe=path.join(ctx.appOutDir,`${ctx.packager.appInfo.productFilename}.exe`);
  const data=fs.readFileSync(exe);
  const ex=ResEdit.NtExecutable.from(data,{ignoreCert:true});const res=ResEdit.NtExecutableResource.from(ex);
  const ico=ResEdit.Data.IconFile.from(fs.readFileSync(path.join(__dirname,'build','icon.ico')));
  const groups=ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);const gid=groups.length?groups[0].id:1,lang=groups.length?groups[0].lang:1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries,gid,lang,ico.icons.map(i=>i.data));
  const vi=ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
  if(vi){vi.setStringValues({lang:1033,codepage:1200},{FileDescription:'Kira Dewan - PCM',ProductName:'Kira Dewan',CompanyName:'Permata Cahaya Makmur Sdn. Bhd.'});vi.outputToResourceEntries(res.entries)}
  res.outputResource(ex);fs.writeFileSync(exe,Buffer.from(ex.generate()));console.log('  • ikon PCM ditetapkan',exe)};
