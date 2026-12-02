// Sebelum bina EXE / sebelum commit:
// 1. Salin teras EXE (core.js, preload.js) ke sites/kira-dewan/desktop/ supaya ia turut dikemas kini automatik
// 2. Jana files.json (senarai fail yang dimuat turun oleh EXE)
// 3. Salin aplikasi ke app/ (dibawa dalam EXE sebagai sandaran)
const fs=require('fs'),path=require('path');
const SRC=path.join(__dirname,'..','kira-dewan'),DST=path.join(__dirname,'app');
fs.mkdirSync(path.join(SRC,'desktop'),{recursive:true});
for(const f of ['core.js','preload.js'])fs.copyFileSync(path.join(__dirname,f),path.join(SRC,'desktop',f));
const SKIP=new Set(['design-system','README.md','files.json']);
const list=[];
(function walk(d,rel){for(const e of fs.readdirSync(d,{withFileTypes:true})){if(SKIP.has(e.name)&&!rel)continue;const r=rel?rel+'/'+e.name:e.name;
  if(e.isDirectory())walk(path.join(d,e.name),r);else list.push(r)}})(SRC,'');
fs.writeFileSync(path.join(SRC,'files.json'),JSON.stringify(list.filter(f=>f!=='version.json'),null,1));
fs.rmSync(DST,{recursive:true,force:true});
for(const f of list.concat('files.json')){const o=path.join(DST,f);fs.mkdirSync(path.dirname(o),{recursive:true});fs.copyFileSync(path.join(SRC,f),o)}
console.log('files.json:',list.length,'fail');
