-- Mise à jour 8 : e-mails automatiques aux clients (demande reçue, réservation confirmée, rappel la veille).
-- À lancer APRÈS avoir installé la fonction « emails-clients ». Peut être relancé sans risque.

-- E-mail du client (facultatif), langue du site au moment de la demande, et suivi des envois.
alter table reservations add column if not exists email text not null default '';
alter table reservations add column if not exists langue text not null default 'fr';
alter table reservations add column if not exists recu_envoye boolean not null default false;
alter table reservations add column if not exists confirme_envoye boolean not null default false;
alter table reservations add column if not exists rappel_envoye boolean not null default false;

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- Appel de la fonction d'envoi (elle relit elle-même la base : aucun contenu n'est transmis).
create or replace function public.appeler_emails_clients() returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://ypmdfyuqafjjtzobfvgo.supabase.co/functions/v1/emails-clients',
    body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
exception when others then null;
end;
$$;
revoke all on function public.appeler_emails_clients() from public, anon, authenticated;

-- Si la date change ou si la réservation n'est plus confirmée, les e-mails de confirmation
-- et de rappel pourront repartir (avec la bonne date).
create or replace function public.resa_suivi_emails() returns trigger
language plpgsql as $$
begin
  if new.jour is distinct from old.jour or new.debut is distinct from old.debut or new.fin is distinct from old.fin
     or (old.statut = 'confirmee' and new.statut <> 'confirmee') then
    new.confirme_envoye := false;
    new.rappel_envoye := false;
  end if;
  return new;
end;
$$;
drop trigger if exists resa_suivi_emails on reservations;
create trigger resa_suivi_emails before update on reservations
  for each row execute function public.resa_suivi_emails();

-- Réservation passée en « Confirmée » avec un e-mail : envoi immédiat de la confirmation.
create or replace function public.resa_confirmee() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  -- Seulement lors d'un vrai changement (pas quand la fonction d'envoi coche ou décoche ses cases).
  if new.statut = 'confirmee' and new.email <> '' and not new.confirme_envoye
     and (tg_op = 'INSERT' or old.statut is distinct from new.statut or old.email is distinct from new.email
          or old.jour is distinct from new.jour or old.debut is distinct from new.debut or old.fin is distinct from new.fin) then
    perform public.appeler_emails_clients();
  end if;
  return null;
end;
$$;
drop trigger if exists resa_confirmee on reservations;
create trigger resa_confirmee after insert or update on reservations
  for each row execute function public.resa_confirmee();

-- Rappel la veille : chaque jour à 16h (heure d'hiver ; 17h en été). Ce passage renvoie aussi un e-mail qui aurait échoué.
select cron.unschedule('rappels-clients') where exists (select 1 from cron.job where jobname = 'rappels-clients');
select cron.schedule('rappels-clients', '0 15 * * *', $$ select public.appeler_emails_clients(); $$);

-- Demande du site : même fonction qu'avant, avec l'e-mail (facultatif) et la langue en plus.
drop function if exists public.demande_privatisation(date, text, text, int, text, text, text, text, text);
create or replace function public.demande_privatisation(
  p_jour date, p_debut text, p_fin text, p_personnes int,
  p_evenement text, p_client text, p_telephone text, p_message text, p_site text default '',
  p_email text default '', p_langue text default 'fr'
) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  auj date := (now() at time zone 'Europe/Paris')::date;
  tel text := regexp_replace(coalesce(p_telephone, ''), '[^0-9+]', '', 'g');
  mail text := lower(trim(coalesce(p_email, '')));
begin
  if coalesce(p_site, '') <> '' then return 'ok'; end if;
  if p_jour is null or p_jour < auj or p_jour > auj + 365 then raise exception 'date invalide'; end if;
  if coalesce(p_debut, '') !~ '^\d{2}:\d{2}$' or coalesce(p_fin, '') !~ '^\d{2}:\d{2}$' then raise exception 'heure invalide'; end if;
  if p_personnes is null or p_personnes < 1 or p_personnes > 500 then raise exception 'nombre de personnes invalide'; end if;
  if length(trim(coalesce(p_client, ''))) < 2 or length(p_client) > 80 then raise exception 'nom invalide'; end if;
  if length(tel) < 10 or length(tel) > 16 then raise exception 'téléphone invalide'; end if;
  if mail <> '' and (length(mail) > 120 or mail !~ '^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$') then raise exception 'e-mail invalide'; end if;
  if length(coalesce(p_evenement, '')) > 60 or length(coalesce(p_message, '')) > 1000 then raise exception 'texte trop long'; end if;
  if (select count(*) from reservations where source = 'site' and statut = 'attente' and telephone = tel) >= 3
    then raise exception 'trop de demandes en attente pour ce numéro'; end if;
  if (select count(*) from reservations where source = 'site' and cree_le > now() - interval '1 day') >= 30
    then raise exception 'trop de demandes aujourd''hui, appelez le bar'; end if;
  insert into reservations (jour, debut, fin, client, telephone, personnes, evenement, note, statut, source, email, langue)
  values (p_jour, p_debut, p_fin, trim(p_client), tel, p_personnes, trim(coalesce(p_evenement, '')),
          trim(coalesce(p_message, '')), 'attente', 'site', mail, case when p_langue = 'en' then 'en' else 'fr' end);
  begin
    perform net.http_post(
      url := 'https://ypmdfyuqafjjtzobfvgo.supabase.co/functions/v1/notifier-demande',
      body := '{}'::jsonb,
      headers := '{"Content-Type": "application/json"}'::jsonb
    );
  exception when others then null;
  end;
  if mail <> '' then perform public.appeler_emails_clients(); end if;
  return 'ok';
end;
$$;
revoke all on function public.demande_privatisation(date, text, text, int, text, text, text, text, text, text, text) from public;
grant execute on function public.demande_privatisation(date, text, text, int, text, text, text, text, text, text, text) to anon, authenticated;
