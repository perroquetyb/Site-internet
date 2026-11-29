-- Mise à jour 4 : demandes de privatisation envoyées depuis le site.
-- SQL Editor > coller ce fichier > Run. Peut être relancé sans risque.

-- Origine de la réservation (gérant ou site) et type d'événement.
alter table reservations add column if not exists source text not null default 'gerant';
alter table reservations add column if not exists evenement text not null default '';

-- Le public ne peut PAS écrire dans la table : il passe par cette fonction, qui vérifie tout
-- et crée seulement une réservation « En attente ». Il ne peut rien lire en retour.
create or replace function public.demande_privatisation(
  p_jour date, p_debut text, p_fin text, p_personnes int,
  p_evenement text, p_client text, p_telephone text, p_message text, p_site text default ''
) returns text
language plpgsql security definer set search_path = public as $$
declare
  auj date := (now() at time zone 'Europe/Paris')::date;
  tel text := regexp_replace(coalesce(p_telephone, ''), '[^0-9+]', '', 'g');
begin
  -- Piège à robots : champ invisible rempli = on ignore sans le dire.
  if coalesce(p_site, '') <> '' then return 'ok'; end if;
  if p_jour is null or p_jour < auj or p_jour > auj + 365 then raise exception 'date invalide'; end if;
  if coalesce(p_debut, '') !~ '^\d{2}:\d{2}$' or coalesce(p_fin, '') !~ '^\d{2}:\d{2}$' then raise exception 'heure invalide'; end if;
  if p_personnes is null or p_personnes < 1 or p_personnes > 500 then raise exception 'nombre de personnes invalide'; end if;
  if length(trim(coalesce(p_client, ''))) < 2 or length(p_client) > 80 then raise exception 'nom invalide'; end if;
  if length(tel) < 10 or length(tel) > 16 then raise exception 'téléphone invalide'; end if;
  if length(coalesce(p_evenement, '')) > 60 or length(coalesce(p_message, '')) > 1000 then raise exception 'texte trop long'; end if;
  -- Limites anti-abus : 3 demandes en attente par téléphone, 30 demandes par jour au total.
  if (select count(*) from reservations where source = 'site' and statut = 'attente' and telephone = tel) >= 3
    then raise exception 'trop de demandes en attente pour ce numéro'; end if;
  if (select count(*) from reservations where source = 'site' and cree_le > now() - interval '1 day') >= 30
    then raise exception 'trop de demandes aujourd''hui, appelez le bar'; end if;
  insert into reservations (jour, debut, fin, client, telephone, personnes, evenement, note, statut, source)
  values (p_jour, p_debut, p_fin, trim(p_client), tel, p_personnes, trim(coalesce(p_evenement, '')),
          trim(coalesce(p_message, '')), 'attente', 'site');
  return 'ok';
end;
$$;
revoke all on function public.demande_privatisation(date, text, text, int, text, text, text, text, text) from public;
grant execute on function public.demande_privatisation(date, text, text, int, text, text, text, text, text) to anon, authenticated;
