-- Ajout ville + pays sur le profil membre (public.users)
-- À coller dans l'éditeur SQL Supabase (dashboard > SQL Editor) et exécuter.
-- Aucun risque sur les données existantes : colonnes nullable, pas de défaut requis.

alter table public.users
  add column if not exists city text,
  add column if not exists country text;

comment on column public.users.city is 'Ville du membre (profil), éditable par l''admin';
comment on column public.users.country is 'Pays du membre (profil), éditable par l''admin';

-- Pas de nouveau GRANT nécessaire : une colonne ajoutée à une table existante
-- hérite des grants déjà en place (anon/authenticated SELECT, admin via RLS).
-- Vérification rapide après exécution :
--   select column_name from information_schema.columns
--   where table_schema='public' and table_name='users' and column_name in ('city','country');
