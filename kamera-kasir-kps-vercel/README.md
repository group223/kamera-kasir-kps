# Kamera Kasir KPS Sampah SPBU (Vercel + GitHub Ready)

Aplikasi Web Mobile-First untuk operator SPBU mencatat transaksi BBM **KPS Sampah** dengan alur **1 Struk Pertamina untuk Banyak Bon Pemda**, dilengkapi pembacaan otomatis **Gemini Vision OCR**, validasi anti-dobel **No. Bon 6-Digit**, penguncian **Nopol `DA`**, dan ekspor **Excel 4-Tab** (`Grup_Struk`, `Truk_Sampah`, `Pick_Up`, `Total_Keseluruhan`).

## Struktur Folder
- `index.html` — Antarmuka kamera kasir HP operator (Mobile-First `100dvh`, kompresi foto otomatis, offline localStorage, export Excel `.xls`).
- `api/ocr.js` — Vercel Serverless Function untuk membaca foto Bon Pemda & Struk Pertamina menggunakan Gemini Vision secara aman.
- `vercel.json` — Konfigurasi header izin kamera & routing Vercel.
- `manifest.json` — Konfigurasi PWA (*Add to Home Screen* di HP Android/iPhone).
- `google-apps-script/Code.gs` — Opsional: skrip sinkronisasi otomatis ke Google Sheets.

## Cara Upload ke GitHub & Deploy ke Vercel
1. **Ekstrak file ZIP ini** ke sebuah folder di komputer/HP Anda.
2. Buat repository baru di **GitHub** (misalnya `kamera-kasir-kps`), lalu upload semua isi folder ini (pastikan `index.html`, `api/`, `vercel.json`, `package.json`, `manifest.json` berada di folder utama repository).
3. Buka **[vercel.com](https://vercel.com)** -> **Add New Project** -> pilih repository GitHub tersebut.
4. Sebelum klik **Deploy**, buka bagian **Environment Variables** dan tambahkan:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** *(Tempel API Key gratis dari [Google AI Studio](https://aistudio.google.com/apikey))*
5. Klik **Deploy**. Setelah selesai, buka URL Vercel di browser HP operator lalu pilih **Tambahkan ke Layar Utama (Add to Home Screen)**.
