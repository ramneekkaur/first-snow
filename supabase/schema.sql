-- First Snow: the wishes on the trees, how many people have been here, and the people who joined, with their results and friends.
-- Paste all of this into the SQL editor of a Supabase project and press Run. It can be run again at any time, and nothing gets lost.
--
-- Everything is kept in the schema "snow", which the website cannot reach. It can only call the functions in "public" at the end of this file,
-- and they decide what each person may see and do.

create schema if not exists snow;
revoke all on schema snow from public, anon, authenticated;

-- ---- what is kept ----
-- person: a sign-in without a name or email, made when somebody hangs a wish. Each person has one wish
create table if not exists snow.wishes (
  id uuid primary key default gen_random_uuid(),
  person uuid not null unique references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  text text not null check (char_length(text) between 1 and 400),
  colour text not null,
  tune text not null check (tune ~ '^[0-4]{6}$'),
  lights int not null default 0,
  reports int not null default 0,
  hidden boolean not null default false,              -- nobody but its writer sees it
  checked boolean not null default false,             -- the keeper has looked at it, so reports no longer hide it
  hung_at timestamptz not null default clock_timestamp(),
  changed_at timestamptz
);
create index if not exists wishes_newest on snow.wishes (hung_at desc, id desc) include (colour) where not hidden;
create table if not exists snow.lights (wish uuid references snow.wishes (id) on delete cascade, person uuid references auth.users (id) on delete cascade, primary key (wish, person));
create table if not exists snow.reports (wish uuid references snow.wishes (id) on delete cascade, person uuid references auth.users (id) on delete cascade, primary key (wish, person));
create table if not exists snow.blocked (person uuid primary key references auth.users (id) on delete cascade, at timestamptz not null default now());
create table if not exists snow.keepers (person uuid primary key references auth.users (id) on delete cascade);      -- who may open the private page
create table if not exists snow.counts (at timestamptz, what text, n int not null default 0, primary key (at, what));      -- how often something happened in each half hour. Nothing about who it was
create table if not exists snow.rude (word text primary key);      -- words that don't belong on the tree, written as codes so nobody has to read them. Add one with: insert into snow.rude values (md5('word'));
-- the people who joined. code: the end of the link that makes somebody their friend
create table if not exists snow.people (person uuid primary key references auth.users (id) on delete cascade, name text not null check (char_length(name) between 1 and 120), code text not null unique, joined_at timestamptz not null default now());
-- the result of each day somebody solved. When a name moves to a Google account, its results and friends move along (on update cascade)
create table if not exists snow.days (person uuid not null references snow.people (person) on delete cascade on update cascade, day date not null, unfolds int not null check (unfolds between 1 and 999), hints int not null check (hints between 0 and 999), primary key (person, day));
create table if not exists snow.friends (id uuid primary key default gen_random_uuid(), one uuid not null references snow.people (person) on delete cascade on update cascade, two uuid not null references snow.people (person) on delete cascade on update cascade, since timestamptz not null default now(), check (one <> two));
create unique index if not exists friends_once on snow.friends (least(one, two), greatest(one, two)); create index if not exists friends_one on snow.friends (one); create index if not exists friends_two on snow.friends (two);
-- a code for one use, made before somebody goes to Google and used when they come back, see me_take
create table if not exists snow.handover (code text primary key, person uuid not null unique references auth.users (id) on delete cascade, at timestamptz not null default now());
do $$ declare t text; begin foreach t in array array['wishes', 'lights', 'reports', 'blocked', 'keepers', 'counts', 'rude', 'people', 'days', 'friends', 'handover'] loop execute format('alter table snow.%I enable row level security', t); end loop; end $$;

-- ---- helpers ----
create or replace function snow.full() returns int language sql immutable as 'select 54';      -- wishes on one tree, the same as FULL in src/wishes.js
create or replace function snow.colours() returns text[] language sql immutable as $$ select array['red', 'gold', 'green', 'blue', 'white', 'pink', 'peach', 'mint', 'sky', 'lilac'] $$;      -- the same order as in src/wishes.js

-- one line of plain text: no control or direction-changing characters, no long gaps
create or replace function snow.clean(s text, most int) returns text language sql immutable as $$
  select btrim(left(btrim(regexp_replace(regexp_replace(coalesce(s, ''), '[\u0001-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]', ' ', 'g'), '\s+', ' ', 'g')), most)) $$;
-- small letters without accents, so that "tomas" finds "Tomás"
create or replace function snow.plain(s text) returns text language sql immutable as $$ select regexp_replace(normalize(lower(s), NFKD), '[\u0300-\u036f]', '', 'g') $$;

-- Things that don't belong on a public tree. Returns the name of the problem, or nothing. src/wishes.js checks the same things before, except for the words
create or replace function snow.problem(name text, wish text) returns text language sql stable set search_path = '' as $$
  select case
    when name = '' then 'name' when wish = '' then 'text'
    when a ~ '\S+@\S+\.\S+|@\w{3,}' or a ~ '\+?\d[\d\s().-]{6,}\d' then 'contact'
    when a ~* 'https?:|www\.|\m[\w-]+\.(com|net|org|io|me|in|co|app|link|xyz|ru)\M' then 'link'
    when exists (select from regexp_split_to_table(snow.plain(a), '[^[:alnum:]]+') w join snow.rude r on r.word in (md5(w), md5(translate(w, '013457', 'oieast')))) then 'words'
  end from (select name || ' ' || wish as a) t $$;

-- a wish as the website gets it. me: who is asking
create or replace function snow.card(w snow.wishes, me uuid) returns json language sql stable set search_path = '' as $$
  select json_build_object('id', w.id, 'name', w.name, 'text', w.text, 'colour', w.colour, 'tune', w.tune, 'lights', w.lights,
    'given', me is not null and exists (select from snow.lights l where l.wish = w.id and l.person = me)) $$;

create or replace function snow.add_one(it text) returns void language sql set search_path = '' as $$
  insert into snow.counts as c values (to_timestamp(floor(extract(epoch from now()) / 1800) * 1800), it, 1) on conflict (at, what) do update set n = c.n + 1 $$;

-- the person who is asking, if they may hang, light and report
create or replace function snow.person() returns uuid language plpgsql stable set search_path = '' as $$
  begin
    if auth.uid() is null or exists (select from snow.blocked b where b.person = auth.uid()) then raise exception 'lost'; end if;
    if not exists (select from auth.users u where u.id = auth.uid()) then raise exception 'nobody'; end if;      -- deleted, on another device or by the keeper. The browser only finds out like this
    return auth.uid();
  end $$;
create or replace function snow.keeper() returns uuid language plpgsql stable set search_path = '' as $$
  begin if auth.uid() is null or not exists (select from snow.keepers k where k.person = auth.uid()) then raise exception 'keeper' using errcode = '42501'; end if; return auth.uid(); end $$;

-- does this person use Google, or only this browser?
create or replace function snow.google(who uuid) returns boolean language sql stable set search_path = '' as $$ select exists (select from auth.users u where u.id = $1 and not coalesce(u.is_anonymous, false)) $$;
create or replace function snow.code() returns text language sql volatile set search_path = '' as $$ select left(md5(gen_random_uuid()::text), 12) $$;
create or replace function snow.are_friends(a uuid, b uuid) returns boolean language sql stable set search_path = '' as $$ select exists (select from snow.friends f where least(f.one, f.two) = least($1, $2) and greatest(f.one, f.two) = greatest($1, $2)) $$;

-- One week for somebody and their friends, the best first. One unfold gives 6 points, every further unfold or hint one less, but a solved day at least 1.
-- id: the friendship, empty for the person who asks. Nobody gets to know anything else about their friends
create or replace function snow.week(me uuid, monday date) returns json language sql stable set search_path = '' as $$
  with everybody as (select $1 as person, null::uuid as id union all select case when f.one = $1 then f.two else f.one end, f.id from snow.friends f where f.one = $1 or f.two = $1),
    marks as (select e.person, e.id, p.name, array(select coalesce((select greatest(1, 7 - d.unfolds - d.hints) from snow.days d where d.person = e.person and d.day = $2 + n), 0) from generate_series(0, 6) n order by n) as days
      from everybody e join snow.people p on p.person = e.person where not exists (select from snow.blocked b where b.person = e.person)),
    sums as (select m.*, (select sum(x) from unnest(m.days) x)::int as points from marks m)
  select coalesce(json_agg(json_build_object('id', s.id, 'me', s.id is null, 'name', s.name, 'days', s.days, 'points', s.points, 'place', s.place) order by s.place, s.id is not null, snow.plain(s.name)), '[]') from (select *, rank() over (order by points desc) as place from sums) s $$;

-- ---- what everybody may do ----
-- One tree, counted from the newest wishes. upto: only wishes up to this moment, so nothing moves while somebody walks from tree to tree.
-- colours: one digit for every wish on the trees around it, beginning 12 trees before this one
create or replace function public.forest(tree int default 0, upto timestamptz default null) returns json language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); k int := least(greatest(coalesce(tree, 0), 0), 1000000); f int := snow.full(); newest timestamptz := coalesce(upto, (select max(w.hung_at) from snow.wishes w where not w.hidden), now());
begin
  return json_build_object('newest', newest,
    'total', (select count(*) from snow.wishes w where not w.hidden and w.hung_at <= newest),
    'own', (select snow.card(w, me) from snow.wishes w where w.person = me),
    'wishes', coalesce((select json_agg(snow.card(w, me) order by w.hung_at desc, w.id desc) from (select * from snow.wishes w where not w.hidden and w.hung_at <= newest order by w.hung_at desc, w.id desc offset k * f limit f) w
      where me is null or not exists (select from snow.reports r where r.wish = w.id and r.person = me)), '[]'),
    'colours', coalesce((select string_agg((array_position(snow.colours(), w.colour) - 1)::text, '' order by w.hung_at desc, w.id desc) from (select w.colour, w.hung_at, w.id from snow.wishes w where not w.hidden and w.hung_at <= newest order by w.hung_at desc, w.id desc offset greatest(k - 12, 0) * f limit (k - greatest(k - 12, 0) + 13) * f) w), ''));
end $$;

-- the newest 50 wishes from people with this name
create or replace function public.wish_find(called text) returns json language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(snow.card(w, auth.uid()) order by w.hung_at desc), '[]') from (select * from snow.wishes w
    where not w.hidden and snow.clean($1, 40) <> '' and position(snow.plain(snow.clean($1, 40)) in snow.plain(w.name)) > 0 order by w.hung_at desc limit 50) w $$;

-- adds one to a count. Only things on this list
create or replace function public.seen(what text) returns void language plpgsql security definer set search_path = '' as $$
  begin if $1 = any (array['visit', 'new', 'start', 'film', 'snowflake', 'valley', 'sent', 'link', 'letter']) then perform snow.add_one($1); end if; end $$;

-- ---- what somebody with a sign-in may do ----
create or replace function public.wish_hang(name text, "text" text, colour text, tune text) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.person(); n text := snow.clean($1, 120); t text := snow.clean($2, 400); bad text := snow.problem(n, t); w snow.wishes; had boolean := exists (select from snow.wishes o where o.person = me);
begin
  if bad is not null then raise exception '%', bad; end if;
  -- new words after the keeper has looked: they have to be looked at again, and the old reports were about the old words
  update snow.wishes o set checked = false, reports = 0 where o.person = me and o.checked and (o.name, o.text) <> (n, t);
  if found then delete from snow.reports r using snow.wishes o where o.person = me and r.wish = o.id; end if;
  insert into snow.wishes as o (person, name, text, colour, tune) values (me, n, t, case when $3 = any (snow.colours()) then $3 else 'gold' end, case when $4 ~ '^[0-4]{6}$' then $4 else '024320' end)
    on conflict (person) do update set name = excluded.name, text = excluded.text, colour = excluded.colour, tune = excluded.tune, changed_at = now() returning * into w;
  if not had then perform snow.add_one('wish'); end if;
  return snow.card(w, me);
end $$;

create or replace function public.wish_take_down() returns void language sql security definer set search_path = '' as $$ delete from snow.wishes w where w.person = auth.uid() $$;

create or replace function public.wish_light(wish uuid) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.person(); w snow.wishes;
begin
  insert into snow.lights select o.id, me from snow.wishes o where o.id = $1 and o.person <> me and not o.hidden on conflict do nothing;
  if found then update snow.wishes o set lights = o.lights + 1 where o.id = $1; end if;
  select * into w from snow.wishes o where o.id = $1; if w.id is null then raise exception 'lost'; end if; return snow.card(w, me);
end $$;

-- three reports hide a wish until the keeper has looked at it
create or replace function public.wish_report(wish uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.person();
begin
  insert into snow.reports select o.id, me from snow.wishes o where o.id = $1 and o.person <> me on conflict do nothing;
  if found then update snow.wishes o set reports = o.reports + 1, hidden = o.hidden or (o.reports + 1 >= 3 and not o.checked) where o.id = $1; end if;
end $$;

-- ---- joining, results and friends ----
-- Takes in the results of this browser and gives back everything for the page "Friends". days: {"2026-12-31": [unfolds, hints]}. The first result of a day stays.
-- monday: when this week began where the visitor lives
create or replace function public.me_sync(days json default '{}', monday date default null) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.person(); p snow.people; m date := $2;
begin
  select * into p from snow.people o where o.person = me; if p.person is null then return json_build_object('google', snow.google(me)); end if;
  insert into snow.days select me, d.day, least(greatest(d.n, 1), 999), least(greatest(d.h, 0), 999) from (select e.key::date as day, (e.value ->> 0)::int as n, (e.value ->> 1)::int as h from json_each($1) e limit 2000) d
    where d.n is not null and d.h is not null and d.day between date '2026-12-01' and (now() at time zone 'utc')::date + 1 on conflict do nothing;
  if m is null or extract(isodow from m) <> 1 or abs(m - current_date) > 9 then m := date_trunc('week', now() at time zone 'utc')::date; end if;
  return json_build_object('google', snow.google(me), 'name', p.name, 'code', p.code, 'wish', (select w.text from snow.wishes w where w.person = me),
    'days', coalesce((select json_object_agg(to_char(d.day, 'YYYY-MM-DD'), json_build_array(d.unfolds, d.hints)) from snow.days d where d.person = me), '{}'), 'week', snow.week(me, m), 'last', snow.week(me, m - 7));
end $$;

-- the first time somebody joins, later they only change their name
create or replace function public.me_join(name text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.person(); n text := snow.clean($1, 120); bad text := snow.problem(n, n); had boolean := exists (select from snow.people o where o.person = me);
begin
  if bad is not null then raise exception '%', bad; end if;
  insert into snow.people as o (person, name, code) values (me, n, snow.code()) on conflict (person) do update set name = excluded.name;
  if not had then perform snow.add_one('join'); end if;
end $$;

create or replace function public.me_new_link() returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.person(); begin update snow.people o set code = snow.code() where o.person = me; end $$;

-- Going to Google means a new sign-in. So the old one, without a name or email, first gets a code ...
create or replace function public.me_handover() returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.person(); it text := replace(gen_random_uuid()::text, '-', '');
begin
  if snow.google(me) then raise exception 'lost'; end if;
  insert into snow.handover as h (code, person) values (it, me) on conflict (person) do update set code = excluded.code, at = now(); return it;
end $$;
-- ... and with it the new sign-in takes over the wish, the results and the friends. Then the old one is deleted. A Google account can never be taken over like this
create or replace function public.me_take(code text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.person(); old uuid;
begin
  if not snow.google(me) then raise exception 'lost'; end if;
  delete from snow.handover h where h.code = $1 returning h.person into old;
  if old is null or snow.google(old) or exists (select from snow.blocked b where b.person = old) then return; end if;
  -- everybody has one wish: the newer one stays
  delete from snow.wishes w where w.person in (me, old) and exists (select from snow.wishes o where o.person in (me, old) and o.person <> w.person and coalesce(o.changed_at, o.hung_at) > coalesce(w.changed_at, w.hung_at));
  update snow.wishes w set person = me where w.person = old;
  insert into snow.lights select l.wish, me from snow.lights l where l.person = old on conflict do nothing; insert into snow.reports select r.wish, me from snow.reports r where r.person = old on conflict do nothing;
  if not exists (select from snow.people o where o.person = me) then update snow.people o set person = me where o.person = old;
  else
    insert into snow.days select me, d.day, d.unfolds, d.hints from snow.days d where d.person = old on conflict do nothing;
    insert into snow.friends (one, two) select me, f.who from (select case when o.one = old then o.two else o.one end as who from snow.friends o where o.one = old or o.two = old) f where f.who <> me and not snow.are_friends(me, f.who);
  end if;
  delete from auth.users u where u.id = old;
end $$;

-- everything about this person: wish, lights, results, friends, and the sign-in itself with the email from Google
create or replace function public.me_delete() returns void language sql security definer set search_path = '' as $$ delete from auth.users u where u.id = auth.uid() and not exists (select from snow.keepers k where k.person = u.id) $$;

-- Whose link is this? Only the first name they chose
create or replace function public.friend_who(code text) returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('name', p.name, 'me', p.person is not distinct from auth.uid(), 'already', auth.uid() is not null and snow.are_friends(p.person, auth.uid())) from snow.people p where p.code = $1 and not exists (select from snow.blocked b where b.person = p.person) $$;

-- Giving away the link was the first yes, this is the second one
create or replace function public.friend_add(code text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.person(); who uuid := (select p.person from snow.people p where p.code = $1 and not exists (select from snow.blocked b where b.person = p.person));
begin
  if not exists (select from snow.people p where p.person = me) then raise exception 'join'; end if;
  if who is null then raise exception 'gone'; end if; if who = me then raise exception 'self'; end if; if snow.are_friends(me, who) then return; end if;
  if exists (select from unnest(array[me, who]) x where (select count(*) from snow.friends f where f.one = x or f.two = x) >= 50) then raise exception 'many'; end if;
  insert into snow.friends (one, two) values (me, who) on conflict do nothing;
end $$;

-- whoever ends it also gets a new link, so that nobody comes back with the old one
create or replace function public.friend_end(friend uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.person();
begin delete from snow.friends f where f.id = $1 and me in (f.one, f.two); if found then update snow.people p set code = snow.code() where p.person = me; end if; end $$;

-- ---- the private page ----
-- zone: the time zone of the keeper, so that a day is their day
create or replace function public.keeper_numbers(zone text, days int default 30) returns json language plpgsql stable security definer set search_path = '' as $$
declare me uuid := snow.keeper();
begin
  return json_build_object(
    'days', coalesce((select json_agg(json_build_object('day', d.day, 'what', d.what, 'n', d.n)) from (select (c.at at time zone $1)::date as day, c.what, sum(c.n) as n from snow.counts c where c.at > now() - make_interval(days => least(greatest($2, 1), 400)) group by 1, 2) d), '[]'),
    'total', coalesce((select json_object_agg(t.what, t.n) from (select c.what, sum(c.n) as n from snow.counts c group by 1) t), '{}'),
    'hanging', (select count(*) from snow.wishes w where not w.hidden), 'waiting', (select count(*) from snow.wishes w where w.reports > 0 and not w.checked));
end $$;

-- 50 wishes at a time: reported ones that nobody has looked at come first, then the newest
create or replace function public.keeper_wishes(skip int default 0, called text default '') returns json language plpgsql stable security definer set search_path = '' as $$
declare me uuid := snow.keeper(); q text := snow.plain(snow.clean($2, 100));
begin
  return coalesce((select json_agg(json_build_object('id', w.id, 'name', w.name, 'text', w.text, 'colour', w.colour, 'lights', w.lights, 'reports', w.reports, 'hidden', w.hidden, 'checked', w.checked, 'hung_at', w.hung_at, 'changed_at', w.changed_at,
      'blocked', exists (select from snow.blocked b where b.person = w.person)) order by w.waiting desc, w.hung_at desc)
    from (select o.*, (o.reports > 0 and not o.checked) as waiting from snow.wishes o where q = '' or position(q in snow.plain(o.name || ' ' || o.text)) > 0 order by waiting desc, o.hung_at desc offset greatest($1, 0) limit 50) w), '[]');
end $$;

create or replace function public.keeper_act(wish uuid, act text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.keeper(); who uuid := (select w.person from snow.wishes w where w.id = $1);
begin
  if $2 = 'show' then delete from snow.reports r where r.wish = $1; update snow.wishes w set hidden = false, checked = true, reports = 0 where w.id = $1; delete from snow.blocked b where b.person = who;
  elsif $2 = 'hide' then update snow.wishes w set hidden = true, checked = true where w.id = $1;
  elsif $2 = 'block' then insert into snow.blocked (person) select who where who is not null on conflict do nothing; update snow.wishes w set hidden = true, checked = true where w.id = $1;
  elsif $2 = 'delete' then delete from snow.wishes w where w.id = $1; end if;
end $$;

-- everybody who joined, 50 at a time, the newest first
create or replace function public.keeper_people(skip int default 0, called text default '') returns json language plpgsql stable security definer set search_path = '' as $$
declare me uuid := snow.keeper(); q text := snow.plain(snow.clean($2, 100));
begin
  return coalesce((select json_agg(json_build_object('id', p.person, 'name', p.name, 'joined_at', p.joined_at, 'google', snow.google(p.person), 'solved', (select count(*) from snow.days d where d.person = p.person),
      'blocked', exists (select from snow.blocked b where b.person = p.person)) order by p.joined_at desc, p.person)
    from (select * from snow.people o where q = '' or position(q in snow.plain(o.name)) > 0 order by o.joined_at desc, o.person offset greatest($1, 0) limit 50) p), '[]');
end $$;

-- block: they can't change anything any more, their friends don't see them, and their wish is hidden. delete: everything about them is gone
create or replace function public.keeper_person_act(person uuid, act text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := snow.keeper();
begin
  if $1 = me then return; end if;
  if $2 = 'block' then insert into snow.blocked (person) select u.id from auth.users u where u.id = $1 on conflict do nothing; update snow.wishes w set hidden = true, checked = true where w.person = $1;
  elsif $2 = 'unblock' then delete from snow.blocked b where b.person = $1;
  elsif $2 = 'delete' then delete from auth.users u where u.id = $1 and exists (select from snow.people p where p.person = $1); end if;
end $$;

-- ---- who may call what ----
revoke all on all tables in schema snow from public, anon, authenticated; revoke execute on all functions in schema snow from public, anon, authenticated;
revoke execute on function public.forest, public.wish_find, public.seen, public.wish_hang, public.wish_take_down, public.wish_light, public.wish_report, public.keeper_numbers, public.keeper_wishes, public.keeper_act from public, anon, authenticated;
revoke execute on function public.me_sync, public.me_join, public.me_new_link, public.me_handover, public.me_take, public.me_delete, public.friend_who, public.friend_add, public.friend_end, public.keeper_people, public.keeper_person_act from public, anon, authenticated;
grant execute on function public.forest, public.wish_find, public.seen, public.friend_who to anon, authenticated;
grant execute on function public.wish_hang, public.wish_take_down, public.wish_light, public.wish_report, public.keeper_numbers, public.keeper_wishes, public.keeper_act to authenticated;
grant execute on function public.me_sync, public.me_join, public.me_new_link, public.me_handover, public.me_take, public.me_delete, public.friend_add, public.friend_end, public.keeper_people, public.keeper_person_act to authenticated;

-- the words
insert into snow.rude (word) values
  ('347341c085ab1ff63e8409ac9073da9f'), ('00b86e77b9f76fc1f466555b6af345f8'), ('b187f5e6c83d64d9bd7c6fc602e9b132'), ('0b9a54438fba2dc0d39be8f7c6c71a58'),
  ('b0d7afc8ffd4ec4150ce9bba29f20969'), ('08e0567bbad9fdb249a1ef72b9c1676b'), ('5b880fb36fe4ca2275d86930e95e4725'), ('316928e0d260556eaccb6627f2ed657b'),
  ('bbf4cf5c9c38f3b3c0ff13f0216cd275'), ('cf9a879316551295f08c3b7a94d45598'), ('d091fccc62e2d24ab101dbe01ce844f6'), ('a0dfe335e69fe3865ed51ff9a732685c'),
  ('d29b9c8efe241f6a3999a35f899ea7d9'), ('d2aefeac9dc661bc98eebd6cc12f0b82'), ('4f0164d0ee6f96efca0bdd5fee6d9b95'), ('0bb875f8fb22d81deb8fe69d6ef15a2e'),
  ('b7dba5a1bc3605a87b59ac8147512c97'), ('f5ab462e064d758a6e082ddb6d991ac0'), ('7fbd2233c95cd887e97e632984cd17d8'), ('99ed09726946175c6e7fb5791781e035'),
  ('c7cbbf3de4782a8e8fb3db96993f3c3a'), ('9268d0b2d17670598c70045b0c7abf38'), ('a3911fb0c6cb6cc857e2aed25f17e168'), ('4f28dec97f1385f7fa8c84d53246d3ba'),
  ('d944c282ee6ed52067cf17d37131942c'), ('0d242aae43f51c7edba0474f99a407da'), ('8eec5df1378a629d6a9f8e74457973a8'), ('efde81f569ccb7211e56a522b8b55e5b'),
  ('b52b073595ccb35eaebb87178227b779'), ('fea321ba42e9f3c587f652f07c7f19d4'), ('7f55a0ed8b021080de00960cc73768fb'), ('e62a73b624eabdc6b7be5aa724b48400'),
  ('ee2a23af409b352d8f1819405bc770b2'), ('7990139b8697d215f9bc9f4e45830f0c'), ('4f6ea8e78107b1694bedae29a0533c3f'), ('c592eff5625d551b0c5be656377ff871'),
  ('cb205edee16b24366c871cf55e781346'), ('d01eb4a2e7f26dc0f6f7e068517a09e6'), ('f19915aa138ea47b7e4ae4ae2655d377'), ('99754106633f94d350db34d548d6091a'),
  ('823299e0dbcad6c1e15131c322905248'), ('aac0a9daa4185875786c9ed154f0dece'), ('8561b0da13f41d736812e2f12b078a40'), ('2f59f73a872b4967ee29e5e2a306c571'),
  ('a6ab927538c392303c3d88287ac0d099'), ('b1860783a249a02405f6988c9e83f65a'), ('ad0e9d5ed077db5266ff315985114a4f'), ('ff2213fe11616190136f39a64e56a3c5'),
  ('c376e2c80e07086a970d4d9d86544b63'), ('0ade91adf264e00acca80a876187c429'), ('caa0f0ad894b5dea8962719fa8d5949d'), ('f03f74bd9d3739b93e7070e8feb9ead2'),
  ('c34fd2bbae2c55fbb73a23ea25e4769d'), ('8b00d07deaa9ffc877c9d936fbaabbe0'), ('066fc7b468bbf62055fe69a4f097de90'), ('c1b79f8b3b133d3a685e9743b7a10792'),
  ('0a47484cf8a49fd036e1acf41c7619f7'), ('4f3c00fe982564ba8d799b568081da78'), ('0010a6f096e2187082cfb14d10c49c8a'), ('280ec96ed23f6651af557dfe6c84b668'),
  ('1961ae749d853643ffb1093ae0130438'), ('78a7862f52be6e1de99363de9509903a'), ('d6fd0924e324f50669ae0295adf59567'), ('8cb4f88ffd80dac9c59859dcea8e2ae4'),
  ('14f87ec1e760d16c0380c74ec7678b04'), ('8d70e0d1acb06b4648c7aa8927509660'), ('ed568ded728bf4d1c56ab349fa4823c3'), ('9271d6eecedd55fcfa6143a33029d496'),
  ('c35312fb3a7e05b7a44db2326bd29040'), ('bf4b3ba0692b4378406f3df1df1e326a'), ('3f3c62a4d47ea7eec35a62b48feb88cd'), ('2d2b0783a2ca0e0df1e60fd7dd24d526'),
  ('bcd4ddf63a963bfb0e6f242d86f1c3a3'), ('8808980ddfa2c2cbf0637f35b73a6292'), ('c02b7d24a066adb747fdeb12deb21bfa'), ('8481bc294471b400506d3135f8e4fac7'),
  ('89e55d4f580dd044088b9a003110b37a'), ('52fb9dccfeae3a4f88b5f9399de183e6'), ('60bd88c901afd8c1af6a648df52082d9'), ('2ece57080d9545702d51cf1394b94142'),
  ('acc6f2779b808637d04c71e3d8360eeb'), ('9a9c933853ec22a209c7cb6cb04ebee8'), ('49d59d36342df11d5f77cc7298c46dd9'), ('a1e6f2a233de638df4a91bef8a6188ee'),
  ('37eee4e91ccb5208a77c59a84770e13f'), ('ec1a08ca25857e260784856b3556804d'), ('c29b0f2822df70edc474f6f47d3c0dc3'), ('adbf67b0c537a89e68b347a574c0b809'),
  ('1d123b3c5603b87fd84e1a48ba0bed6c'), ('9caca7f2d136593e6f5a7e505dbe62b9'), ('f9dd11ff6857af73ac9a944dfc52f41b'), ('ab31caa6ef5359077abed6b118812034'),
  ('848f041b1fdae46b74f382a713cb2f9e'), ('1223b8c30a347321299611f873b449ad'), ('fe325cf304ee9155d513be1044bf064b'), ('26da6a692505a764694a548f3ab62493'),
  ('2ea76074f435b632da8c40fed59333bf'), ('e57b750a13848f230efeb63df4cbfe2f'), ('46d0cb1bff872c6b47284a3de08cf04f'), ('f9e06fb9d5ff2500fb76873475d7636d'),
  ('32e09232d75641f6dbdf2552b3e3319b'), ('dc73957f3751a8e4972beb0b08f82b28'), ('8332189037ebe7b280743783345c6f5c'), ('3e12ec4d994fefe424c88687d738a874'),
  ('848908bf8a95da5c02067fbb8e714f86'), ('d15b0ff178b085c809d334f5c5850eab'), ('578fc344c16084809959374360f1d172')
on conflict do nothing;
notify pgrst, 'reload schema';
