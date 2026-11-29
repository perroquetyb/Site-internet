// Données de départ (identiques à supabase/schema.sql).
window.PERROQUET_DEMO = (() => {
  let n = 0;
  const id = () => 'demo-' + (++n);
  const p = (categorie, nom, prix, opts = {}) => ({
    id: id(), categorie, nom, prix,
    sous_categorie: opts.sous || '', unite: opts.unite || '',
    dispo: true, ordre: n
  });
  const c = (section, nom, classique, description, prix) => ({
    id: id(), section, nom, classique, description, prix,
    photo_url: '', dispo: true, ordre: n
  });
  return {
    produits: [
      p('cafe', 'Café', 1.5),
      p('cafe', 'Thé à la menthe marocain', null),
      p('sans-alcool', 'Sirop', 2.2),
      p('sans-alcool', 'Diabolo', 3),
      p('sans-alcool', 'Soda', 3.5),
      p('sans-alcool', 'Red Bull', 4.5),
      p('sans-alcool', 'Seau de 5 Red Bull', 20, { sous: 'Packs' }),
      p('bieres', 'Heineken 33 cl', 3.5),
      p('bieres', 'Desperados 33 cl', 4.5),
      p('bieres', 'Seau de 5 Heineken', 15, { sous: 'Packs' }),
      p('bieres', 'Seau de 5 Desperados', 20, { sous: 'Packs' }),
      p('aperitifs', 'Martini', 6),
      p('aperitifs', 'Malibu', 7),
      p('aperitifs', 'Ricard', 6),
      p('aperitifs', 'Get 27', 7),
      p('spiritueux', 'Vodka Absolut', 7, { sous: 'Vodkas', unite: 'le verre' }),
      p('spiritueux', 'Vodka Absolut', 80, { sous: 'Vodkas', unite: 'la bouteille' }),
      p('spiritueux', 'Vodka Ciroc', 120, { sous: 'Vodkas', unite: 'la bouteille' }),
      p('spiritueux', 'Rhum blanc', 7, { sous: 'Rhums', unite: 'le verre' }),
      p('spiritueux', 'Rhum ambré', 7, { sous: 'Rhums', unite: 'le verre' }),
      p('spiritueux', 'Diplomático', 12, { sous: 'Rhums', unite: 'le verre' }),
      p('vins', 'Blancs', 4.5),
      p('vins', 'Riesling exotique', 4.5, { unite: 'le verre' }),
      p('vins', 'Mâcon Villages', 5.5, { unite: 'le verre' })
    ],
    cocktails: [
      c('iles', 'Ara Bleu', 'Mojito', 'Rhum cubain, citron vert, cassonade, eau gazeuse', 9),
      c('iles', 'Perroquet des Caraïbes', 'Daiquiri', 'Rhum cubain, citron vert, sucre de canne', 9),
      c('iles', 'Ara Macao', "Ti' Punch", 'Rhum agricole, sucre de canne, citron vert', 9),
      c('iles', 'Perroquet Libre', 'Cuba Libre', 'Rhum cubain, cola, citron vert, sucre de canne', 9),
      c('tropicaux', 'Cacajoe Royale', 'Piña Colada', "Rhum blanc, rhum ambré, crème de coco, jus d'ananas", 9),
      c('tropicaux', 'Perroquet Soleil', 'Mai Tai', 'Rhum cubain, rhum ambré, Cointreau, citron vert, sucre, orgeat', 9),
      c('tropicaux', 'Perroquet Doré', 'Mango Mule', 'Vodka, mangue, jus de citron, miel, Schweppes Tonic', 9),
      c('sud', 'Perroquet Vert', 'Caipirinha', 'Cachaça, citron vert, cassonade', 9),
      c('signatures', 'Perroquet Long', 'Long Island', 'Gin, rhum, vodka, tequila, citron', 12),
      c('signatures', 'Le Perroquet Illusion', 'Illusion', "Vodka, Malibu, Midori, Blue Curaçao, jus de citron, jus d'ananas", null),
      c('signatures', 'Perroquet Fumant des Highlands', '', 'Smoked Highland Honey', null),
      c('sans-alcool', 'Perruche Catherine', 'Mojito', 'Menthe, citron vert, cassonade, eau gazeuse', 6),
      c('sans-alcool', 'Perruche Ondulée', 'Piña Colada', "Jus d'ananas, crème de coco, cassonade", 6),
      c('sans-alcool', 'Perruche Dorée', 'Mango Mule', 'Mangue, jus de citron, miel, Schweppes Tonic', 6),
      c('sans-alcool', 'Perruche Splendide', 'Apple Rose', 'Jus de framboise, jus de pomme, Schweppes Lemon', 6)
    ],
    reglages: { wifi_ssid: '', wifi_pwd: '', wifi_sec: 'WPA' },
    infos: {},
    evenements: [],
    reservations: []
  };
})();
