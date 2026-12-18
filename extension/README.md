# BacoKitab Chrome Extension

Ekstensi Google Chrome resmi untuk **BacoKitab** agar pengguna dapat langsung menganalisa I'rab dan melihat riwayat analisa dari browser tanpa harus membuka tab aplikasi web.

## Fitur Utama
- **Ikon Mengambang Saat Blok Teks (mirip Google Terjemah)**: Blok teks Arab di halaman web mana pun → ikon **BacoKitab** muncul di dekat teks → klik ikon tersebut untuk langsung menempelkan teks ke textarea ekstensi (lalu klik tombol **Analisis Kalimat** secara manual).
- **Popup & Side Panel**: Klik ikon ekstensi untuk membuka Popup cepat, atau klik **Side Panel** agar BacoKitab tetap terbuka di sisi halaman web yang sedang dibaca.
- **Klik Kanan (Context Menu)**: Blok kalimat Arab di website mana pun → klik kanan → pilih **Analisa I'rab di BacoKitab**.
- **Analisa I'rab & Detail Shorof**: Mendukung mode *I'rab Ringkas*, *I'rab Detail*, detail morfologi kata, dan tempel gambar (`Ctrl+V` / unggah OCR di Side Panel & jendela mengambang).
- **Riwayat Analisa**: Terhubung langsung dengan akun Supabase BacoKitab Anda.

## Cara Build & Pasang di Chrome

1. Jalankan perintah build ekstensi dari folder root proyek:
   ```bash
   npm run build:extension
   ```
   Hasil build siap pakai akan dibuat di folder `dist-extension/`.

2. Buka Google Chrome lalu kunjungi alamat:
   ```
   chrome://extensions
   ```

3. Aktifkan **Developer mode** (pojok kanan atas).

4. Klik **Load unpacked**, lalu pilih folder `dist-extension/` di dalam proyek ini.
