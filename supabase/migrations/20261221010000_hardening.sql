-- Durcissement après l'analyse de sécurité Supabase (advisors) sur le projet de staging.

-- 1. Chemin de recherche figé pour les fonctions de déclencheur
alter function set_received_at() set search_path = public;
alter function forbid_change() set search_path = public;

-- 2. Les fonctions SECURITY DEFINER ne sont pas appelables par l'API publique.
--    audit_change ne sert qu'aux déclencheurs ; can_access_establishment reste nécessaire
--    aux politiques RLS des utilisateurs connectés, jamais aux visiteurs anonymes.
revoke execute on function audit_change() from public;
revoke execute on function can_access_establishment(uuid) from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke execute on function audit_change() from anon';
    execute 'revoke execute on function can_access_establishment(uuid) from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke execute on function audit_change() from authenticated';
    execute 'grant execute on function can_access_establishment(uuid) to authenticated';
    -- 3. Le hachage du PIN n'est jamais lisible par l'API : lecture colonne par colonne
    execute 'revoke select on staff_member from authenticated';
    execute 'grant select (id, establishment_id, first_name, role, locale, active, linked_user_id) on staff_member to authenticated';
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on staff_member from anon';
  end if;
end $$;
