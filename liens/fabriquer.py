"""Une petite page par pièce et par boutique, pour qu'un lien envoyé sur WhatsApp arrive avec sa belle photo.

    python3 liens/fabriquer.py DOSSIER_DU_SITE

WhatsApp ne lit pas l'app : il lit les balises « og: » d'une page toute simple. Cet outil lit les pièces et les boutiques
PUBLIQUES (la clé publique, les mêmes règles RLS que l'app sans compte) et écrit dans le site :

    p/1234/index.html, p/1234/carte.jpg     une pièce
    b/<numéro>/index.html, …/carte.jpg      une boutique
    liens.json                              ce qui a servi à chaque carte : on ne redessine que ce qui a changé

La page n'a qu'un travail : ouvrir l'app au bon endroit. Une pièce enlevée perd sa page ; `404.html` ouvre alors l'app, qui
dit « Elle est partie. ». Lancé toutes les dix minutes par `.github/workflows/liens.yml`, dans le dépôt du site.

Les titres et les noms viennent des vendeurs : tout passe par `html.escape`, et les numéros sont vérifiés.
"""
import hashlib
import html
import io
import json
import os
import re
import shutil
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps

LETTRES = Path(__file__).parent / 'lettres' / 'ZangoTitres-SemiBold.ttf'
ADRESSE = os.environ.get('ADRESSE_APP', 'https://zangoci255.github.io/Zango-demo-/')
SUPABASE = os.environ.get('SUPABASE_URL', 'https://wkrywmocpbwrucsypoai.supabase.co')
CLE = os.environ.get('SUPABASE_KEY', 'sb_publishable_EwEmshMGBQvIqMEf7So03Q_gFmY8AR8')  # publique, la même que dans l'app
PHOTOS = f'{SUPABASE}/storage/v1/object/public/articles/'  # la base garde seulement le chemin, comme dans l'app (getPublicUrl)
DESSIN = '3'  # à changer quand le dessin des cartes change : toutes sont refaites
ROSE, ENCRE = '#FF8AD0', '#17131C'
LARGE, HAUT = 1200, 630
Image.MAX_IMAGE_PIXELS = 60_000_000


def lire(chemin):
    """Toutes les lignes d'une lecture publique, mille par mille."""
    lignes, debut = [], 0
    while True:
        r = urllib.request.Request(f'{SUPABASE}/rest/v1/{chemin}', headers={'apikey': CLE, 'Range': f'{debut}-{debut + 999}'})
        with urllib.request.urlopen(r, timeout=30) as rep:
            page = json.load(rep)
        lignes += page
        if len(page) < 1000:
            return lignes
        debut += 1000


def photo(chemin):
    """La photo publique, droite et en couleurs simples. None s'il n'y en a pas."""
    if not chemin:
        return None
    if not re.fullmatch(r'[\w./-]{1,300}', chemin) or '..' in chemin:
        raise ValueError('chemin de photo inattendu')
    with urllib.request.urlopen(PHOTOS + chemin, timeout=30) as rep:
        octets = rep.read(15_000_001)
    if len(octets) > 15_000_000:
        raise ValueError('photo trop lourde')
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(octets))).convert('RGB')
    im.thumbnail((1080, 1440), Image.LANCZOS)
    return im


def simple(im):
    """La vraie photo, entière, sans rien dessus (demande de William, 24/12/2026 : ni prix, ni cintre, ni décor).

    WhatsApp montre en grand une image large : les côtés prolongent la photo. Fond uni : sa couleur. Sinon : la même, floue."""
    petite = im.resize((60, max(1, round(im.height * 60 / im.width))), Image.BOX)
    px, l, h = petite.load(), petite.width, petite.height
    cotes = [px[x, y] for y in range(h) for x in (0, 1, l - 2, l - 1)]
    couleur = tuple(sorted(c[k] for c in cotes)[len(cotes) // 2] for k in range(3))
    if sum(max(abs(c[k] - couleur[k]) for k in range(3)) < 10 for c in cotes) >= 0.6 * len(cotes):  # une manche peut toucher le bord
        fond = Image.new('RGB', (LARGE, HAUT), couleur)
        im = ImageOps.crop(im, round(im.width * 0.01) + 1)  # le bord d'une photo est souvent un peu sali : il se verrait
        # Le vide autour de la pièce s'en va, pour la montrer en grand.
        r, v, b = ImageChops.difference(im, Image.new('RGB', im.size, couleur)).split()
        piece = ImageChops.lighter(ImageChops.lighter(r, v), b).point(lambda n: 255 if n > 12 else 0).filter(ImageFilter.MedianFilter(5)).getbbox()
        if piece:
            marge = round(max(piece[2] - piece[0], piece[3] - piece[1]) * 0.07)
            im = im.crop((max(0, piece[0] - marge), max(0, piece[1] - marge), min(im.width, piece[2] + marge), min(im.height, piece[3] + marge)))
    else:
        fond = ImageOps.fit(im, (LARGE // 8, HAUT // 8), Image.LANCZOS).filter(ImageFilter.GaussianBlur(6)).resize((LARGE, HAUT), Image.BICUBIC)
    seule = ImageOps.contain(im, (LARGE, HAUT), Image.LANCZOS)
    fond.paste(seule, ((LARGE - seule.width) // 2, (HAUT - seule.height) // 2))
    return fond


def ecrire(im, sortie):
    sortie.parent.mkdir(parents=True, exist_ok=True)
    for qualite in (88, 76, 60):  # WhatsApp : moins de 600 Ko
        im.save(sortie, 'JPEG', quality=qualite, optimize=True, progressive=True)
        if sortie.stat().st_size < 300_000:
            break


def carte_piece(a, sortie):
    im = photo((a.get('photos') or [None])[0])
    if im is None:
        raise ValueError('pièce sans photo')  # pas de page : l'app envoie alors la photo elle-même
    ecrire(simple(im), sortie)


def carte_boutique(b, sortie):
    """Sa couverture, sinon son logo, sinon son nom sur le rose."""
    im = photo(b.get('cover')) or photo(b.get('logo'))
    if im:
        return ecrire(simple(im), sortie)
    im = Image.new('RGB', (LARGE, HAUT), ROSE)
    taille = 130
    while taille > 40 and ImageFont.truetype(str(LETTRES), taille).getlength(b['name']) > LARGE - 160:
        taille -= 6
    ImageDraw.Draw(im).text((LARGE / 2, HAUT / 2), b['name'], font=ImageFont.truetype(str(LETTRES), taille), fill=ENCRE, anchor='mm')
    ecrire(im, sortie)


def nom_boutique(a):
    return (a.get('shops') or {}).get('name') or ''


def page(titre, phrase, chemin, image, vers):
    """La page lue par WhatsApp. Elle ouvre l'app tout de suite ; `e` est le code de l'envoi (« J'aime »)."""
    t, p = html.escape(titre), html.escape(phrase)
    return f'''<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t}</title><meta name="description" content="{p}">
<meta property="og:type" content="product"><meta property="og:site_name" content="ZANGO"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{t}"><meta property="og:description" content="{p}"><meta property="og:url" content="{ADRESSE}{chemin}">
<meta property="og:image" content="{ADRESSE}{image}"><meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="{LARGE}"><meta property="og:image:height" content="{HAUT}"><meta property="og:image:alt" content="{t}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="{ROSE}">
<style>body{{margin:0;background:{ROSE};font:600 20px system-ui,sans-serif;text-align:center}}img{{display:block;width:100%;max-width:600px;margin:0 auto 24px}}a{{color:{ENCRE}}}</style>
<script>var e=/[?&]e=([2-9A-HJ-NP-Z]{{10}})(&|$)/.exec(location.search);location.replace("../../{vers}"+(e?"&e="+e[1]:""))</script>
</head><body><a href="../../{vers}"><img src="carte.jpg" alt="">{t}</a></body></html>
'''


def fabriquer(site, pieces, boutiques):
    """Écrit ce qui a changé, enlève ce qui n'est plus public. Rend (refaites, enlevées)."""
    memoire = site / 'liens.json'
    avant = json.loads(memoire.read_text('utf8')) if memoire.exists() else {}
    voulues = {}
    for a in pieces:
        if re.fullmatch(r'[1-9]\d{0,8}', str(a['id'])):
            voulues[f"p/{a['id']}/"] = (carte_piece, a, a['title'], f"Chez {nom_boutique(a)}, sur ZANGO", f"?piece={a['id']}")
    for b in boutiques:
        if re.fullmatch(r'[0-9a-f-]{36}', b['id']):
            voulues[f"b/{b['id']}/"] = (carte_boutique, b, b['name'], f"Boutique de mode, {b.get('commune') or 'Abidjan'}", f"?boutique={b['id']}")
    # Une lecture vide alors qu'il y avait des pages : une panne, pas une fermeture générale. On ne touche à rien.
    if avant and not voulues:
        raise SystemExit('Rien à lire alors qu’il y avait des pages : on ne change rien.')
    apres, refaites = {}, 0
    for chemin, (carte, ligne, titre, phrase, vers) in voulues.items():
        dossier = site / chemin
        marque = hashlib.sha256(json.dumps([DESSIN, ligne], sort_keys=True).encode()).hexdigest()[:12]
        if avant.get(chemin) != marque or not (dossier / 'carte.jpg').exists():
            try:
                carte(ligne, dossier / 'carte.jpg')
            except Exception as e:
                print(chemin, 'pas dessinée :', type(e).__name__, str(e)[:200])
                if avant.get(chemin):
                    apres[chemin] = avant[chemin]  # l'ancienne page reste, on réessaiera
                continue
            refaites += 1
        (dossier / 'index.html').write_text(page(titre, phrase, chemin, f'{chemin}carte.jpg?v={marque}', vers), 'utf8')
        apres[chemin] = marque
    enlevees = 0
    for famille in ('p', 'b'):
        for dossier in (site / famille).glob('*'):
            if f'{famille}/{dossier.name}/' not in apres:
                shutil.rmtree(dossier)
                enlevees += 1
    memoire.write_text(json.dumps(apres, indent=0, sort_keys=True) + '\n', 'utf8')
    return refaites, enlevees


if __name__ == '__main__':
    site = Path(sys.argv[1]).resolve()
    pieces = lire('items?select=id,title,photos,shops(name)&status=in.(live,sold_out)&order=id')
    boutiques = lire('shops?select=id,name,commune,logo,cover&order=id')
    r, e = fabriquer(site, pieces, boutiques)
    print(f'{len(pieces)} pièces, {len(boutiques)} boutiques : {r} cartes dessinées, {e} pages enlevées.')
