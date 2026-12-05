-- Demo data for development, testing and screenshots.
-- These are NOT real people. They cannot sign in. Remove them before a public launch with seed_remove.sql.
-- Safe to run more than once. Run in the Supabase SQL editor after 0001_init.sql.
-- Dates are relative to today, so two resolutions are always running and the rest are about to start.

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, recovery_token, email_change, email_change_token_new)
select '00000000-0000-0000-0000-000000000000', md5('seed-user-' || n)::uuid, 'authenticated', 'authenticated',
       'seed-' || n || '@resolutions.invalid', '', now(),
       '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', name),
       now() - interval '20 days', now(), '', '', '', ''
from unnest(array['Asha','Dev','Meera','Kiran','Farah','Jose','Anu','Vivek','Tara','Imran','Lekha','Sana','Arjun','Maya'])
     with ordinality as t(name, n)
on conflict (id) do nothing;

-- The creator of each resolution becomes its first member through a trigger.
insert into public.resolutions (id, title, category, target_per_week, duration_days, start_date, created_by)
values
  (md5('seed-res-1')::uuid, 'Run 3 times a week',              'Fitness',  3, 30, current_date - 10, md5('seed-user-1')::uuid),
  (md5('seed-res-2')::uuid, 'Read 20 pages a day',             'Reading',  5, 30, current_date - 4,  md5('seed-user-5')::uuid),
  (md5('seed-res-3')::uuid, 'Learn Spanish, 15 minutes a day', 'Learning', 5, 60, make_date(extract(year from current_date)::int + 1, 1, 1), md5('seed-user-12')::uuid),
  (md5('seed-res-4')::uuid, 'Sleep by 11pm',                   'Health',   5, 30, make_date(extract(year from current_date)::int + 1, 1, 1), md5('seed-user-9')::uuid),
  (md5('seed-res-5')::uuid, 'No spend weekdays',               'Money',    5, 30, make_date(extract(year from current_date)::int + 1, 1, 1), md5('seed-user-10')::uuid),
  (md5('seed-res-6')::uuid, 'Sketch something daily',          'Creative', 4, 30, current_date + 3,  md5('seed-user-13')::uuid)
on conflict (id) do nothing;

insert into public.memberships (resolution_id, user_id)
select md5('seed-res-' || r)::uuid, md5('seed-user-' || u)::uuid
from (values (1,2),(1,3),(1,4),(1,6),(1,7),
             (2,6),(2,7),(2,8),
             (3,13),(3,14),(3,1),(3,2),(3,11),
             (4,3),(4,8),(4,5),(4,14),
             (5,9),(5,11),(5,4),
             (6,14),(6,12),(6,7)) as m(r, u)
on conflict do nothing;

-- Check-ins for the running resolutions. Each person has their own reliability, so some are ahead and some behind.
insert into public.checkins (resolution_id, user_id, day, note, created_at)
select m.resolution_id, m.user_id, d::date,
       case when abs(hashtext(m.user_id::text || d::text || 'n')) % 3 = 0
            then (array['Done before work','Almost skipped, went anyway','Short one today','Felt good','Did it indoors','Late, but done'])
                 [1 + abs(hashtext(m.user_id::text || d::text)) % 6] end,
       least(now(), d + interval '7 hours' + (abs(hashtext(m.user_id::text || d::text || 't')) % 720) * interval '1 minute')
from public.memberships m
join public.resolutions r on r.id = m.resolution_id
join auth.users u on u.id = m.user_id and u.email like 'seed-%@resolutions.invalid'
cross join lateral generate_series(r.start_date::timestamp,
                                   least(current_date, r.start_date + r.duration_days - 1)::timestamp,
                                   interval '1 day') d
where r.start_date <= current_date
  and abs(hashtext(m.user_id::text || d::text || 'c')) % 100 < 35 + abs(hashtext(m.user_id::text)) % 50
on conflict do nothing;

insert into public.claps (checkin_id, user_id)
select c.id, m.user_id
from public.checkins c
join public.memberships m on m.resolution_id = c.resolution_id and m.user_id <> c.user_id
join auth.users u on u.id = m.user_id and u.email like 'seed-%@resolutions.invalid'
where abs(hashtext(c.id::text || m.user_id::text)) % 5 = 0
on conflict do nothing;
