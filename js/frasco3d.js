// ============================================================
// Frasco de esmalte 3D de Nácar, modelado solo con código (sin .glb).
// Misma receta que la lata de ALTURA y la botella de Kola: perfiles 2D girados en un torno
// (LatheGeometry). Se carga con import() recién cuando la clienta se acerca al probador.
// ============================================================
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

// Perfil del vidrio: [radio, altura], de abajo hacia arriba. Base gruesa, hombros redondos y cuello.
const PERFIL_VIDRIO = [
  [0, -0.62], [0.34, -0.62], [0.4, -0.6], [0.43, -0.55], [0.44, -0.45], [0.445, -0.1], [0.44, 0.12],
  [0.42, 0.2], [0.37, 0.27], [0.28, 0.31], [0.18, 0.33], [0.15, 0.36], [0.15, 0.42],
];
// El esmalte adentro: un poco más chico que el vidrio y llena hasta los hombros.
const PERFIL_ESMALTE = [
  [0, -0.52], [0.36, -0.52], [0.405, -0.47], [0.41, -0.1], [0.405, 0.12], [0.38, 0.18], [0.3, 0.23], [0, 0.23],
];
// Tapa alta y negra, apenas más angosta arriba, con el borde redondeado.
const PERFIL_TAPA = [
  [0, 0.38], [0.165, 0.38], [0.17, 0.4], [0.16, 1.0], [0.15, 1.04], [0.12, 1.06], [0, 1.06],
];

export function crearFrasco(lienzo, colorInicial, nombreInicial) {
  const esTactil = matchMedia('(pointer: coarse)').matches;
  const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = window.devicePixelRatio || 1;

  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: dpr < 2 });
  renderer.setPixelRatio(Math.min(dpr, esTactil ? 1.5 : 2)); // un celular 3x pintaría 9 veces más píxeles
  // Neutral y no ACES: ACES aclara y desatura, y el «Rojo cereza» salía coral. Aquí el color debe ser fiel.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);

  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; // reflejos de «estudio»
  pmrem.dispose();
  const camara = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

  const clave = new THREE.DirectionalLight(0xffffff, 0.9);
  clave.position.set(2.5, 4, 4);
  escena.add(clave);
  const contraluz = new THREE.PointLight(colorInicial, 5, 6); // el color del esmalte «sale» por detrás
  contraluz.position.set(-1.2, 0.6, -1.4);
  escena.add(contraluz);

  const lados = esTactil ? 40 : 72;
  const torno = (perfil) => new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), lados);

  // El vidrio va transparente y SIN escribir profundidad: así el esmalte de adentro se ve a través.
  const vidrio = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9, depthWrite: false,
  });
  // El reflejo del «estudio» aclara el color; un esmalte en su frasco se ve más profundo:
  // por eso el líquido va un 35 % más oscuro que el color de la uña.
  const tono = (hex) => new THREE.Color(hex).multiplyScalar(0.65);
  const esmalte = new THREE.MeshPhysicalMaterial({
    color: tono(colorInicial), roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.1, envMapIntensity: 0.22,
  });
  const laca = new THREE.MeshPhysicalMaterial({ color: 0x141012, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 });

  const frasco = new THREE.Group();
  const mEsmalte = new THREE.Mesh(torno(PERFIL_ESMALTE), esmalte);
  const mVidrio = new THREE.Mesh(torno(PERFIL_VIDRIO), vidrio);
  mVidrio.renderOrder = 2; // el vidrio se dibuja después del esmalte
  frasco.add(mEsmalte, mVidrio, new THREE.Mesh(torno(PERFIL_TAPA), laca));

  // Etiqueta: una franja curva pegada al vidrio, con la marca y el nombre del color.
  const etiquetaMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
  const etiqueta = new THREE.Mesh(
    new THREE.CylinderGeometry(0.452, 0.452, 0.3, 48, 1, true, -0.75, 1.5), // 1,5 rad de arco, centrado al frente
    etiquetaMat,
  );
  etiqueta.position.y = -0.2;
  etiqueta.renderOrder = 3;
  frasco.add(etiqueta);

  frasco.rotation.z = 0.1;
  escena.add(frasco);

  // Sombra falsa: un círculo difuminado (mucho más barato que sombras reales)
  const sombra = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.4),
    new THREE.MeshBasicMaterial({ map: texturaSombra(), transparent: true, depthWrite: false }),
  );
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = -0.66;
  escena.add(sombra);

  const anchoTex = esTactil ? 512 : 1024;
  function ponerEtiqueta(nombre) {
    etiquetaMat.map?.dispose();
    etiquetaMat.map = texturaEtiqueta(nombre, anchoTex, renderer);
    etiquetaMat.needsUpdate = true;
  }
  ponerEtiqueta(nombreInicial);

  // ---------- Encuadre: el frasco cabe entero sea el lienzo alto o ancho ----------
  function encuadrar(w, h) {
    camara.aspect = w / h;
    const mitad = THREE.MathUtils.degToRad(camara.fov / 2);
    const dV = 2.05 / 2 / Math.tan(mitad);
    const dH = 1.25 / 2 / (Math.tan(mitad) * camara.aspect);
    camara.position.set(0, 0.35, Math.max(dV, dH));
    camara.lookAt(0, 0.2, 0);
    camara.updateProjectionMatrix();
  }
  function ajustar() {
    const { clientWidth: w, clientHeight: h } = lienzo;
    if (!w || !h) return;
    renderer.setSize(w, h, false); // el tamaño en pantalla lo decide el CSS
    encuadrar(w, h);
  }
  new ResizeObserver(ajustar).observe(lienzo);
  ajustar();

  // ---------- Arrastrar para girar (de lado gira; de arriba abajo sigue el scroll: touch-action pan-y) ----------
  let giro = -0.3, velocidad = 0, arrastrando = false, xAnt = 0;
  const base = sinMovimiento ? 0 : 0.3;
  lienzo.addEventListener('pointerdown', (e) => { arrastrando = true; xAnt = e.clientX; lienzo.setPointerCapture(e.pointerId); });
  lienzo.addEventListener('pointermove', (e) => {
    if (!arrastrando) return;
    const dx = e.clientX - xAnt; xAnt = e.clientX;
    giro += dx * 0.014; velocidad = dx * 0.6;
  });
  const soltar = () => { arrastrando = false; };
  lienzo.addEventListener('pointerup', soltar);
  lienzo.addEventListener('pointercancel', soltar);

  const reloj = new THREE.Timer();
  function cuadro(t) {
    reloj.update(t);
    const dt = Math.min(reloj.getDelta(), 0.05);
    if (!arrastrando) { velocidad *= Math.exp(-dt * 3); giro += (base + velocidad) * dt; }
    frasco.rotation.y = giro;
    frasco.position.y = sinMovimiento ? 0 : Math.sin(reloj.getElapsed() * 1.2) * 0.035;
    renderer.render(escena, camara);
  }
  // Solo dibuja cuando se ve y la pestaña está activa (batería del celular)
  let visible = true;
  const bucle = () => renderer.setAnimationLoop(visible && !document.hidden ? cuadro : null);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; bucle(); }).observe(lienzo);
  document.addEventListener('visibilitychange', bucle);
  bucle();

  // ---------- API ----------
  // Giro rápido y el color cambia en pleno giro (como la lata de ALTURA).
  function ponerColor(hex, nombre) {
    contraluz.color.set(hex);
    const aplicar = () => { esmalte.color.copy(tono(hex)); ponerEtiqueta(nombre); };
    if (sinMovimiento) { aplicar(); return; }
    velocidad += 17;
    setTimeout(aplicar, 170);
  }

  // Foto quieta del frasco en un color (para los frascos desenfocados del fondo).
  const fotosHechas = new Map();
  function foto(hex) {
    if (fotosHechas.has(hex)) return fotosHechas.get(hex);
    const real = new THREE.Vector2(); renderer.getSize(real);
    const pr = renderer.getPixelRatio();
    const guardado = [esmalte.color.clone(), frasco.rotation.y, etiqueta.visible];
    renderer.setPixelRatio(1); renderer.setSize(220, 340, false); encuadrar(220, 340);
    esmalte.color.copy(tono(hex)); frasco.rotation.y = -0.5; etiqueta.visible = false;
    renderer.render(escena, camara);
    const url = lienzo.toDataURL('image/webp', 0.85); // leído justo después de dibujar
    esmalte.color.copy(guardado[0]); frasco.rotation.y = guardado[1]; etiqueta.visible = guardado[2];
    renderer.setPixelRatio(pr); renderer.setSize(real.x, real.y, false); encuadrar(real.x, real.y);
    renderer.render(escena, camara);
    fotosHechas.set(hex, url);
    return url;
  }

  return { ponerColor, foto };
}

function texturaEtiqueta(nombre, ancho, renderer) {
  const alto = Math.round(ancho * 0.3 / (0.452 * 1.5)); // misma proporción que la franja: no se estira
  const c = document.createElement('canvas');
  c.width = ancho; c.height = alto;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.shadowColor = 'rgba(0,0,0,0.35)';
  g.shadowBlur = ancho * 0.008;
  g.font = `italic 400 ${Math.round(alto * 0.5)}px "Bodoni Moda", serif`;
  g.fillText('Nácar', ancho / 2, alto * 0.4);
  g.font = `500 ${Math.round(alto * 0.13)}px Jost, sans-serif`;
  if ('letterSpacing' in g) g.letterSpacing = `${Math.round(alto * 0.04)}px`;
  g.fillText(nombre.toUpperCase(), ancho / 2, alto * 0.8);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function texturaSombra() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(60,30,25,0.55)');
  r.addColorStop(1, 'rgba(60,30,25,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
