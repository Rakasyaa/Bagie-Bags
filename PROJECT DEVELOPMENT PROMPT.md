# PROJECT DEVELOPMENT PROMPT — BAGIEE BAGS E-COMMERCE

## 1. PROJECT CONTEXT

Saya memiliki project bernama **Bagiee Bags**, yaitu website e-commerce untuk brand handmade bag charm.

Project ini sebelumnya sudah memiliki prototype frontend dengan beberapa halaman utama:

- Home
- Products
- About Us
- Profile
- Cart

Website masih berupa frontend prototype dan belum mempunyai backend, database, authentication, maupun sistem transaksi yang sebenarnya.

Tugas kamu adalah **melanjutkan dan mengembangkan project yang sudah ada**, bukan membuat project baru dari nol.

Sebelum melakukan perubahan:

1. Periksa seluruh struktur folder dan file project.
2. Baca README.md dan pahami dokumentasi yang sudah tersedia.
3. Periksa halaman, komponen, CSS, aset gambar, logo, dan JavaScript yang sudah dibuat.
4. Identifikasi framework dan dependency yang saat ini digunakan.
5. Pahami desain dan alur website yang sudah berjalan.
6. Buat rencana pengembangan sebelum mengubah file.

Jangan menghapus atau mengganti aset, komponen, maupun halaman yang masih relevan.

## 2. BRAND IDENTITY & DESIGN DIRECTION

Pertahankan identitas visual Bagiee Bags yang sudah ada.

Karakter brand:

- Playful
- Personal
- Warm
- Expressive
- Colorful
- Approachable

Palet warna utama:

- Logo Red
- Soft Pink
- Warm Cream
- Ivory
- Dark Brown
- Light Red

Typography:

- Plus Jakarta Sans sebagai font utama.
- DM Mono sebagai supporting font.

Arah desain:

- Cute, modern, clean, dan aesthetic.
- Tidak terlalu ramai atau terlalu banyak dekorasi.
- Mengutamakan foto produk.
- Rounded corners secukupnya.
- Whitespace yang nyaman.
- Micro-interactions dan hover effects yang halus.
- Responsive untuk desktop, tablet, dan mobile.
- Navigasi sederhana dan mudah dipahami.

Kamu diperbolehkan memperbaiki kombinasi warna, ukuran typography, spacing, layout, card, button, dan elemen visual lainnya selama masih sesuai dengan karakter awal Bagiee Bags.

Jangan membuat tampilan seperti template dashboard atau ecommerce generik. Website harus tetap memiliki identitas visual Bagiee Bags.

Gunakan aset gambar produk dan logo yang sudah tersedia di project. Jangan mengganti gambar produk dengan gambar acak atau placeholder jika aset aslinya masih tersedia.

## 3. TECHNOLOGY STACK

Gunakan teknologi berikut:

### Frontend

- Next.js dengan App Router.
- React.
- TypeScript.
- Tailwind CSS.

### Backend

- Next.js Server Components.
- Next.js Server Actions atau Route Handlers untuk kebutuhan API.
- Server-side validation dan business logic.

### Database & Storage

- Supabase PostgreSQL untuk database.
- Supabase Storage untuk penyimpanan gambar produk, foto custom, dan aset lainnya.
- Supabase Auth untuk authentication ketika tahap integrasi akun dimulai.

### Tools pendukung

- Git dan GitHub.
- npm sebagai package manager.

Jangan mengganti stack utama tanpa alasan teknis yang kuat.

Jangan menggunakan database lokal atau localStorage sebagai pengganti database permanen ketika integrasi Supabase sudah dimulai.

Untuk tahap UI, gunakan mock data terstruktur terlebih dahulu agar halaman dapat dikembangkan tanpa menunggu konfigurasi Supabase.

## 4. HOME PAGE

Pertahankan struktur dan konten homepage yang sudah ada.

Namun, perbaiki bagian **"Find Your Charm"**.

Bagian tersebut sebelumnya terlihat seperti katalog produk. Ubah menjadi section Product Preview yang memperkenalkan beberapa produk unggulan.

Ikuti bagian Product Preview yang terdapat di README.

Produk yang diperkenalkan:

- What's in Our Charm
- Lipiee
- Wiggie
- Bloomie

Ketentuan desain:

1. Setiap produk mempunyai gambar, nama, dan deskripsi singkat.
2. Gunakan layout alternating left-right:
   - Produk pertama: gambar kiri, deskripsi kanan.
   - Produk kedua: deskripsi kiri, gambar kanan.
   - Produk ketiga: gambar kiri, deskripsi kanan.
   - Produk keempat: deskripsi kiri, gambar kanan.
3. Gunakan foto produk asli dari folder assets/products.
4. Buat tampilan yang menarik, editorial, dan tidak menyerupai product grid.
5. Berikan jarak yang cukup antarproduk.
6. Tambahkan tombol di bagian akhir:

   **Explore All Products →**

   Tombol mengarah ke halaman Products.

Jangan mengubah keseluruhan homepage tanpa alasan. Pertahankan hero, navigasi, brand introduction, footer, dan section lain yang sudah sesuai.

## 5. PRODUCTS PAGE

Pertahankan halaman Products dengan konsep katalog berbentuk grid.

Setiap product card menampilkan:

- Foto produk.
- Nama produk.
- Harga.
- Badge seperti New Arrival atau Best Seller jika tersedia.
- Tombol atau interaksi untuk melihat detail produk.

Fitur:

- Product listing.
- Filter kategori.
- Search produk.
- Sorting harga atau produk terbaru.
- Product availability.

Data produk nantinya diambil dari database Supabase.

Untuk tahap awal, gunakan mock data yang strukturnya sudah disiapkan agar mudah diganti dengan data Supabase.

### PRODUCT DETAIL PAGE

Perbaiki halaman detail produk agar mendukung produk biasa dan produk yang dapat dikustomisasi.

Jangan membuat semua produk memiliki pilihan custom yang sama.

Gunakan konfigurasi berdasarkan jenis produk.

Informasi yang ditampilkan:

- Foto produk.
- Nama produk.
- Harga.
- Deskripsi.
- Ketersediaan.
- Pilihan customization jika produk mendukung.
- Quantity.
- Product subtotal.
- Add to Cart.
- Buy Now.

### CUSTOMIZATION FLOW

Untuk produk seperti Wiggie, Bloomie, Lipiee, dan Pawpie, pelanggan perlu memilih tiga warna benang:

- A Color
- B Color
- C Color

Pilihan warna awal:

- Baby Pink
- Aqua
- Taro
- Baby Yellow
- Pistachio
- Navy
- Coklat Tua
- Burgundy
- Beige

Gunakan gambar referensi warna yang sudah tersedia jika ada.

Tampilkan warna dalam bentuk visual swatch dan nama warna. Jangan hanya menggunakan dropdown teks.

Setiap produk harus memiliki konfigurasi yang dapat dikelola oleh admin.

Untuk produk kolaborasi Crafty Crap:

- Tangled
- Loopy
- Checkmate

Gunakan pilihan warna sesuai katalog Crafty Crap:

- Coral
- Hitam
- Toska Muda
- Abu Sedang
- Donger
- Rosemary
- Lavender
- Maroon
- Putih
- Khaki
- Fucia

Perhatikan bahwa opsi warna Crafty Crap berbeda dengan pilihan warna benang produk Bagiee.

### PRODUCT DETAIL UX DECISION

Gunakan satu halaman Product Detail dengan customization yang terintegrasi di dalamnya.

Jangan membuat pengguna harus berpindah ke halaman lain hanya untuk memilih warna.

Urutan:

1. Melihat foto dan deskripsi.
2. Memilih customization.
3. Melihat ringkasan pilihan.
4. Memilih quantity.
5. Melihat total harga.
6. Menekan Add to Cart atau Buy Now.

Untuk customization yang mempunyai banyak opsi, gunakan accordion, stepper, atau section yang terorganisasi agar halaman tidak terasa terlalu panjang.

Tombol Add to Cart harus tetap mudah ditemukan.

Tambahkan validasi agar pengguna tidak dapat memasukkan produk custom sebelum menyelesaikan pilihan wajib.

### ADDITIONAL PHOTO FRAME

Sediakan opsi tambahan Photo Frame.

Ketentuan berdasarkan formulir pre-order:

- Jika membeli bag charm, tambahan photo frame seharga Rp3.000.
- Jika hanya membeli photo frame, harganya Rp5.000.

Jika pelanggan memilih photo frame:

- Tampilkan opsi upload foto.
- Tampilkan preview foto.
- Validasi format file dan ukuran file.
- Simpan informasi file bersama konfigurasi produk.

Jangan mewajibkan upload foto jika pelanggan tidak memilih photo frame.

Harga produk harus dapat diubah melalui admin, bukan ditulis permanen di frontend.

## 6. ABOUT US PAGE

Pertahankan halaman About Us yang sudah ada.

Jangan melakukan perubahan besar terhadap struktur atau kontennya.

Perbaiki hanya jika ada komponen yang tidak konsisten dengan desain halaman lain.

## 7. PROFILE & AUTHENTICATION

Halaman Profile digunakan untuk mengelola akun pengguna.

Buat tampilan yang sederhana, clean, dan mudah digunakan.

### Authentication

Sediakan:

- Login.
- Register.
- Logout.
- Forgot Password.

Metode login:

- Email atau username dan password.
- Tidak perlu login Google.
- Tidak perlu login melalui media sosial.

Register:

- Nama lengkap.
- Username.
- Email.
- Password.
- Konfirmasi password.

Login:

- Email/username.
- Password.

Gunakan authentication yang aman. Password tidak boleh disimpan dalam bentuk plaintext.

Ketika tahap integrasi Supabase dimulai, gunakan Supabase Auth. Simpan username dan data profil tambahan pada tabel profile yang berelasi dengan user authentication.

### USER PROFILE

Setelah login, pengguna dapat melihat:

- Nama lengkap.
- Username.
- Email.
- Nomor WhatsApp.
- Password (gunakan fitur ubah password, jangan tampilkan password asli).
- Foto profil jika diperlukan.
- Alamat pengiriman.

Fitur:

- Edit Profile.
- Change Password.
- Manage Address.
- Logout.

Jangan memaksa pengunjung login hanya untuk melihat produk atau memasukkan produk ke keranjang.

Guest checkout harus tetap tersedia.

Pengguna dapat memilih:

- Checkout sebagai guest.
- Login terlebih dahulu.
- Register akun baru.

Jika pengguna checkout sebagai guest, simpan informasi kontak dan alamat pada pesanan. Berikan kode pesanan untuk memeriksa status pesanan.

## 8. CART & ORDER PAGE

Halaman Cart akan dikembangkan menjadi pusat aktivitas belanja dan pesanan pengguna.

Gabungkan dua bagian dalam satu halaman:

### A. Shopping Cart

Menampilkan produk yang belum di-checkout.

Informasi:

- Foto produk.
- Nama produk.
- Harga.
- Customization yang dipilih.
- Quantity.
- Subtotal.
- Remove item.
- Update quantity.

Tampilkan:

- Subtotal.
- Biaya tambahan.
- Total.
- Checkout button.

Jika produk merupakan custom order, tampilkan seluruh pilihan warna A, B, C, serta photo frame jika dipilih.

### B. My Orders / Order History

Tampilkan pesanan yang sudah dibuat pengguna.

Gunakan tab atau filter status:

- All Orders.
- Waiting for Payment.
- Paid.
- Processing.
- Ready / Shipped.
- Completed.
- Cancelled.

Setiap pesanan menampilkan:

- Order ID.
- Tanggal pemesanan.
- Produk.
- Total pembayaran.
- Status pesanan.
- Tombol View Detail.

Pengguna dapat membuka detail untuk melihat konfigurasi produk, informasi pembayaran, dan perkembangan pesanan.

Jika pengguna sudah login, tampilkan pesanan berdasarkan akun.

Jika guest, berikan cara mencari pesanan menggunakan nomor order dan informasi verifikasi yang aman.

Jangan tampilkan riwayat pesanan seluruh pengguna kepada guest.

### CHECKOUT

Buat checkout sebagai halaman atau tahapan tersendiri.

Informasi:

- Nama penerima.
- Email.
- Nomor WhatsApp.
- Alamat lengkap.
- Kecamatan.
- Kota/Kabupaten.
- Provinsi.
- Kode pos.
- Catatan pesanan.

Tampilkan ringkasan produk dan total pembayaran.

Untuk tahap UI, metode pembayaran dapat berupa simulasi.

Siapkan struktur agar nantinya dapat diintegrasikan dengan payment gateway.

Jangan menganggap pembayaran berhasil hanya karena pengguna menekan tombol konfirmasi.

## 9. ADMIN DASHBOARD

Buat halaman admin terpisah dari customer website.

Admin memiliki akses melalui login khusus.

Jangan membuat admin otomatis dapat diakses melalui registrasi customer biasa.

Gunakan role-based authorization dan validasi hak akses di server.

### A. Dashboard

Tampilkan ringkasan:

- Total produk.
- Total pelanggan.
- Total pesanan.
- Pesanan menunggu pembayaran.
- Pesanan sedang diproses.
- Total penjualan.

Tambahkan daftar pesanan terbaru.

### B. Product Management

Admin dapat:

- Melihat seluruh produk.
- Menambahkan produk.
- Mengubah produk.
- Menghapus atau menonaktifkan produk.
- Mengunggah foto produk.
- Mengatur nama produk.
- Mengatur deskripsi.
- Mengatur harga.
- Mengatur kategori.
- Mengatur stok.
- Mengatur status produk.
- Menentukan produk unggulan.

Form tambah/edit produk harus mempunyai:

- Product name.
- Slug.
- Description.
- Price.
- Stock.
- Category.
- Product images.
- Collection.
- Availability status.
- Featured status.

### C. Customization Management

Admin dapat mengelola pilihan customization.

Contoh:

- Pilihan warna benang.
- Kode warna.
- Nama warna.
- Foto referensi warna.
- Status aktif/nonaktif.
- Pilihan warna A, B, C.
- Pilihan charm.
- Additional photo frame.
- Harga tambahan.

Customization harus dapat dihubungkan dengan produk tertentu.

Jangan membuat pilihan warna yang sama otomatis berlaku untuk seluruh produk.

### D. User Management

Admin dapat:

- Melihat daftar pelanggan.
- Melihat detail pelanggan.
- Menambahkan pelanggan jika diperlukan.
- Memperbarui data profil.
- Menonaktifkan atau menghapus akun sesuai kebijakan.

Jangan pernah menampilkan password pelanggan kepada admin.

Jangan menyimpan password secara manual atau plaintext.

### E. Order Management

Admin dapat melihat seluruh pesanan yang masuk.

Informasi:

- Order ID.
- Nama pelanggan.
- Kontak.
- Produk.
- Quantity.
- Customization.
- Total harga.
- Payment status.
- Order status.
- Tanggal pemesanan.

Admin dapat mengubah status:

- Pending Payment.
- Paid.
- Processing.
- Ready.
- Shipped.
- Completed.
- Cancelled.

Perubahan status harus tersimpan dan dapat dilihat customer.

Admin juga dapat melihat bukti pembayaran jika metode pembayaran manual digunakan.

### F. Promotion Management

Sediakan pengelolaan:

- Banner homepage.
- Seasonal collection.
- Promo.
- Discount.
- Best seller.
- New arrival.

Untuk tahap awal, fitur ini boleh dibuat sederhana.

## 10. GUEST & CUSTOMER EXPERIENCE

Prioritaskan kenyamanan pengguna.

Guest:

- Dapat melihat seluruh produk.
- Dapat mencari dan memfilter produk.
- Dapat membuka detail.
- Dapat melakukan customization.
- Dapat memasukkan produk ke keranjang.
- Dapat checkout tanpa login.
- Dapat melihat status pesanan dengan kode order dan verifikasi.

Customer:

- Dapat login.
- Dapat melihat profil.
- Dapat menyimpan alamat.
- Dapat melihat riwayat pesanan.
- Dapat melakukan pembelian ulang.
- Dapat menggunakan kembali konfigurasi custom sebelumnya.

Pastikan keranjang guest tidak hilang ketika pengguna berpindah halaman atau melakukan refresh.

Jika guest login setelah memiliki keranjang, sediakan mekanisme untuk menggabungkan keranjang jika memungkinkan.

## 11. SUPABASE INTEGRATION PLAN

Untuk saat ini, fokus pertama adalah membangun UI dan struktur aplikasi yang rapi.

Namun, seluruh komponen harus disiapkan agar mudah diintegrasikan dengan Supabase.

Jangan menulis query database langsung di setiap komponen UI.

Pisahkan:

- UI Components.
- Types.
- Mock Data.
- Services.
- Database Access.
- Validation.
- Authentication.
- Admin Authorization.

Rencanakan tabel database berikut:

1. profiles
2. categories
3. products
4. product_images
5. customization_options
6. product_customization_options
7. carts
8. cart_items
9. orders
10. order_items
11. payments
12. addresses
13. promotions

Sesuaikan relasi dan kebutuhan tabel setelah menganalisis alur bisnis.

Gunakan Supabase Storage untuk:

- Foto produk.
- Referensi warna.
- Foto yang diunggah customer untuk photo frame.

Perhatikan keamanan:

- Jangan menaruh Supabase service role key di frontend.
- Gunakan environment variables.
- Terapkan Row Level Security (RLS) ketika database mulai diintegrasikan.
- Customer hanya boleh mengakses data miliknya.
- Admin harus memiliki otorisasi yang diverifikasi di server.

Jika Supabase belum dikonfigurasi, jangan membuat klaim bahwa data sudah tersimpan permanen.

Untuk tahap UI, gunakan mock data dan local preview yang jelas statusnya.

Fitur upload admin harus dirancang dengan antarmuka final. Jika kredensial Supabase tersedia, implementasikan upload ke Storage. Jika belum, buat preview upload sementara dan jelaskan bahwa penyimpanan permanen menunggu konfigurasi Supabase.

## 12. DEVELOPMENT STRATEGY

Kerjakan project secara bertahap.

### PHASE 1 — Project Audit & UI Foundation

- Periksa project yang ada.
- Identifikasi struktur dan dependency.
- Pertahankan desain awal.
- Rapikan struktur komponen.
- Pastikan seluruh halaman konsisten.
- Buat responsive layout.

### PHASE 2 — Storefront

- Perbaiki Home Product Preview.
- Perbaiki Products.
- Perbaiki Product Detail.
- Implementasikan customization UI.
- Implementasikan Cart.
- Buat Checkout UI.

### PHASE 3 — Profile & Order

- Login UI.
- Register UI.
- Profile UI.
- Order History.
- Order Detail.
- Guest order lookup.

### PHASE 4 — Admin Dashboard

- Admin Login.
- Dashboard.
- Product CRUD UI.
- Image upload UI.
- Customization management.
- User management.
- Order management.
- Promotion management.

### PHASE 5 — Supabase

Setelah UI selesai dan disetujui:

- Setup Supabase project.
- Setup environment variables.
- Setup PostgreSQL schema.
- Setup Storage buckets.
- Implementasikan authentication.
- Implementasikan CRUD produk.
- Implementasikan upload gambar.
- Implementasikan order management.
- Implementasikan RLS.

Jangan langsung mengerjakan seluruh fase sekaligus tanpa memeriksa hasil setiap fase.

## 13. CODING RULES

1. Gunakan TypeScript secara konsisten.
2. Hindari penggunaan `any` jika tidak diperlukan.
3. Gunakan reusable components.
4. Pisahkan business logic dari UI.
5. Gunakan semantic HTML.
6. Buat loading, empty, error, dan success states.
7. Validasi seluruh input.
8. Gunakan responsive design.
9. Hindari duplikasi kode.
10. Jangan menghapus aset yang masih digunakan.
11. Jangan mengubah seluruh desain tanpa alasan.
12. Jangan membuat fitur palsu yang terlihat berhasil padahal belum terhubung.
13. Jangan hardcode data produk di banyak komponen.
14. Gunakan struktur data yang mudah dihubungkan ke Supabase.
15. Pertahankan navigasi dan URL yang konsisten.

Sebelum menambahkan library baru, periksa apakah dependency yang ada sudah menyediakan fungsi serupa.

Jangan mengubah konfigurasi project yang berfungsi tanpa alasan teknis.

## 14. FIRST TASK — START HERE

Untuk pengerjaan pertama, jangan langsung membuat semua fitur.

Lakukan langkah berikut:

1. Audit seluruh project.
2. Baca README dan periksa aset.
3. Identifikasi halaman yang sudah ada.
4. Buat laporan singkat struktur project dan teknologi yang digunakan.
5. Berikan rekomendasi struktur folder Next.js yang sesuai.
6. Identifikasi komponen yang bisa dipertahankan dan yang perlu diperbaiki.
7. Buat daftar pekerjaan berdasarkan prioritas.
8. Identifikasi kebutuhan mock data.
9. Identifikasi kebutuhan Supabase yang nantinya diperlukan.
10. Setelah audit selesai, mulai implementasikan Phase 1 dan lanjutkan ke Phase 2 secara terkontrol.

Jangan langsung menghapus atau mengganti project lama.

Jika ada keputusan teknis yang belum jelas, jelaskan alasannya dan pilih solusi yang paling sederhana, aman, dan mudah dikembangkan.

**TARGET AKHIR:**

Membangun website e-commerce Bagiee Bags yang memiliki pengalaman belanja personal, katalog produk dinamis, customization bag charm, keranjang, checkout, customer account, serta admin dashboard untuk mengelola seluruh operasional toko.

Website harus mempertahankan identitas visual Bagiee Bags yang sudah ada, tetapi memiliki struktur kode yang lebih rapi, scalable, dan siap diintegrasikan dengan Supabase.
