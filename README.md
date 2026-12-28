# Nayun's Persona

Portofolio bergaya menu game. HTML, CSS, dan JavaScript biasa: tanpa framework, tanpa `npm install`, tanpa build.

| File | Isi |
| --- | --- |
| `index.html` | Semua teks, link, dan gambar. Edit di sini untuk mengganti konten. |
| `css/style.css` | Tampilan. Warna utama ada di `:root` paling atas. |
| `js/app.js` | Pindah layar, keyboard, geser (swipe), video, dan musik. |
| `assets/` | Font, gambar (WebP), video, dan musik yang sudah dikompres. |

## Menjalankan di komputer

```bash
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

## Menambah halaman detail di About

1. Salin satu `<section class="view detail">` di `index.html`, lalu ganti `data-route`, misalnya `about/projects`.
2. Tambahkan link `<a class="item bar" href="#/about/projects">` di daftar About.

Tombol Prev dan Next mengikuti urutan section di `index.html`.
