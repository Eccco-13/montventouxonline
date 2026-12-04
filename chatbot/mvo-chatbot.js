// MVO Chatbot : assistant FAQ du site Mont Ventoux Online. Sans IA, sans API, rien n'est envoyé nulle part.
// Les réponses viennent de la FAQ du site (section #faq de index.html / en.html) : une seule source à tenir à jour.
// Intégration : <link rel="stylesheet" href="chatbot/mvo-chatbot.css"> et, avant </body> :
//   <script src="chatbot/mvo-chatbot-core.js" defer></script><script src="chatbot/mvo-chatbot.js" defer></script>
(() => {
  'use strict';
  const core = window.MvoChatCore;
  if (!core || document.getElementById('mvo-chatbot')) return;

  const script = document.currentScript || [...document.scripts].find(s => /mvo-chatbot\.js/.test(s.src));
  const ASSETS = script ? new URL('assets/', script.src).href : 'chatbot/assets/';
  const LANG = (document.documentElement.lang || 'fr').toLowerCase().startsWith('en') ? 'en' : 'fr';

  const T = {
    fr: {
      open: 'Ouvrir l’assistant MVO', close: 'Fermer', title: 'Assistant MVO', input: 'Votre question', placeholder: 'Posez votre question…', send: 'Envoyer',
      faqPage: 'faq.html', contact: 'contact.html',
      welcome: 'Bonjour ! Je réponds aux questions sur Mont Ventoux Online à partir de la FAQ du site. Choisissez un thème ou écrivez votre question.',
      greet: 'Bonjour ! Quelle est votre question ?', thanks: 'Avec plaisir. Bonne route, et bonne montée !',
      none: 'Je n’ai pas de réponse fiable à cette question dans la FAQ, et je préfère ne pas inventer. Vous pouvez reformuler, ou écrire à l’équipe : une vraie personne vous répondra.',
      secret: 'Ne communiquez jamais ici votre clé d’abonnement, un mot de passe ou des coordonnées bancaires : l’assistant n’en a pas besoin.',
      unavailable: 'La FAQ ne s’est pas chargée. Vous pouvez la lire directement sur la page d’accueil, ou écrire à l’équipe.',
      also: 'Voir aussi :', menu: '← Thèmes', other: 'Autre question', write: 'Écrire à l’équipe', allFaq: 'Toute la FAQ',
      topics: [['Avant d’acheter', 'disponible gratuite abonnement prix'], ['Mon home trainer', 'home trainer compatible apparait raides'],
               ['Installation et PC', 'windows avertissement configuration mac mises jour'], ['Abonnement', 'abonnement resilier rembourser autre pc'],
               ['Sorties et Strava', 'strava sortie fermee classements'], ['Un problème', 'fluide apparait signaler probleme desinstaller']]
    },
    en: {
      open: 'Open the MVO assistant', close: 'Close', title: 'MVO assistant', input: 'Your question', placeholder: 'Ask your question…', send: 'Send',
      faqPage: 'en-faq.html', contact: 'en-contact.html',
      welcome: 'Hello! I answer questions about Mont Ventoux Online using the site’s FAQ. Pick a topic or type your question.',
      greet: 'Hello! What is your question?', thanks: 'You’re welcome. Enjoy the climb!',
      none: 'I don’t have a reliable answer to that in the FAQ, and I’d rather not make one up. Try rephrasing, or write to the team: a real person will reply.',
      secret: 'Never share your subscription key, a password or bank details here: the assistant does not need them.',
      unavailable: 'The FAQ could not be loaded. You can read it on the home page, or write to the team.',
      also: 'See also:', menu: '← Topics', other: 'Another question', write: 'Write to the team', allFaq: 'Full FAQ',
      topics: [['Before buying', 'available free subscription price'], ['My smart trainer', 'smart trainer compatible appear steep'],
               ['Install and PC', 'windows warning pc need mac updates'], ['Subscription', 'subscription cancel refund another pc'],
               ['Rides and Strava', 'strava rides closed leaderboards'], ['A problem', 'smooth appear report problem uninstall']]
    }
  }[LANG];

  let entries = null, index = null, loading = null;

  // ---------- Interface ----------
  const root = document.createElement('div');
  root.id = 'mvo-chatbot';
  root.lang = LANG;
  root.innerHTML = `
    <button class="mvo-launch" type="button" aria-expanded="false" aria-controls="mvo-panel"><img alt="" width="76" height="76"></button>
    <section class="mvo-panel" id="mvo-panel" role="dialog" aria-modal="false" aria-labelledby="mvo-title" hidden>
      <header class="mvo-head"><img class="mvo-face" alt="" width="46" height="46">
        <div><strong id="mvo-title"></strong><br><small>Mont Ventoux Online</small></div>
        <button class="mvo-close" type="button">×</button></header>
      <div class="mvo-body" aria-live="polite"></div>
      <form class="mvo-form"><input autocomplete="off" maxlength="200"><button type="submit"></button></form>
    </section>`;
  const $ = s => root.querySelector(s);
  const launch = $('.mvo-launch'), panel = $('.mvo-panel'), body = $('.mvo-body'), input = $('input'), face = $('.mvo-face');
  launch.setAttribute('aria-label', T.open);
  launch.querySelector('img').src = ASSETS + 'mvo-assistant-accueil.png';
  $('#mvo-title').textContent = T.title;
  $('.mvo-close').setAttribute('aria-label', T.close);
  input.setAttribute('aria-label', T.input);
  input.placeholder = T.placeholder;
  $('.mvo-form button').textContent = T.send;
  const pose = name => { face.src = ASSETS + `mvo-assistant-${name}.png`; };
  pose('neutre');
  document.body.append(root);

  function bubble(content, user = false) {
    const d = document.createElement('div');
    d.className = 'mvo-msg' + (user ? ' user' : '');
    if (typeof content === 'string') d.textContent = content; else d.append(...content);
    body.append(d);
    d.scrollIntoView({ block: 'nearest' });
    return d;
  }
  // Seuls les derniers choix restent : un clic les retire (le choix s'affiche déjà en réponse),
  // sinon un même bouton recliqué répétait la même réponse.
  function choices(items) {
    body.querySelectorAll('.mvo-options').forEach(o => o.remove());
    const d = document.createElement('div');
    d.className = 'mvo-options';
    for (const it of items) {
      const el = document.createElement(it.href ? 'a' : 'button');
      if (it.href) el.href = it.href; else { el.type = 'button'; el.addEventListener('click', () => { d.remove(); it.fn(); }); }
      el.textContent = it.label;
      d.append(el);
    }
    body.append(d);
    d.scrollIntoView({ block: 'nearest' });
  }
  const footer = () => [{ label: T.other, fn: () => input.focus() }, { label: T.menu, fn: home }];
  const contactBtn = () => ({ label: T.write, href: T.contact });

  // ---------- FAQ : lue dans la page, sinon dans la page d'accueil de la langue ----------
  function fromDocument(doc) {
    return [...doc.querySelectorAll('#faq details')].map(d => {
      const sum = d.querySelector('summary');
      const parts = [...d.children].filter(c => c !== sum);
      return { q: sum ? sum.textContent.trim() : '', a: parts.map(p => p.textContent).join(' '), nodes: parts, base: doc.baseURI };
    }).filter(e => e.q && e.nodes.length);
  }
  function load() {
    if (loading) return loading;
    const here = fromDocument(document);
    loading = (here.length ? Promise.resolve(here)
      : fetch(T.faqPage, { credentials: 'same-origin' }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
          .then(html => { const doc = new DOMParser().parseFromString(html, 'text/html'); return fromDocument(doc); }))
      .then(list => { if (!list.length) throw new Error('faq vide'); entries = list; index = core.buildIndex(list, LANG); })
      .catch(() => { entries = null; });
    return loading;
  }

  // ---------- Dialogue ----------
  // Longue réponse : on montre son début (la question), pas sa fin ; après les boutons ajoutés à la suite.
  function toTop(el) {
    requestAnimationFrame(() => { body.scrollTop += el.getBoundingClientRect().top - body.getBoundingClientRect().top - 8; });
  }
  function showEntry(i, asked = true, anchor = null) {
    const e = entries[i];
    pose('conseil');
    if (asked) anchor = bubble(e.q, true);
    const copy = e.nodes.map(n => {
      const c = document.importNode(n, true);
      // Liens de la FAQ : relatifs à sa page d'origine ; les liens externes s'ouvrent à part.
      for (const a of c.querySelectorAll('a[href]')) {
        const url = new URL(a.getAttribute('href'), e.base);
        a.href = url.href;
        if (url.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener'; }
      }
      for (const s of c.querySelectorAll('script, style, iframe')) s.remove();
      return c;
    });
    const answerEl = bubble(copy);
    toTop(anchor || answerEl);
  }

  function answer(q) {
    bubble(q, true);
    if (/mvo-[a-z0-9]{4}-/i.test(q) || /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/.test(q)) { pose('question'); bubble(T.secret); }
    if (!index) { pose('question'); bubble(T.unavailable); choices([{ label: T.allFaq, href: T.faqPage + '#faq' }, contactBtn()]); return; }
    const r = core.search(index, q);
    if (r.kind === 'greet' || r.kind === 'thanks') { pose(r.kind === 'greet' ? 'accueil' : 'conseil'); bubble(r.kind === 'greet' ? T.greet : T.thanks); return; }
    if (r.kind === 'none') { pose('question'); bubble(T.none); choices([contactBtn(), { label: T.menu, fn: home }]); return; }
    const e = entries[r.best];
    pose('conseil');
    const qEl = bubble(e.q);
    qEl.classList.add('mvo-q');
    showEntry(r.best, false, qEl);
    if (r.also.length) { bubble(T.also).classList.add('mvo-note'); choices(r.also.map(i => ({ label: entries[i].q, fn: () => showEntry(i) }))); }
    choices(footer().concat(contactBtn()));
  }
  function home() {
    body.textContent = '';
    pose('neutre');
    if (!index) { bubble(T.unavailable); choices([{ label: T.allFaq, href: T.faqPage + '#faq' }, contactBtn()]); return; }
    bubble(T.welcome);
    choices(T.topics.map(([label, words]) => ({ label, fn: () => {
      bubble(label, true);
      const list = core.topic(index, words, 5);
      choices(list.map(i => ({ label: entries[i].q, fn: () => { showEntry(i); choices(footer().concat(contactBtn())); } }))
        .concat([{ label: T.menu, fn: home }]));
    } })));
  }

  // Téléphone : plein écran ajusté à la partie visible (le clavier réduit visualViewport, pas 100dvh),
  // et pas de clavier ouvert d'office : on voit d'abord les thèmes.
  const phone = () => window.matchMedia('(max-width:480px)').matches;
  const vv = window.visualViewport;
  function fit() {
    if (!vv || panel.hidden || !phone()) { panel.style.height = panel.style.top = ''; return; }
    panel.style.top = vv.offsetTop + 'px';
    panel.style.height = vv.height + 'px';
    body.scrollTop = body.scrollHeight;
  }
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  function setOpen(open) {
    panel.hidden = !open;
    root.classList.toggle('mvo-open', open);
    launch.setAttribute('aria-expanded', String(open));
    fit();
    if (open) {
      load().then(() => { if (!body.children.length) home(); if (!phone()) input.focus(); });
    } else launch.focus();
  }
  launch.addEventListener('click', () => setOpen(panel.hidden));
  $('.mvo-close').addEventListener('click', () => setOpen(false));
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) setOpen(false); });
  $('.mvo-form').addEventListener('submit', e => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    input.value = '';
    load().then(() => answer(q));
  });
})();
