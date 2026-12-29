create or replace function public.rv_admin_login_kayran(p_id uuid, p_secret text, p_password text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_hash text;
begin
  perform public.rv_check(p_id, p_secret);
  if not exists (select 1 from public.rv_admin_cfg where k = 'kayran_player' and v = p_id::text) then
    return jsonb_build_object('ok', false);
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_id::text, 0));
  if public.rv_is_admin(p_id) then return jsonb_build_object('ok', true); end if;
  if (select count(*) from public.rv_admin_tries where player_id = p_id and at > now() - interval '15 minutes') >= 5 then
    return jsonb_build_object('ok', false, 'wait', true);
  end if;
  select v into v_hash from public.rv_admin_cfg where k = 'kayran_pass';
  if v_hash is null or extensions.crypt(coalesce(p_password, ''), v_hash) <> v_hash then
    insert into public.rv_admin_tries(player_id) values (p_id);
    return jsonb_build_object('ok', false);
  end if;
  insert into public.rv_admins(player_id) values (p_id) on conflict do nothing;
  delete from public.rv_admin_cfg where k = 'kayran_pass';
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.rv_admin_login_kayran(uuid, text, text) from public;
grant execute on function public.rv_admin_login_kayran(uuid, text, text) to anon, authenticated;
