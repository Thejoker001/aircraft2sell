/**
 * api/notify.js — Notifications email unifiées (fusion des 3 fonctions
 * notify-message / notify-new-listing / notify-listing-moderated pour
 * rester sous la limite Hobby de 12 fonctions serverless par déploiement).
 *
 *   POST /api/notify?type=message      → message reçu (formulaire annonce / messagerie)
 *   POST /api/notify?type=new-listing  → annonce déposée, à modérer (admin)
 *   POST /api/notify?type=moderated    → annonce approuvée / rejetée (vendeur)
 *                                         + traduction description_en (voir moderated())
 *   POST /api/notify?type=weekly-pick  → annonce choisie "annonce de la semaine" (vendeur)
 *                                         appelé depuis admin-a2s00760.html (toggleWeeklyPick)
 *                                         et depuis le cron api/cron-jobs.js?job=weekly-pick
 *   POST /api/notify?type=register-guard → garde-fou bannissement (17/11, fusionné ici
 *                                         pour la même raison : limite Hobby), appelé par
 *                                         handleRegister() AVANT /auth/v1/signup. Bloque si
 *                                         l'email/IP est dans banned_emails/banned_ips, et
 *                                         journalise l'IP (signup_ips) sinon. Voir
 *                                         supabase/ban-permanent-email-ip.sql.
 *   GET  /api/notify?type=stats        → compteur public "aéronefs vendus"
 *                                         (aucune donnée personnelle, agrégat
 *                                         only — status=sold est invisible à
 *                                         la clé anon, cf. RLS listings)
 *
 * Les corps acceptés sont identiques à ceux des anciennes fonctions.
 */
import { preambule, sb, sbEcrire, sbPatch, traduireEnAnglais, envoyer, envoyerPush, gabarit, esc, prix, titreAeronef, ADMIN_EMAIL, SITE, ipClient, debitAutorise } from './_lib.js';

export default async function handler(req, res) {
  const type = (req.query && req.query.type) || '';

  if (req.method === 'GET' && type === 'stats') return stats(req, res);

  if (preambule(req, res)) return;

  if (type === 'new-listing') return newListing(req, res);
  if (type === 'moderated') return moderated(req, res);
  if (type === 'weekly-pick') return weeklyPick(req, res);
  if (type === 'register-guard') return registerGuard(req, res);
  return message(req, res); /* défaut : message (compatibilité /api/notify sans type) */
}

/* ── TYPE register-guard : garde-fou bannissement (email + IP) ──
   Appelé AVANT la création du compte. Bloque si l'email ou l'IP figure
   dans la liste noire permanente (persiste même après suppression du
   compte banni) ; journalise l'IP de l'inscription sinon, pour que
   l'admin puisse plus tard bannir les IP connues d'un membre.
   FAIL-OPEN : toute erreur Supabase renvoie ok:true (ne jamais bloquer
   une inscription légitime pour un souci d'infra côté garde-fou). */
async function registerGuard(req, res) {
  try {
    const email = (req.body && req.body.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Email invalide' });
    }
    const ip = ipClient(req);

    const autorise = await debitAutorise(`register-guard:${ip}`, 8, 600);
    if (!autorise) {
      return res.status(429).json({ ok: false, error: 'Trop de tentatives, réessayez plus tard.' });
    }

    const url = process.env.SUPABASE_URL;
    const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !cle) return res.status(200).json({ ok: true });

    const rpc = await fetch(`${url}/rest/v1/rpc/is_signup_blocked`, {
      method: 'POST',
      headers: { apikey: cle, Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_email: email, p_ip: ip }),
    });
    if (rpc.ok) {
      const blocked = await rpc.json();
      if (blocked === true) {
        return res.status(403).json({
          ok: false,
          blocked: true,
          error: "Ce compte a été définitivement banni et ne peut pas être recréé. Contactez contact@aircraft2sell.eu si vous pensez qu'il s'agit d'une erreur.",
        });
      }
    }

    // Journalisation AWAIT (pas fire-and-forget) : Vercel tue les promesses
    // en suspens dès que la réponse est envoyée, un fetch non attendu ici
    // ne s'exécuterait jamais (constaté en test prod le 17/11). Best-effort
    // quand même : un échec de journalisation ne doit jamais bloquer
    // l'inscription elle-même.
    try {
      await fetch(`${url}/rest/v1/rpc/log_signup_ip`, {
        method: 'POST',
        headers: { apikey: cle, Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_email: email, p_ip: ip }),
      });
    } catch {}

    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(200).json({ ok: true });
  }
}


/* ── TYPE stats : compteur public, sans donnée personnelle ──
   La table listings n'expose que status='live' à l'anonyme (RLS) : le
   nombre d'annonces vendues n'est donc pas calculable côté navigateur.
   Cette route lit avec la clé de service et renvoie UNIQUEMENT un total,
   jamais les lignes elles-mêmes. Cache navigateur/CDN 10 min : ce chiffre
   n'a pas besoin d'être temps réel. */
async function stats(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
  /* Mise à jour 2026-10-18 : décalage ajusté à 4 sur demande explicite
     (plutôt que les 17 suppressions admin historiques réellement tracées
     dans admin_logs — action IN listing.delete, bulk.delete, target_type=
     listing). Le panneau admin fait désormais un soft-delete (status='sold')
     pour toute nouvelle suppression : ce chiffre n'a donc plus besoin d'être
     ajusté à l'avenir, `sold` réel grossira naturellement par-dessus. */
  const DECALAGE_AFFICHAGE_SOLD = 4;
  try {
    const rows = await sb('listings?select=id&status=eq.sold');
    const sold = (Array.isArray(rows) ? rows.length : 0) + DECALAGE_AFFICHAGE_SOLD;
    return res.status(200).json({ ok: true, sold });
  } catch (e) {
    /* Échec silencieux côté front : mieux vaut ne rien afficher qu'une
       erreur visible pour un simple compteur décoratif. */
    return res.status(200).json({ ok: false, sold: 0 });
  }
}

/* ── TYPE message : destinataire notifié d'un message reçu ── */
async function message(req, res) {
  /* Anti-spam (audit du 22/10) : endpoint public, pas d'authentification
     requise pour contacter un vendeur (par design, voir listing.html). 10
     messages max / 10 min / IP — plus permissif que contact-form car un
     visiteur légitime peut contacter plusieurs vendeurs dans une session.
     Fail-open si la table n'existe pas encore ou si Supabase est
     indisponible. */
  const ip = ipClient(req);
  if (!(await debitAutorise(`notify-message:${ip}`, 10, 600))) {
    return res.status(429).json({ error: 'Trop de messages envoyés. Réessayez dans quelques minutes.' });
  }
  try {
    const c = req.body || {};

    const expediteurEmail = c.buyerEmail || c.senderEmail || c.sender_email;
    const expediteurNom   = c.buyerName || c.senderName || c.sender_name || expediteurEmail;
    const telephone       = c.buyerPhone || c.phone || '';
    const contenu         = c.message || c.content || '';
    const listingId       = c.listingId || c.listing_id || null;
    const sellerPseudo    = c.sellerPseudo || c.seller_pseudo || null;
    let   destinataire    = c.receiverEmail || c.receiver_email || null;
    let   destinataireNom = null;

    if (!contenu.trim()) return res.status(400).json({ error: 'Message vide' });
    if (!expediteurEmail) return res.status(400).json({ error: 'Expéditeur manquant' });

    /* Suspension automatique (demande du 22/12) : un membre inscrit (compte
       trouvé dans public.users) qui envoie plus de 5 messages en moins de
       10 minutes est suspendu — l'interlocuteur ne reçoit alors plus aucun
       de ses messages tant que l'admin ne le repasse pas en 'active'.
       Réutilise check_rate_limit (même mécanisme atomique que le throttle
       IP ci-dessus, clé distincte par email) : la 6e requête dans la
       fenêtre de 10 min renvoie `false`. Un expéditeur sans compte connu
       (simple visiteur contactant un vendeur) n'a pas de compte à suspendre
       et reste couvert par le seul throttle IP déjà en place. */
    let remetteur = null;
    try {
      const lignes = await sb(`users?email=eq.${encodeURIComponent(expediteurEmail)}&select=id,status&limit=1`);
      remetteur = lignes && lignes[0];
    } catch { /* fail-open : compte inconnu, pas de blocage possible ici */ }

    if (remetteur && (remetteur.status === 'banned' || remetteur.status === 'suspended')) {
      return res.status(403).json({ error: 'Ce compte ne peut plus envoyer de messages.' });
    }

    if (remetteur) {
      const cleDebit = `notify-message-user:${String(expediteurEmail).toLowerCase()}`;
      if (!(await debitAutorise(cleDebit, 5, 600))) {
        await suspendrePourSpam(remetteur, expediteurEmail);
        return res.status(403).json({ error: 'Compte suspendu automatiquement : plus de 5 messages envoyés en moins de 10 minutes. Contactez le support si besoin.' });
      }
    }

    let l = null;
    if (listingId) {
      const rows = await sb(`listings?id=eq.${encodeURIComponent(listingId)}&select=*&limit=1`);
      l = rows && rows[0];
      if (!destinataire && l) destinataire = l.seller_email;
    }
    /* Fiche vendeur (seller.html) : ni annonce ni email connus côté navigateur
       (RGPD — get_seller_public() ne renvoie jamais l'email), uniquement le
       pseudo public. On résout l'email nous-mêmes côté serveur. */
    if (!destinataire && sellerPseudo) {
      const rows = await sb(`users?pseudo=eq.${encodeURIComponent(sellerPseudo)}&select=email,name&limit=1`);
      const u = rows && rows[0];
      if (u) { destinataire = u.email; destinataireNom = u.name; }
    }
    if (!destinataire) return res.status(400).json({ error: 'Destinataire introuvable' });

    if (destinataire.toLowerCase() === String(expediteurEmail).toLowerCase()) {
      return res.status(200).json({ ok: true, ignore: 'expéditeur = destinataire' });
    }

    /* Enregistrement dans la table messages, côté serveur (clé service_role).
       Avant : listing.html écrivait directement dans messages depuis le
       navigateur, ce qui exigeait que LISTING.seller_email soit connu
       côté client — donc lisible par n'importe qui via l'API publique
       (cf. audit RGPD, étapes 1 et 2). Le navigateur n'a plus besoin de
       connaître l'email du vendeur : il envoie listingId, le serveur
       résout le destinataire lui-même et fait l'écriture. */
    const threadId = String(listingId || '') + '-' + [expediteurEmail, destinataire].sort().join('-');
    const prefixe = c.prefixContent || '';
    try {
      await sbEcrire('messages', {
        thread_id: threadId,
        listing_id: listingId ? parseInt(listingId, 10) : null,
        sender_email: expediteurEmail,
        receiver_email: destinataire,
        content: prefixe ? `${prefixe}${contenu}` : contenu,
        read: false,
        sender_ip: ip,
      });
    } catch (e) {
      /* On ne bloque pas l'email transactionnel si l'écriture échoue */
    }

    const titre = l ? titreAeronef(l) : null;
    const lien = l ? `${SITE}/listing.html?id=${encodeURIComponent(l.id)}` : `${SITE}/messages.html`;
    const corpsMessage = esc(contenu).replace(/\n/g, '<br>');

    const html = gabarit({
      titre: titre ? 'Nouveau message sur votre annonce' : 'Nouveau message',
      intro: titre
        ? `<strong>${esc(expediteurNom)}</strong> vous a écrit au sujet de votre annonce <strong>${esc(titre)}</strong>.`
        : `<strong>${esc(expediteurNom)}</strong> vous a envoyé un message.`,
      blocs: [
        ...(titre ? [['Aéronef', esc(titre)]] : []),
        ...(l ? [['Prix affiché', esc(prix(l.price, l.currency))]] : []),
        ['De', esc(expediteurNom)],
        ['Email', `<a href="mailto:${esc(expediteurEmail)}" style="color:#1E5FCC;text-decoration:none">${esc(expediteurEmail)}</a>`],
        ...(telephone ? [['Téléphone', esc(telephone)]] : []),
      ],
      cta: `${SITE}/messages.html`,
      ctaLabel: 'Répondre dans ma messagerie',
      pied: `<span style="display:block;background:#F4F7FB;border-left:3px solid #EA6A16;padding:12px 14px;margin:0 0 16px;color:#3D4F63;font-size:14px;line-height:1.6">${corpsMessage}</span>
             Vous pouvez aussi répondre directement à cet email : votre réponse parviendra à ${esc(expediteurNom)}.
             ${l ? `<br><br><a href="${lien}" style="color:#1E5FCC;text-decoration:none">Voir l'annonce concernée</a>` : ''}`,
    });

    const r = await envoyer({
      to: destinataire,
      toName: l?.seller_name || destinataireNom || destinataire,
      sujet: titre ? `Message reçu — ${titre}` : 'Nouveau message sur Aircraft2Sell',
      html,
      replyTo: { email: expediteurEmail, name: expediteurNom },
    });

    if (!r.ok) return res.status(502).json({ error: r.erreur });

    /* Push (best-effort, n'affecte jamais la réponse email ci-dessus) */
    envoyerPush(destinataire, {
      title: titre ? `Nouveau message — ${titre}` : 'Nouveau message',
      body: `${expediteurNom} : ${contenu}`.slice(0, 150),
      data: { type: 'message', threadId, listingId },
    }).catch(() => {});

    return res.status(200).json({ ok: true, messageId: r.id, threadId, sellerEmail: destinataire });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

/* Suspend le compte (status='suspended'), journalise dans admin_logs et
   alerte l'admin par email — appelée uniquement quand le rate-limit
   notify-message-user a été dépassé (>5 messages/10 min, voir message()
   ci-dessus). Chaque étape isolée : un échec de log ou d'email ne doit
   jamais empêcher la suspension elle-même d'avoir déjà eu lieu. */
async function suspendrePourSpam(remetteur, email) {
  try {
    await sbPatch(`users?id=eq.${remetteur.id}`, { status: 'suspended' });
  } catch (e) {
    console.error('suspendrePourSpam (PATCH users):', e.message);
    return;
  }
  try {
    await sbEcrire('admin_logs', {
      admin_email: 'system',
      action: 'user.auto_suspend',
      target_type: 'user',
      target_id: String(remetteur.id),
      details: { reason: 'rate_limit_messages', limite: 5, fenetre_secondes: 600 },
    });
  } catch (e) {
    console.error('suspendrePourSpam (admin_logs):', e.message);
  }
  try {
    const html = gabarit({
      titre: 'Compte suspendu automatiquement (spam messagerie)',
      intro: `Le compte <strong>${esc(email)}</strong> a été suspendu automatiquement après l'envoi de plus de 5 messages en moins de 10 minutes.`,
      blocs: [['Email', esc(email)]],
      cta: `${SITE}/admin-a2s00760.html`,
      ctaLabel: 'Ouvrir le panneau admin',
    });
    await envoyer({
      to: ADMIN_EMAIL,
      toName: 'Administration Aircraft2Sell',
      sujet: `Compte suspendu automatiquement — ${email}`,
      html,
    });
  } catch (e) {
    console.error('suspendrePourSpam (email admin):', e.message);
  }
}

/* ── TYPE new-listing : alerte admin pour modération ── */
async function newListing(req, res) {
  try {
    const corps = req.body || {};
    const id = corps.listingId || corps.listing_id || corps.id;

    let l = null;
    if (id) {
      const rows = await sb(`listings?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
      l = rows && rows[0];
    }
    if (!l) l = corps;
    if (!l || (!l.make && !l.model)) {
      return res.status(400).json({ error: 'Annonce introuvable' });
    }

    const titre = titreAeronef(l);
    const CAT = {
      light: 'Avion léger', jet: "Jet d'affaires", turbo: 'Turbopropulseur',
      heli: 'Hélicoptère', ulm: 'ULM', planeur: 'Planeur', voltige: 'Voltige', experimental: 'Expérimental', warbird: 'Avion militaire',
    };

    const html = gabarit({
      titre: 'Nouvelle annonce à modérer',
      intro: `Une annonce vient d'être déposée et attend votre validation.`,
      blocs: [
        ['Aéronef', esc(titre)],
        ['Catégorie', esc(CAT[l.category] || l.category || '—')],
        ['Prix', esc(prix(l.price, l.currency))],
        ['Localisation', esc(l.airport || l.country || '—')],
        ['Heures', l.hours ? esc(Number(l.hours).toLocaleString('fr-FR')) + ' h' : '—'],
        ['Vendeur', esc(l.seller_name || '—')],
        ['Email', `<a href="mailto:${esc(l.seller_email)}" style="color:#1E5FCC;text-decoration:none">${esc(l.seller_email || '—')}</a>`],
        ['Statut', esc(l.status || 'pending')],
      ],
      cta: `${SITE}/admin-a2s00760.html`,
      ctaLabel: 'Ouvrir la modération',
      pied: `Référence interne : ${esc(String(l.id ?? '—'))}`,
    });

    const r = await envoyer({
      to: ADMIN_EMAIL,
      toName: 'Administration Aircraft2Sell',
      sujet: `Nouvelle annonce à modérer — ${titre}`,
      html,
      replyTo: l.seller_email ? { email: l.seller_email, name: l.seller_name || l.seller_email } : undefined,
    });

    if (!r.ok) return res.status(502).json({ error: r.erreur });
    return res.status(200).json({ ok: true, messageId: r.id });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

/* ── TYPE moderated : vendeur prévenu (approuvée / rejetée) ── */
async function moderated(req, res) {
  try {
    const corps = req.body || {};
    const id = corps.listing_id || corps.listingId || corps.id;
    if (!id) return res.status(400).json({ error: 'listing_id manquant' });

    const rows = await sb(`listings?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
    const l = rows && rows[0];
    if (!l) return res.status(404).json({ error: 'Annonce introuvable' });
    if (!l.seller_email) return res.status(400).json({ error: 'Vendeur sans email' });

    const decision = corps.decision || (l.status === 'live' ? 'approved'
                    : l.status === 'rejected' ? 'rejected' : null);
    if (!decision) {
      return res.status(400).json({ error: `Statut non concluant : ${l.status}` });
    }

    /* Traduction anglaise de la description (une fois par annonce approuvée) :
       déclenchée ici plutôt qu'à la soumission pour ne traduire que les
       annonces qui passent effectivement la modération, et ne jamais
       bloquer ce flux d'email si Groq est indisponible (échec silencieux,
       cf. traduireEnAnglais qui ne lève jamais). On ne retraduit pas une
       annonce déjà pourvue de description_en (évite un appel Groq inutile
       si la même annonce est réapprouvée après une modification mineure
       qui n'a pas changé la description). */
    if (decision === 'approved' && l.description && !l.description_en) {
      try {
        const traduit = await traduireEnAnglais(l.description);
        if (traduit) {
          await sbPatch(`listings?id=eq.${encodeURIComponent(l.id)}`, { description_en: traduit });
        }
      } catch (e) {
        console.error(`Traduction description ${l.id} : ${e.message}`);
      }
    }

    const titre = titreAeronef(l);
    const lien = `${SITE}/listing.html?id=${encodeURIComponent(l.id)}`;
    let html, sujet;

    if (decision === 'approved') {
      sujet = `Votre annonce est en ligne — ${titre}`;
      html = gabarit({
        titre: 'Votre annonce est publiée',
        intro: `Bonjour${l.seller_name ? ' ' + esc(l.seller_name) : ''}, votre annonce a été validée par notre équipe. Elle est désormais visible par tous les acheteurs.`,
        blocs: [
          ['Aéronef', esc(titre)],
          ['Prix affiché', esc(prix(l.price, l.currency))],
          ['Localisation', esc(l.airport || l.country || '—')],
        ],
        cta: lien,
        ctaLabel: 'Voir mon annonce',
        pied: `Les acheteurs intéressés vous écriront via le formulaire de l'annonce : vous recevrez leurs messages par email et dans votre <a href="${SITE}/messages.html" style="color:#1E5FCC;text-decoration:none">messagerie</a>.<br><br>Pour modifier ou retirer votre annonce, rendez-vous sur votre <a href="${SITE}/dashboard.html" style="color:#1E5FCC;text-decoration:none">tableau de bord</a>.`,
      });
    } else {
      const motif = corps.reason || l.rejection_reason || '';
      sujet = `Votre annonce n'a pas été validée — ${titre}`;
      html = gabarit({
        titre: "Votre annonce n'a pas été validée",
        intro: `Bonjour${l.seller_name ? ' ' + esc(l.seller_name) : ''}, votre annonce n'a pas pu être publiée en l'état.`,
        blocs: [
          ['Aéronef', esc(titre)],
          ...(motif ? [['Motif', esc(motif)]] : []),
        ],
        cta: `${SITE}/dashboard.html`,
        ctaLabel: 'Corriger mon annonce',
        pied: `Les motifs les plus fréquents sont des informations incomplètes, des photos insuffisantes ou un prix incohérent avec la catégorie. Vous pouvez corriger et soumettre à nouveau depuis votre tableau de bord.<br><br>Une question ? Écrivez-nous à <a href="mailto:contact@aircraft2sell.eu" style="color:#1E5FCC;text-decoration:none">contact@aircraft2sell.eu</a>.`,
      });
    }

    const r = await envoyer({
      to: l.seller_email,
      toName: l.seller_name || l.seller_email,
      sujet,
      html,
    });

    if (!r.ok) return res.status(502).json({ error: r.erreur });

    envoyerPush(l.seller_email, {
      title: decision === 'approved' ? 'Votre annonce est en ligne' : "Votre annonce n'a pas été validée",
      body: titre,
      data: { type: 'moderated', listingId: l.id, decision },
    }).catch(() => {});

    return res.status(200).json({ ok: true, decision, messageId: r.id });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

/* ── TYPE weekly-pick : vendeur prévenu que son annonce est "annonce de la
   semaine" ── Déclenché par admin-a2s00760.html (toggleWeeklyPick, choix
   manuel) et par api/cron-jobs.js (jobWeeklyPick, tirage auto du lundi).
   Corps attendu : { listing_id }. */
async function weeklyPick(req, res) {
  try {
    const corps = req.body || {};
    const id = corps.listing_id || corps.listingId || corps.id;
    if (!id) return res.status(400).json({ error: 'listing_id manquant' });

    const rows = await sb(`listings?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
    const l = rows && rows[0];
    if (!l) return res.status(404).json({ error: 'Annonce introuvable' });
    if (!l.seller_email) return res.status(400).json({ error: 'Vendeur sans email' });

    const titre = titreAeronef(l);
    const lien = `${SITE}/listing.html?id=${encodeURIComponent(l.id)}`;
    const sujet = `Votre annonce est l'annonce de la semaine — ${titre}`;
    const html = gabarit({
      titre: 'Votre annonce est mise en avant cette semaine !',
      intro: `Bonjour${l.seller_name ? ' ' + esc(l.seller_name) : ''}, excellente nouvelle : votre annonce a été sélectionnée comme <strong>« annonce de la semaine »</strong> sur Aircraft2Sell. Elle est désormais affichée en vedette sur notre page d'accueil, vue par tous les visiteurs du site.`,
      blocs: [
        ['Aéronef', esc(titre)],
        ['Prix affiché', esc(prix(l.price, l.currency))],
        ['Localisation', esc(l.airport || l.country || '—')],
      ],
      cta: lien,
      ctaLabel: 'Voir mon annonce',
      pied: `Cette mise en avant augmente significativement la visibilité de votre annonce pendant une semaine. Aucune action n'est requise de votre part.<br><br>Une question ? Écrivez-nous à <a href="mailto:contact@aircraft2sell.eu" style="color:#1E5FCC;text-decoration:none">contact@aircraft2sell.eu</a>.`,
    });

    const r = await envoyer({
      to: l.seller_email,
      toName: l.seller_name || l.seller_email,
      sujet,
      html,
    });

    if (!r.ok) return res.status(502).json({ error: r.erreur });
    return res.status(200).json({ ok: true, messageId: r.id });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

