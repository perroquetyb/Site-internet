// Configuration du site Le Perroquet.
// Tant que supabaseUrl est vide, le site tourne en « mode démo » :
// les données viennent de js/demo-data.js et les modifications du gérant
// restent dans ce navigateur uniquement.
window.PERROQUET_CONFIG = {
  supabaseUrl: '',      // ex. 'https://xxxx.supabase.co'
  supabaseAnonKey: '',  // clé publique « anon » (Project Settings > API)
  siteUrl: ''           // adresse publique du site pour le QR code (vide = adresse actuelle)
};
