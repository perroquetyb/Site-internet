-- Mise à jour 11 : brouillons et « Publier le mois ».
-- Chaque date du programme a une case « publiée ». Les dates déjà en ligne restent publiées.
-- Les visiteurs ne voient que les dates publiées ; le gérant connecté voit aussi les brouillons.
-- Peut être relancé sans risque.

alter table evenements add column if not exists publie boolean not null default true;

drop policy if exists "lecture publique" on evenements;
create policy "lecture publique" on evenements for select to anon using (publie);
-- (le gérant connecté garde « gerant ecrit » : il lit et modifie tout, brouillons compris)
