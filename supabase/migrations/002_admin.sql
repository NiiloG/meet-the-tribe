-- ── Admin Layer ────────────────────────────────────────────────────────────────
-- Roles: 'admin' (full access) | 'guide' (own pages only)
-- First admin: create user in Supabase Auth dashboard → then run:
--   UPDATE profiles SET role = 'admin' WHERE id = '<your-user-id>';

-- ── Tables ─────────────────────────────────────────────────────────────────────

create table profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  full_name         text not null default '',
  role              text not null default 'guide' check (role in ('admin', 'guide')),
  contact_whatsapp  text,
  contact_email     text,
  created_at        timestamptz default now()
);

create table page_permissions (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references profiles(id) on delete cascade,
  page_slug   text not null,
  unique (profile_id, page_slug)
);

create table gallery_photos (
  id            uuid primary key default gen_random_uuid(),
  page_slug     text not null,
  storage_path  text not null,
  caption_en    text not null default '',
  caption_es    text not null default '',
  uploaded_by   uuid references profiles(id) on delete set null,
  sort_order    int  not null default 0,
  created_at    timestamptz default now()
);

-- ── Photo cap (12 per page) ────────────────────────────────────────────────────

create or replace function check_photo_cap()
returns trigger language plpgsql as $$
begin
  if (
    select count(*) from gallery_photos where page_slug = NEW.page_slug
  ) >= 12 then
    raise exception 'photo_cap_reached: maximum 12 photos per page';
  end if;
  return NEW;
end;
$$;

create trigger enforce_photo_cap
  before insert on gallery_photos
  for each row execute function check_photo_cap();

-- ── Extend tours ───────────────────────────────────────────────────────────────

alter table tours
  add column if not exists title_en          text,
  add column if not exists title_es          text,
  add column if not exists description_en    text,
  add column if not exists description_es    text,
  add column if not exists guide_id          uuid references profiles(id) on delete set null,
  add column if not exists contact_whatsapp  text,
  add column if not exists contact_email     text;

-- ── Extend bookings ────────────────────────────────────────────────────────────

alter table bookings
  add column if not exists tour_id    uuid references tours(id) on delete set null,
  add column if not exists tour_slug  text;

-- ── Helper: check current user's role without recursive RLS reads ──────────────

create or replace function current_user_role()
returns text language sql security definer stable as $$
  select role from profiles where id = auth.uid();
$$;

-- ── Auto-create profile on signup ─────────────────────────────────────────────

create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into profiles (id, full_name, role, contact_email)
  values (
    NEW.id,
    coalesce(NEW.raw_user_meta_data->>'full_name', ''),
    coalesce(NEW.raw_user_meta_data->>'role', 'guide'),
    NEW.email
  );
  return NEW;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ── RLS ───────────────────────────────────────────────────────────────────────

alter table profiles         enable row level security;
alter table page_permissions enable row level security;
alter table gallery_photos   enable row level security;

-- profiles ──
create policy "profiles: own read/update" on profiles
  for all using (auth.uid() = id);

create policy "profiles: admin full" on profiles
  for all using (current_user_role() = 'admin');

-- page_permissions ──
create policy "page_perms: guide reads own" on page_permissions
  for select using (profile_id = auth.uid());

create policy "page_perms: admin full" on page_permissions
  for all using (current_user_role() = 'admin');

-- gallery_photos ──
create policy "gallery: public read" on gallery_photos
  for select using (true);

create policy "gallery: guide insert own pages" on gallery_photos
  for insert with check (
    auth.role() = 'authenticated' and
    exists (
      select 1 from page_permissions pp
      where pp.profile_id = auth.uid() and pp.page_slug = page_slug
    )
  );

create policy "gallery: guide delete own uploads" on gallery_photos
  for delete using (uploaded_by = auth.uid());

create policy "gallery: admin full" on gallery_photos
  for all using (current_user_role() = 'admin');

-- tours: add write policies (public read already exists from 001) ──
create policy "tours: guide manage own" on tours
  for all using (guide_id = auth.uid())
  with check (guide_id = auth.uid());

create policy "tours: admin full" on tours
  for all using (current_user_role() = 'admin');

-- bookings: add admin read ──
create policy "bookings: admin read" on bookings
  for select using (current_user_role() = 'admin');

-- ── Storage: gallery bucket ───────────────────────────────────────────────────
-- Run these after enabling Storage in your Supabase project.

insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do nothing;

create policy "storage gallery: public read" on storage.objects
  for select using (bucket_id = 'gallery');

create policy "storage gallery: guide upload" on storage.objects
  for insert with check (
    bucket_id = 'gallery' and
    auth.role() = 'authenticated' and
    exists (
      select 1 from page_permissions pp
      where pp.profile_id = auth.uid()
        and pp.page_slug = split_part(name, '/', 1)
    )
  );

create policy "storage gallery: owner delete" on storage.objects
  for delete using (
    bucket_id = 'gallery' and
    auth.uid() = owner
  );

create policy "storage gallery: admin full" on storage.objects
  for all using (
    bucket_id = 'gallery' and
    current_user_role() = 'admin'
  );
