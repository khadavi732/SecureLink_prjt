# Kontrak API Backend — CRUD & Crypto

Semua respons berbentuk JSON:

```json
{"success": true, "message": "...", "data": {}}
```

Endpoint privat memerlukan `Authorization: Bearer <access_token>`. Middleware JWT memvalidasi signature, expiration, dan blocklist, lalu memberikan `current_user_id` untuk query pemilik. Frontend **tidak mengirim `user_id`**.

## Database MVP

`users(id, name, email, password_hash, created_at)`; email unik tanpa membedakan kapital. Data password/hash tidak pernah dikirim dalam response.

`simulation_history(id, user_id, title, scenario_type, result_status, notes, created_at, updated_at)`. Foreign key terhubung ke user. Jenis skenario: `handshake` atau `mitm`; status: `secure_channel_established` atau `handshake_aborted`.

## Simulasi

`POST /api/simulate/handshake` dan `POST /api/simulate/mitm` memerlukan token. Body handshake boleh kosong. Body MITM boleh menentukan `attack_type` berupa `public_key` atau `transcript`.

Respons mengandung `scenario`, `status`, `steps`, `events`, `summary`, `verification`, fingerprint publik, dan `result_receipt`. MITM yang terdeteksi dikembalikan sebagai HTTP 200 dengan `data.status = "handshake_aborted"`; jika tanda tangan gagal, engine berhenti sebelum ECDH, HKDF, atau AES-GCM.

Receipt membuktikan hasil publik (user, tipe skenario, status), berlaku satu jam, dan tidak berisi key/secret. Klien harus mengirim receipt saat menyimpan agar status tidak dapat dipalsukan.

## Riwayat simulasi

### `POST /api/simulations`

```json
{
  "title": "Percobaan Handshake Pertama",
  "scenario_type": "handshake",
  "result_status": "secure_channel_established",
  "notes": "Pengujian komunikasi normal",
  "result_receipt": "<receipt dari respons simulasi>"
}
```

### Endpoint CRUD

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/api/simulations?limit=50&offset=0` | Daftar dan jumlah riwayat milik user aktif |
| GET | `/api/simulations/{id}` | Detail milik user aktif |
| PATCH / PUT | `/api/simulations/{id}` | Hanya `title` dan/atau `notes` |
| DELETE | `/api/simulations/{id}` | Hapus riwayat milik user aktif |

Untuk ID yang tidak ada atau milik user lain, backend mengembalikan 404 yang sama agar keberadaan data tidak dibocorkan. Status, tipe, user ID, dan timestamp immutable.

Backend tidak mengembalikan password hash, private key, shared secret, atau session key.
