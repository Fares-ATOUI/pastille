-- Pastille HACCP — schéma initial (DATA_MODEL.md v0.1)
-- Périmètre de cette migration : structure, référentiel réglementaire, relevés de température,
-- non-conformités, journal d'audit. Les autres enregistrements arrivent dans les migrations suivantes.


-- ---------------------------------------------------------------------------
-- Structure
-- ---------------------------------------------------------------------------

create table organization (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table establishment (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organization (id) on delete restrict,
  name text not null check (length(trim(name)) > 0),
  activity_type text not null default 'restaurant',
  address text,
  postal_code text,
  city text,
  timezone text not null default 'Europe/Paris',
  seasonal boolean not null default false,
  created_at timestamptz not null default now()
);

create table app_user (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text
);

create table membership (
  user_id uuid not null references app_user (id) on delete cascade,
  organization_id uuid not null references organization (id) on delete cascade,
  establishment_id uuid references establishment (id) on delete cascade,
  role text not null check (role in ('owner', 'manager', 'quality')),
  primary key (user_id, organization_id)
);

create table staff_member (
  id uuid primary key,
  establishment_id uuid not null references establishment (id) on delete restrict,
  first_name text not null check (length(trim(first_name)) > 0),
  role text not null check (role in ('manager', 'cook', 'seasonal', 'other')),
  pin_hash text not null,
  locale text not null default 'fr',
  active boolean not null default true,
  linked_user_id uuid references app_user (id) on delete set null
);

create table device (
  id uuid primary key,
  establishment_id uuid not null references establishment (id) on delete restrict,
  label text not null,
  platform text not null check (platform in ('ios', 'android', 'web')),
  registered_by uuid not null references app_user (id),
  last_seen_at timestamptz,
  revoked_at timestamptz
);

create table equipment (
  id uuid primary key,
  establishment_id uuid not null references establishment (id) on delete restrict,
  name text not null,
  kind text not null check (kind in ('fridge', 'cold_room', 'freezer', 'display', 'hot_holding', 'fryer')),
  rule_key text,
  min_c numeric(4, 1),
  max_c numeric(4, 1),
  active boolean not null default true,
  check (min_c is null or max_c is null or min_c <= max_c)
);

-- ---------------------------------------------------------------------------
-- Référentiel réglementaire (ADR-009) : sourcé, versionné, validé
-- ---------------------------------------------------------------------------

create table regulatory_rule (
  id uuid primary key default gen_random_uuid(),
  key text not null,
  version int not null check (version > 0),
  value jsonb not null,
  source_title text not null,
  source_url text,
  status text not null check (status in ('draft', 'validated', 'retired')),
  validated_by text,
  validated_at date,
  effective_from date not null default current_date,
  unique (key, version),
  check (status <> 'validated' or (validated_by is not null and validated_at is not null))
);

-- ---------------------------------------------------------------------------
-- Enregistrements HACCP en ajout seul (ADR-005)
-- ---------------------------------------------------------------------------

create table temperature_reading (
  id uuid primary key,
  establishment_id uuid not null references establishment (id) on delete restrict,
  staff_id uuid not null references staff_member (id),
  device_id uuid not null references device (id),
  recorded_at timestamptz not null,
  received_at timestamptz not null default now(),
  corrects_id uuid references temperature_reading (id),
  correction_reason text,
  rule_version_id uuid references regulatory_rule (id),
  comment text,
  equipment_id uuid not null references equipment (id),
  value_c numeric(4, 1) not null check (value_c between -60 and 120),
  in_range boolean not null,
  source text not null default 'manual' check (source in ('manual', 'sensor')),
  check (corrects_id is null or length(trim(coalesce(correction_reason, ''))) >= 3)
);
create index on temperature_reading (establishment_id, recorded_at desc);

create table nonconformity (
  id uuid primary key,
  establishment_id uuid not null references establishment (id) on delete restrict,
  origin_table text,
  origin_id uuid,
  severity text not null check (severity in ('minor', 'major')),
  description text not null,
  opened_at timestamptz not null,
  opened_by uuid not null references staff_member (id),
  received_at timestamptz not null default now()
);

-- Actions et clôture : enregistrements séparés, jamais de modification de la NC (ajout seul)
create table corrective_action (
  id uuid primary key,
  establishment_id uuid not null references establishment (id) on delete restrict,
  nonconformity_id uuid not null references nonconformity (id),
  staff_id uuid not null references staff_member (id),
  action_code text not null check (
    action_code in ('moved_products', 'door_closed_recheck', 'products_discarded', 'notified_manager', 'other', 'closed')
  ),
  description text,
  recorded_at timestamptz not null,
  received_at timestamptz not null default now()
);

-- Le serveur fixe received_at, quel que soit ce qu'envoie l'appareil
create function set_received_at() returns trigger language plpgsql as $$
begin
  new.received_at := now();
  return new;
end $$;

-- Interdit toute modification ou suppression d'un enregistrement HACCP
create function forbid_change() returns trigger language plpgsql as $$
begin
  raise exception 'Les enregistrements HACCP sont en ajout seul : créer une correction (corrects_id) à la place'
    using errcode = 'P0001';
end $$;

do $$
declare t text;
begin
  foreach t in array array['temperature_reading', 'nonconformity', 'corrective_action'] loop
    execute format('create trigger %I_received before insert on %I for each row execute function set_received_at()', t, t);
    execute format('create trigger %I_append_only before update or delete on %I for each row execute function forbid_change()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Journal d'audit (ajout seul)
-- ---------------------------------------------------------------------------

create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  establishment_id uuid,
  action text not null,
  table_name text not null,
  record_id uuid,
  details jsonb
);

create function audit_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (actor_id, establishment_id, action, table_name, record_id, details)
  values (
    auth.uid(),
    coalesce(new.establishment_id, old.establishment_id),
    tg_op,
    tg_table_name,
    coalesce(new.id, old.id),
    jsonb_build_object('old', to_jsonb(old) - 'pin_hash', 'new', to_jsonb(new) - 'pin_hash')
  );
  return coalesce(new, old);
end $$;

create trigger equipment_audit after insert or update or delete on equipment
  for each row execute function audit_change();
create trigger staff_member_audit after insert or update or delete on staff_member
  for each row execute function audit_change();
create trigger device_audit after insert or update or delete on device
  for each row execute function audit_change();

create trigger audit_log_append_only before update or delete on audit_log
  for each row execute function forbid_change();

-- ---------------------------------------------------------------------------
-- Row Level Security (ADR-004)
-- ---------------------------------------------------------------------------

create function can_access_establishment(target uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from membership m
    join establishment e on e.organization_id = m.organization_id
    where m.user_id = auth.uid()
      and e.id = target
      and (m.establishment_id is null or m.establishment_id = target)
  );
$$;

alter table organization enable row level security;
alter table establishment enable row level security;
alter table app_user enable row level security;
alter table membership enable row level security;
alter table staff_member enable row level security;
alter table device enable row level security;
alter table equipment enable row level security;
alter table regulatory_rule enable row level security;
alter table temperature_reading enable row level security;
alter table nonconformity enable row level security;
alter table corrective_action enable row level security;
alter table audit_log enable row level security;

create policy org_read on organization for select
  using (exists (select 1 from membership m where m.organization_id = id and m.user_id = auth.uid()));
create policy est_read on establishment for select using (can_access_establishment(id));
create policy self_read on app_user for select using (id = auth.uid());
create policy membership_read on membership for select using (user_id = auth.uid());
create policy rules_read on regulatory_rule for select using (true);
create policy audit_read on audit_log for select using (can_access_establishment(establishment_id));

do $$
declare t text;
begin
  foreach t in array array['staff_member', 'device', 'equipment'] loop
    execute format('create policy %I_rw on %I for all using (can_access_establishment(establishment_id)) with check (can_access_establishment(establishment_id))', t, t);
  end loop;
  foreach t in array array['temperature_reading', 'nonconformity', 'corrective_action'] loop
    execute format('create policy %I_read on %I for select using (can_access_establishment(establishment_id))', t, t);
    execute format('create policy %I_insert on %I for insert with check (can_access_establishment(establishment_id))', t, t);
  end loop;
end $$;
