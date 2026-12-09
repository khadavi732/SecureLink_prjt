# SecureLink

SecureLink adalah proyek kelompok UAS **Konsep Pengembangan Aplikasi Web & Mobile**: aplikasi edukatif untuk mensimulasikan secure handshake Alice–Bob dan serangan Man-in-the-Middle (MITM) oleh Mallory.

Repository ini masih berupa **kerangka awal**. Kode frontend, backend, API, dan pengujian belum dibuat.

## Struktur repository

```text
SecureLink/
├── frontend/                 # React Native CLI + React Native Web
│   └── src/
│       ├── components/
│       ├── screens/
│       ├── navigation/
│       ├── services/
│       └── context/
├── backend/                  # Python Flask REST API
│   ├── routes/
│   ├── middleware/
│   ├── models/
│   ├── crypto/
│   └── services/
├── docs/
│   ├── api/                  # Kontrak API
│   ├── design/               # Rancangan dan diagram
│   └── testing/              # Bukti dan laporan pengujian
├── .gitignore
└── README.md
```

Folder kosong dipertahankan dengan `.gitkeep` agar struktur tetap terlihat di GitHub.

## Dokumen proyek

- [Kontrak Kesepakatan Tim](docs/Kontrak_Kesepakatan_Tim_SecureLink.pdf)
- [Perencanaan UAS — Revisi 5 Anggota](docs/SecureLink_Perencanaan_UAS_Revisi_5_Anggota.pdf)

Kedua dokumen menjadi acuan ruang lingkup, kontrak API, pembagian tugas, dan kriteria pengujian.

## Teknologi yang direncanakan

- **Frontend:** React Native CLI (bare) dan React Native Web.
- **Backend:** Python Flask REST API.
- **Database MVP:** SQLite.
- **Simulasi:** modul Python dari mini-project KDI yang akan dilengkapi dan diuji.

## Alur kerja kelompok

1. Buat branch per fitur, misalnya `feature/auth-login` atau `feature/history-crud`.
2. Jangan bekerja langsung di branch utama tanpa kesepakatan tim.
3. Gunakan pesan commit yang jelas, misalnya `feat: add login endpoint`.
4. Jalankan pengujian terkait dan minta review minimal satu anggota sebelum merge.
5. Perubahan kontrak API atau skema database harus didokumentasikan di `docs/` dan diberitahukan ke seluruh anggota.

## Aturan keamanan

- Jangan commit `.env`, token, password, database produksi, private key, atau secret.
- Password wajib disimpan sebagai hash di backend.
- Backend menentukan pemilik data dari token/sesi terverifikasi, bukan dari `user_id` kiriman frontend.
- Private key dan shared secret tidak boleh dikirim ke frontend atau ditulis ke event log.
- SecureLink adalah simulasi edukatif, bukan implementasi TLS produksi.

## Menjalankan frontend

Frontend autentikasi tersedia di `frontend/` dan menggunakan React Native Web.

```powershell
cd frontend
npm install
npm run dev
```

Mode demo dapat digunakan tanpa menjalankan backend. Masuk dengan username
`admin` dan password `admin`; setelah masuk, halaman dashboard menyediakan
pratinjau lokal untuk Secure Handshake dan MITM Defense.

Kredensial tersebut ditanam di frontend untuk demo kelas saja, bukan autentikasi
aman. Jangan gunakan mode ini untuk aplikasi produksi. Registrasi dan reset
password tidak tersedia dalam mode offline.
