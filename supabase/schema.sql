-- SHOPEE HUB: jalankan seluruh SQL ini di Supabase > SQL Editor > New query.
-- Buat proyek Supabase BARU untuk Shopee Hub, jangan jalankan di proyek Cafe BetaAus.

create extension if not exists pgcrypto;

create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nim text,
  full_name text not null default 'Administrator',
  age integer check (age is null or age between 1 and 120),
  religion text,
  status text not null default 'Aktif',
  address text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text,
  price numeric(14,2) not null default 0 check(price >= 0),
  discount numeric(5,2) not null default 0 check(discount between 0 and 100),
  stock integer not null default 0 check(stock >= 0),
  image_url text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  address text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id),
  product_id uuid not null references public.products(id),
  quantity integer not null check(quantity > 0),
  unit_price numeric(14,2) not null check(unit_price >= 0),
  total numeric(14,2) not null check(total >= 0),
  status text not null default 'menunggu' check(status in ('menunggu','diproses','dikirim','selesai','dibatalkan')),
  note text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users(id) on delete cascade,
  work_date date not null default current_date,
  check_in time,
  check_out time,
  created_at timestamptz not null default now(),
  unique(admin_id, work_date),
  check(check_out is null or check_in is not null)
);

-- Fungsi pemeriksa admin. SECURITY DEFINER menghindari policy membaca tabel profil secara rekursif.
create or replace function public.is_shopee_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_profiles
    where id = auth.uid() and status = 'Aktif'
  );
$$;

alter table public.admin_profiles enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.attendance enable row level security;

drop policy if exists "admin read own profile" on public.admin_profiles;
create policy "admin read own profile" on public.admin_profiles
for select to authenticated using (id = auth.uid() and public.is_shopee_admin());

drop policy if exists "admin manage products" on public.products;
create policy "admin manage products" on public.products
for all to authenticated using (public.is_shopee_admin()) with check (public.is_shopee_admin());

drop policy if exists "admin manage customers" on public.customers;
create policy "admin manage customers" on public.customers
for all to authenticated using (public.is_shopee_admin()) with check (public.is_shopee_admin());

drop policy if exists "admin manage orders" on public.orders;
create policy "admin manage orders" on public.orders
for all to authenticated using (public.is_shopee_admin()) with check (public.is_shopee_admin());

drop policy if exists "admin manage attendance" on public.attendance;
create policy "admin manage attendance" on public.attendance
for all to authenticated using (public.is_shopee_admin()) with check (public.is_shopee_admin());

-- Storage: bucket foto produk dapat dibaca publik; hanya admin aktif yang boleh upload/ubah/hapus.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images','product-images',true,3145728,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "public can view product images" on storage.objects;
create policy "public can view product images" on storage.objects
for select using (bucket_id = 'product-images');

drop policy if exists "admin upload product images" on storage.objects;
create policy "admin upload product images" on storage.objects
for insert to authenticated with check (bucket_id = 'product-images' and public.is_shopee_admin());

drop policy if exists "admin update product images" on storage.objects;
create policy "admin update product images" on storage.objects
for update to authenticated using (bucket_id = 'product-images' and public.is_shopee_admin())
with check (bucket_id = 'product-images' and public.is_shopee_admin());

drop policy if exists "admin delete product images" on storage.objects;
create policy "admin delete product images" on storage.objects
for delete to authenticated using (bucket_id = 'product-images' and public.is_shopee_admin());

-- Produk awal (foto dapat ditambahkan melalui menu Upload Barang).
insert into public.products(name,category,description,price,discount,stock)
select v.name,v.category,v.description,v.price,v.discount,v.stock
from (values
 ('Baju Kemeja','Fashion Pria','Kemeja untuk aktivitas formal dan kasual',125000::numeric,10::numeric,20),
 ('Baju Kaos Polos','Fashion Pria','Kaos polos nyaman untuk sehari-hari',55000,0,35),
 ('Celana Jeans','Fashion','Celana jeans kasual',175000,5,15),
 ('Jam Tangan','Aksesori','Jam tangan bergaya sederhana',210000,10,12),
 ('Headset','Elektronik','Headset untuk mendengarkan audio',95000,0,18),
 ('Sepatu','Fashion','Sepatu untuk kegiatan sehari-hari',230000,15,14),
 ('Kaos Kaki','Fashion','Kaos kaki nyaman',20000,0,50),
 ('Tas','Aksesori','Tas serbaguna untuk aktivitas',145000,5,16),
 ('Kacamata','Aksesori','Kacamata bergaya modern',85000,0,22),
 ('Helm','Perlengkapan','Helm pelindung berkendara',320000,10,8),
 ('Parfum','Kecantikan','Parfum untuk penggunaan harian',115000,5,25)
) as v(name,category,description,price,discount,stock)
where not exists (select 1 from public.products p where p.name=v.name);
