// Garde l'app sur le téléphone : la rouvrir ne retélécharge rien, et elle s'ouvre même sans réseau.
//
// Deux règles seulement, pour ne jamais mélanger une ancienne version et une nouvelle :
//  1. Un fichier dont l'adresse porte une empreinte (main.<empreinte>…, moteur-<empreinte>/…, fichiers-<empreinte>/…) ne change
//     jamais : une fois reçu, on le garde. Ces adresses sont fabriquées par scripts/preparer_site.py.
//  2. La page d'accueil est toujours redemandée au réseau. On ne rend celle qu'on a gardée que s'il est coupé ou trop lent, et
//     on ne garde qu'une page qui a vraiment ouvert l'app, avec tous ses fichiers.
// Tout le reste passe sans qu'on y touche : Supabase, les photos, l'espace équipe (admin/), les pages des liens (p/, b/).
//
// Pour tout arrêter en cas de problème : mettre GARDER à false et publier. Chaque téléphone efface alors ce qu'il a gardé.
const GARDER = true;

const BOITE = 'zango-app-1';
const PAGE = self.registration.scope; // l'adresse de l'app, sans rien derrière
const JOUR = 24 * 3600 * 1000;
const FIXE = /^(main\.[0-9a-f]{10}\.dart\.(js|mjs|wasm)|(moteur|fichiers)-[0-9a-f]{10}\/.+|flutter_bootstrap\.js\?v=[0-9a-f]+)$/;

/// L'adresse à partir de l'app (« main.….dart.js »), ou null si elle est ailleurs.
const court = (adresse) => (adresse.startsWith(PAGE) ? adresse.slice(PAGE.length) : null);
/// Ce qui change d'une version à l'autre : le dossier, ou le fichier lui-même.
const morceau = (nom) => nom.split('/')[0];

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const nom of await caches.keys()) if (nom.startsWith('zango-app-') && (!GARDER || nom !== BOITE)) await caches.delete(nom);
  if (GARDER) await self.clients.claim();
  else await self.registration.unregister();
})()));

self.addEventListener('fetch', (e) => {
  const q = e.request;
  if (!GARDER || q.method !== 'GET' || q.headers.has('range')) return;
  const nom = court(q.url.split('#')[0]);
  if (nom === null) return;
  if (FIXE.test(nom)) e.respondWith(fichier(q));
  else if (q.mode === 'navigate' && /^(index\.html)?(\?|$)/.test(nom)) e.respondWith(page(e));
});

async function fichier(q) {
  const boite = await caches.open(BOITE).catch(() => null);
  const garde = boite && await boite.match(q.url).catch(() => null);
  if (garde) return garde;
  const recu = await fetch(q);
  // Une mémoire pleine ne doit jamais empêcher l'app de s'ouvrir.
  if (boite && recu.status === 200) boite.put(q.url, recu.clone()).catch(() => {});
  return recu;
}

async function page(e) {
  const boite = await caches.open(BOITE).catch(() => null);
  const garde = boite && await boite.match(PAGE).catch(() => null);
  const reseau = fetch(e.request.url, { cache: 'no-store', credentials: 'same-origin' });
  if (!garde) return reseau.catch(() => fetch(e.request));
  // Réseau lent : au bout d'une seconde et demie on ouvre la version gardée. Si elle a plus d'un jour, on attend plus longtemps,
  // pour qu'un téléphone toujours mal connecté finisse par recevoir les nouvelles versions.
  const vieille = Date.now() - Number(garde.headers.get('x-zango-garde') || 0) > JOUR;
  const secours = new Promise((f) => setTimeout(() => f(garde), vieille ? 8000 : 1500));
  const bonne = reseau.then((r) => (r.ok ? r : garde), () => garde);
  e.waitUntil(bonne.catch(() => {}));
  return Promise.race([bonne, secours]);
}

// L'app est à l'écran : la page dit de quoi elle s'est servie. On garde ces fichiers, puis la page, et on jette les autres versions.
self.addEventListener('message', (e) => {
  if (GARDER && e.data && Array.isArray(e.data.garder)) e.waitUntil(ranger(e.data.garder).catch(() => {}));
});

async function ranger(adresses) {
  const boite = await caches.open(BOITE);
  const noms = [...new Set(adresses)].filter((a) => typeof a === 'string' && court(a) !== null && FIXE.test(court(a)));
  const depart = noms.map(court).find((n) => n.startsWith('flutter_bootstrap.js?v='));
  if (!depart) return;
  for (const a of noms) if (!(await boite.match(a))) await boite.add(a); // déjà dans la mémoire du navigateur : pas de data
  const recue = await fetch(PAGE, { cache: 'no-store' });
  if (!recue.ok) return;
  const texte = await recue.text();
  if (!texte.includes(depart)) return; // une version plus neuve vient de sortir : elle sera gardée à sa première ouverture
  const entetes = { 'content-type': 'text/html; charset=utf-8', 'x-zango-garde': String(Date.now()) };
  await boite.put(PAGE, new Response(texte, { headers: entetes }));
  const utiles = new Set(noms.map((a) => morceau(court(a))));
  for (const q of await boite.keys()) if (q.url !== PAGE && !utiles.has(morceau(court(q.url) || ''))) await boite.delete(q);
}
