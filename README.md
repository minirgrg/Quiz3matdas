# Diferensia

Aplikasi web Quiz 3 Matematika Dasar, **Kasus D: Kalkulator Turunan dan Diferensiabilitas Fungsi**. Perhitungan berlangsung di browser; aset dan font matematika dibundel sehingga aplikasi lokal tidak memerlukan internet setelah dependensi terpasang.

## Menjalankan lokal

Gunakan Node.js **22.12 atau lebih baru** (Node 24 disarankan) dan npm.

```sh
npm ci
npm run dev
```

Buka URL lokal yang dicetak Vite, biasanya `http://127.0.0.1:5173`. Untuk memeriksa produksi:

```sh
npm run check
npm run preview
```

`npm run check` menjalankan pengujian dan build TypeScript/Vite. `npm run preview` menyajikan direktori `dist`, biasanya pada port 4173. Folder `dist` juga dapat disajikan dengan server berkas statis lainnya.

## Fitur

- Input polinomial, hasil kali dua polinomial, dan hasil bagi dengan pembilang/penyebut maksimal kuadrat.
- Aturan pangkat, hasil kali, dan hasil bagi dengan langkah perhitungan serta notasi matematika.
- Koefisien bilangan bulat, pecahan, dan desimal dihitung dengan pecahan eksak berbasis BigInt.
- Domain fungsi dan turunan mempertahankan akar penyebut asli, termasuk faktor yang dicoret.
- Pemeriksaan fungsi potongan `L(x)` untuk `x < a` dan `R(x)` untuk `x >= a`: nilai fungsi, limit, kontinuitas, turunan satu sisi, dan kesimpulan.
- Grafik fungsi/turunan dan fungsi potongan dengan pilihan rentang, legenda, tooltip, serta titik terbuka/tertutup.
- Contoh siap dipakai, reset, validasi masukan, dan tampilan responsif.

## Menulis ekspresi

Pilih bentuk fungsi yang sesuai sebelum menghitung. Contoh: `4x^2+3x-2`, `(2x+1)(x-3)`, `(x+1)/(x-2)`. Perkalian boleh ditulis `2*x`, `2x`, atau antarkurung. Notasi `x²` dan `x³` juga diterima.

Gunakan tanda titik untuk desimal (`0.5`) dan tanda kurung untuk koefisien pecahan, misalnya `(1/2)*x^2`. Pangkat harus bulat nonnegatif. Demi respons aplikasi, input dibatasi 500 karakter dan polinomial maksimal derajat 32 per faktor. Hasil kali dapat berderajat 64. Kedua cabang fungsi potongan dan kedua bagian hasil bagi maksimal derajat 2. Titik sambung dapat ditulis sebagai `1`, `-2`, `0.5`, atau `1/2`.

Parser hanya menerima angka, variabel `x`, tanda kurung, dan operasi `+ - * / ^`. Fungsi trigonometri, akar sebagai fungsi masukan, assignment, akses properti, dan eksekusi kode tidak diterima. `mathjs` hanya membaca struktur ekspresi; tidak ada `eval`, `compile`, atau evaluasi masukan melalui mathjs. Mesin sendiri membaca struktur tersebut menjadi koefisien polinomial.

## Ketepatan matematika

Kontinuitas diuji dengan kesamaan eksak `L(a) = R(a) = f(a)`, dengan `f(a) = R(a)`. Jika kontinu, kedua turunan satu sisi dihitung dari turunan cabang. Jika tidak kontinu, turunan kiri diperiksa dari definisi `(L(a+h)-R(a))/h` saat `h -> 0-`, sehingga kemiringan cabang kiri tidak disalahartikan sebagai turunan satu sisi yang bernilai hingga.

Grafik memakai sampel floating point untuk visualisasi; hasil simbolik, perbandingan kontinuitas, dan kesimpulan tidak bergantung pada sampel atau toleransi numerik. Nilai ekstrem grafik dipotong dari rentang tampilan agar kurva terbaca. Nilai pada akar penyebut ditandai tidak terdefinisi, termasuk pada lubang yang dapat dihilangkan secara aljabar.

## Kasus uji utama

| Input                   | Hasil manual yang diharapkan                     |
| ----------------------- | ------------------------------------------------ |
| `4x^2+3x-2`             | `8x+3`                                           |
| `(2x+1)(x-3)`           | `4x-5`                                           |
| `(x+1)/(x-2)`           | `-3/(x-2)^2`, domain `x != 2`                    |
| `L=x^2, R=2x-1, a=1`    | Kontinu, turunan kiri/kanan 2; diferensiabel     |
| `L=x^2, R=3x-2, a=1`    | Kontinu, turunan 2 dan 3; tidak diferensiabel    |
| `L=x^2, R=x^2+1, a=1`   | Limit 1 dan 2; tidak kontinu/tidak diferensiabel |
| `(x^2-1)/(x-1)`         | Turunan 1 pada domain `x != 1`                   |
| `L=0.1+0.2, R=0.3, a=0` | Sama persis, kontinu dan diferensiabel           |

Jalankan `npm test` untuk pengujian otomatis, termasuk parser, kasus khusus, dan jeda grafik. Pengujian ini melengkapi pemeriksaan manual, bukan menggantikannya.

## Deploy GitHub → Vercel

1. Buat repository GitHub, lalu unggah isi proyek termasuk `package.json` dan `package-lock.json`. Jangan unggah `node_modules`, `.npm-cache`, atau `dist`.
2. Di Vercel pilih **Add New → Project**, hubungkan GitHub, dan impor repository tersebut.
3. Gunakan preset **Vite**, build command `npm run build`, output directory `dist`, dan versi Node **24.x**. `vercel.json` sudah menyimpan pengaturan build. Tidak diperlukan environment variable.
4. Deploy proyek dan periksa ketiga contoh turunan serta dua contoh diferensiabilitas pada URL produksi.
5. Jadikan `main` sebagai production branch. Push berikutnya ke branch tersebut dapat menghasilkan deployment produksi; branch lain dapat digunakan untuk preview.

Koneksi akun, repository tujuan, dan deployment dilakukan melalui akun GitHub/Vercel pemilik proyek. Konfigurasi proyek tidak membuat atau memublikasikan repository secara otomatis.

## Struktur dan dependensi

- `src/math`: parser yang dibatasi, koefisien polinomial, pecahan eksak, domain, diferensiabilitas, sampling grafik, dan pengujian.
- `src/components`: renderer KaTeX, grafik Recharts, dan ikon SVG.
- `src/App.tsx`: formulir dan hasil perhitungan dalam dua tab.
- `src/styles.css`: gaya responsif, fokus keyboard, dan reduced motion.

React/Vite/TypeScript, mathjs (Apache-2.0), Fraction.js (MIT), KaTeX (MIT), dan Recharts (MIT) dipasang dengan versi pasti; dependensi transitif dikunci dalam lockfile.

## Penggunaan AI

OpenAI Codex digunakan untuk membantu perencanaan, implementasi antarmuka dan mesin matematika, pengujian, serta penyusunan README. Pengguna tetap perlu memahami dan memverifikasi konsep, rumus, serta hasil sebelum digunakan untuk penilaian.
