// Genera img/compartir.jpg (vista previa de WhatsApp/TikTok) y apple-touch-icon.png.
// Uso: con el servidor local en marcha (py -m http.server 8731), node herramientas/generar_imagenes.js <ruta a playwright-core>
const { chromium } = require(process.argv[2]);
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  await p.goto('http://127.0.0.1:8731/herramientas/compartir.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('#og')).screenshot({ path: 'img/compartir.jpg', type: 'jpeg', quality: 86 });
  await (await p.$('#icono')).screenshot({ path: 'apple-touch-icon.png' });
  await b.close();
  console.log('listo: img/compartir.jpg y apple-touch-icon.png');
})();
