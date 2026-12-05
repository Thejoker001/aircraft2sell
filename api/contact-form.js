/**
 * api/contact-form.js
 * Traite le formulaire de contact public (contact.html). Remplace l'appel
 * direct à l'API Brevo depuis le navigateur, qui exposait une clé API en
 * clair dans le HTML de la page (trouvée désactivée côté Brevo, mais le
 * code restait dangereux si une clé valide y était remise).
 *
 * Corps accepté : { first, last, email, subject, message }
 */
import { preambule, envoyer, gabarit, esc, ADMIN_EMAIL, ipClient, countryClient, debitAutorise, entreeSuspecte } from './_lib.js';

const SUJETS = {
  support: 'Support / Problème technique',
  listing: 'Question sur une annonce',
  billing: 'Facturation / Abonnement',
  partnership: 'Partenariat',
  press: 'Presse / Médias',
  other: 'Autre',
};

const BREVO_NEWSLETTER_LIST_ID = 6; // liste historique "Newsletter site" (conservée, ne plus utiliser pour l'envoi)
const BREVO_NEWSLETTER_LIST_FR = 9; // Newsletter mensuelle FR
const BREVO_NEWSLETTER_LIST_EN = 10; // Newsletter mensuelle EN

function estEmailValide(e) {
  return typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

/** Inscription newsletter — crée/actualise le contact Brevo avec opt-in, l'ajoute à la liste.
 *  Liste FR/EN choisie par PAYS réel du visiteur (header Cloudflare cf-ipcountry),
 *  pas par la langue de la page où se trouvait le formulaire : France et Belgique
 *  (toutes communautés linguistiques) reçoivent la newsletter FR, le reste EN —
 *  demande explicite du 05/12/26. Si le pays est indéterminé (hors Cloudflare,
 *  ou IP non résolue), on retombe sur la langue de page comme avant (best-effort). */
async function inscrireNewsletter(req, res) {
  const corps = req.body || {};
  const email = String(corps.email || '').trim().toLowerCase();
  const lang = String(corps.lang || 'fr').trim().slice(0, 2);
  const pays = countryClient(req);
  const paysFrancophones = new Set(['FR', 'BE']);

  if (!estEmailValide(email)) {
    return res.status(400).json({ error: 'Email invalide' });
  }

  const cle = process.env.BREVO_API_KEY;
  if (!cle) return res.status(500).json({ error: 'Configuration email absente' });

  const listeNewsletter = pays
    ? (paysFrancophones.has(pays) ? BREVO_NEWSLETTER_LIST_FR : BREVO_NEWSLETTER_LIST_EN)
    : (lang === 'en' ? BREVO_NEWSLETTER_LIST_EN : BREVO_NEWSLETTER_LIST_FR);

  try {
    const r = await fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: { 'api-key': cle, 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        email,
        attributes: { OPT_IN: true, _DETECTED_LANGUAGE: lang.toUpperCase(), COUNTRY: pays || '' },
        listIds: [BREVO_NEWSLETTER_LIST_ID, listeNewsletter],
        updateEnabled: true,
      }),
    });
    // Brevo renvoie 204 (déjà existant, mis à jour) ou 201 (créé) — les deux sont un succès.
    if (!r.ok && r.status !== 400) {
      const txt = await r.text();
      return res.status(502).json({ error: `Brevo ${r.status} : ${txt.slice(0, 200)}` });
    }
    // 400 "Contact already exist" : on force quand même l'ajout aux listes.
    if (r.status === 400) {
      const r2 = await fetch('https://api.brevo.com/v3/contacts/lists/' + BREVO_NEWSLETTER_LIST_ID + '/contacts/add', {
        method: 'POST',
        headers: { 'api-key': cle, 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ emails: [email] }),
      });
      if (!r2.ok) {
        const txt2 = await r2.text();
        return res.status(502).json({ error: `Brevo ${r2.status} : ${txt2.slice(0, 200)}` });
      }
      const r3 = await fetch('https://api.brevo.com/v3/contacts/lists/' + listeNewsletter + '/contacts/add', {
        method: 'POST',
        headers: { 'api-key': cle, 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ emails: [email] }),
      });
      if (!r3.ok) {
        const txt3 = await r3.text();
        return res.status(502).json({ error: `Brevo ${r3.status} : ${txt3.slice(0, 200)}` });
      }
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

export default async function handler(req, res) {
  if (preambule(req, res)) return;

  const corps = req.body || {};
  if (corps.action === 'newsletter') {
    return inscrireNewsletter(req, res);
  }

  /* Anti-spam (audit du 22/10) : 5 messages de contact max / 10 min / IP.
     Généreux pour un vrai visiteur (un formulaire par page, rarement plus
     d'une fois), bloquant pour une rafale automatisée. Fail-open si la
     table n'existe pas encore ou si Supabase est indisponible. */
  const ip = ipClient(req);
  if (!(await debitAutorise(`contact-form:${ip}`, 5, 600))) {
    return res.status(429).json({ error: 'Trop de messages envoyés. Réessayez dans quelques minutes.' });
  }

  try {
    const corps = req.body || {};
    const first = String(corps.first || '').trim();
    const last = String(corps.last || '').trim();
    const email = String(corps.email || '').trim().toLowerCase();
    const subject = String(corps.subject || '').trim();
    const message = String(corps.message || '').trim();

    if (!first || !estEmailValide(email) || !message) {
      return res.status(400).json({ error: 'Champs requis manquants ou email invalide' });
    }
    if (message.length > 5000) {
      return res.status(400).json({ error: 'Message trop long' });
    }
    /* Sonde d'intrusion (audit 16/11) : rejet silencieux, aucun email envoyé. */
    if (entreeSuspecte(first, last, subject, message)) {
      return res.status(400).json({ error: 'Message invalide' });
    }

    const sujetLabel = SUJETS[subject] || subject || 'Contact';
    const nomComplet = [first, last].filter(Boolean).join(' ');

    const htmlAdmin = gabarit({
      titre: 'Nouveau message de contact',
      intro: `Un visiteur a envoyé un message via le formulaire de contact.`,
      blocs: [
        ['De', esc(nomComplet)],
        ['Email', `<a href="mailto:${esc(email)}" style="color:#1E5FCC;text-decoration:none">${esc(email)}</a>`],
        ['Objet', esc(sujetLabel)],
      ],
      pied: `Message :<br>${esc(message).replace(/\n/g, '<br>')}`,
    });

    const rAdmin = await envoyer({
      to: ADMIN_EMAIL,
      toName: 'Administration Aircraft2Sell',
      sujet: `[Contact A2S] ${sujetLabel} — ${nomComplet}`,
      html: htmlAdmin,
      replyTo: { email, name: nomComplet || email },
    });
    if (!rAdmin.ok) return res.status(502).json({ error: rAdmin.erreur });

    // Confirmation au visiteur — best-effort, ne bloque jamais la réponse.
    const htmlVisiteur = gabarit({
      titre: 'Nous avons bien reçu votre message',
      intro: `Bonjour ${esc(first)},<br><br>Nous avons bien reçu votre message et notre équipe vous répondra sous 24 h, 7 jours sur 7.`,
    });
    envoyer({
      to: email,
      toName: first,
      sujet: 'Nous avons bien reçu votre message — Aircraft2Sell',
      html: htmlVisiteur,
    }).catch(() => {});

    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
