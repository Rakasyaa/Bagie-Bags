# Bagiee Bags — Storefront & Admin E-Commerce

<p align="center">
  <img src="./public/assets/logo/logo_rb_bagiee.bags.png" alt="Logo Bagiee Bags" width="200">
</p>

<p align="center">
  <strong>Bagiee Bags</strong> — Everything About Charm. Playful handmade macrame bag charms, customizable to carry your story.
</p>

<p align="center">
  <a href="https://bagie-bags.vercel.app">Live Website</a>
   • 
  <a href="https://github.com/rakasyaa/Bagie-Bags">Repository</a>
</p>

---

## ✨ Overview

**Bagiee Bags** adalah aplikasi web e-commerce storefront dan admin dashboard untuk brand bag charm handmade *Bagiee Bags* yang mengusung karakter **warm, playful, personal, dan customizable**.

Website ini dibangun menggunakan **Next.js (App Router)**, **React 19**, **TypeScript**, dan **Tailwind CSS v4**, serta terhubung langsung dengan **Supabase** (PostgreSQL & Storage) dan di-deploy di **Vercel**.

### 🌐 Live Website

[bagie-bags.vercel.app](https://bagie-bags.vercel.app/products)

---

## 🎨 Brand & Visual System

Palet antarmuka dirancang hangat dan konsisten di seluruh storefront maupun admin panel:

- **Brand Red (`#a11b20`)** — Aksen utama, tombol aksi, dan highlight
- **Ivory (`#fef9f2`)** & **Warm Cream (`#f8efe4`)** — Latar belakang editorial
- **Blush (`#fde1e3`)** & **Rose (`#e7b4b8`)** — Border, kartu, dan elemen aksen lembut
- **Ink (`#2b2020`)** & **Wine (`#722f37`)** — Tipografi dan kontras tinggi

---

## 🚀 Fitur Utama

### 1. Storefront Pelanggan

- **Home (`/`)**
  - Hero section, pengenalan brand (*Made to be Uniquely Yours*), dan **Product Preview** zig-zag (*What's in Our Charm?, Lipiee, Wiggie, Bloomie*) dengan harga yang sinkron langsung dari katalog database.
  - Banner promosi dinamis yang dapat dikelola dari Admin Panel.
  - **FAQ & Tanya Admin ke WhatsApp (`#faq`)**: Accordion pertanyaan umum serta kotak pesan dengan template pertanyaan cepat atau input pertanyaan bebas yang langsung diarahkan ke WhatsApp admin.
- **Katalog Produk (`/products`)**
  - Menampilkan produk langsung dari Supabase dengan pencarian, filter koleksi/kategori (*All, New Arrivals, Best Sellers, Halloween Edit*), pengurutan harga, dan filter ketersediaan.
- **Detail & Kustomisasi Produk (`/products/[slug]`)**
  - Pilihan warna benang kustom untuk slot **A, B, C** (terpisah antara seri *Bagiee Yarn* dan *Crafty Crap Collab*).
  - Opsi tambahan **Photo Frame** lengkap dengan upload & preview foto langsung di halaman produk serta kalkulasi harga total otomatis.
- **Tentang Kami (`/about`)**
  - Cerita brand (*Our story*), nilai utama (*What we carry*), dan panduan **Cara Memesan (`#cara-memesan`)** langkah demi langkah sesuai alur website.
- **Keranjang & Lacak Pesanan (`/cart`)**
  - Keranjang belanja persisten (`localStorage`) lengkap dengan ringkasan kustomisasi warna & foto.
  - Pelacakan pesanan untuk customer maupun guest menggunakan **Kode Pesanan (`BGE-...`)** dan verifikasi email / 4 digit terakhir WhatsApp, lengkap dengan detail timeline status pesanan.
- **Checkout Self-Pickup & Pembayaran QRIS (`/checkout`)**
  - Menggunakan alur **Self-Pickup** (diambil langsung oleh pembeli tanpa form alamat pengiriman; kolom alamat lengkap disembunyikan di kode).
  - Validasi data pemesan & kalkulasi ulang harga di server (*Server Actions*).
  - Satu metode pembayaran resmi menggunakan **QRIS Bagiee Bags** (`/assets/images/QRIS.png`) disertai wajib **upload bukti pembayaran** yang tersimpan ke Supabase Storage.
- **Akun Pelanggan (`/account`)**
  - Login, pendaftaran akun, manajemen profil, alamat tersimpan, dan riwayat pesanan.
- **Footer & Sosial Media**
  - Instagram: `bagiee.bags`
  - WhatsApp: `0895-6389-21313 (@bagieebags)`
  - TikTok: `@bagiee.bags`

### 2. Admin Panel (`/admin`)

- Dilindungi autentikasi berbasis **HttpOnly Session Cookie** (`/admin/login`).
- **Dashboard (`/admin`)**: Ringkasan statistik produk, pesanan, pelanggan, dan status pembayaran.
- **Products (`/admin/products`)**: Tambah, edit, hapus produk, atur harga/stok/status, dan upload foto produk langsung ke Supabase Storage (`product-images`).
- **Customization (`/admin/customization`)**: Kelola opsi warna benang (beserta referensi gambar di bucket `color-references`), slot kustomisasi produk, dan harga addon Photo Frame.
- **Orders (`/admin/orders`)**: Lihat detail pesanan, foto frame pelanggan, bukti transfer QRIS, serta perbarui status pembayaran & status pengerjaan pesanan.
- **Users (`/admin/users`)**: Manajemen daftar pelanggan.
- **Promotions (`/admin/promotions`)**: Kelola konten banner promo homepage.

---

## 🛠️ Tech Stack

- **Framework:** Next.js `16.4.6` (App Router, Turbopack, Server Actions)
- **UI Library:** React `19.3.0`, TypeScript `^5`, Tailwind CSS `4.3.3`
- **Database & Storage:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
  - Storage buckets: `product-images` (public), `color-references` (public), `customer-uploads` (private)
- **Hosting:** Vercel
- **Linting:** ESLint `^9` (`eslint-config-next`)

---

## 📁 Struktur Proyek

```text
Bagie-Bags/
├── public/
│   └── assets/
│       ├── icons/              # Ikon WhatsApp, user, cart
│       ├── images/             # QRIS.png, bloomie.png, tim_bagiee.jpeg
│       ├── logo/               # Logo & favicon Bagiee Bags
│       └── products/           # Aset foto produk bawaan
├── src/
│   ├── app/
│   │   ├── (storefront)/       # Home, /about, /products, /products/[slug], /cart, /checkout, /account
│   │   └── admin/              # /admin/login & panel (/admin, /products, /customization, /orders, /users, /promotions)
│   ├── components/
│   │   ├── account/            # Tampilan akun pelanggan
│   │   ├── admin/              # Komponen dashboard & CRUD admin
│   │   ├── cart/               # Keranjang & pelacakan pesanan
│   │   ├── checkout/           # Checkout self-pickup & upload bukti QRIS
│   │   ├── home/               # Hero, Intro, ProductPreview, PromoBanner, FaqWhatsApp
│   │   ├── layout/             # Header & Footer (sosial media)
│   │   ├── orders/             # Modal detail & timeline pesanan
│   │   ├── product-detail/     # Konfigurator warna, galeri, & photo frame
│   │   ├── products/           # Katalog & kartu produk
│   │   └── ui/                 # Button, Typography, Price, EmptyState, dll.
│   ├── lib/
│   │   ├── auth/               # Session admin
│   │   ├── cart/               # Store keranjang
│   │   ├── data/               # Data provinsi & fallback mock
│   │   ├── images/             # Helper kompresi & persiapan gambar
│   │   ├── services/           # Integrasi Supabase (catalog, orders, admin-data)
│   │   ├── supabase/           # Client, server, admin client & konfigurasi
│   │   └── validation/         # Validasi checkout & kustomisasi
│   └── types/                  # Definisi tipe TypeScript
├── supabase/
│   └── schema.sql              # Skema PostgreSQL & RLS Supabase
├── .env.example                # Template environment variables
├── next.config.ts
└── package.json
```

---


<p align="center">
  © 2026 Bagiee Bags — Everything About Charm.
</p>
