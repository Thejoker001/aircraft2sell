-- ═══════════════════════════════════════════════════════════════
-- Aircraft2Sell — Rédaction des messages : distinguer banni / supprimé
--
-- OBJECTIF : étendre redact_banned_user_messages (27/11/26) pour couvrir
-- aussi la SUPPRESSION d'un membre par l'admin (delUser/delUserM), pas
-- seulement le bannissement. Dans les deux cas, l'interlocuteur qui a reçu
-- des messages de ce membre doit voir une explication claire plutôt que le
-- message d'origine qui reste sans réponse silencieusement.
--
-- Le paramètre p_reason ('banned' par défaut, ou 'deleted') choisit le
-- texte de remplacement. Signature identique en 1 argument pour tous les
-- appels existants (ban) — ils gardent le comportement actuel sans
-- modification côté admin-a2s00760.html.
--
-- APPLICATION : scripts/appliquer-redact-reason.py, 22/12/26.
-- ═══════════════════════════════════════════════════════════════

-- Piège découvert le 22/12/26 : ces colonnes n'avaient en réalité jamais été
-- créées en base (la migration du 27/11 n'a jamais réellement abouti, échec
-- resté invisible car masqué par le try/catch côté admin) — à (re)créer ici.
alter table public.messages add column if not exists original_content text;
alter table public.messages add column if not exists redacted_at timestamptz;

drop function if exists public.redact_banned_user_messages(text);

create or replace function public.redact_banned_user_messages(p_email text, p_reason text default 'banned')
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_text text;
begin
  v_text := case
    when p_reason = 'deleted' then
      'Ce message a été supprimé : son expéditeur a supprimé son compte Aircraft2Sell.'
    else
      'Ce message a été supprimé : son expéditeur a été banni d''Aircraft2Sell pour non-respect des règles d''utilisation de la plate-forme.'
  end;
  update public.messages
  set original_content = content,
      content = v_text,
      redacted_at = now()
  where lower(sender_email) = lower(trim(p_email))
    and redacted_at is null;
end;
$function$;

-- Fonction symétrique pour un débannissement explicite par l'admin : restaure
-- le contenu d'origine (appelée juste après unban_identity). N'existait pas
-- non plus en base avant le 22/12/26 (même piège que ci-dessus).
create or replace function public.unredact_banned_user_messages(p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  update public.messages
  set content = coalesce(original_content, content),
      original_content = null,
      redacted_at = null
  where lower(sender_email) = lower(trim(p_email))
    and redacted_at is not null;
end;
$function$;

-- Vérification (à exécuter séparément) :
-- select sender_email, content, redacted_at from public.messages where redacted_at is not null order by redacted_at desc limit 5;
