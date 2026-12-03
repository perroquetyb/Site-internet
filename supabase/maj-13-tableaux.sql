-- Mise à jour 13 : le mur des tableaux. Chaque heure, la base demande à la fonction « tableaux-drive »
-- de copier sur le site les nouvelles photos du dossier TABLEAUX du Drive du Perroquet.
-- À lancer APRÈS avoir installé la fonction « tableaux-drive » (vérification JWT désactivée). Peut être relancé sans risque.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

create or replace function public.appeler_tableaux_drive() returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://ypmdfyuqafjjtzobfvgo.supabase.co/functions/v1/tableaux-drive',
    body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 120000
  );
exception when others then null;
end;
$$;
revoke all on function public.appeler_tableaux_drive() from public, anon, authenticated;

-- Toutes les heures, à la minute 7.
select cron.unschedule('tableaux-drive') where exists (select 1 from cron.job where jobname = 'tableaux-drive');
select cron.schedule('tableaux-drive', '7 * * * *', $_$ select public.appeler_tableaux_drive(); $_$);
