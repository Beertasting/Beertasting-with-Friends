-- Tims Biertasting App: Datenbank für den Online-Modus (Supabase)
-- Einmal komplett im SQL-Editor ausführen. Mehrfach ausführen schadet nicht, Daten bleiben erhalten.
--
-- Grundregel: Die App darf keine Tabelle direkt lesen oder schreiben. Alles läuft über die
-- Funktionen unten. Sie geben den Namen eines Biers und die Werte der anderen erst heraus,
-- wenn man das Bier selbst abgeschlossen hat.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.bt_host(
  id int primary key default 1 check (id = 1), pass text not null, fails int not null default 0, fail_at timestamptz);
create table if not exists public.bt_host_token(hash text primary key, created timestamptz not null default now());
create table if not exists public.bt_game(
  id text primary key, code text not null unique, state text not null default 'lobby' check (state in ('lobby','running')),
  name text not null default '', info text not null default '', label_late boolean not null default true,
  rounds jsonb not null default '[]', rev bigint not null default 1, created timestamptz not null default now());
create table if not exists public.bt_beer(
  game_id text not null references public.bt_game on delete cascade, id text not null,
  name text not null default '', brewery text not null default '', show text not null default 'both', img text not null default '',
  primary key (game_id, id));
create table if not exists public.bt_player(
  id text primary key, game_id text not null references public.bt_game on delete cascade, name text not null, look jsonb not null default '{}',
  ready boolean not null default false, host boolean not null default false, token text not null unique,
  release_until timestamptz, joined timestamptz not null default now());
alter table public.bt_player add column if not exists photo text not null default ''; -- eigenes Foto, freiwillig
create unique index if not exists bt_player_name on public.bt_player(game_id, lower(name));
create table if not exists public.bt_rating(
  game_id text not null references public.bt_game on delete cascade, player_id text not null references public.bt_player on delete cascade,
  beer_id text not null, status text not null default 'draft' check (status in ('draft','locked','done','skip')),
  revealed boolean not null default false, scores jsonb not null default '{}', fixes jsonb not null default '[]', at bigint,
  primary key (player_id, beer_id), foreign key (game_id, beer_id) references public.bt_beer on delete cascade);
create index if not exists bt_rating_beer on public.bt_rating(game_id, beer_id);

alter table public.bt_host enable row level security;
alter table public.bt_host_token enable row level security;
alter table public.bt_game enable row level security;
alter table public.bt_beer enable row level security;
alter table public.bt_player enable row level security;
alter table public.bt_rating enable row level security;
revoke all on public.bt_host, public.bt_host_token, public.bt_game, public.bt_beer, public.bt_player, public.bt_rating from public;

-- ---------- Hilfen (nicht von außen aufrufbar) ----------
create or replace function public.bt__hash(t text) returns text language sql immutable set search_path = pg_catalog
as $$ select encode(sha256(convert_to(coalesce(t,''),'UTF8')),'hex') $$;

create or replace function public.bt__secret() returns text language sql volatile set search_path = pg_catalog
as $$ select replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','') $$;

create or replace function public.bt__code(c text) returns text language sql immutable set search_path = pg_catalog
as $$ select regexp_replace(upper(coalesce(c,'')),'[^A-Z0-9]','','g') $$;

-- nur bekannte Kategorien, nur 0 bis 5 mit einer Nachkommastelle
create or replace function public.bt__scores(s jsonb) returns jsonb language sql immutable set search_path = pg_catalog
as $$ select coalesce(jsonb_object_agg(key, round(least(5,greatest(0,value::text::numeric)),1)),'{}')
      from jsonb_each(case when jsonb_typeof(s)='object' then s else '{}' end)
      where key in ('taste','smell','look','label') and jsonb_typeof(value)='number' $$;

create or replace function public.bt__look(s jsonb) returns jsonb language sql immutable set search_path = pg_catalog
as $$ select coalesce(jsonb_object_agg(key, least(99,greatest(0,trunc(value::text::numeric)))),'{}')
      from jsonb_each(case when jsonb_typeof(s)='object' then s else '{}' end)
      where key in ('a','d','g','h','k') and jsonb_typeof(value)='number' $$;

create or replace function public.bt__host(tok text) returns void language plpgsql set search_path = public
as $$ begin if not exists(select 1 from bt_host_token where hash=bt__hash(tok)) then raise exception 'host_only'; end if; end $$;

create or replace function public.bt__me(tok text) returns public.bt_player language plpgsql set search_path = public
as $$ declare p bt_player; begin
  select * into p from bt_player where token=bt__hash(tok);
  if p.id is null then raise exception 'gone'; end if; return p; end $$;

create or replace function public.bt__bump(g text) returns void language sql set search_path = public
as $$ update bt_game set rev=rev+1 where id=g $$;

-- ---------- Host ----------
create or replace function public.bt_host_status() returns jsonb language sql security definer set search_path = public
as $$ select jsonb_build_object('setup', not exists(select 1 from bt_host)) $$;

-- Beim allerersten Mal legt p_new das Passwort fest, danach geht nur noch Anmelden.
create or replace function public.bt_host_login(p_pass text, p_new boolean default false) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare h bt_host; t text := bt__secret(); begin
  select * into h from bt_host for update;
  if h.id is null then
    if not p_new then return jsonb_build_object('error','setup'); end if;
    if length(coalesce(p_pass,''))<8 then return jsonb_build_object('error','short'); end if;
    insert into bt_host(pass) values (crypt(p_pass,gen_salt('bf',9))) on conflict do nothing;
    if not found then return jsonb_build_object('error','wrong'); end if;
  else
    if h.fails>=8 and h.fail_at>now()-interval '1 minute' then return jsonb_build_object('error','wait'); end if;
    if h.pass<>crypt(coalesce(p_pass,''),h.pass) then
      update bt_host set fails=case when fail_at>now()-interval '1 minute' then fails+1 else 1 end, fail_at=now();
      return jsonb_build_object('error','wrong');
    end if;
    update bt_host set fails=0;
  end if;
  insert into bt_host_token(hash) values (bt__hash(t));
  return jsonb_build_object('token',t);
end $$;

create or replace function public.bt_host_logout(p_host text) returns void language sql security definer set search_path = public
as $$ delete from bt_host_token where hash=bt__hash(p_host) $$;

-- Tasting anlegen oder ändern. Ein Bier ohne Feld "img" behält sein bisheriges Bild.
create or replace function public.bt_host_save(p_host text, p_game text, p_code text, p_tasting jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c text := bt__code(p_code); r jsonb; b jsonb; ids text[] := '{}'; pub jsonb := '[]'; bl jsonb; begin
  perform bt__host(p_host);
  if p_game !~ '^[a-z0-9]{4,32}$' then raise exception 'bad_input'; end if;
  if length(c) not between 4 and 12 then raise exception 'code_bad'; end if;
  if exists(select 1 from bt_game where code=c and id<>p_game) then raise exception 'code_taken'; end if;
  insert into bt_game(id,code) values (p_game,c) on conflict (id) do update set code=excluded.code;
  for r in select * from jsonb_array_elements(p_tasting->'rounds') loop
    bl := '[]';
    if coalesce(r->>'id','') !~ '^[a-z0-9]{1,24}$' then raise exception 'bad_input'; end if;
    for b in select * from jsonb_array_elements(r->'beers') loop
      if coalesce(b->>'id','') !~ '^[a-z0-9]{1,24}$' or b->>'id'=any(ids) then raise exception 'bad_input'; end if;
      if coalesce(b->>'img','') !~ '^(data:image/jpeg;base64,[A-Za-z0-9+/=]*)?$' then raise exception 'bad_input'; end if;
      ids := ids||(b->>'id'); bl := bl||to_jsonb(b->>'id');
      insert into bt_beer(game_id,id,name,brewery,show,img)
        values (p_game,b->>'id',left(coalesce(b->>'name',''),120),left(coalesce(b->>'brewery',''),120),coalesce(b->>'show','both'),coalesce(b->>'img',''))
        on conflict (game_id,id) do update set name=excluded.name, brewery=excluded.brewery, show=excluded.show,
          img=case when b ? 'img' then excluded.img else bt_beer.img end;
    end loop;
    pub := pub||jsonb_build_object('id',r->>'id','name',left(coalesce(r->>'name',''),80),'open',coalesce((r->>'open')::boolean,false),'beers',bl);
  end loop;
  delete from bt_beer where game_id=p_game and not id=any(ids);
  update bt_game set name=left(coalesce(p_tasting->>'name',''),80), info=left(coalesce(p_tasting->>'info',''),120),
    label_late=coalesce((p_tasting->>'labelLate')::boolean,true), rounds=pub, rev=rev+1 where id=p_game;
  return jsonb_build_object('code',c);
end $$;

-- Alle Online-Tastings samt Bieren, damit der Host auch auf einem neuen Gerät weiterarbeiten kann
create or replace function public.bt_host_games(p_host text) returns jsonb language plpgsql security definer set search_path = public as $$
begin perform bt__host(p_host);
  return coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'code',g.code,'state',g.state,'name',g.name,'info',g.info,'labelLate',g.label_late,'rounds',g.rounds,
    'players',(select count(*) from bt_player where game_id=g.id),
    'beers',coalesce((select jsonb_object_agg(b.id,jsonb_build_object('name',b.name,'brewery',b.brewery,'show',b.show,'hasImg',b.img<>'')) from bt_beer b where b.game_id=g.id),'{}')) order by g.created)
    from bt_game g),'[]');
end $$;

create or replace function public.bt_host_img(p_host text, p_game text, p_beer text) returns text language plpgsql security definer set search_path = public as $$
begin perform bt__host(p_host); return (select img from bt_beer where game_id=p_game and id=p_beer); end $$;

-- Alles aufgedeckt, für die große Auswertung auf Laptop oder TV. Gleicher Aufbau wie bt_state.
create or replace function public.bt_host_show(p_host text, p_game text) returns jsonb language plpgsql security definer set search_path = public as $$
declare g bt_game; begin perform bt__host(p_host);
  select * into g from bt_game where id=p_game;
  if g.id is null then raise exception 'gone'; end if;
  return jsonb_build_object('rev',g.rev,'me','','code',g.code,'state',g.state,'name',g.name,'info',g.info,'labelLate',g.label_late,'rounds',g.rounds,
    'players',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'name',x.name,'look',x.look,'photo',case when x.photo='' then '' else md5(x.photo) end,'ready',x.ready,'host',x.host) order by x.joined, x.id) from bt_player x where x.game_id=g.id),'[]'),
    'beers',coalesce((select jsonb_object_agg(b.id,jsonb_build_object('name',b.name,'brewery',b.brewery,'show',b.show,'img',case when b.img='' then '' else md5(b.img) end)) from bt_beer b where b.game_id=g.id),'{}'),
    'ratings',coalesce((select jsonb_agg(jsonb_build_object('p',r.player_id,'b',r.beer_id,'status',r.status,'revealed',true,'scores',r.scores,'fixes',r.fixes,'at',r.at)) from bt_rating r where r.game_id=g.id and r.status in ('done','skip')),'[]'));
end $$;

create or replace function public.bt_host_act(p_host text, p_game text, p_act text, p_player text default null) returns void
language plpgsql security definer set search_path = public as $$
begin perform bt__host(p_host);
  if p_act='start' then update bt_game set state='running' where id=p_game;
  elsif p_act='delete' then delete from bt_game where id=p_game;
  elsif p_act='kick' then delete from bt_player where id=p_player and game_id=p_game;
  elsif p_act='release' then update bt_player set release_until=now()+interval '15 minutes' where id=p_player and game_id=p_game;
  else raise exception 'bad_input'; end if;
  perform bt__bump(p_game);
end $$;

-- ---------- Mitspieler ----------
create or replace function public.bt_find(p_code text) returns jsonb language sql security definer set search_path = public
as $$ select jsonb_build_object('id',g.id,'code',g.code,'name',g.name,'info',g.info,'state',g.state,'players',(select count(*) from bt_player where game_id=g.id))
      from bt_game g where g.code=bt__code(p_code) $$;

-- Wer schon dabei war und ein neues Gerät hat, kommt unter demselben Namen wieder rein, wenn der Host das freigibt.
create or replace function public.bt_join(p_code text, p_name text, p_look jsonb, p_host text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g bt_game; p bt_player; n text := left(btrim(regexp_replace(coalesce(p_name,''),'\s+',' ','g')),40); t text := bt__secret(); h boolean; begin
  select * into g from bt_game where code=bt__code(p_code) for update;
  if g.id is null then raise exception 'not_found'; end if;
  if n='' then raise exception 'bad_input'; end if;
  h := exists(select 1 from bt_host_token where hash=bt__hash(p_host));
  select * into p from bt_player where game_id=g.id and lower(name)=lower(n);
  if p.id is not null then
    if not (coalesce(p.release_until>now(),false) or (p.host and h)) then raise exception 'name_taken'; end if;
    update bt_player set token=bt__hash(t), release_until=null where id=p.id;
  else
    if (select count(*) from bt_player where game_id=g.id)>=100 then raise exception 'full'; end if;
    insert into bt_player(id,game_id,name,look,host,token) values (substr(bt__secret(),1,12),g.id,n,bt__look(p_look),h,bt__hash(t)) returning * into p;
  end if;
  perform bt__bump(g.id);
  return jsonb_build_object('game',g.id,'player',p.id,'token',t);
end $$;

-- Aktueller Stand für einen Mitspieler. Ist nichts neu, kommt nur die Versionsnummer zurück.
create or replace function public.bt_state(p_token text, p_rev bigint default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare p bt_player := bt__me(p_token); g bt_game; begin
  select * into g from bt_game where id=p.game_id;
  if g.rev=p_rev then return jsonb_build_object('rev',g.rev); end if;
  return jsonb_build_object('rev',g.rev,'me',p.id,'code',g.code,'state',g.state,'name',g.name,'info',g.info,'labelLate',g.label_late,'rounds',g.rounds,
    'players',(select jsonb_agg(jsonb_build_object('id',x.id,'name',x.name,'look',x.look,'photo',case when x.photo='' then '' else md5(x.photo) end,'ready',x.ready,'host',x.host) order by x.joined, x.id) from bt_player x where x.game_id=g.id),
    'beers',coalesce((select jsonb_object_agg(b.id,jsonb_build_object('name',b.name,'brewery',b.brewery,'show',b.show,'img',case when b.img='' then '' else md5(b.img) end))
      from bt_beer b join bt_rating r on r.game_id=b.game_id and r.beer_id=b.id and r.player_id=p.id and r.revealed where b.game_id=g.id),'{}'),
    'ratings',coalesce((select jsonb_agg(jsonb_build_object('p',r.player_id,'b',r.beer_id,'status',r.status,'revealed',r.revealed,'scores',r.scores,'fixes',r.fixes,'at',r.at))
      from bt_rating r where r.game_id=g.id and (r.player_id=p.id or (r.status in ('done','skip')
        and exists(select 1 from bt_rating m where m.player_id=p.id and m.beer_id=r.beer_id and m.status in ('done','skip'))))),'[]'));
end $$;

create or replace function public.bt_img(p_token text, p_beer text) returns text language plpgsql security definer set search_path = public as $$
declare p bt_player := bt__me(p_token); begin
  return (select b.img from bt_beer b join bt_rating r on r.game_id=b.game_id and r.beer_id=b.id and r.player_id=p.id and r.revealed where b.game_id=p.game_id and b.id=p_beer);
end $$;

create or replace function public.bt_profile(p_token text, p_name text, p_look jsonb, p_ready boolean) returns void
language plpgsql security definer set search_path = public as $$
declare p bt_player := bt__me(p_token); n text := left(btrim(regexp_replace(coalesce(p_name,''),'\s+',' ','g')),40); begin
  if exists(select 1 from bt_player where game_id=p.game_id and lower(name)=lower(n) and id<>p.id) then raise exception 'name_taken'; end if;
  update bt_player set name=coalesce(nullif(n,''),name), look=bt__look(p_look), ready=p_ready where id=p.id;
  perform bt__bump(p.game_id);
end $$;

-- Eigenes Foto statt Tier: nur kleine JPEGs, leer löscht es wieder. Sehen können es nur Mitspieler desselben Tastings und der Host.
create or replace function public.bt_photo(p_token text, p_photo text) returns void language plpgsql security definer set search_path = public as $$
declare p bt_player := bt__me(p_token); begin
  if length(coalesce(p_photo,''))>80000 or coalesce(p_photo,'') !~ '^(data:image/jpeg;base64,[A-Za-z0-9+/=]+)?$' then raise exception 'bad_input'; end if;
  update bt_player set photo=coalesce(p_photo,'') where id=p.id;
  perform bt__bump(p.game_id);
end $$;

create or replace function public.bt_photo_get(p_token text, p_player text) returns text language plpgsql security definer set search_path = public as $$
declare p bt_player := bt__me(p_token); begin return (select photo from bt_player where id=p_player and game_id=p.game_id); end $$;

create or replace function public.bt_host_photo(p_host text, p_game text, p_player text) returns text language plpgsql security definer set search_path = public as $$
begin perform bt__host(p_host); return (select photo from bt_player where id=p_player and game_id=p_game); end $$;

create or replace function public.bt_leave(p_token text) returns void language plpgsql security definer set search_path = public as $$
declare p bt_player := bt__me(p_token); begin
  delete from bt_player where id=p.id; perform bt__bump(p.game_id); end $$;

-- Bewerten: draft (Zwischenstand), reveal (sperren und aufdecken), label (Etikett danach), skip (nicht getrunken), fix (Korrektur)
create or replace function public.bt_rate(p_token text, p_beer text, p_act text, p_scores jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
declare p bt_player := bt__me(p_token); g bt_game; r bt_rating; s jsonb := bt__scores(p_scores); ts bigint := (extract(epoch from clock_timestamp())*1000)::bigint; begin
  select * into g from bt_game where id=p.game_id;
  if g.state<>'running' then raise exception 'not_started'; end if;
  if not exists(select 1 from jsonb_array_elements(g.rounds) x where (x->>'open')::boolean and x->'beers' ? p_beer) then raise exception 'round_closed'; end if;
  insert into bt_rating(game_id,player_id,beer_id) values (g.id,p.id,p_beer) on conflict do nothing;
  select * into r from bt_rating where player_id=p.id and beer_id=p_beer for update;
  if p_act='draft' then
    -- eine verspätete Zwischenmeldung darf Gesperrtes nie überschreiben
    if r.status='draft' then update bt_rating set scores=s where player_id=p.id and beer_id=p_beer;
    elsif r.status='locked' and s ? 'label' then update bt_rating set scores=scores||jsonb_build_object('label',s->'label') where player_id=p.id and beer_id=p_beer; end if;
    return null;
  elsif p_act='reveal' then
    if r.status='draft' then
      if not (s ?& array['taste','smell','look'] and (g.label_late or s ? 'label')) then raise exception 'incomplete'; end if;
      update bt_rating set scores=s, revealed=true, at=ts, status=case when s ? 'label' and not g.label_late then 'done' else 'locked' end where player_id=p.id and beer_id=p_beer;
      if g.label_late then update bt_rating set scores=scores-'label' where player_id=p.id and beer_id=p_beer; end if;
    elsif r.status='skip' then update bt_rating set revealed=true where player_id=p.id and beer_id=p_beer; end if;
  elsif p_act='label' then
    if r.status='locked' then
      if not s ? 'label' then raise exception 'incomplete'; end if;
      update bt_rating set scores=scores||jsonb_build_object('label',s->'label'), status='done' where player_id=p.id and beer_id=p_beer; end if;
  elsif p_act='skip' then
    if r.status='draft' then update bt_rating set status='skip', scores='{}', at=ts where player_id=p.id and beer_id=p_beer; end if;
  elsif p_act='fix' then
    if r.status<>'done' or not s ?& array['taste','smell','look','label'] then raise exception 'incomplete'; end if;
    if s<>coalesce(r.fixes->-1->'scores',r.scores) and jsonb_array_length(r.fixes)<50 then
      update bt_rating set fixes=fixes||jsonb_build_object('scores',s,'at',ts) where player_id=p.id and beer_id=p_beer; end if;
  else raise exception 'bad_input'; end if;
  perform bt__bump(g.id);
  return bt_state(p_token);
end $$;

-- ---------- Rechte: nur die Funktionen ohne "__" sind von außen erreichbar ----------
do $$ declare f record; begin
  for f in select p.oid::regprocedure::text sig, p.proname n from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public' and p.proname like 'bt\_%' loop
    execute format('revoke all on function %s from public',f.sig);
    if exists(select 1 from pg_roles where rolname='anon') then
      execute format('revoke all on function %s from anon, authenticated',f.sig);
      if f.n not like 'bt\_\_%' then execute format('grant execute on function %s to anon, authenticated',f.sig); end if;
    end if;
  end loop;
  if exists(select 1 from pg_roles where rolname='anon') then
    grant usage on schema public to anon, authenticated;
    revoke all on public.bt_host, public.bt_host_token, public.bt_game, public.bt_beer, public.bt_player, public.bt_rating from anon, authenticated;
  end if;
end $$;
notify pgrst, 'reload schema';
