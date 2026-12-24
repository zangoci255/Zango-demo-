// Fabrique le fichier PNG d'une image à envoyer, à part : l'écran de l'app continue de bouger pendant ce temps.
// Appelé par lib/partage/image_png_web.dart. Reçoit les points (rouge, vert, bleu, transparence), rend le fichier.
onmessage = async ({ data: { points, largeur, hauteur } }) => {
  try {
    const toile = new OffscreenCanvas(largeur, hauteur);
    toile.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(points), largeur, hauteur), 0, 0);
    const png = await (await toile.convertToBlob({ type: 'image/png' })).arrayBuffer();
    postMessage(png, [png]);
  } catch (e) {
    postMessage(null); // l'app le fera elle-même
  }
};
