-- Mise à jour 10 : sauvegarde automatique chaque lundi matin, envoyée au Gmail du bar.
-- À lancer APRÈS avoir installé la fonction « sauvegarde » (vérification JWT désactivée). Peut être relancé sans risque.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- Appel de la fonction (elle relit elle-même la base : aucun contenu n'est transmis).
create or replace function public.appeler_sauvegarde() returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://ypmdfyuqafjjtzobfvgo.supabase.co/functions/v1/sauvegarde',
    body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
exception when others then null;
end;
$$;
revoke all on function public.appeler_sauvegarde() from public, anon, authenticated;

-- Chaque lundi à 6h UTC (7h ou 8h à Mâcon selon l'heure d'hiver ou d'été).
select cron.unschedule('sauvegarde-hebdo') where exists (select 1 from cron.job where jobname = 'sauvegarde-hebdo');
select cron.schedule('sauvegarde-hebdo', '0 6 * * 1', $$ select public.appeler_sauvegarde(); $$);
