# SecureLink

SecureLink adalah proyek kelompok UAS **Konsep Pengembangan Aplikasi Web & Mobile**: aplikasi edukatif untuk mensimulasikan secure handshake Alice–Bob dan serangan Man-in-the-Middle (MITM) oleh Mallory.

Repository ini sedang dikembangkan per branch fitur. Backend dasar untuk autentikasi, CRUD riwayat, dan simulasi kriptografi kini tersedia; frontend masih memiliki mode demo dan perlu diintegrasikan ke endpoint backend.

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
│   ├── app.py
│   ├── schema.sql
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

## Menjalankan backend

Perintah berikut menggunakan virtual environment agar tidak memasang paket ke Python sistem (PEP 668).

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
```

Isi `JWT_SECRET` pada `backend/.env` dengan nilai acak minimal 32 byte. Jangan commit `.env`.

```bash
python -c 'import secrets; print(secrets.token_hex(32))'
flask --app app run --debug
```

SQLite lokal dibuat otomatis di `backend/instance/securelink.sqlite3`. Tabel `users` mengikuti skema yang dibagikan Khadavi; tabel dan index riwayat dibuat otomatis tanpa menghapus data saat backend dimulai ulang.

Jalankan unit/integration test dari root repository:

```bash
python -m pytest -q
```

Alternatif menggunakan `uv`:

```bash
uv run --with-requirements backend/requirements-dev.txt pytest -q
```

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
aman. Jangan gunakan mode ini untuk aplikasi produksi. Integrasi sebenarnya harus
menggunakan endpoint backend dan token Bearer.

## Status integrasi backend

- Skema SQLite `users` (`id`, `name`, `email`, `password_hash`, `created_at`) dan `simulation_history` tersedia.
- Register/login/profil mengambil data user dari SQLite; middleware JWT memberikan `current_user_id` pada endpoint privat.
- CRUD riwayat memfilter kepemilikan dalam query database, termasuk detail, edit, dan hapus.
- Simulasi memanggil engine KDI X25519, Ed25519, HKDF-SHA256, dan AES-256-GCM.
- Simulasi handshake normal berhasil; manipulasi MITM ditolak pada verifikasi tanda tangan.
- Endpoint simpan riwayat memerlukan `result_receipt` dari respons simulasi agar status hasil tidak dapat dipalsukan dari frontend.
- Lihat [kontrak API backend](docs/api/backend-crud-crypto.md).

**Catatan:** blocklist JWT dari middleware autentikasi saat ini disimpan di memori proses; token logout ditolak selama proses hidup. Penyimpanan blocklist lintas restart/multi-worker perlu storage bersama sebelum deployment multi-process.
