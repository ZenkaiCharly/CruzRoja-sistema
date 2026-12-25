// Las imágenes se reducen en el navegador antes de subirlas. Los PDF van tal cual.
export async function comprimirImagen(archivo, ladoMaximo = 1600, calidad = 0.75) {
  if (!archivo.type.startsWith('image/')) return archivo;
  const imagen = await createImageBitmap(archivo).catch(() => {
    throw new Error('No se pudo leer la imagen. Usá JPG o PNG.');
  });
  const escala = Math.min(1, ladoMaximo / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  const contexto = lienzo.getContext('2d');
  contexto.fillStyle = '#fff'; // JPG no tiene transparencia
  contexto.fillRect(0, 0, lienzo.width, lienzo.height);
  contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  const blob = await new Promise((resolve) => lienzo.toBlob(resolve, 'image/jpeg', calidad));
  if (!blob) throw new Error('No se pudo comprimir la imagen.');
  return new File([blob], archivo.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}
