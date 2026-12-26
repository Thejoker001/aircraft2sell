-- ═══════════════════════════════════════════════════════════════
-- Aircraft2Sell — RPC get_listings_by_seller_email (22/12/2026)
--
-- Contexte : widget-embed.js (widget vendeur embarquable sur un site
-- externe, identifié par son propre email) faisait un fetch anon direct
-- sur `listings?seller_email=eq.<email>` — cassé le 22/12/26 quand le
-- GRANT SELECT anon sur la table `listings` a été retiré (durcissement
-- sécurité, listings_public est désormais la seule surface publique et
-- n'expose pas seller_email, donc impossible de filtrer par ce biais).
--
-- Fix : RPC SECURITY DEFINER, même pattern que get_seller_public(text)
-- (badge-fondateur.sql) — filtre sur seller_email EN INTERNE, ne retourne
-- JAMAIS cette colonne, seulement les champs déjà publics sur
-- listings_public. Limité à 10 lignes, status='live' uniquement.
-- ═══════════════════════════════════════════════════════════════

drop function if exists public.get_listings_by_seller_email(text);

create or replace function public.get_listings_by_seller_email(p_email text)
returns table(id bigint, make text, model text, year text, price text,
              currency text, category text, photos jsonb)
language sql
stable
security definer
as $$
  select l.id, l.make, l.model, l.year, l.price, l.currency, l.category, l.photos
    from public.listings l
   where lower(l.seller_email) = lower(trim(p_email))
     and l.status = 'live'
   order by l.submitted_at desc nulls last
   limit 10;
$$;

grant execute on function public.get_listings_by_seller_email(text) to anon, authenticated;

-- Vérification (à exécuter séparément) :
-- select * from get_listings_by_seller_email('email-vendeur-connu@example.com');
