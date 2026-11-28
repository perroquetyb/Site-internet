-- Le Perroquet : base Supabase (offre gratuite).
-- 1. Créer un projet sur https://supabase.com (compte du bar de préférence).
-- 2. SQL Editor > coller ce fichier > Run.
-- 3. Authentication > Users > Add user : e-mail + mot de passe du gérant.
--    Authentication > Sign In / Providers > Email : désactiver « Allow new users to sign up ».
-- 4. Project Settings > API : copier l'URL et la clé « anon » dans js/config.js.

create extension if not exists pgcrypto;

create table if not exists produits (
  id uuid primary key default gen_random_uuid(),
  categorie text not null check (categorie in ('cafe','sans-alcool','bieres','aperitifs','spiritueux','vins')),
  sous_categorie text not null default '',
  nom text not null,
  prix numeric(8,2),
  unite text not null default '',
  dispo boolean not null default true,
  ordre int not null default 0
);

create table if not exists cocktails (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('iles','tropicaux','sud','signatures','sans-alcool')),
  nom text not null,
  classique text not null default '',
  description text not null default '',
  prix numeric(8,2),
  photo_url text not null default '',
  dispo boolean not null default true,
  ordre int not null default 0
);

create table if not exists reglages (
  cle text primary key,
  valeur text not null default ''
);

-- Sécurité : tout le monde lit la carte, seul le gérant connecté écrit.
alter table produits enable row level security;
alter table cocktails enable row level security;
alter table reglages enable row level security;

create policy "lecture publique" on produits for select using (true);
create policy "gerant ecrit" on produits for all to authenticated using (true) with check (true);
create policy "lecture publique" on cocktails for select using (true);
create policy "gerant ecrit" on cocktails for all to authenticated using (true) with check (true);
-- Le wifi n'est lisible que par le gérant.
create policy "gerant seul" on reglages for all to authenticated using (true) with check (true);

-- Accès de l'API aux tables (la sécurité reste assurée par les règles ci-dessus).
grant select on produits, cocktails to anon;
grant select, insert, update, delete on produits, cocktails, reglages to authenticated;

-- Photos des cocktails.
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
  on conflict (id) do nothing;
create policy "photos lecture" on storage.objects for select using (bucket_id = 'photos');
create policy "photos gerant" on storage.objects for insert to authenticated with check (bucket_id = 'photos');
create policy "photos gerant maj" on storage.objects for update to authenticated using (bucket_id = 'photos');
create policy "photos gerant suppr" on storage.objects for delete to authenticated using (bucket_id = 'photos');

-- Carte de départ.
insert into produits (categorie, sous_categorie, nom, prix, unite, ordre) values
  ('cafe', '', 'Café', 1.50, '', 1),
  ('cafe', '', 'Thé à la menthe marocain', null, '', 2),
  ('sans-alcool', '', 'Sirop', 2.20, '', 3),
  ('sans-alcool', '', 'Diabolo', 3.00, '', 4),
  ('sans-alcool', '', 'Soda', 3.50, '', 5),
  ('sans-alcool', '', 'Red Bull', 4.50, '', 6),
  ('sans-alcool', 'Packs', 'Seau de 5 Red Bull', 20.00, '', 7),
  ('bieres', '', 'Heineken 33 cl', 3.50, '', 8),
  ('bieres', '', 'Desperados 33 cl', 4.50, '', 9),
  ('bieres', 'Packs', 'Seau de 5 Heineken', 15.00, '', 10),
  ('bieres', 'Packs', 'Seau de 5 Desperados', 20.00, '', 11),
  ('aperitifs', '', 'Martini', 6.00, '', 12),
  ('aperitifs', '', 'Malibu', 7.00, '', 13),
  ('aperitifs', '', 'Ricard', 6.00, '', 14),
  ('aperitifs', '', 'Get 27', 7.00, '', 15),
  ('spiritueux', 'Vodkas', 'Vodka Absolut', 7.00, 'le verre', 16),
  ('spiritueux', 'Vodkas', 'Vodka Absolut', 80.00, 'la bouteille', 17),
  ('spiritueux', 'Vodkas', 'Vodka Ciroc', 120.00, 'la bouteille', 18),
  ('spiritueux', 'Rhums', 'Rhum blanc', 7.00, 'le verre', 19),
  ('spiritueux', 'Rhums', 'Rhum ambré', 7.00, 'le verre', 20),
  ('spiritueux', 'Rhums', 'Diplomático', 12.00, 'le verre', 21),
  ('vins', '', 'Blancs', 4.50, '', 22),
  ('vins', '', 'Riesling exotique', 4.50, 'le verre', 23),
  ('vins', '', 'Mâcon Villages', 5.50, 'le verre', 24);

insert into cocktails (section, nom, classique, description, prix, ordre) values
  ('iles', 'Ara Bleu', 'Mojito', 'Rhum cubain, citron vert, cassonade, eau gazeuse', 9, 1),
  ('iles', 'Perroquet des Caraïbes', 'Daiquiri', 'Rhum cubain, citron vert, sucre de canne', 9, 2),
  ('iles', 'Ara Macao', 'Ti'' Punch', 'Rhum agricole, sucre de canne, citron vert', 9, 3),
  ('iles', 'Perroquet Libre', 'Cuba Libre', 'Rhum cubain, cola, citron vert, sucre de canne', 9, 4),
  ('tropicaux', 'Cacajoe Royale', 'Piña Colada', 'Rhum blanc, rhum ambré, crème de coco, jus d''ananas', 9, 5),
  ('tropicaux', 'Perroquet Soleil', 'Mai Tai', 'Rhum cubain, rhum ambré, Cointreau, citron vert, sucre, orgeat', 9, 6),
  ('tropicaux', 'Perroquet Doré', 'Mango Mule', 'Vodka, mangue, jus de citron, miel, Schweppes Tonic', 9, 7),
  ('sud', 'Perroquet Vert', 'Caipirinha', 'Cachaça, citron vert, cassonade', 9, 8),
  ('signatures', 'Perroquet Long', 'Long Island', 'Gin, rhum, vodka, tequila, citron', 12, 9),
  ('signatures', 'Le Perroquet Illusion', 'Illusion', 'Vodka, Malibu, Midori, Blue Curaçao, jus de citron, jus d''ananas', null, 10),
  ('signatures', 'Perroquet Fumant des Highlands', '', 'Smoked Highland Honey', null, 11),
  ('sans-alcool', 'Perruche Catherine', 'Mojito', 'Menthe, citron vert, cassonade, eau gazeuse', 6, 12),
  ('sans-alcool', 'Perruche Ondulée', 'Piña Colada', 'Jus d''ananas, crème de coco, cassonade', 6, 13),
  ('sans-alcool', 'Perruche Dorée', 'Mango Mule', 'Mangue, jus de citron, miel, Schweppes Tonic', 6, 14),
  ('sans-alcool', 'Perruche Splendide', 'Apple Rose', 'Jus de framboise, jus de pomme, Schweppes Lemon', 6, 15);

insert into reglages (cle, valeur) values ('wifi_ssid', ''), ('wifi_pwd', ''), ('wifi_sec', 'WPA')
  on conflict (cle) do nothing;
