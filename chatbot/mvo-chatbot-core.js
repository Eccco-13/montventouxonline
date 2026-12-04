// MVO Chatbot : moteur de recherche dans la FAQ (sans IA, sans réseau). Utilisable dans le navigateur et sous Node (tests).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MvoChatCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STOP = {
    fr: 'a au aux avec ce ces cet cette comment dans de des du elle en est et etre il ils je jeu la le les leur lui ma mais me mes moi mon ne nos notre nous on ou par pas peut peux pour que quel quelle quelles quels qui sa se ses si son sont sur ta te tes toi ton tu un une vos votre vous y ca c d j l m n qu s t faut fait faire avoir avez ai as envoyer a-t-il est-ce estce puis peut-on bien tres plus moins quoi',
    en: 'a an and are as at be but by can could do does for from game have how i if in is it its me my of on or our so that the their them there this to us was we what when where which who why will with you your yours does doesnt dont need work works working code'
  };

  // Mots de joueurs → mots présents dans la FAQ (après normalisation). Les clés sont des racines (6 lettres max).
  const SYN = {
    fr: {
      prix: 'abonnement mois', tarif: 'abonnement mois', coute: 'abonnement mois', cout: 'abonnement mois', cher: 'abonnement mois',
      payer: 'abonnement paiement', payant: 'abonnement', euro: 'abonnement mois', euros: 'abonnement mois',
      wahoo: 'home trainer compatible', kickr: 'home trainer compatible', elite: 'home trainer compatible', tacx: 'home trainer compatible',
      zwift: 'home trainer compatible', hub: 'home trainer compatible', neo: 'home trainer compatible', saris: 'home trainer compatible',
      wattbi: 'home trainer compatible', jetbla: 'home trainer compatible', direto: 'home trainer compatible', suito: 'home trainer compatible',
      rouleau: 'home trainer', hometr: 'home trainer',
      ipad: 'mac', tablet: 'mac', androi: 'mac', iphone: 'mac', telep: 'mac', smartp: 'mac', linux: 'mac', macboo: 'mac', apple: 'mac', macos: 'mac', chrome: 'mac',
      sort: 'disponible', date: 'disponible', dispo: 'disponible', bientot: 'disponible', telech: 'disponible',
      deuxie: 'autre pc', second: 'autre pc', ordina: 'pc', portab: 'pc', laptop: 'pc',
      parler: 'contacter', quelqu: 'contacter', humain: 'contacter', mail: 'contacter', email: 'contacter', ecrire: 'contacter', joindr: 'contacter', aide: 'contacter',
      rame: 'fluide', lent: 'fluide', lag: 'fluide', saccad: 'fluide', fps: 'fluide', freeze: 'fluide', fige: 'fluide',
      plante: 'ferme sortie', crash: 'ferme sortie', crashe: 'ferme sortie', quitte: 'ferme sortie', perdu: 'ferme sortie',
      desabo: 'resilier', arrete: 'resilier', arreter: 'resilier', annule: 'resilier', stoppe: 'resilier',
      ant: 'compatible', antplu: 'compatible',
      detect: 'apparait liste', trouve: 'apparait liste', connect: 'apparait liste',
      pente: 'raides resistance', dur: 'raides resistance', durcit: 'raides resistance',
      ami: 'plusieurs', amis: 'plusieurs', multij: 'plusieurs', groupe: 'plusieurs', copain: 'plusieurs',
      record: 'classements', chrono: 'classements', temps: 'classements',
      virus: 'avertissement', smarts: 'avertissement', defend: 'avertissement', bloque: 'avertissement',
      donnee: 'donnees', rgpd: 'donnees', vendu: 'donnees', vendue: 'donnees', vie: 'donnees', privee: 'donnees',
      gratui: 'gratuite', essai: 'gratuite', demo: 'gratuite',
      clavier: 'sans home trainer',
      maj: 'mises jour', update: 'mises jour', nouvel: 'mises jour',
      supprim: 'desinstaller', enleve: 'desinstaller',
      requis: 'configuration', config: 'configuration', carte: 'configuration', memoir: 'configuration',
      bug: 'signaler probleme', souci: 'signaler probleme', panne: 'signaler probleme',
      hors: 'connexion internet', wifi: 'internet', reseau: 'internet',
      quand: 'disponible', sortez: 'disponible', sortir: 'disponible', sortira: 'disponible', beta: 'disponible', pionnier: 'disponible', maillot: 'disponible',
      message: 'contacter', idee: 'contacter', support: 'contacter', gratos: 'gratuite', paye: 'abonnement fonctionne', compte: 'abonnement fonctionne',
      capteur: 'compatible', puissance: 'compatible', cardio: 'compatible', ceinture: 'compatible', bluetooth: 'compatible',
      relief: 'routes reelles', cartes: 'routes reelles', village: 'routes reelles', villages: 'routes reelles', vrai: 'reelles', vrais: 'reelles',
      place: 'configuration', disque: 'configuration', ram: 'configuration', go: 'configuration', graphique: 'configuration',
      affiche: 'apparait', connecter: 'apparait', impossible: 'apparait',
      pote: 'plusieurs', potes: 'plusieurs', joueur: 'plusieurs', joueurs: 'plusieurs',
      changer: 'autre pc', cle: 'autre pc', erreur: 'rembourser', vieux: 'configuration', portable: 'autre pc', record: 'classements', records: 'classements', perdue: 'ferme', revend: 'donnees', segment: 'classements', 99: 'abonnement', revendez: 'donnees',
      // 2/12 : difficulté, séances, vitesse, touches, télécommande
      facile: 'difficulte pente', doux: 'difficulte pente', douce: 'difficulte pente', reglag: 'difficulte',
      fracti: 'seances entrainement', interv: 'seances entrainement', seance: 'seances entrainement', erg: 'erg seances', ftp: 'ftp test seances', plan: 'plans entrainement',
      lentem: 'vitesse calcule', vitess: 'vitesse calcule', vent: 'vitesse vent', poids: 'vitesse poids',
      raccou: 'touches clavier', touche: 'touches clavier', camera: 'touches camera', photo: 'touches photo',
      teleco: 'telephone telecommande', qr: 'telephone telecommande'
    },
    en: {
      price: 'subscription month', cost: 'subscription month', costs: 'subscription month', pay: 'subscription', much: 'subscription',
      wahoo: 'trainer compatible', kickr: 'trainer compatible', elite: 'trainer compatible', tacx: 'trainer compatible', zwift: 'trainer compatible',
      hub: 'trainer compatible', neo: 'trainer compatible', saris: 'trainer compatible', wattbi: 'trainer compatible',
      ipad: 'mac', tablet: 'mac', androi: 'mac', iphone: 'mac', phone: 'mac', linux: 'mac', macboo: 'mac', apple: 'mac', macos: 'mac',
      releas: 'available', launch: 'available', date: 'available', out: 'available', downlo: 'available', soon: 'available',
      second: 'another pc', comput: 'pc', laptop: 'pc',
      talk: 'contact', human: 'contact', email: 'contact', mail: 'contact', write: 'contact', help: 'contact', someon: 'contact',
      lag: 'smooth', laggy: 'smooth', slow: 'smooth', stutte: 'smooth', fps: 'smooth', freeze: 'smooth', choppy: 'smooth',
      crash: 'closed ride', crashe: 'closed ride', lost: 'closed ride', quit: 'closed ride',
      unsubs: 'cancel', stop: 'cancel',
      ant: 'compatible', detect: 'appear list', find: 'appear list', connec: 'appear list',
      gradie: 'steep resistance', grade: 'steep resistance', slope: 'steep resistance', hard: 'steep resistance',
      friend: 'ride other people', friends: 'ride other people', multip: 'ride other people', group: 'ride other people', play: 'ride',
      record: 'leaderboards', time: 'leaderboards',
      virus: 'warning', smarts: 'warning', defend: 'warning', blocke: 'warning',
      privac: 'data', gdpr: 'data', sold: 'data', sell: 'data',
      trial: 'free', demo: 'free', keyboa: 'try without trainer',
      remove: 'uninstall', delete: 'uninstall', bug: 'report problem', issue: 'report problem',
      offlin: 'internet connection', wifi: 'internet',
      requirements: 'pc', requir: 'pc', spec: 'pc', specs: 'pc', graphics: 'pc', card: 'pc', ram: 'pc', disk: 'pc',
      jersey: 'available download', pioneer: 'available download', account: 'subscription work', expensive: 'subscription work', cheap: 'subscription work',
      antplus: 'compatible', heart: 'compatible', strap: 'compatible', money: 'refund', new: 'updates', lagging: 'smooth', compare: 'leaderboards',
      change: 'another pc', key: 'another pc', come: 'available', support: 'contact', monthly: 'subscription work', times: 'leaderboards', idea: 'contact', message: 'contact',
      easy: 'difficulty gradient', easier: 'difficulty gradient', erg: 'erg workouts', workou: 'workouts', ftp: 'ftp test workouts', plan: 'plans workouts', interv: 'workouts',
      speed: 'speed calculate', wind: 'speed wind', weight: 'speed weight', shortc: 'keyboard shortcuts', camera: 'shortcuts camera', remote: 'phone remote'
    }
  };

  for (const l of Object.keys(SYN)) SYN[l] = Object.fromEntries(Object.entries(SYN[l]).map(([k, v]) => [k.length > 6 ? k.slice(0, 6) : k, v]));

  const GREET = {
    fr: { re: /^(bonjour|bonsoir|salut|coucou|hello|yo)\b/, thanks: /^(merci|super|parfait|top|ok)\b/ },
    en: { re: /^(hi|hello|hey|good (morning|afternoon|evening))\b/, thanks: /^(thanks|thank you|great|perfect|ok)\b/ }
  };

  const normalize = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/ant\s*\+/g, "antplus").replace(/[^a-z0-9]+/g, " ").trim()
    .replace(/desinscri/g, "desabonne").replace(/\bpas de\b/g, "sans").replace(/\bno\b/g, "without")
    .replace(/\b(date de sortie|sortie du jeu)\b/g, "disponible");
  // Mots qui ne suffisent pas à eux seuls à choisir une question (« sans son », « no sound »).
  const WEAK = new Set(['sans', 'withou']);
  const stem = w =>w.length > 6 ? w.slice(0, 6) : w;

  function tokens(text, lang) {
    const stop = new Set(STOP[lang].split(' '));
    return normalize(text).split(' ').filter(w => w && !stop.has(w) && (w.length > 1 || /\d/.test(w))).map(stem);
  }

  function expand(qTokens, lang) {
    const out = new Set(qTokens);
    for (const t of qTokens) {
      const syn = SYN[lang][t];
      if (syn) for (const w of syn.split(' ')) out.add(stem(w));
    }
    return [...out];
  }

  /** entries : [{q, a}] (a en texte brut). Renvoie un index réutilisable. */
  function buildIndex(entries, lang) {
    const docs = entries.map(e => ({ q: new Set(tokens(e.q, lang)), a: new Set(tokens(e.a, lang)) }));
    const df = new Map();
    for (const d of docs) for (const t of new Set([...d.q, ...d.a])) df.set(t, (df.get(t) || 0) + 1);
    const n = docs.length;
    return { lang, docs, idf: t => Math.log(1 + n / (df.get(t) || n)), rare: t => (df.get(t) || 99) <= 3, known: t => df.has(t) };
  }

  /** Renvoie {kind:'greet'|'thanks'|'answer'|'none', best, also:[indices]} */
  function search(index, query) {
    const lang = index.lang, nq = normalize(query);
    if (!nq) return { kind: 'none' };
    const words = nq.split(' ');
    if (GREET[lang].re.test(nq) && words.length <= 3) return { kind: 'greet' };
    if (GREET[lang].thanks.test(nq) && words.length <= 3) return { kind: 'thanks' };
    const qt = tokens(query, lang);
    const own = new Set(qt);
    const terms = expand(qt, lang);
    const scored = index.docs.map((d, i) => {
      let s = 0, inQ = 0, rare = 0;
      for (const t of terms) {
        const w = index.idf(t) * (own.has(t) ? 1 : 0.8);
        if (d.q.has(t)) { s += 3 * w; if (!WEAK.has(t)) inQ++; }
        else if (d.a.has(t)) { s += w; if (own.has(t) && index.rare(t)) rare += 3 * w; }
      }
      // Tous les mots du joueur connus de la FAQ sont-ils dans cette réponse ?
      const all = qt.every(t => !index.known(t) || d.q.has(t) || d.a.has(t));
      return { i, s, inQ, rare, all };
    });
    // Aucun mot dans les questions de la FAQ : dernier recours, un mot distinctif tapé par le joueur et présent
    // dans trois réponses au plus (gpx, diagnostic, ftms…), pour une question courte dont tous les mots y sont.
    if (!scored.some(x => x.inQ > 0) && qt.length <= 2) for (const x of scored) if (x.rare > 0 && x.all) { x.s += x.rare; x.inQ = 1; }
    scored.sort((x, y) => y.s - x.s);
    const top = scored[0];
    if (!top || top.s < 2.5 || top.inQ === 0) return { kind: 'none' };
    const also = scored.slice(1, 3).filter(x => x.s >= top.s * 0.75 && x.inQ > 0).map(x => x.i);
    return { kind: 'answer', best: top.i, also, score: top.s };
  }

  /** Les k questions les plus proches d'un thème (boutons du menu). */
  function topic(index, query, k) {
    const terms = expand(tokens(query, index.lang), index.lang);
    return index.docs.map((d, i) => {
      let s = 0;
      for (const t of terms) if (d.q.has(t)) s += 3 * index.idf(t); else if (d.a.has(t)) s += 0.5 * index.idf(t);
      return { i, s };
    }).filter(x => x.s >= 3).sort((x, y) => y.s - x.s).slice(0, k).map(x => x.i);
  }

  return { normalize, tokens, buildIndex, search, topic };
});
