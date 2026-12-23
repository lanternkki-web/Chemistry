-- Chemistry study game: players + best score per (player, topic, mode).
-- Tables are closed to the public API; the game only talks to the functions below.
create table public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 20),
  avatar text not null default 'water' check (avatar ~ '^[a-z0-9_-]{1,24}$'),
  secret_hash text not null unique,
  created_at timestamptz not null default now()
);
create unique index players_name_key on public.players (lower(name));

create table public.scores (
  player_id uuid not null references public.players(id) on delete cascade,
  topic text not null check (topic ~ '^(o([1-9]|1[01])|g([1-9]|1[0-4])|bo|bg|ba)$'),
  mode text not null check (mode in ('quiz','match','sort','build','alevel','boss')),
  best int not null check (best >= 0),
  plays int not null default 1,
  updated_at timestamptz not null default now(),
  primary key (player_id, topic, mode)
);

alter table public.players enable row level security;
alter table public.scores enable row level security;
revoke all on public.players, public.scores from anon, authenticated;

create function public.register_player(p_name text, p_avatar text, p_secret text)
returns json language plpgsql security definer set search_path = '' as $$
declare v_name text := btrim(regexp_replace(p_name, '\s+', ' ', 'g')); v public.players;
begin
  if char_length(coalesce(v_name,'')) not between 1 and 20 then raise exception 'BAD_NAME'; end if;
  if char_length(coalesce(p_secret,'')) < 20 then raise exception 'BAD_SECRET'; end if;
  begin
    insert into public.players(name, avatar, secret_hash)
    values (v_name, p_avatar, encode(sha256(convert_to(p_secret,'UTF8')),'hex')) returning * into v;
  exception when unique_violation then raise exception 'NAME_TAKEN';
  end;
  return json_build_object('id', v.id, 'name', v.name, 'avatar', v.avatar);
end $$;

create function public.update_player(p_secret text, p_name text, p_avatar text)
returns json language plpgsql security definer set search_path = '' as $$
declare v_name text := btrim(regexp_replace(p_name, '\s+', ' ', 'g')); v public.players;
begin
  if char_length(coalesce(v_name,'')) not between 1 and 20 then raise exception 'BAD_NAME'; end if;
  begin
    update public.players set name = v_name, avatar = p_avatar
    where secret_hash = encode(sha256(convert_to(p_secret,'UTF8')),'hex') returning * into v;
  exception when unique_violation then raise exception 'NAME_TAKEN';
  end;
  if v.id is null then raise exception 'NO_PLAYER'; end if;
  return json_build_object('id', v.id, 'name', v.name, 'avatar', v.avatar);
end $$;

-- Used to restore a player (and their best scores) on another device.
create function public.get_me(p_secret text)
returns json language plpgsql stable security definer set search_path = '' as $$
declare v public.players;
begin
  select * into v from public.players where secret_hash = encode(sha256(convert_to(p_secret,'UTF8')),'hex');
  if v.id is null then raise exception 'NO_PLAYER'; end if;
  return json_build_object('id', v.id, 'name', v.name, 'avatar', v.avatar, 'scores',
    (select coalesce(json_object_agg(s.topic || ':' || s.mode, s.best), '{}'::json) from public.scores s where s.player_id = v.id));
end $$;

create function public.submit_score(p_secret text, p_topic text, p_mode text, p_score int)
returns json language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_max int; v_best int;
begin
  select id into v_id from public.players where secret_hash = encode(sha256(convert_to(p_secret,'UTF8')),'hex');
  if v_id is null then raise exception 'NO_PLAYER'; end if;
  v_max := case p_mode when 'quiz' then 1850 when 'match' then 1000 when 'sort' then 1000 when 'build' then 1200 when 'alevel' then 1000 when 'boss' then 3850 else 0 end;
  if p_score is null or p_score < 0 or p_score > v_max then raise exception 'BAD_SCORE'; end if;
  if (p_mode = 'boss') <> (p_topic in ('bo','bg','ba')) then raise exception 'BAD_TOPIC'; end if;
  insert into public.scores as s (player_id, topic, mode, best) values (v_id, p_topic, p_mode, p_score)
  on conflict (player_id, topic, mode) do update
    set best = greatest(s.best, excluded.best), plays = s.plays + 1, updated_at = now()
  returning s.best into v_best;
  return json_build_object('best', v_best, 'total', (select sum(best) from public.scores where player_id = v_id));
end $$;

-- p_scope: 'all' | 'o' (organic) | 'g' (general) | a topic id such as 'o3'
create function public.leaderboard(p_scope text default 'all', p_limit int default 50)
returns table (rank bigint, id uuid, name text, avatar text, total bigint, games bigint)
language sql stable security definer set search_path = '' as $$
  select rank() over (order by sum(s.best) desc), p.id, p.name, p.avatar, sum(s.best)::bigint, count(*)::bigint
  from public.scores s join public.players p on p.id = s.player_id
  where p_scope = 'all' or s.topic = p_scope
     or (p_scope = 'o' and s.topic ~ '^(o[0-9]+|bo)$') or (p_scope = 'g' and s.topic ~ '^(g[0-9]+|bg)$')
  group by p.id having sum(s.best) > 0
  order by 5 desc, min(s.updated_at) limit least(greatest(p_limit,1),200)
$$;

revoke execute on all functions in schema public from public;
grant execute on function public.register_player(text,text,text), public.update_player(text,text,text),
  public.get_me(text), public.submit_score(text,text,text,int), public.leaderboard(text,int) to anon, authenticated;
