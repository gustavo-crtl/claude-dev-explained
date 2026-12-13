create table users (
  id serial primary key,
  email text unique not null,
  password_hash text not null,
  name text,
  role text not null default 'customer',
  created_at timestamptz default now()
);

create table orders (
  id serial primary key,
  user_id integer references users,
  items jsonb not null,
  total_cents integer not null,
  discount_percent integer default 0,
  status text not null default 'pending'
);

create table coupons (
  id serial primary key,
  code text unique not null,
  percent integer not null,
  uses integer not null default 0,
  max_uses integer not null
);

create table reviews (
  id serial primary key,
  product_id integer not null,
  author integer references users,
  text text not null
);
