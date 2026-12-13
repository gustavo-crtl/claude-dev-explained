-- Course platform schema. Every table has RLS; writes that involve money or access
-- go through the service role (Stripe webhook) or security definer functions.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  role text not null default 'student' check (role in ('student', 'admin'))
);
alter table public.profiles enable row level security;
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
-- Users may change only their name; role stays with the service role.
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text,
  price_cents integer not null check (price_cents > 0),
  stripe_price_id text not null
);
alter table public.courses enable row level security;
create policy "Courses are public" on public.courses for select using (true);

create table public.subscriptions (
  user_id uuid primary key references auth.users on delete cascade,
  stripe_subscription_id text unique not null,
  status text not null,
  current_period_end timestamptz not null
);
alter table public.subscriptions enable row level security;
create policy "Users read own subscription" on public.subscriptions for select using (auth.uid() = user_id);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  position integer not null,
  title text not null,
  body_html text not null,
  is_free boolean not null default false
);
alter table public.lessons enable row level security;
-- Paid lessons are readable only with an active subscription, whatever the page shows.
create policy "Free lessons or active subscribers" on public.lessons for select using (
  is_free or exists (
    select 1 from public.subscriptions s
    where s.user_id = auth.uid() and s.status = 'active' and s.current_period_end > now()
  )
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users,
  course_id uuid not null references public.courses,
  amount_cents integer not null check (amount_cents >= 0),
  status text not null default 'pending',
  stripe_session_id text unique,
  created_at timestamptz default now()
);
alter table public.orders enable row level security;
create policy "Users read own orders" on public.orders for select using (auth.uid() = user_id);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_percent integer not null check (discount_percent between 1 and 100),
  uses integer not null default 0,
  max_uses integer not null
);
alter table public.coupons enable row level security;

create table public.coupon_redemptions (
  coupon_id uuid references public.coupons,
  user_id uuid references auth.users,
  created_at timestamptz default now(),
  primary key (coupon_id, user_id)
);
alter table public.coupon_redemptions enable row level security;
create policy "Users read own redemptions" on public.coupon_redemptions for select using (auth.uid() = user_id);

-- One atomic statement: the uses < max_uses check and the increment cannot interleave,
-- and the primary key stops the same user from redeeming twice.
create function public.redeem_coupon(p_code text) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_coupon public.coupons;
begin
  update public.coupons set uses = uses + 1
    where code = p_code and uses < max_uses
    returning * into v_coupon;
  if not found then
    raise exception 'coupon unavailable';
  end if;
  insert into public.coupon_redemptions (coupon_id, user_id) values (v_coupon.id, auth.uid());
  return v_coupon.discount_percent;
end;
$$;
revoke execute on function public.redeem_coupon(text) from anon;

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons on delete cascade,
  user_id uuid not null references auth.users default auth.uid(),
  body text not null check (char_length(body) <= 2000),
  created_at timestamptz default now()
);
alter table public.comments enable row level security;
create policy "Comments on readable lessons" on public.comments for select using (
  exists (select 1 from public.lessons l where l.id = lesson_id)
);
create policy "Users write own comments" on public.comments for insert to authenticated with check (auth.uid() = user_id);

create table public.stripe_events (
  id text primary key,
  received_at timestamptz default now()
);
alter table public.stripe_events enable row level security;

insert into storage.buckets (id, name, public) values ('avatars', 'avatars', false);
create policy "Users manage own avatar" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- New users get a profile with the default role; nothing from the sign-up form is copied.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
