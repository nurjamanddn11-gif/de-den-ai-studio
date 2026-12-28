# DE DEN AI STUDIO — Starter Build 0.1

Ini adalah aplikasi web mobile-first/PWA yang bisa dibuka dan dipasang dari Chrome Android. Versi pertama sudah memiliki dashboard, daftar akun (catatan lokal), generator paket konten (mode contoh jika AI belum dikonfigurasi), library draft, pusat monetisasi, dan halaman konfigurasi Supabase.

## Penting: apa yang sudah dan belum aktif

**Sudah berfungsi:** dashboard, tambah/hapus akun secara lokal, membuat paket contoh, menyimpan/membuka/menghapus draft di browser, navigasi mobile, PWA dasar.

**Butuh konfigurasi:** akun cloud Supabase, login, dan generator AI sungguhan melalui Supabase Edge Function.

**Belum tersedia di build ini:** OAuth TikTok, upload video otomatis, pembuatan file video dari model video AI, analytics TikTok, affiliate API, pembayaran. Fitur-fitur itu memerlukan kredensial, persetujuan platform, dan integrasi tambahan. Jangan menganggap tombol/draft sama dengan posting ke TikTok.

## A. Jalankan paling gampang dari HP Android

1. Ekstrak ZIP ini menggunakan aplikasi Files/ZArchiver.
2. Buat akun GitHub jika belum punya.
3. Di GitHub, buat repository baru bernama `de-den-ai-studio`.
4. Upload seluruh isi folder hasil ekstrak ke repository (menu Add file / Upload files).
5. Buka `https://app.netlify.com/drop` di Chrome dan deploy folder hasil download/hasil ekstrak jika alur upload folder tersedia. Alternatif: sambungkan repository GitHub ke Netlify dan pilih deploy.
6. Buka URL website dari Netlify. Di Chrome tekan menu ⋮ > **Tambahkan ke layar utama** / **Install app**.

Catatan: service worker/PWA memerlukan HTTPS; Netlify menyediakan HTTPS.

## B. Aktifkan Supabase cloud + login

1. Buka https://supabase.com dan buat project baru.
2. Simpan database password di tempat aman.
3. Masuk Project Settings > API. Salin **Project URL** dan **anon/public key** (atau publishable key). Jangan pernah salin `service_role` key ke browser.
4. Di Supabase, buka SQL Editor, tempel seluruh isi `supabase/schema.sql`, lalu Run.
5. Di aplikasi DE DEN AI STUDIO > Pengaturan, tempel Project URL dan anon/public key, tekan **Simpan & hubungkan**.
6. Daftar dengan email dan password melalui panel Akun cloud. Jika email confirmation aktif, konfirmasi email terlebih dahulu, lalu login.

Catatan: starter ini menyiapkan skema cloud dan login. Penyimpanan akun/konten pada UI versi ini masih lokal browser; sinkronisasi CRUD cloud perlu tahap berikutnya.

## C. Aktifkan AI sungguhan

1. Buat OpenAI API key dari https://platform.openai.com/api-keys. API billing terpisah dari langganan ChatGPT.
2. Install Supabase CLI pada komputer/lingkungan terminal yang mendukung, atau gunakan GitHub Codespaces dari Chrome Android (GitHub > repository > Code > Codespaces > Create codespace).
3. Di terminal Codespaces, install/login Supabase CLI sesuai dokumentasi resmi: https://supabase.com/docs/guides/cli
4. Hubungkan project: `supabase link --project-ref PROJECT_REF`
5. Set secret: `supabase secrets set OPENAI_API_KEY=sk-...`
6. Deploy function: `supabase functions deploy generate-content`
7. Pastikan fungsi memakai JWT verification (default Supabase). Login dari aplikasi, lalu coba AI Content Creator.

Jangan menaruh OpenAI API key di `app.js`, `config.js`, atau browser. Jangan kirim API key ke orang lain. Atur batas pengeluaran API di dashboard provider.

## D. TikTok — jalur integrasi resmi

Untuk menghubungkan dan mempublikasikan konten:
1. Daftar aplikasi di https://developers.tiktok.com/
2. Baca dokumentasi Content Posting API: https://developers.tiktok.com/doc/content-posting-api-get-started/
3. Implementasikan Login Kit/OAuth dan minta scope posting yang diperlukan (mis. `video.publish` sesuai persyaratan TikTok).
4. Ikuti URL redirect, verifikasi domain, review, dan audit aplikasi.
5. Gunakan endpoint resmi Direct Post atau Upload API sesuai izin yang disetujui. Aplikasi yang belum lolos audit dapat dibatasi ke private visibility.
6. Simpan access/refresh token di backend terenkripsi/secret manager, bukan di localStorage atau frontend.
7. Tambahkan preview, persetujuan pengguna, pemeriksaan hak cipta, dan log status sebelum mengaktifkan publikasi.

Jangan otomatisasi login dengan password, scraping, atau bot browser yang melanggar ketentuan TikTok. Jangan menjanjikan monetisasi atau pendapatan pasti.

## Struktur folder

- `index.html` — layar aplikasi
- `style.css` — tampilan responsif
- `app.js` — navigasi, penyimpanan lokal, generator, Supabase client
- `config.js` — konfigurasi frontend kosong
- `manifest.webmanifest`, `sw.js` — PWA dasar
- `supabase/schema.sql` — tabel + Row Level Security
- `supabase/functions/generate-content/index.ts` — backend proxy OpenAI

## Batasan versi 0.1

Starter ini sengaja tidak meminta password TikTok dan tidak melakukan upload palsu. Setelah dashboard berhasil dipasang, tahap pengembangan berikutnya adalah sinkronisasi database, OAuth TikTok, video rendering, scheduler server-side, analytics, dan workflow affiliate.
