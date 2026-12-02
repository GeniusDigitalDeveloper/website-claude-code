const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('kiraDesktop',{
  sediakan:nama=>ipcRenderer.invoke('sediakan',nama),
  simpan:(nama,sub,file,buf)=>ipcRenderer.invoke('simpan',nama,sub,file,buf),
  buka:nama=>ipcRenderer.invoke('buka',nama),
  masa:()=>ipcRenderer.invoke('masa'),
  kemaskini:()=>ipcRenderer.invoke('kemaskini'),
  statusKemaskini:()=>ipcRenderer.invoke('statusKemaskini')
});
