#!/bin/sh
# Construction pour Cloudflare Pages : seuls les fichiers publics vont dans « public ».
# Les dossiers de travail (supabase, maquettes) ne sont jamais mis en ligne.
set -e
rm -rf public
mkdir -p public
cp -r *.html robots.txt sitemap.xml sw.js manifest.webmanifest _headers css js img public/
