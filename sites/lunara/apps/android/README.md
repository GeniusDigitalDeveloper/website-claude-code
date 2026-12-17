# LUNARA MUSIC untuk Android / Huawei (APK)

WebView ringan yang membuka https://lunara-music.web.app, jadi isi app sentiasa versi terkini.

## Kemas kini automatik APK
Setiap kali dibuka, app membaca `https://lunara-music.web.app/android.json`. Jika `versionCode` di situ
lebih tinggi daripada versi yang dipasang, app memuat turun APK baharu dan membuka skrin pasang Android
(pengguna tekan "Pasang" sekali; Android tidak membenarkan pemasangan senyap).

## Keluarkan versi baharu APK
1. Naikkan `versionCode` / `versionName` dalam `AndroidManifest.xml` dan `build.sh`.
2. Bina: `SDK_BT=... ANDROID_JAR=... KEYSTORE=lunara-release.jks KS_PASS=... ./build.sh`
   (mesti kunci yang sama setiap kali, kunci tidak disimpan dalam git).
3. Salin `build/LUNARA-MUSIC.apk` ke `sites/lunara/downloads/` dan push.
4. Kemas kini `apps/web/public/android.json` (versionCode, versionName, notes), kemudian deploy hosting.
