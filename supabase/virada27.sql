create table public.rv_virada27(player_id uuid primary key references public.rv_players(id) on delete cascade, claimed_at timestamptz not null default now());
alter table public.rv_virada27 enable row level security;
revoke all on public.rv_virada27 from public,anon,authenticated;
create function public.rv_virada27_claim(p_id uuid,p_secret text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 perform public.rv_check(p_id,p_secret);
 if now() >= timestamptz '2027-01-01 00:00:00-03' and now() < timestamptz '2027-01-01 17:00:00-03' then
  insert into public.rv_virada27(player_id) values(p_id) on conflict do nothing;
 end if;
 return exists(select 1 from public.rv_virada27 where player_id=p_id);
end $$;
revoke all on function public.rv_virada27_claim(uuid,text) from public;
grant execute on function public.rv_virada27_claim(uuid,text) to anon,authenticated;
