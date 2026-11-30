// Configuration du site Le Perroquet.
// Tant que supabaseUrl est vide, le site tourne en « mode démo » :
// les données viennent de js/demo-data.js et les modifications du gérant
// restent dans ce navigateur uniquement.
window.PERROQUET_CONFIG = {
  supabaseUrl: 'https://ypmdfyuqafjjtzobfvgo.supabase.co',
  supabaseAnonKey: 'sb_publishable_7cSlDxZ7Rw9gLoXt_ppgMw_xM8sw6bG',  // clé publique (publishable)
  siteUrl: 'https://leperroquet-macon.fr/',  // adresse publique du site pour le QR code
  googlePlaceId: 'ChIJ5faS1_xv80cRRebOCJ18khQ'  // fiche Google « Le perroquet macon » (liens et QR code d'avis)
};
