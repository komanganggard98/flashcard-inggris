# Flashcard Inggris

## Jalankan lokal
    npm install
    npm run dev

## Deploy ke Vercel
Push ke GitHub, lalu di Vercel pilih Add New > Project > import repo. Preset Vite terdeteksi otomatis.

## Data
- Kartu awal ada di `src/data/cards.json`.
- Tambah/edit/hapus tersimpan di localStorage browser, bukan di file.
- Agar permanen di projek: Ekspor JSON, timpa `src/data/cards.json`, commit, push.
  Browser yang sudah punya data lokal tetap memakai data lokalnya.
