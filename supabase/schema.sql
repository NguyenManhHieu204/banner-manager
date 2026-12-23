-- 1. Create table for managing banners, boards, flagpoles, and welcome gates
create table if not exists public.structures (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  category text not null check (category in ('bang_ron', 'bang_bieu', 'cot_co', 'cong_trao')),
  status text not null default 'tot' check (status in ('tot', 'can_sua', 'hu_hong')),
  description text,
  address text,
  latitude double precision not null,
  longitude double precision not null,
  image_url text,
  user_id uuid references auth.users(id) on delete set null,
  user_email text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Enable Row Level Security (RLS)
alter table public.structures enable row level security;

-- Everyone (even public viewers, or change to 'authenticated' if private) can view
create policy "Anyone can view structures"
  on public.structures for select
  using (true);

-- Any logged-in user can add new structures
create policy "Authenticated users can insert structures"
  on public.structures for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Users can update their own structures
create policy "Users can update own structures"
  on public.structures for update
  to authenticated
  using (auth.uid() = user_id);

-- Users can delete their own structures
create policy "Users can delete own structures"
  on public.structures for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. Storage bucket for photos
insert into storage.buckets (id, name, public)
values ('structure-images', 'structure-images', true)
on conflict (id) do nothing;

create policy "Public read access for structure images"
  on storage.objects for select
  using (bucket_id = 'structure-images');

create policy "Authenticated users can upload structure images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'structure-images');
