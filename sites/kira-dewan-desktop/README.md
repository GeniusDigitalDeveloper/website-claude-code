# Kira Dewan untuk Windows (EXE)

Pautan muat turun (kekal sama):
https://github.com/GeniusDigitalDeveloper/website-claude-code/raw/claude/practical-hamilton-jv46p1/downloads/Kira-Dewan-Portable.exe

## Kemas kini automatik (tanpa muat turun semula)
- `main.js` ialah **pemula** kecil yang dibina dalam EXE dan tidak perlu berubah.
- `core.js` (teras EXE) dan `preload.js` disalin ke `sites/kira-dewan/desktop/` oleh `prepare.js`,
  jadi teras EXE turut dimuat turun bersama aplikasi web setiap kali ada versi baru.
- EXE semak `sites/kira-dewan/version.json` di GitHub setiap 30 saat, bila tetingkap difokus, dan bila tekan F5 / Ctrl+R.
  Sumber: raw.githubusercontent.com, sandaran api.github.com.
- Versi baru disimpan dalam folder baru (`%APPDATA%\Kira Dewan\kemaskini\<versi>`), kemudian `semasa.json` ditukar.

## Untuk terbitkan perubahan
1. Ubah fail dalam `sites/kira-dewan/` (atau `core.js` / `preload.js` di sini).
2. Naikkan nombor dalam `sites/kira-dewan/version.json`.
3. Jalankan `node prepare.js`, kemudian commit & push. Semua EXE dikemas kini sendiri.

Bina semula EXE (jarang perlu): `npm install` kemudian `npm run dist`.

## Folder & ikon
- `Desktop\Data Dewan Camar\` (Gambar, PDF, Excel, Backup) dibuat automatik.
- EXE pasang sendiri ke `%LOCALAPPDATA%\Programs\Kira Dewan` dan buat ikon di Desktop & Start Menu.
