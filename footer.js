/* ============================================================
   footer.js — Aircraft2Sell · Footer v2
   Footer universel auto-injecté (style dans styles.css §16).
   Usage : <div id="a2sFooter"></div><script src="footer.js"></script>
   Sans ancre, injecté avant le premier <script> du body.
   ============================================================ */
(function(){

  function currentLang(){
    var m = location.pathname.match(/^\/(en|et)\//);
    if(m) return m[1];
    /* Pages autonomes de/nl à la racine (ex. flugzeug-kaufen-deutschland.html,
       vliegtuig-te-koop-nederland.html) : pas de dossier dédié, la langue
       d'affichage du footer vient du lang de la page elle-même. */
    var htmlLang = (document.documentElement.lang || '').toLowerCase();
    if(htmlLang === 'de' || htmlLang === 'nl') return htmlLang;
    return 'fr';
  }
  var TRANSLATED_PAGES = ['index.html','search.html','listing.html','post-listing.html',
    'avions-legers.html','jets-affaires.html','helicopteres.html','turboprops.html','ulm.html','avions-de-ligne.html','planeurs.html','voltige.html','experimental.html','warbird.html',
    'blog.html','guide-acheteur.html','assurance-aeronef-guide.html','comment-financer-avion-leger.html',
    'copropriete-avion-guide.html','cout-entretien-avion-leger.html','delai-vente-avion.html',
    'documents-obligatoires-vente-avion.html','immatriculation-aeronef-europe.html','importer-avion-usa-europe.html',
    'inspection-pre-achat-avion.html','licence-pilote-prive-cout.html','louer-ou-acheter-avion.html',
    'pieges-achat-avion-occasion.html','turbopropulseur-ou-jet-affaires.html','vendre-avion-particulier-europe.html',
    'vendre-avion-suisse.html','vendre-avion-allemagne.html','vendre-avion-royaume-uni.html',
    'vendre-avion-canada.html','vendre-avion-etats-unis.html',
    '404.html','acheter-avion-occasion-allemagne.html','acheter-avion-occasion-espagne.html',
    'acheter-avion-occasion-italie.html','acheter-avion-occasion-royaume-uni-brexit.html',
    'acheter-avion-occasion-suisse.html','alerts.html','avions-a-vendre-allemagne.html',
    'avions-a-vendre-espagne.html','avions-a-vendre-france.html','avions-a-vendre-italie.html',
    'avions-a-vendre-royaume-uni.html','avions-a-vendre-suisse.html','cancel.html','checkout.html',
    'comparateur.html','contact.html','dashboard.html','devenir-partenaire.html','estimation.html',
    'estimer-valeur-revente-avion-occasion.html','faq.html','financement.html',
    'helicoptere-occasion-guide-achat-particulier.html','inspecteurs.html','legal.html',
    'listing-submitted.html','login.html','map.html','messages.html','onboarding.html',
    'partenaires.html','pricing.html','prix-moyen-jet-prive-2026.html','pro-dealers.html',
    'reset-password.html','seller.html','set-pseudo.html','sitemap.html','success.html',
    'tendances-marche.html','ulm-ou-avion-leger-debuter.html','vendeur.html',
    'vendre-avion-rapidement-erreurs-eviter.html','widget.html'];
  function isTranslatedPage(page){ return TRANSLATED_PAGES.indexOf(page.split(/[?#]/)[0]) > -1; }
  function href(page){ var lang = currentLang(); if(lang === 'fr' || lang === 'de' || lang === 'nl') return '/' + page; return isTranslatedPage(page) ? '/' + lang + '/' + page : '/' + page; }
  function currentPageBase(){ var m = location.pathname.match(/^\/(?:en|et)\/(.*)$/); var rel = m ? m[1] : location.pathname.replace(/^\//, ''); return rel || 'index.html'; }
  function langSwitchHref(targetLang){ var base = currentPageBase().split(/[?#]/)[0] || 'index.html'; var target = isTranslatedPage(base) ? base : 'index.html'; var suffix = (target === base) ? (location.search + location.hash) : ''; return (targetLang === 'fr' ? '/' + target : '/' + targetLang + '/' + target) + suffix; }
  function ic(name, cls){ return window.A2SIcon ? window.A2SIcon(name, cls) : ''; }

  var I18N = {
    fr: { desc:'La marketplace aéronautique européenne. Achetez et vendez un aéronef entre particuliers et professionnels, sans commission.',
      trust1:'Zéro commission sur vos ventes', trust2:'Vendeurs vérifiés manuellement', trust3:'30+ pays européens',
      newsTitle:'Nouvelles annonces par email', newsPlaceholder:'Votre email', newsBtn:'S\'inscrire', newsOk:'Inscrit ! Vérifiez votre boîte mail.', newsErr:'Email invalide ou erreur, réessayez.',
      colBuy:'Acheter', allListings:'Toutes les annonces', catLight:'Avions légers', catJet:'Jets d\'affaires', catTurbo:'Turbopropulseurs', catHeli:'Hélicoptères', catUlm:'ULM', catPlaneur:'Planeurs', catVoltige:'Voltige', catExperimental:'Expérimental', catWarbird:'Avions militaires', comparator:'Comparateur', wanted:'Je recherche',
      colSell:'Vendre', postListing:'Déposer une annonce', proDealers:'Professionnels & dealers', pricing:'Tarifs', estimate:'Estimer mon aéronef', createAlert:'Créer une alerte', dashboard:'Tableau de bord', widget:'Widget pour votre site',
      colResources:'Ressources', buyerGuide:'Guide de l\'acheteur', blog:'Blog & conseils', faq:'FAQ', inspection:'Inspection pré-achat', inspectorsDir:'Annuaire d\'inspecteurs', financing:'Financer son avion', marketTrends:'Tendances du marché',
      colCompany:'Entreprise', contact:'Contact', legal:'Mentions légales', privacy:'Confidentialité', sitemap:'Plan du site', copy:'Tous droits réservés', cgv:'CGV', cookies:'Cookies', followLinkedin:'Suivez-nous sur LinkedIn' },
    en: { desc:'The European aircraft marketplace. Buy and sell aircraft between private owners and professionals, with zero commission.',
      trust1:'Zero commission on your sales', trust2:'Manually verified sellers', trust3:'30+ European countries',
      newsTitle:'New listings by email', newsPlaceholder:'Your email', newsBtn:'Subscribe', newsOk:'Subscribed! Check your inbox.', newsErr:'Invalid email or error, try again.',
      colBuy:'Buy', allListings:'All listings', catLight:'Light aircraft', catJet:'Business jets', catTurbo:'Turboprops', catHeli:'Helicopters', catUlm:'Light sport / ULM', catPlaneur:'Gliders', catVoltige:'Aerobatics', catExperimental:'Experimental', catWarbird:'Military aircraft', comparator:'Comparator', wanted:'I\'m looking for',
      colSell:'Sell', postListing:'List your aircraft', proDealers:'Dealers & professionals', pricing:'Pricing', estimate:'Value my aircraft', createAlert:'Create an alert', dashboard:'Dashboard',
      colResources:'Resources', buyerGuide:'Buyer\'s guide', blog:'Blog & advice', faq:'FAQ', inspection:'Pre-purchase inspection', inspectorsDir:'Inspector directory', financing:'Finance your aircraft', marketTrends:'Market trends',
      colCompany:'Company', contact:'Contact', legal:'Legal notice', privacy:'Privacy', sitemap:'Sitemap', copy:'All rights reserved', cgv:'Terms', cookies:'Cookies', followLinkedin:'Follow us on LinkedIn' },
    de: { desc:'Der europäische Marktplatz für Luftfahrzeuge. Kaufen und verkaufen Sie zwischen Privatpersonen und Profis – ohne Provision.',
      trust1:'Keine Provision auf Ihre Verkäufe', trust2:'Manuell verifizierte Verkäufer', trust3:'30+ europäische Länder',
      newsTitle:'Neue Anzeigen per E-Mail', newsPlaceholder:'Ihre E-Mail', newsBtn:'Abonnieren', newsOk:'Angemeldet! Prüfen Sie Ihr Postfach.', newsErr:'Ungültige E-Mail oder Fehler.',
      colBuy:'Kaufen', allListings:'Alle Anzeigen', catLight:'Leichtflugzeuge', catJet:'Geschäftsjets', catTurbo:'Turboprops', catHeli:'Hubschrauber', catUlm:'Ultraleicht (UL)', catPlaneur:'Segelflugzeuge', catVoltige:'Kunstflug', catExperimental:'Experimental', catWarbird:'Militärflugzeuge', comparator:'Vergleich', wanted:'Ich suche',
      colSell:'Verkaufen', postListing:'Flugzeug inserieren', proDealers:'Händler & Profis', pricing:'Preise', estimate:'Flugzeug bewerten', createAlert:'Suchauftrag erstellen', dashboard:'Dashboard',
      colResources:'Ressourcen', buyerGuide:'Käuferratgeber', blog:'Blog & Tipps', faq:'FAQ', inspection:'Vorkaufinspektion', inspectorsDir:'Inspektorenverzeichnis', financing:'Flugzeug finanzieren', marketTrends:'Markttrends',
      colCompany:'Unternehmen', contact:'Kontakt', legal:'Impressum', privacy:'Datenschutz', sitemap:'Sitemap', copy:'Alle Rechte vorbehalten', cgv:'AGB', cookies:'Cookies', followLinkedin:'Folgen Sie uns auf LinkedIn' },
    it: { desc:'Il marketplace aeronautico europeo. Compra e vendi aeromobili tra privati e professionisti, senza commissioni.',
      trust1:'Zero commissioni sulle vendite', trust2:'Venditori verificati manualmente', trust3:'30+ paesi europei',
      newsTitle:'Nuovi annunci via email', newsPlaceholder:'La tua email', newsBtn:'Iscriviti', newsOk:'Iscritto! Controlla la tua casella.', newsErr:'Email non valida o errore.',
      colBuy:'Acquista', allListings:'Tutti gli annunci', catLight:'Aerei leggeri', catJet:'Jet privati', catTurbo:'Turboelica', catHeli:'Elicotteri', catUlm:'Ultraleggeri', catPlaneur:'Alianti', catVoltige:'Acrobazia', catExperimental:'Sperimentale', catWarbird:'Aerei militari', comparator:'Comparatore', wanted:'Sto cercando',
      colSell:'Vendi', postListing:'Pubblica un annuncio', proDealers:'Rivenditori & professionisti', pricing:'Prezzi', estimate:'Valuta il mio aereo', createAlert:'Crea un avviso', dashboard:'Pannello',
      colResources:'Risorse', buyerGuide:'Guida per l\'acquirente', blog:'Blog & consigli', faq:'FAQ', inspection:'Ispezione pre-acquisto', inspectorsDir:'Elenco ispettori', financing:'Finanzia il tuo aereo', marketTrends:'Tendenze di mercato',
      colCompany:'Azienda', contact:'Contatto', legal:'Note legali', privacy:'Privacy', sitemap:'Mappa del sito', copy:'Tutti i diritti riservati', cgv:'Termini', cookies:'Cookie', followLinkedin:'Seguici su LinkedIn' },
    es: { desc:'El marketplace aeronáutico europeo. Compra y vende aeronaves entre particulares y profesionales, sin comisión.',
      trust1:'Cero comisión en tus ventas', trust2:'Vendedores verificados manualmente', trust3:'30+ países europeos',
      newsTitle:'Nuevos anuncios por email', newsPlaceholder:'Tu email', newsBtn:'Suscribirse', newsOk:'¡Suscrito! Revisa tu correo.', newsErr:'Email inválido o error.',
      colBuy:'Comprar', allListings:'Todos los anuncios', catLight:'Aviones ligeros', catJet:'Jets privados', catTurbo:'Turbohélices', catHeli:'Helicópteros', catUlm:'Ultraligeros', catPlaneur:'Veleros', catVoltige:'Acrobacia', catExperimental:'Experimental', catWarbird:'Aviones militares', comparator:'Comparador', wanted:'Estoy buscando',
      colSell:'Vender', postListing:'Publicar un anuncio', proDealers:'Distribuidores & profesionales', pricing:'Precios', estimate:'Valorar mi avión', createAlert:'Crear una alerta', dashboard:'Panel',
      colResources:'Recursos', buyerGuide:'Guía del comprador', blog:'Blog & consejos', faq:'FAQ', inspection:'Inspección previa a la compra', inspectorsDir:'Directorio de inspectores', financing:'Financiar tu avión', marketTrends:'Tendencias del mercado',
      colCompany:'Empresa', contact:'Contacto', legal:'Aviso legal', privacy:'Privacidad', sitemap:'Mapa del sitio', copy:'Todos los derechos reservados', cgv:'Términos', cookies:'Cookies', followLinkedin:'Síguenos en LinkedIn' },
    et: { desc:'Euroopa lennukiturg. Osta ja müü õhusõidukeid eraomanike ja professionaalide vahel, vahendustasuta.',
      trust1:'Vahendustasuta müük', trust2:'Käsitsi kontrollitud müüjad', trust3:'30+ Euroopa riiki',
      newsTitle:'Uued kuulutused e-postiga', newsPlaceholder:'Sinu email', newsBtn:'Telli', newsOk:'Tellitud! Kontrolli oma postkasti.', newsErr:'Vale email või viga.',
      colBuy:'Osta', allListings:'Kõik kuulutused', catLight:'Kerglennukid', catJet:'Ärijet\'id', catTurbo:'Turbopropellerid', catHeli:'Helikopterid', catUlm:'Mikrolennukid / ULM', catPlaneur:'Purilennukid', catVoltige:'Akrolennukid', catExperimental:'Eksperimentaallennukid', catWarbird:'Militaarlennukid', comparator:'Võrdleja', wanted:'Otsin',
      colSell:'Müü', postListing:'Paku oma õhusõiduk', proDealers:'Edasimüüjad ja professionaalid', pricing:'Hinnad', estimate:'Hinda oma õhusõidukit', createAlert:'Loo teavitus', dashboard:'Töölaud',
      colResources:'Ressursid', buyerGuide:'Ostja juhend', blog:'Blogi ja nõuanded', faq:'KKK', inspection:'Ostueelne ülevaatus', inspectorsDir:'Inspektorite kataloog', financing:'Rahasta oma lennukit', marketTrends:'Turusuundumused',
      colCompany:'Ettevõte', contact:'Kontakt', legal:'Õiguslik teave', privacy:'Privaatsus', sitemap:'Saidi kaart', copy:'Kõik õigused kaitstud', cgv:'Tingimused', cookies:'Küpsised', followLinkedin:'Jälgi meid LinkedInis' },
    nl: { desc:'De Europese marktplaats voor luchtvaartuigen. Koop en verkoop vliegtuigen tussen particulieren en professionals, zonder commissie.',
      trust1:'Geen commissie op uw verkopen', trust2:'Handmatig gecontroleerde verkopers', trust3:'30+ Europese landen',
      newsTitle:'Nieuwe advertenties per e-mail', newsPlaceholder:'Uw e-mailadres', newsBtn:'Inschrijven', newsOk:'Ingeschreven! Controleer uw inbox.', newsErr:'Ongeldig e-mailadres of fout, probeer opnieuw.',
      colBuy:'Kopen', allListings:'Alle advertenties', catLight:'Lichte vliegtuigen', catJet:'Zakenjets', catTurbo:'Turboprops', catHeli:'Helikopters', catUlm:'ULM', catPlaneur:'Zweefvliegtuigen', catVoltige:'Kunstvliegen', catExperimental:'Experimenteel', catWarbird:'Militaire vliegtuigen', comparator:'Vergelijker', wanted:'Ik zoek',
      colSell:'Verkopen', postListing:'Vliegtuig plaatsen', proDealers:'Dealers & professionals', pricing:'Tarieven', estimate:'Mijn vliegtuig waarderen', createAlert:'Waarschuwing instellen', dashboard:'Dashboard',
      colResources:'Hulpmiddelen', buyerGuide:'Koopgids', blog:'Blog & advies', faq:'FAQ', inspection:'Aankoopinspectie', inspectorsDir:'Inspecteursgids', financing:'Vliegtuig financieren', marketTrends:'Markttrends',
      colCompany:'Bedrijf', contact:'Contact', legal:'Juridische informatie', privacy:'Privacy', sitemap:'Sitemap', copy:'Alle rechten voorbehouden', cgv:'Voorwaarden', cookies:'Cookies', followLinkedin:'Volg ons op LinkedIn' }
  };
  function t(key){ var lang = currentLang(); return (I18N[lang] && I18N[lang][key]) || I18N.fr[key] || key; }

  function injectCSS(){
    if(document.getElementById('a2s-footer-css')) return;
    var s = document.createElement('style'); s.id = 'a2s-footer-css';
    s.textContent = 'footer.a2s-footer{background:#0B2545;color:rgba(255,255,255,.82)}';
    document.head.appendChild(s);
  }

  function buildFooterHTML(){
    var lang = currentLang();
    function col(title, items){
      return '<div><div class="f-col-title">' + title + '</div><ul class="f-links">' + items.map(function(i){ return '<li><a href="' + i[0] + '">' + i[1] + '</a></li>'; }).join('') + '</ul></div>';
    }
    return [
      '<footer class="a2s-footer">',
        '<div class="footer-inner">',
          '<div>',
            '<a href="' + href('index.html') + '" class="f-logo"><img src="' + href('logo-white.webp') + '?v=20261109" alt="Aircraft2Sell" class="f-logo-img" width="170" height="32" loading="lazy"></a>',
            '<p class="f-desc">' + t('desc') + '</p>',
            '<div class="f-trust">',
              '<span>' + ic('percent') + t('trust1') + '</span>',
              '<span>' + ic('shield-check') + t('trust2') + '</span>',
              '<span>' + ic('globe') + t('trust3') + '</span>',
            '</div>',
            '<div class="f-social">',
              '<a href="https://www.linkedin.com/company/aircraft2sell" target="_blank" rel="noopener" aria-label="' + t('followLinkedin') + '" title="' + t('followLinkedin') + '">' + ic('linkedin') + '</a>',
            '</div>',
            '<div class="f-news">',
              '<div class="f-news-title">' + t('newsTitle') + '</div>',
              '<form class="f-news-form" id="a2sNewsForm">',
                '<input type="email" class="f-news-input" id="a2sNewsEmail" placeholder="' + t('newsPlaceholder') + '" required autocomplete="email">',
                '<button type="submit" class="f-news-btn" id="a2sNewsBtn">' + t('newsBtn') + '</button>',
              '</form>',
              '<div class="f-news-msg" id="a2sNewsMsg"></div>',
            '</div>',
          '</div>',
          col(t('colBuy'), [
            [href('search.html'), t('allListings')], [href('avions-legers.html'), t('catLight')], [href('jets-affaires.html'), t('catJet')],
            [href('turboprops.html'), t('catTurbo')], [href('helicopteres.html'), t('catHeli')], [href('ulm.html'), t('catUlm')],
            [href('planeurs.html'), t('catPlaneur')], [href('voltige.html'), t('catVoltige')], [href('experimental.html'), t('catExperimental')], [href('warbird.html'), t('catWarbird')],
            [href('comparateur.html'), t('comparator')], [href('recherches.html'), t('wanted')]
          ].concat(lang === 'fr' ? [
            ['/map.html', 'Carte des annonces'],
            ['/avions-a-vendre-france.html', 'Avions en France'], ['/avions-a-vendre-allemagne.html', 'Avions en Allemagne'],
            ['/avions-a-vendre-espagne.html', 'Avions en Espagne'], ['/avions-a-vendre-italie.html', 'Avions en Italie'],
            ['/avions-a-vendre-royaume-uni.html', 'Avions au Royaume-Uni'], ['/avions-a-vendre-suisse.html', 'Avions en Suisse'],
            ['/avions-a-vendre-autriche.html', 'Avions en Autriche']
          ] : lang === 'de' ? [
            ['/flugzeug-kaufen-deutschland.html', 'Flugzeug kaufen in Deutschland'], ['/flugzeug-kaufen-schweiz.html', 'Flugzeug kaufen in der Schweiz']
          ] : lang === 'nl' ? [
            ['/vliegtuig-te-koop-nederland.html', 'Vliegtuig te koop in Nederland']
          ] : [])),
          col(t('colSell'), [
            [href('post-listing.html'), t('postListing')], [href('pro-dealers.html'), t('proDealers')], [href('pricing.html'), t('pricing')],
            [href('estimation.html'), t('estimate')], [href('alerts.html'), t('createAlert')], [href('dashboard.html'), t('dashboard')]
          ].concat(lang === 'fr' ? [['/widget.html', t('widget')],
            ['/vendre-avion-france.html', 'Vendre en France'], ['/vendre-avion-suisse.html', 'Vendre en Suisse'],
            ['/vendre-avion-allemagne.html', 'Vendre en Allemagne'], ['/vendre-avion-canada.html', 'Vendre au Canada'],
            ['/vendre-avion-etats-unis.html', 'Vendre aux États-Unis']
          ] : [])),
          col(t('colResources'), [
            [href('guide-acheteur.html'), t('buyerGuide')], [href('blog.html'), t('blog')], [href('faq.html'), t('faq')],
            [href('inspection-pre-achat-avion.html'), t('inspection')], [href('inspecteurs.html'), t('inspectorsDir')], [href('financement.html'), t('financing')], [href('tendances-marche.html'), t('marketTrends')]
          ]),
          col(t('colCompany'), [
            [href('contact.html'), t('contact')], [href('legal.html'), t('legal')], [href('legal.html') + '#privacy', t('privacy')], [href('sitemap.html'), t('sitemap')]
          ].concat(lang === 'fr' ? [['/partenaires.html', 'Partenaires']] : [])),
        '</div>',
        '<div class="footer-bottom">',
          '<div class="f-copy">© ' + new Date().getFullYear() + ' Aircraft2Sell — ' + t('copy') + '</div>',
          '<div class="f-legal-links">',
            '<a href="' + href('legal.html') + '">' + t('legal') + '</a>',
            '<a href="' + href('legal.html') + '#cgv">' + t('cgv') + '</a>',
            '<a href="' + href('legal.html') + '#privacy">' + t('privacy') + '</a>',
            '<a href="' + href('legal.html') + '#cookies">' + t('cookies') + '</a>',
          '</div>',
          '<div class="f-langs">' + ['fr','en','et'].map(function(l){ return '<a href="' + langSwitchHref(l) + '" hreflang="' + l + '" class="f-lang-btn ' + (lang === l ? 'active' : '') + '">' + l.toUpperCase() + '</a>'; }).join('') + '</div>',
        '</div>',
      '</footer>'
    ].join('');
  }

  function injectFooter(){
    if(document.querySelector('footer.a2s-footer')) return;
    var mount = document.getElementById('a2sFooter');
    var html = buildFooterHTML();
    if(mount){ mount.outerHTML = html; } else {
      var wrapper = document.createElement('div'); wrapper.innerHTML = html;
      var node = wrapper.firstChild;
      var firstScript = document.body.querySelector('script');
      if(firstScript) document.body.insertBefore(node, firstScript); else document.body.appendChild(node);
    }
    wireNewsletterForm();
  }

  function wireNewsletterForm(){
    var form = document.getElementById('a2sNewsForm');
    if(!form) return;
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var input = document.getElementById('a2sNewsEmail');
      var btn = document.getElementById('a2sNewsBtn');
      var msg = document.getElementById('a2sNewsMsg');
      var email = (input.value || '').trim();
      if(!email){ return; }
      btn.disabled = true;
      msg.className = 'f-news-msg';
      msg.textContent = '';
      fetch('/api/contact-form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'newsletter', email: email, lang: currentLang() })
      }).then(function(r){ return r.json().then(function(d){ return { ok: r.ok, data: d }; }); })
        .then(function(res){
          btn.disabled = false;
          if(res.ok && res.data && res.data.ok){
            msg.className = 'f-news-msg ok';
            msg.textContent = t('newsOk');
            input.value = '';
          } else {
            msg.className = 'f-news-msg err';
            msg.textContent = t('newsErr');
          }
        }).catch(function(){
          btn.disabled = false;
          msg.className = 'f-news-msg err';
          msg.textContent = t('newsErr');
        });
    });
  }

  function boot(){
    injectCSS();
    loadChat();
    if(window.A2SIcon){ injectFooter(); return; }
    var s = document.createElement('script'); s.src = '/icons.js?v=20261007a';
    s.onload = injectFooter; s.onerror = injectFooter;
    document.head.appendChild(s);
  }

  /* Assistant du site — répond aux questions à partir de la FAQ publiée.
     Chargé en différé par assistant.js (aucun serveur, aucune clé API).
     Monté ici pour être présent sur toutes les pages publiques sans les
     éditer une par une. */
  function loadChat(){
    if(document.querySelector('script[data-a2s-chat]')) return;
    var s = document.createElement('script');
    s.src = '/assistant.js?v=20260907';
    s.async = true;
    s.setAttribute('data-a2s-chat', '1');
    document.head.appendChild(s);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
