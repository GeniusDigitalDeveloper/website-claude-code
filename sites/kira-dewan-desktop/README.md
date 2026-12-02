# Kira Dewan untuk Windows (EXE)

EXE ini membuka aplikasi Kira Dewan terkini dari GitHub Pages:
https://geniusdigitaldeveloper.github.io/website-claude-code/sites/kira-dewan/

- **Kemas kini automatik:** setiap kali aplikasi web dikemas kini, EXE dapat versi baru sendiri. Ia menyemak setiap 60 saat dan setiap kali dibuka, tanpa butang update.
- **Folder automatik:** `Documents\Data Dewan Permata Camar\` (Gambar, PDF, Excel, Backup) dibuat semasa EXE dibuka.
- **Tanpa internet:** perlu internet kali pertama sahaja; selepas itu boleh guna offline.

Bina semula EXE (Linux/Windows): `npm install` kemudian `npx electron-builder --win portable --x64`. Hasil: `dist/Kira-Dewan-Portable.exe`.
