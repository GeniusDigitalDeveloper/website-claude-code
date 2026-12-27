'use strict';
/* Semakan rules sedia ada (dibaca sahaja, TIDAK diubah). Cadangan menunggu kelulusan pemilik. */
module.exports = {
  checkedAt: '2026-12-27',
  note: 'Blok _agentApi dan _agentVault ditambah pada 27 Dis 2026 dengan kelulusan pemilik. Rules lain tidak diubah.',
  ok: [
    { id: 'rtdb-root-closed', where: 'Realtime Database: akar', why: 'Akar ".read": false dan ".write": false. Data yang tiada blok rules (termasuk nod _agentApi untuk API) tertutup kepada orang awam secara lalai.' },
    { id: 'rtdb-settings', where: 'Realtime Database: settings, lockedSlots', why: 'Orang awam baca sahaja (perlu untuk laman awam). Tulis hanya akaun e-mel/kata laluan (admin).' },
    { id: 'rtdb-bookings', where: 'Realtime Database: bookings', why: 'Orang awam hanya boleh hantar tempahan baharu dengan medan wajib, format telefon & kategori disemak, status dipaksa "Permohonan baharu - menunggu pengesahan admin". Data pelanggan hanya admin boleh baca. Medan lain ditolak ($other).' },
    { id: 'rtdb-reviews', where: 'Realtime Database: reviews', why: 'Orang awam hanya boleh tambah ulasan baharu (tidak boleh ubah/padam ulasan sedia ada). Panjang nama, teks dan bintang 1-5 disemak. Medan lain ditolak.' },
    { id: 'rtdb-stats', where: 'Realtime Database: stats/visitors', why: 'Orang awam hanya boleh menambah tepat +1, dengan format tarikh hari/bulan disemak.' },
    { id: 'fs-catch-all', where: 'Firestore: match /{document=**}', why: 'Semua koleksi yang tidak disenaraikan tertutup sepenuhnya.' },
    { id: 'fs-content', where: 'Firestore: settings, services, banners, gallery, lockedSlots', why: 'Awam baca, admin sahaja tulis. Sama dengan Realtime Database.' },
    { id: 'fs-bookings-reviews', where: 'Firestore: bookings, reviews, visitors', why: 'bookings: awam create sahaja dengan validBooking(), baca/ubah/padam admin sahaja. reviews: create dengan validReview(). visitors: +1 sahaja.' },
    { id: 'auth-signup-off', where: 'Authentication', why: 'Pendaftaran akaun baharu dimatikan (disabledUserSignup). Orang luar tidak boleh mencipta akaun e-mel/kata laluan sendiri untuk jadi admin.' },
    { id: 'provider-check', where: 'Semua rules admin', why: 'Hanya log masuk jenis e-mel/kata laluan dikira admin. Log masuk Google (jika masih hidup) tidak mendapat akses admin.' }
  ],
  notOk: [
    {
      id: 'agent-account-admin', severity: 'rendah', where: 'Authentication: akaun agent-ai',
      problem: 'Akaun agent ialah akaun e-mel/kata laluan, jadi ia juga dikira admin penuh (boleh log masuk Panel Admin dan ubah tempahan).',
      suggestion: 'Simpan API key dengan selamat. Batalkan melalui Firebase Console jika bocor. Pilihan (ubah rules, perlu kelulusan): asingkan hak agent dengan senarai UID.'
    },
    {
      id: 'admin-any-password-user', severity: 'sederhana', where: 'Realtime Database & Firestore: syarat admin',
      problem: 'Admin = SEMUA akaun e-mel/kata laluan dalam Authentication, tanpa senarai UID. Kini ada 3 akaun; 2 belum pernah log masuk. Jika kata laluan mana-mana satu bocor, akaun itu jadi admin penuh.',
      suggestion: 'Pilihan A (tanpa ubah rules): padam atau nyahaktif akaun yang tidak digunakan di Authentication > Users. Pilihan B (ubah rules, perlu kelulusan): hadkan admin kepada UID tertentu, cth tambah syarat root.child("admins").child(auth.uid).exists() dan senarai UID admin.'
    },
    {
      id: 'reviews-unmoderated', severity: 'sederhana', where: 'Realtime Database & Firestore: reviews',
      problem: 'Ulasan baharu terus terpapar di laman tanpa semakan admin, dan sesiapa boleh hantar gambar sehingga ~480 KB setiap ulasan tanpa had kekerapan. Boleh disalah guna untuk spam atau membesarkan database.',
      suggestion: 'Kurangkan had img (cth 200000 aksara) dan tambah medan "approved" yang hanya admin boleh tetapkan; laman hanya papar ulasan approved. Perlu ubah rules dan laman, jadi perlu kelulusan.'
    },
    {
      id: 'no-app-check', severity: 'rendah', where: 'Tempahan, ulasan & statistik pelawat',
      problem: 'Tiada Firebase App Check. Bot boleh menghantar tempahan palsu, ulasan atau menaikkan kiraan pelawat secara automatik.',
      suggestion: 'Aktifkan App Check (reCAPTCHA Enterprise/v3) untuk Realtime Database & Firestore. Ini tetapan projek, bukan rules, tetapi tetap perlu kelulusan kerana mengubah akses.'
    },
    {
      id: 'settings-no-validate', severity: 'rendah', where: 'Realtime Database: settings',
      problem: 'Tulisan admin ke settings tiada had saiz/struktur. Satu tulisan salah boleh memadam atau membesarkan kandungan laman.',
      suggestion: 'Tambah .validate had saiz untuk banners/gallery. API Agent sudah menyemak struktur & saiz sendiri dan menyimpan versi lama, jadi risiko melalui API rendah.'
    }
  ]
};
