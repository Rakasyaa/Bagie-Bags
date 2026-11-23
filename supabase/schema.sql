-- Bagiee Bags E-Commerce — PostgreSQL Schema & Row Level Security (Phase 5)
-- Mencakup seluruh 13 tabel sesuai rencana integrasi Supabase:
-- 1. profiles, 2. categories, 3. products, 4. product_images,
-- 5. customization_options (+ customization_option_sets), 6. product_customization_options,
-- 7. carts, 8. cart_items, 9. orders, 10. order_items,
-- 11. payments, 12. addresses, 13. promotions

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE user_role AS ENUM ('customer', 'admin');
CREATE TYPE product_status AS ENUM ('active', 'draft', 'archived');
CREATE TYPE photo_frame_mode AS ENUM ('none', 'optional', 'required');
CREATE TYPE order_status AS ENUM (
  'pending_payment', 'paid', 'processing', 'ready', 'shipped', 'completed', 'cancelled'
);
CREATE TYPE payment_status AS ENUM (
  'unpaid', 'pending_verification', 'paid', 'failed', 'refunded'
);

-- 1. profiles
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'customer',
  full_name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  whatsapp TEXT DEFAULT '',
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. categories
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0
);

-- 3. products
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT DEFAULT '',
  description TEXT DEFAULT '',
  details JSONB NOT NULL DEFAULT '[]'::jsonb,
  price INT NOT NULL CHECK (price >= 0),
  compare_at_price INT,
  stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  allow_preorder BOOLEAN NOT NULL DEFAULT FALSE,
  status product_status NOT NULL DEFAULT 'active',
  collections TEXT[] NOT NULL DEFAULT '{}',
  collaboration TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  photo_frame_mode photo_frame_mode NOT NULL DEFAULT 'none',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. product_images
CREATE TABLE product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt TEXT DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0
);

-- 5. customization_options (dikelompokkan oleh set_slug agar Bagiee Yarn & Crafty Crap terpisah)
CREATE TABLE customization_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  set_slug TEXT NOT NULL,
  set_name TEXT NOT NULL,
  name TEXT NOT NULL,
  hex TEXT NOT NULL,
  image_url TEXT,
  extra_price INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0
);

-- 6. product_customization_options
CREATE TABLE product_customization_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  slot_key TEXT NOT NULL CHECK (slot_key IN ('A', 'B', 'C')),
  slot_label TEXT NOT NULL,
  slot_hint TEXT,
  option_set_slug TEXT NOT NULL,
  is_required BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (product_id, slot_key)
);

-- 7. carts
CREATE TABLE carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  guest_token TEXT UNIQUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. cart_items
CREATE TABLE cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INT NOT NULL CHECK (quantity > 0),
  customization JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. orders
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  is_guest BOOLEAN NOT NULL DEFAULT TRUE,
  recipient_name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  shipping_address JSONB NOT NULL,
  notes TEXT DEFAULT '',
  subtotal INT NOT NULL,
  addon_total INT NOT NULL DEFAULT 0,
  total INT NOT NULL,
  status order_status NOT NULL DEFAULT 'pending_payment',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. order_items
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  base_price INT NOT NULL,
  addon_price INT NOT NULL DEFAULT 0,
  quantity INT NOT NULL CHECK (quantity > 0),
  line_total INT NOT NULL,
  customization_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  photo_storage_path TEXT
);

-- 11. payments
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  status payment_status NOT NULL DEFAULT 'unpaid',
  amount INT NOT NULL,
  proof_storage_path TEXT,
  gateway_reference TEXT,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. addresses
CREATE TABLE addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  address TEXT NOT NULL,
  district TEXT NOT NULL,
  city TEXT NOT NULL,
  province TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE
);

-- 13. promotions
CREATE TABLE promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  placement TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- Helper & Row Level Security ----------

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN LANGUAGE SQL SECURITY DEFINER STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin' AND is_active = TRUE
  );
$$;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE customization_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_customization_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;

-- Public read katalog aktif
CREATE POLICY "Public read categories" ON categories FOR SELECT USING (TRUE);
CREATE POLICY "Public read active products" ON products FOR SELECT USING (status = 'active' OR is_admin());
CREATE POLICY "Public read product images" ON product_images FOR SELECT USING (TRUE);
CREATE POLICY "Public read active colors" ON customization_options FOR SELECT USING (is_active = TRUE OR is_admin());
CREATE POLICY "Public read product customization" ON product_customization_options FOR SELECT USING (TRUE);
CREATE POLICY "Public read active promotions" ON promotions FOR SELECT USING (is_active = TRUE OR is_admin());

-- Profiles: customer hanya akses miliknya, admin akses semua
CREATE POLICY "Own profile select" ON profiles FOR SELECT USING (auth.uid() = id OR is_admin());
CREATE POLICY "Own profile update" ON profiles FOR UPDATE USING (auth.uid() = id OR is_admin());

-- Addresses: hanya pemilik & admin
CREATE POLICY "Own addresses all" ON addresses FOR ALL USING (auth.uid() = user_id OR is_admin());

-- Carts & cart_items: hanya pemilik
CREATE POLICY "Own cart all" ON carts FOR ALL USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "Own cart items all" ON cart_items FOR ALL USING (
  EXISTS (SELECT 1 FROM carts WHERE carts.id = cart_items.cart_id AND (carts.user_id = auth.uid() OR is_admin()))
);

-- Orders, order_items, payments: customer hanya lihat miliknya; guest lookup dilakukan lewat server function terverifikasi
CREATE POLICY "Own orders select" ON orders FOR SELECT USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "Own order items select" ON order_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND (orders.user_id = auth.uid() OR is_admin()))
);
CREATE POLICY "Own payments select" ON payments FOR SELECT USING (
  EXISTS (SELECT 1 FROM orders WHERE orders.id = payments.order_id AND (orders.user_id = auth.uid() OR is_admin()))
);

-- Admin write policies
CREATE POLICY "Admin manage categories" ON categories FOR ALL USING (is_admin());
CREATE POLICY "Admin manage products" ON products FOR ALL USING (is_admin());
CREATE POLICY "Admin manage product images" ON product_images FOR ALL USING (is_admin());
CREATE POLICY "Admin manage colors" ON customization_options FOR ALL USING (is_admin());
CREATE POLICY "Admin manage product customization" ON product_customization_options FOR ALL USING (is_admin());
CREATE POLICY "Admin manage orders" ON orders FOR ALL USING (is_admin());
CREATE POLICY "Admin manage payments" ON payments FOR ALL USING (is_admin());
CREATE POLICY "Admin manage promotions" ON promotions FOR ALL USING (is_admin());

