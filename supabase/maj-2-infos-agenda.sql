-- Mise à jour 2 : infos pratiques (horaires, téléphone, happy hour…), agenda des soirées, recettes en anglais.
-- SQL Editor > coller ce fichier > Run. Peut être relancé sans risque.

-- Infos pratiques, lisibles par tous, modifiables par le gérant.
create table if not exists infos (
  cle text primary key,
  valeur text not null default ''
);
alter table infos enable row level security;
drop policy if exists "lecture publique" on infos;
drop policy if exists "gerant ecrit" on infos;
create policy "lecture publique" on infos for select using (true);
create policy "gerant ecrit" on infos for all to authenticated using (true) with check (true);
grant select on infos to anon;
grant select, insert, update, delete on infos to authenticated;

-- Agenda des soirées.
create table if not exists evenements (
  id uuid primary key default gen_random_uuid(),
  jour date not null,
  heure text not null default '',
  titre text not null,
  description text not null default '',
  ordre int not null default 0
);
alter table evenements enable row level security;
drop policy if exists "lecture publique" on evenements;
drop policy if exists "gerant ecrit" on evenements;
create policy "lecture publique" on evenements for select using (true);
create policy "gerant ecrit" on evenements for all to authenticated using (true) with check (true);
grant select on evenements to anon;
grant select, insert, update, delete on evenements to authenticated;

-- Recette des cocktails en anglais (facultative).
alter table cocktails add column if not exists description_en text not null default '';
