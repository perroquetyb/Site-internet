-- Mise à jour 5 : version anglaise des soirées (remplie automatiquement par l'espace gérant).
-- SQL Editor > coller ce fichier > Run. Peut être relancé sans risque.
alter table evenements add column if not exists titre_en text not null default '';
alter table evenements add column if not exists description_en text not null default '';
