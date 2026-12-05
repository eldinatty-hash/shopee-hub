PANDUAN SHOPEE HUB — WEBSITE PENJUALAN ONLINE BERBASIS CLOUD
==========================================================

ISI FOLDER
- index.html                  halaman login dan dashboard
- style.css                  tampilan responsif untuk laptop/HP
- config.js                  URL dan anon/public key Supabase
- app.js                     fungsi login dan pengelolaan data
- supabase/schema.sql        struktur database, RLS, Storage, produk awal

PENTING
1. Buat proyek Supabase BARU bernama shopee-hub. Jangan gunakan proyek cafe-beta-aus.
2. Jalankan supabase/schema.sql di SQL Editor pada proyek shopee-hub.
3. Buat akun admin melalui Authentication > Users > Add user.
4. Salin UUID user admin, lalu jalankan SQL berikut (ganti UUID dan data contoh):
   insert into public.admin_profiles (id,nim,full_name,age,religion,status,address)
   values ('UUID-USER-ADMIN','23123456','Nama Admin',21,'-','Aktif','Alamat Admin');
   UUID harus sama persis dengan ID user yang dibuat di Authentication.
5. Isi config.js:
   SUPABASE_URL: URL proyek dari Project Settings > API
   SUPABASE_ANON_KEY: anon/public key dari Project Settings > API
   Gunakan anon/public key saja. JANGAN gunakan service_role/secret key di website.
6. Buka index.html melalui Live Server di VS Code untuk pengujian. Login memakai email dan password admin yang dibuat di langkah 3.

MEMBUAT PROYEK SUPABASE BARU
1. Login ke https://supabase.com/dashboard
2. Klik New project.
3. Pilih organisasi yang sama, beri nama shopee-hub, buat database password baru dan simpan dengan aman.
4. Pilih region terdekat yang tersedia, lalu Create new project.
5. Setelah proyek siap, buka SQL Editor > New query.
6. Buka file supabase/schema.sql, salin seluruh isinya, tempel ke SQL Editor, lalu klik Run.
7. Buka Authentication > Users > Add user. Buat email/password admin.
8. Salin UUID user tersebut. Jalankan perintah INSERT profil admin di bagian PENTING.
9. Buka Project Settings > API. Salin Project URL dan anon/public key ke config.js.
10. Buka Storage. Bucket product-images dibuat otomatis oleh schema.sql.

CATATAN FITUR
- Dashboard menampilkan profil admin berdasarkan admin_profiles.
- Kalender menandai tanggal yang mempunyai catatan absensi.
- Jadwal Kerja menyimpan jam masuk dan jam pulang per tanggal.
- Upload Barang menyediakan CRUD (tambah, lihat, edit, hapus), harga, diskon, stok, deskripsi, dan unggah foto.
- Laporan Barang membaca stok dari tabel products.
- Data Pelanggan menyimpan data pelanggan.
- Daftar Pesanan mencatat pelanggan, produk, jumlah, harga, status, dan tanggal.
- Jumlah Pembeli menghitung pelanggan unik yang memiliki pesanan berstatus diproses/dikirim/selesai.
- Untuk demo tugas, pesanan dicatat oleh admin melalui dashboard. Website ini belum memiliki halaman checkout publik, akun pembeli, payment gateway, atau integrasi kurir.
- Foto profil admin dapat diisi langsung pada kolom avatar_url di admin_profiles menggunakan URL foto yang dapat diakses.
- Perubahan status pesanan tidak otomatis mengurangi stok. Stok otomatis dikurangi saat admin membuat pesanan dengan status selain menunggu/dibatalkan. Periksa stok bila mengubah status secara manual.

MENJALANKAN DI VS CODE
1. Ekstrak ZIP ke folder, misalnya Documents/shopee-hub.
2. Buka VS Code > File > Open Folder > pilih folder shopee-hub.
3. Pasang ekstensi Live Server (jika belum ada).
4. Klik kanan index.html > Open with Live Server.
5. Login menggunakan akun admin Supabase.

GIT DAN GITHUB
1. Pastikan Git sudah terpasang. Di terminal VS Code:
   git --version
2. Atur identitas Git (gunakan nama dan email GitHub Anda):
   git config --global user.name "Nama Anda"
   git config --global user.email "email-github-anda"
3. Di GitHub, buat repository baru bernama shopee-hub. Pilih Public jika ingin memakai GitHub Pages gratis.
   Buat repository kosong; jangan centang Add README bila folder lokal sudah memiliki file.
4. Di terminal VS Code, pastikan terminal berada di folder shopee-hub, lalu jalankan:
   git init
   git add .
   git commit -m "Upload awal Shopee Hub"
   git branch -M main
   git remote add origin https://github.com/USERNAME/shopee-hub.git
   git push -u origin main
   Ganti USERNAME dengan username GitHub Anda.
5. Jika diminta login, pilih Sign in with your browser dan selesaikan otorisasi GitHub.
6. Untuk perubahan berikutnya:
   git add .
   git commit -m "Perbarui Shopee Hub"
   git push

HOSTING HTTPS DENGAN GITHUB PAGES
1. Buka repository shopee-hub di GitHub.
2. Masuk Settings > Pages.
3. Pada Build and deployment, pilih Deploy from a branch.
4. Branch pilih main dan folder pilih /(root), lalu Save.
5. Tunggu proses deployment. URL biasanya berbentuk:
   https://USERNAME.github.io/shopee-hub/
6. Buka URL itu dari HP. Pastikan file config.js berisi URL dan anon key Supabase yang benar.
7. Setiap git push ke branch main akan memperbarui website setelah proses Pages selesai.

KEAMANAN DAN PEMBATASAN
- File config.js berisi anon/public key. Key ini memang digunakan di browser; keamanan data bergantung pada Row Level Security (RLS) yang disiapkan di schema.sql.
- Jangan pernah menaruh service_role key, password database, atau password admin di file HTML/JS atau GitHub.
- Repository Public berarti kode frontend dapat dilihat orang lain. Jangan simpan data rahasia di repository.
- SQL sudah mengaktifkan RLS dan membatasi operasi tabel ke user yang memiliki profil admin berstatus Aktif.
- Jika muncul "permission denied", periksa apakah schema.sql sudah dijalankan pada proyek yang benar dan baris admin_profiles sudah dibuat dengan UUID user yang benar.
- Produk awal hanya nama, deskripsi, harga, diskon, dan stok; foto produk diunggah sendiri lewat menu Upload Barang.

TROUBLESHOOTING
- "Konfigurasi Supabase belum diisi": periksa config.js.
- "Invalid login credentials": periksa email/password di Authentication > Users.
- Profil admin tidak ditemukan: masukkan baris ke admin_profiles dengan UUID user yang sama.
- "permission denied": pastikan SQL schema.sql dijalankan penuh pada proyek shopee-hub.
- Foto tidak tampil: cek bucket product-images dan file yang berhasil diunggah.
- GitHub Pages 404: pastikan Settings > Pages memakai branch main dan folder /(root), lalu tunggu deployment.

Selamat mengerjakan Shopee Hub!
