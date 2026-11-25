# PANDUAN SETUP & INTEGRASI SUPABASE — BAGIEE BAGS

> **Status Proyek Saat Ini**:
> - ✅ **Phase 1** — Audit, Next.js 16 (App Router) + TypeScript + Tailwind CSS, Design System Bagiee Bags
> - ✅ **Phase 2** — Storefront lengkap (Home Editorial Preview, Products Catalog, Product Detail + Customization A/B/C + Photo Frame, Cart, Checkout + Server Action validation)
> - ✅ **Phase 3** — Profile & Auth UI (Login Email/Username, Register, Forgot Password, Edit Profile, Change Password, Manage Address, Order History, Guest Order Lookup)
> - ✅ **Phase 4** — Admin Dashboard terpisah di `/admin` dengan server-side role guard (Dashboard, Product CRUD + Image Upload Preview, Customization Manager, Order Management, User Management, Promotion Management)
> - ✅ **Phase 5** — Integrasi Supabase (PostgreSQL, Storage, Server Actions, RLS) telah terhubung! Tambahkan `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` ke `.env` (lokal) dan Vercel Environment Variables (production).

---

## 1. Menjalankan Proyek Secara Lokal (Sekarang)

```bash
npm install
npm run dev
```

Buka **`http://localhost:3000`**:

| Halaman | URL | Catatan Demo |
| --- | --- | --- |
| Home | `/` | Section *Find your charm* editorial zig-zag + tombol *Explore All Products* |
| Products | `/products` | Filter kategori/koleksi, search, sort, availability |
| Product Detail | `/products/bloomie`, `/products/tangled`, `/products/photo-frame` | Warna Benang Bagiee (9 warna) vs Crafty Crap (11 warna) + Photo Frame upload |
| Cart & Orders | `/cart` | Shopping Cart persisten + Order History / Guest Order Lookup (`BGE-261122-G7R3V` + `sinta@guest.demo`) |
| Checkout | `/checkout` | Guest / Customer checkout + validasi & hitung ulang harga di server |
| Account | `/account` | Customer demo: `nadia@bagiee.demo` / `nadiaputri` (password 6+ karakter) |
| Admin Portal | `/admin/login` | Admin demo: `admin@bagieebags.com` / `bagiee-admin-2026` |

---

## 2. Integrasi Supabase (Phase 5)

### Langkah 1 — Buat Proyek Supabase
1. Buka [database.new](https://database.new) dan buat proyek baru **`bagiee-bags`** (region Singapore `ap-southeast-1`).
2. Masuk ke **Settings → API**, salin:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(server-only, JANGAN pernah diberi prefix `NEXT_PUBLIC_`)*

### Langkah 2 — Konfigurasi `.env.local`
Salin `.env.example` menjadi `.env.local` lalu isi kredensial Supabase.

### Langkah 3 — Jalankan Skema Database & RLS
Buka **SQL Editor** di dashboard Supabase, lalu jalankan isi berkas [`supabase/schema.sql`](./supabase/schema.sql). Berkas tersebut sudah mencakup seluruh 13 tabel (`profiles`, `categories`, `products`, `product_images`, `customization_options`, `product_customization_options`, `carts`, `cart_items`, `orders`, `order_items`, `payments`, `addresses`, `promotions`) beserta fungsi `is_admin()` dan kebijakan **Row Level Security (RLS)**.

### Langkah 4 — Buat Storage Buckets
Buka **Storage → New Bucket** dan buat 3 bucket:
1. `product-images` (**Public**) — foto produk.
2. `color-references` (**Public**) — foto referensi warna benang / Crafty Crap.
3. `customer-uploads` (**Private**) — foto photo frame & bukti transfer (diakses via signed URL).

### Langkah 5 — Instal SDK & Hubungkan Service Layer
```bash
npm install @supabase/supabase-js @supabase/ssr
```
Ganti implementasi di layer service (tanpa mengubah komponen UI):
- `src/lib/services/catalog.ts` → query tabel `products`, `categories`, `customization_options`, `promotions`.
- `src/lib/services/orders.ts` → insert ke `orders`, `order_items`, `payments` + upload file ke `customer-uploads`.
- `src/lib/auth/admin-session.ts` → verifikasi session Supabase Auth + cek `profiles.role = 'admin'`.

### Langkah 6 — Menjadikan Akun Sebagai Admin
Setelah mendaftar akun admin lewat form registrasi atau Supabase Auth, jalankan di SQL Editor:
```sql
UPDATE profiles
SET role = 'admin'
WHERE email = 'admin@bagieebags.com';
```
