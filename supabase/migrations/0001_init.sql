-- resolutions: initial schema. Run in the Supabase SQL editor or with `supabase db push`.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.resolutions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 60),
  category text not null check (category in ('Fitness','Learning','Money','Reading','Health','Creative')),
  target_per_week int not null check (target_per_week between 1 and 7),
  duration_days int not null check (duration_days in (30, 60, 90)),
  start_date date not null,
  created_by uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);

create table public.memberships (
  resolution_id uuid not null references public.resolutions on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (resolution_id, user_id)
);

create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  resolution_id uuid not null,
  user_id uuid not null default auth.uid(),
  day date not null,
  note text check (char_length(note) <= 80),
  created_at timestamptz not null default now(),
  unique (resolution_id, user_id, day),
  foreign key (resolution_id, user_id) references public.memberships on delete cascade
);
create index checkins_day_idx on public.checkins (day);
create index checkins_user_idx on public.checkins (user_id);

create table public.claps (
  checkin_id uuid not null references public.checkins on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  primary key (checkin_id, user_id)
);

-- A profile is created for every new auth user.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, avatar_url)
  values (
    new.id,
    left(coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(split_part(new.email, '@', 1), ''),
      'Someone'), 40),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Whoever starts a resolution is its first member.
create function public.add_creator_membership() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.memberships (resolution_id, user_id) values (new.id, new.created_by);
  return new;
end $$;
create trigger on_resolution_created after insert on public.resolutions
  for each row execute function public.add_creator_membership();

alter table public.profiles enable row level security;
alter table public.resolutions enable row level security;
alter table public.memberships enable row level security;
alter table public.checkins enable row level security;
alter table public.claps enable row level security;

-- Everything is public to read: that is the product.
create policy "read profiles" on public.profiles for select using (true);
create policy "read resolutions" on public.resolutions for select using (true);
create policy "read memberships" on public.memberships for select using (true);
create policy "read checkins" on public.checkins for select using (true);
create policy "read claps" on public.claps for select using (true);

create policy "edit own profile" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

create policy "start a resolution" on public.resolutions for insert to authenticated
  with check (created_by = auth.uid() and start_date >= current_date - 1);

-- Joining closes 7 days after the start date.
create policy "join while open" on public.memberships for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.resolutions r
                where r.id = resolution_id and current_date <= r.start_date + 7)
  );
create policy "leave" on public.memberships for delete to authenticated using (user_id = auth.uid());

-- Same-day check-ins only (one day of slack either side for time zones), inside the run.
-- No update or delete policy: a check-in cannot be backfilled, edited or removed.
create policy "check in today" on public.checkins for insert to authenticated
  with check (
    user_id = auth.uid()
    and day between current_date - 1 and current_date + 1
    and exists (select 1 from public.resolutions r
                where r.id = resolution_id
                  and day >= r.start_date and day < r.start_date + r.duration_days)
  );

create policy "clap" on public.claps for insert to authenticated with check (user_id = auth.uid());
create policy "unclap" on public.claps for delete to authenticated using (user_id = auth.uid());

grant select on public.profiles, public.resolutions, public.memberships, public.checkins, public.claps to anon, authenticated;
grant update (name, avatar_url) on public.profiles to authenticated;
grant insert on public.resolutions, public.memberships, public.checkins, public.claps to authenticated;
grant delete on public.memberships, public.claps to authenticated;
