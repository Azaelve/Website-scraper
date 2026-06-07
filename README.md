# 🌐 Website Scraper - Ekstrak HTML, CSS, dan JavaScript

Tool sederhana berbasis **Node.js** untuk mengambil konten lengkap dari sebuah website:  
- HTML utama  
- Semua CSS (inline & eksternal)  
- Semua JavaScript (inline & eksternal)

> ⚠️ **Peringatan**: Gunakan hanya untuk pembelajaran atau website milik sendiri. Hormati `robots.txt` dan ketentuan hukum setempat.

## ✨ Fitur

- Mengambil HTML halaman utama
- Mendeteksi dan mendownload semua file CSS eksternal
- Mendeteksi dan mendownload semua file JavaScript eksternal
- Menyimpan CSS/JS inline (dari tag `<style>` dan `<script>` tanpa `src`)
- Output disimpan rapi dalam folder `scraped/`

## 📦 Prasyarat

- **Node.js** versi 18 atau lebih baru (karena menggunakan `fetch` global)
- npm (biasanya sudah termasuk)

## 🚀 Instalasi

```bash
git clone https://github.com/username/repo-name.git
cd Website-scraper
npm install
```
