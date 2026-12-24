// Fabrique le fichier d'une image (PNG à envoyer, JPEG d'une pièce), à part : l'écran de l'app continue de bouger pendant ce temps.
// Appelé par lib/services/image_a_part_web.dart. Reçoit les points (rouge, vert, bleu, transparence), rend le fichier.
onmessage = async ({ data: { points, largeur, hauteur, type, qualite } }) => {
  try {
    const toile = new OffscreenCanvas(largeur, hauteur);
    toile.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(points), largeur, hauteur), 0, 0);
    const fichier = await toile.convertToBlob({ type, quality: qualite });
    if (fichier.type !== type) throw 0; // ce navigateur ne sait pas faire ce format : il aurait rendu autre chose
    const octets = await fichier.arrayBuffer();
    postMessage(octets, [octets]);
  } catch (e) {
    postMessage(null); // l'app le fera elle-même
  }
};
