# Bengkel Darurat Berjalan

Layanan perbaikan kendaraan darurat on-site: pengendara memilih gejala kerusakan, melihat estimasi biaya dan waktu tiba, lalu memesan unit bengkel berjalan terdekat tanpa harus menebak harga.

Repositori ini berisi MVP Pertemuan 12 mata kuliah Technopreneurship (UNIMMA).

- Repositori: https://github.com/aditrachman/bengkel-darurat-berjalan
- Papan kerja: https://github.com/users/aditrachman/projects/4
- MVP terbit: belum diterbitkan, sementara dijalankan lokal (lihat bagian Cara Menjalankan)

## Tim

| Nama | NPM |
| --- | --- |
| Muhammad Aditya Rachman | 2405040018 |
| Faqih Aulia Hakim | 2405040006 |
| Rafi Ramadhan Bisri | 2405040019 |

## Kartu Sprint

| Kartu Sprint | Pemilik | Status |
| --- | --- | --- |
| Setup repo, README, papan kerja | Muhammad Aditya Rachman | Done |
| Triage gejala dan unggah foto | Muhammad Aditya Rachman | Done |
| Estimasi biaya awal | Muhammad Aditya Rachman | Done |
| Status pesanan dan unit ditugaskan | Muhammad Aditya Rachman | Done |
| Rincian biaya final dan persetujuan satu ketukan | Faqih Aulia Hakim | To Do |
| Pembayaran QRIS dan Virtual Account | Faqih Aulia Hakim | To Do |
| Aplikasi mekanik: status siaga dan order masuk | Rafi Ramadhan Bisri | To Do |
| Input diagnosa dan bukti selesai | Rafi Ramadhan Bisri | To Do |

Setiap anggota mengerjakan kartunya di cabang sendiri, lalu membuka Pull Request.

## Bentuk MVP

Yang dipilih: **MVP fungsional satu alur utama**, yaitu jalur pengendara dari memilih gejala sampai melihat status unit yang ditugaskan.

Asumsi paling berisiko: pengendara yang sedang mogok mau menyelesaikan pemesanan lewat aplikasi tanpa dibantu orang lain, dan tetap merasa aman karena harga serta waktu tiba terlihat di awal. Prototipe klik tidak cukup untuk menguji ini karena pengguna tidak benar-benar menyelesaikan pemesanan. Landing page dan concierge juga tidak menguji alurnya. Karena itu alur utama dibuat berjalan dengan data contoh, tanpa backend, supaya bisa dicoba orang lain lewat satu tautan.

Data armada, mekanik, dan tarif masih data contoh di `lib/gejala.ts`. Belum ada koneksi ke GPS atau peta sungguhan.

## Cara Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Tampilan dibuat untuk layar ponsel, jadi gunakan mode perangkat di browser.

Perintah lain:

```bash
npm test        # uji logika estimasi dan validasi foto
npm run lint    # ESLint
npm run build   # build produksi
```

## Alur Utama

1. Layar awal: lokasi contoh, pilih satu dari empat gejala (ban bocor, aki soak, overheat, kelistrikan), tambah satu foto bila ada. Tombol `Lihat Estimasi` baru aktif setelah gejala dipilih.
2. Estimasi: perkiraan waktu tiba, jarak unit terdekat, rincian tarif dasar dan jasa, serta peringatan skenario terburuk.
3. Pesan: unit dan mekanik yang ditugaskan, tahapan perjalanan, tombol batalkan pesanan.

## Definition of Done

Sebuah kartu boleh pindah ke Done bila:

1. Kode sudah digabung ke `main` lewat Pull Request.
2. `npm run lint`, `npm test`, dan `npm run build` lulus.
3. Alur kartu sudah dicoba di browser desktop dan lebar layar ponsel.
4. Tidak ada kunci API, kata sandi, atau data pribadi di repositori.
5. Sudah dibaca minimal satu anggota lain sebagai reviewer Pull Request.

## Catatan Uji

### Pemeriksaan mandiri (sebelum dicoba pengguna)

| Pemeriksaan | Cara | Hasil |
| --- | --- | --- |
| Alur utama | Pilih gejala, lihat estimasi, pesan, lihat status | Berhasil, ketiga pengguna menyelesaikan alur |
| Input salah | Tanpa memilih gejala, unggah file bukan gambar, unggah foto lebih dari 5 MB | Tombol nonaktif tanpa gejala terbukti pada P2. Unggah file salah baru lulus unit test, belum dicoba manual |
| Perangkat lain | Buka di ponsel atau peramban lain | Berhasil, P3 memakai perangkatnya sendiri |

### Uji dengan pengguna

| Pengguna | Tugas | Berhasil? | Hambatan yang terlihat | Perbaikan yang direncanakan |
| --- | --- | --- | --- | --- |
| P1 | Pilih gejala ban bocor, lihat estimasi, lalu pesan unit | Ya | - | - |
| P2 | Coba pesan tanpa memilih gejala | Ya | - | - |
| P3 | Selesaikan alur yang sama di ponselnya sendiri | Ya | - | - |

Ketiga pengguna di luar tim menyelesaikan tugasnya. Kolom hambatan dibiarkan kosong karena tidak ada kendala yang tercatat saat pengujian.

## Yang Sengaja Belum Dibuat

- Rincian biaya final, persetujuan satu ketukan, dan pembayaran QRIS: kartu terpisah untuk anggota lain.
- Aplikasi mekanik: kartu terpisah.
- GPS dan peta sungguhan: memakai lokasi dan rute contoh, karena butuh layanan berbayar dan kunci API.
- Backend dan basis data: MVP memakai data contoh di sisi klien supaya bisa dicoba tanpa penyiapan akun.
- Riwayat kendaraan dan penilaian mekanik: menunggu backend.
- Rekaman layar dan tangkapan layar: belum ditambahkan ke repo.
- Rangkaian uji UI otomatis: baru ada uji unit untuk logika estimasi dan validasi foto.

## Struktur

```
app/page.tsx          alur tiga langkah (triage, estimasi, pesan)
app/layout.tsx        metadata dan font
app/globals.css       warna dan dasar tampilan
lib/gejala.ts         data gejala, hitung estimasi, validasi foto
lib/gejala.test.mts   uji unit logika di atas
```

## Pemeriksaan yang Sudah Dijalankan

- `npm test`: 5 uji lulus.
- `npm run lint`: tanpa peringatan.
- `npm run build`: berhasil, halaman `/` dirender statis.
- Uji dengan tiga pengguna di luar tim: ketiganya berhasil menyelesaikan tugas.
- `npm run dev` tidak dijalankan otomatis, jadi uji alur di browser dan pengambilan tangkapan layar masih menjadi tugas manual.
# Bedar-Bengkel-darurat-
