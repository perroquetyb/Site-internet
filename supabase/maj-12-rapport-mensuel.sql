-- Mise à jour 12 : bilan des visites envoyé au Gmail du bar le 1er de chaque mois.
-- À lancer APRÈS avoir installé la fonction « rapport-mensuel » (vérification JWT désactivée). Peut être relancé sans risque.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- Appel de la fonction (elle relit elle-même la base : aucun contenu n'est transmis).
create or replace function public.appeler_rapport_mensuel() returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://ypmdfyuqafjjtzobfvgo.supabase.co/functions/v1/rapport-mensuel',
    body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
exception when others then null;
end;
$$;
revoke all on function public.appeler_rapport_mensuel() from public, anon, authenticated;

-- Le 1er de chaque mois à 7h UTC (8h ou 9h à Mâcon), après la copie de nuit des statistiques.
select cron.unschedule('rapport-mensuel') where exists (select 1 from cron.job where jobname = 'rapport-mensuel');
select cron.schedule('rapport-mensuel', '0 7 1 * *', $$ select public.appeler_rapport_mensuel(); $$);
