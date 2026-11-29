-- Mise à jour 3 : réservations privées (privatisation du bar).
-- SQL Editor > coller ce fichier > Run. Peut être relancé sans risque.

-- Les réservations, avec les coordonnées du client : visibles et modifiables par le gérant connecté UNIQUEMENT.
create table if not exists reservations (
  id uuid primary key default gen_random_uuid(),
  jour date not null,
  debut text not null default '18:00',
  fin text not null default '01:00',
  client text not null default '',
  telephone text not null default '',
  personnes int,
  note text not null default '',
  statut text not null default 'attente' check (statut in ('attente', 'confirmee', 'annulee')),
  cree_le timestamptz not null default now()
);
alter table reservations enable row level security;
drop policy if exists "gerant seul" on reservations;
create policy "gerant seul" on reservations for all to authenticated using (true) with check (true);
revoke all on reservations from anon;
grant select, insert, update, delete on reservations to authenticated;

-- Pour le public : seulement la date et les heures des réservations confirmées (jamais le nom ni le téléphone).
create or replace function public.creneaux_reserves()
returns table (jour date, debut text, fin text)
language sql stable security definer set search_path = public as $$
  select r.jour, r.debut, r.fin from reservations r
  where r.statut = 'confirmee' and r.jour >= (now() at time zone 'Europe/Paris')::date - 1
  order by r.jour;
$$;
revoke all on function public.creneaux_reserves() from public;
grant execute on function public.creneaux_reserves() to anon, authenticated;
