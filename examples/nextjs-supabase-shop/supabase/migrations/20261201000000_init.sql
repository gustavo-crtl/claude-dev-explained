-- Shop schema.

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price_cents integer not null,
  created_at timestamptz default now()
);
alter table public.products enable row level security;
create policy "Products are public" on public.products for select using (true);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  full_name text,
  phone text,
  role text not null default 'customer',
  plan text not null default 'free',
  credits integer not null default 0
);
alter table public.profiles enable row level security;
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users,
  items jsonb not null,
  total_cents integer not null,
  status text not null default 'pending',
  shipping_address text,
  customer_email text,
  created_at timestamptz default now()
);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_percent integer not null,
  uses integer not null default 0,
  max_uses integer not null
);
alter table public.coupons enable row level security;

create table public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid references public.coupons,
  user_id uuid references auth.users,
  created_at timestamptz default now()
);
alter table public.coupon_redemptions enable row level security;

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products,
  author_name text,
  body_html text not null,
  user_id uuid references auth.users default auth.uid()
);
alter table public.reviews enable row level security;
create policy "Reviews are public" on public.reviews for select using (true);
create policy "Signed-in users write reviews" on public.reviews for insert to authenticated with check (auth.uid() = user_id);
