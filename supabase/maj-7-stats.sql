-- Mise à jour 7 : historique illimité des statistiques de visite (copie quotidienne de Cloudflare).
-- À lancer APRÈS avoir installé la fonction « stats-cloudflare ». Peut être relancé sans risque.

-- Une ligne par jour : chiffres agrégés uniquement (aucune donnée personnelle).
create table if not exists stats_jour (
  jour date primary key,
  visites int not null default 0,
  pages_vues int not null default 0,
  pages jsonb not null default '{}',
  sources jsonb not null default '{}',
  appareils jsonb not null default '{}',
  pays jsonb not null default '{}',
  maj_le timestamptz not null default now()
);
alter table stats_jour enable row level security;
drop policy if exists "gerant lit" on stats_jour;
create policy "gerant lit" on stats_jour for select to authenticated using (true);
revoke all on stats_jour from anon;
grant select on stats_jour to authenticated;
-- L'écriture se fait uniquement par la fonction (clé de service), jamais depuis le site.

-- Tâche de nuit : chaque jour à 2h30 (heure d'hiver ; 3h30 en été), copie d'hier et d'aujourd'hui.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
select cron.unschedule('stats-cloudflare') where exists (select 1 from cron.job where jobname = 'stats-cloudflare');
select cron.schedule('stats-cloudflare', '30 1 * * *', $$
  select net.http_post(
    url := 'https://ypmdfyuqafjjtzobfvgo.supabase.co/functions/v1/stats-cloudflare',
    body := '{"jours": 2}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
$$);

-- Bouton « Actualiser » de l'onglet Stats : le gérant connecté peut demander la mise à jour du jour.
create or replace function public.actualiser_stats() returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if auth.role() <> 'authenticated' then raise exception 'réservé au gérant'; end if;
  perform net.http_post(
    url := 'https://ypmdfyuqafjjtzobfvgo.supabase.co/functions/v1/stats-cloudflare',
    body := '{"jours": 2}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
end;
$$;
revoke all on function public.actualiser_stats() from public;
grant execute on function public.actualiser_stats() to authenticated;
