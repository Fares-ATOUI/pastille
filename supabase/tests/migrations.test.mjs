import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Teste toutes les migrations sur un Postgres embarqué (PGlite), avec un faux schéma auth Supabase.
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
const migrations = readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort();
const db = new PGlite();
// Stub minimal du schéma auth de Supabase
await db.exec(`create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true),'')::uuid $$;
create role anon; create role authenticated;
grant usage on schema public, auth to anon, authenticated;
grant execute on all functions in schema auth to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;`);
for (const m of migrations) {
  try {
    await db.exec(readFileSync(join(dir, m), 'utf8'));
  } catch (e) {
    console.log('MIGRATION ERROR', m, e.message);
    process.exit(1);
  }
}
const ids = {
  u1: '00000000-0000-7000-8000-000000000001',
  u2: '00000000-0000-7000-8000-000000000002',
  o1: '00000000-0000-7000-8000-0000000000a1',
  o2: '00000000-0000-7000-8000-0000000000a2',
  e1: '00000000-0000-7000-8000-0000000000e1',
  e2: '00000000-0000-7000-8000-0000000000e2',
  s1: '00000000-0000-7000-8000-000000000051',
  d1: '00000000-0000-7000-8000-0000000000d1',
  q1: '00000000-0000-7000-8000-0000000000c1',
  r1: '00000000-0000-7000-8000-0000000000f1',
};
await db.exec(`
insert into auth.users values ('${ids.u1}'),('${ids.u2}');
insert into app_user values ('${ids.u1}','a@x.fr',null),('${ids.u2}','b@x.fr',null);
insert into organization(id,name) values ('${ids.o1}','Org 1'),('${ids.o2}','Org 2');
insert into establishment(id,organization_id,name) values ('${ids.e1}','${ids.o1}','Resto 1'),('${ids.e2}','${ids.o2}','Resto 2');
insert into membership values ('${ids.u1}','${ids.o1}',null,'owner'),('${ids.u2}','${ids.o2}',null,'owner');
insert into staff_member(id,establishment_id,first_name,role,pin_hash) values ('${ids.s1}','${ids.e1}','Karim','cook','x');
insert into device(id,establishment_id,label,platform,registered_by) values ('${ids.d1}','${ids.e1}','Tablette','android','${ids.u1}');
insert into equipment(id,establishment_id,name,kind,min_c,max_c) values ('${ids.q1}','${ids.e1}','Frigo','fridge',0,4);
insert into temperature_reading(id,establishment_id,staff_id,device_id,recorded_at,received_at,equipment_id,value_c,in_range)
 values ('${ids.r1}','${ids.e1}','${ids.s1}','${ids.d1}', now(), '2000-01-01', '${ids.q1}', 3.5, true);`);
const check = async (label, fn) => {
  try {
    await fn();
    console.log('OK  ', label);
  } catch (e) {
    console.log('FAIL', label, e.message);
    process.exitCode = 1;
  }
};
await check('received_at posé par le serveur', async () => {
  const r = await db.query(`select received_at > '2001-01-01' as ok from temperature_reading`);
  if (!r.rows[0].ok) throw new Error('received_at client accepté');
});
await check('UPDATE refusé (ajout seul)', async () => {
  let refused = false;
  try {
    await db.exec(`update temperature_reading set value_c = 2`);
  } catch {
    refused = true;
  }
  if (!refused) throw new Error('update accepté');
});
await check('DELETE refusé (ajout seul)', async () => {
  let refused = false;
  try {
    await db.exec(`delete from temperature_reading`);
  } catch {
    refused = true;
  }
  if (!refused) throw new Error('delete accepté');
});
await check('correction sans raison refusée', async () => {
  let refused = false;
  try {
    await db.exec(`insert into temperature_reading(id,establishment_id,staff_id,device_id,recorded_at,equipment_id,value_c,in_range,corrects_id)
   values (gen_random_uuid(),'${ids.e1}','${ids.s1}','${ids.d1}',now(),'${ids.q1}',3.6,true,'${ids.r1}')`);
  } catch {
    refused = true;
  }
  if (!refused) throw new Error('acceptée');
});
await check('audit sur équipement sans pin', async () => {
  const r = await db.query(`select count(*)::int n from audit_log where table_name='equipment'`);
  if (r.rows[0].n !== 1) throw new Error('audit manquant');
  const s = await db.query(`select details::text t from audit_log where table_name='staff_member'`);
  if (s.rows[0].t.includes('pin_hash')) throw new Error('pin_hash journalisé');
});
await check('règle validée sans validateur refusée', async () => {
  let refused = false;
  try {
    await db.exec(
      `insert into regulatory_rule(key,version,value,source_title,status) values ('k',1,'{}','t','validated')`,
    );
  } catch {
    refused = true;
  }
  if (!refused) throw new Error('acceptée');
});
// RLS : rôle non privilégié
await db.exec(
  `create role app_role; grant usage on schema public, auth to app_role; grant select, insert on all tables in schema public to app_role; grant execute on all functions in schema auth to app_role;`,
);
const asUser = async (uid, sql) => {
  await db.exec(`set role authenticated; select set_config('request.jwt.sub','${uid}',false);`);
  try {
    return await db.query(sql);
  } finally {
    await db.exec('reset role');
  }
};
await check('isolation : u1 voit son relevé', async () => {
  const r = await asUser(ids.u1, 'select count(*)::int n from temperature_reading');
  if (r.rows[0].n !== 1) throw new Error(`n=${r.rows[0].n}`);
});
await check('isolation : u2 ne voit rien de e1', async () => {
  const r = await asUser(ids.u2, 'select count(*)::int n from temperature_reading');
  if (r.rows[0].n !== 0) throw new Error(`n=${r.rows[0].n}`);
});
await check("le hachage du PIN est illisible par l'API", async () => {
  let refused = false;
  try {
    await asUser(ids.u1, 'select pin_hash from staff_member');
  } catch {
    refused = true;
  }
  if (!refused) throw new Error('pin_hash lisible');
  const r = await asUser(ids.u1, 'select first_name from staff_member');
  if (r.rows.length !== 1) throw new Error('prénom illisible');
});
await check('isolation : u2 ne peut pas écrire dans e1', async () => {
  let refused = false;
  try {
    await asUser(
      ids.u2,
      `insert into temperature_reading(id,establishment_id,staff_id,device_id,recorded_at,equipment_id,value_c,in_range) values (gen_random_uuid(),'${ids.e1}','${ids.s1}','${ids.d1}',now(),'${ids.q1}',3,true)`,
    );
  } catch {
    refused = true;
  }
  if (!refused) throw new Error('écriture acceptée');
});
