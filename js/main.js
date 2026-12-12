// Nácar Nail Studio — la mano probador.
// Las uñas se pintan en vivo: img/unas.png guarda la LUZ del esmalte (gris) y la
// FORMA de las uñas (canal alfa). Para cada color: color × luz + un poco de blanco
// en los reflejos. Es la misma idea que el teñido de las poleras de Uyu.

const NUMERO_WHATSAPP = ''; // vacío: WhatsApp pregunta a quién enviarlo (demo)

const COLORES = [
  { palabra: 'Cereza', nombre: 'Rojo cereza',  hex: '#C8102E', acabado: 'Semipermanente', precio: 80 },
  { palabra: 'Nude', nombre: 'Nude rosado',  hex: '#E1B4AA', acabado: 'Semipermanente', precio: 80 },
  { palabra: 'Chicle', nombre: 'Rosa chicle',  hex: '#E85A8C', acabado: 'Semipermanente', precio: 80 },
  { palabra: 'Coral', nombre: 'Coral',        hex: '#F06A4F', acabado: 'Esmaltado tradicional', precio: 40 },
  { palabra: 'Lila', nombre: 'Lila',         hex: '#AA8CD7', acabado: 'Semipermanente', precio: 80 },
  { palabra: 'Jade', nombre: 'Verde jade',   hex: '#468264', acabado: 'Semipermanente', precio: 80 },
  { palabra: 'Noche', nombre: 'Azul noche',   hex: '#19285F', acabado: 'Semipermanente', precio: 80 },
  { palabra: 'Vino', nombre: 'Vino',         hex: '#6B1A2A', acabado: 'Uñas en gel', precio: 150 },
  { palabra: 'Caramelo', nombre: 'Caramelo',     hex: '#A8643C', acabado: 'Esmaltado tradicional', precio: 40 },
  { palabra: 'Laca', nombre: 'Negro laca',   hex: '#19161A', acabado: 'Uñas en gel', precio: 150 },
];

const $ = (s) => document.querySelector(s);
const lienzo = $('.lienzo');
const canvas = $('.unas');
const ctx = canvas.getContext('2d');
const muestras = $('#muestras');
const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');

let luz = null;          // ImageData de img/unas.png
let actual = 0;
let animando = false;
let pendiente = null;    // si tocan otro color durante la animación, se aplica el último

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

function hexARgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function pintar(hex) {
  if (!luz) return;
  const [r, g, b] = hexARgb(hex);
  const fuera = ctx.createImageData(luz.width, luz.height);
  const src = luz.data, dst = fuera.data;
  for (let i = 0; i < src.length; i += 4) {
    const a = src[i + 3];
    if (!a) continue;
    const s = (src[i] / 255) * 2.2;                 // 1 = tono medio del esmalte
    const brillo = Math.max(s - 1.3, 0) * 120;       // reflejos hacia blanco
    dst[i]     = Math.min(255, r * s + brillo);
    dst[i + 1] = Math.min(255, g * s + brillo);
    dst[i + 2] = Math.min(255, b * s + brillo);
    dst[i + 3] = a;
  }
  ctx.putImageData(fuera, 0, 0);
}

function mostrarTexto(c) {
  cambiarTexto($('#nombre-color span'), c.nombre);
  $('#acabado').textContent = c.acabado;
  $('#precio').textContent = c.precio;
  $('#anuncio').textContent = `Color ${c.nombre} aplicado`;
  const msg = `Hola Nácar, quiero reservar: ${c.acabado.toLowerCase()} color ${c.nombre}.`;
  $('#reservar').href = enlaceWhatsApp(msg);
}

// Cambia un texto con salida hacia arriba y entrada desde abajo (con blur suave).
function cambiarTexto(span, nuevo) {
  if (!span || span.textContent === nuevo) return;
  if (sinMovimiento.matches) { span.textContent = nuevo; return; }
  span.classList.add('sale');
  setTimeout(() => {
    span.textContent = nuevo;
    span.classList.remove('sale');
    span.classList.add('entra');
    span.getBoundingClientRect();         // fuerza el estilo inicial antes de animar
    span.classList.remove('entra');
  }, 200);
}

// ---------- La inundación de color (receta «Smoothie Slider» de MotionSites, adaptada) ----------
const probador = $('.probador');
const inundacion = $('.inundacion');
const palabra = $('.palabra-gigante span');

// Mezcla dos colores hex: el fondo pastel es el esmalte diluido en el nude de la marca.
function mezclar(hex, con, cuanto) {
  const a = hexARgb(hex), b = hexARgb(con);
  return '#' + a.map((v, i) => Math.round(v * cuanto + b[i] * (1 - cuanto)).toString(16).padStart(2, '0')).join('');
}
const fondoDe = (c) => mezclar(c.hex, '#F7EDE8', 0.3);

function ponerColorSala(c) {
  probador.style.setProperty('--fondo', fondoDe(c));
  probador.style.setProperty('--esmalte', c.hex);
  probador.style.setProperty('--letras', String(c.palabra.length));
}

// El color nuevo entra como un panel que barre de derecha a izquierda; la palabra vieja se va a
// la izquierda y la nueva llega desde la derecha (parallax: se mueven distinto que el panel).
async function inundar(c) {
  cambiarPalabra(c);
  if (sinMovimiento.matches || !inundacion.animate) { ponerColorSala(c); return; }
  inundacion.style.backgroundColor = fondoDe(c);
  const barrido = inundacion.animate(
    [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)' }],
    { duration: 620, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' },
  );
  setTimeout(() => probador.style.setProperty('--esmalte', c.hex), 260); // la palabra nueva ya llega con su color
  await barrido.finished.catch(() => {});
  ponerColorSala(c);      // el fondo de la sección pasa a ser el nuevo...
  barrido.cancel();       // ...y el panel vuelve a esconderse sin que se note
}

function cambiarPalabra(c) {
  if (!palabra || palabra.textContent === c.palabra) return;
  if (sinMovimiento.matches) { palabra.textContent = c.palabra; return; }
  palabra.classList.add('sale');
  setTimeout(() => {
    probador.style.setProperty('--letras', String(c.palabra.length));
    palabra.textContent = c.palabra;
    palabra.classList.remove('sale');
    palabra.classList.add('entra');
    palabra.getBoundingClientRect();     // fuerza el estilo inicial antes de animar
    palabra.classList.remove('entra');
  }, 300);
}

// ---------- Frasco 3D: Three.js se descarga solo cuando el probador está cerca (ahorra datos) ----------
let frasco = null;
const frascosFondo = document.querySelectorAll('.frasco-fondo');
function ponerFrascosFondo(c) {
  if (!frasco) return;
  const url = frasco.foto(c.hex);
  frascosFondo.forEach((img) => { img.src = url; });
}
function cargarFrasco() {
  const lienzo3d = $('.frasco3d');
  if (!lienzo3d) return;
  let pedido = false;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting || pedido) return;
    pedido = true; io.disconnect();
    try {
      // la etiqueta del frasco usa las fuentes de la página: esperar a que estén
      await Promise.all([document.fonts?.load('italic 400 40px "Bodoni Moda"'), document.fonts?.load('500 20px Jost')]);
      const { crearFrasco } = await import('./frasco3d.js');
      const c = COLORES[actual];
      frasco = crearFrasco(lienzo3d, c.hex, c.nombre);
      ponerFrascosFondo(c);
    } catch (err) {
      console.warn('Sin frasco 3D (¿sin WebGL?)', err);
      lienzo3d.classList.add('sin-3d');
    }
  }, { rootMargin: '900px 0px' });
  io.observe(lienzo3d);
}

function enlaceWhatsApp(texto) {
  return `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

async function elegir(i) {
  if (i === actual && !animando) return;
  marcar(i);
  if (animando) { pendiente = i; return; }
  animando = true;
  let destino = i;
  while (destino !== null) {
    pendiente = null;
    const c = COLORES[destino];
    inundar(c);
    frasco?.ponerColor(c.hex, c.nombre);
    if (sinMovimiento.matches) {
      pintar(c.hex);
    } else {
      lienzo.classList.add('cerrada');   // la mano se cierra
      await espera(280);
      pintar(c.hex);                      // cambio escondido en el puño
      await espera(140);
      lienzo.classList.remove('cerrada'); // y se abre con el color nuevo
      mostrarTexto(c);                    // el nombre entra mientras la mano se abre
      await espera(260);
    }
    if (sinMovimiento.matches) mostrarTexto(c);
    actual = destino;
    setTimeout(() => ponerFrascosFondo(c), 450); // los frascos del fondo cambian cuando el barrido terminó
    destino = pendiente;
  }
  animando = false;
}

function marcar(i) {
  muestras.querySelectorAll('.muestra').forEach((b, j) => {
    b.setAttribute('aria-checked', String(j === i));
    b.tabIndex = j === i ? 0 : -1;
  });
  // en el celular la fila se desliza: centrar el color elegido para que no quede cortado
  // (solo la fila, en horizontal: scrollIntoView movería también la página)
  const b = muestras.children[i];
  if (b && muestras.scrollWidth > muestras.clientWidth) {
    muestras.scrollTo({ left: b.offsetLeft - (muestras.clientWidth - b.offsetWidth) / 2, behavior: sinMovimiento.matches ? 'auto' : 'smooth' });
  }
}

function crearMuestras() {
  COLORES.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'muestra';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', c.nombre);
    b.title = c.nombre;
    b.style.backgroundColor = c.hex;
    b.addEventListener('click', () => elegir(i));
    muestras.append(b);
  });
  // flechas del teclado dentro del grupo de radios
  muestras.addEventListener('keydown', (e) => {
    const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!paso) return;
    e.preventDefault();
    const marcado = [...muestras.children].findIndex((b) => b.getAttribute('aria-checked') === 'true');
    const sig = (marcado + paso + COLORES.length) % COLORES.length;
    muestras.children[sig].focus();
    elegir(sig);
  });
  marcar(0);
}

// Cada tarjeta de diseño se descubre (cortina) la primera vez que entra en pantalla.
function revelarTarjetas() {
  const tarjetas = document.querySelectorAll('.tarjeta');
  if (!('IntersectionObserver' in window)) { tarjetas.forEach((x) => x.classList.add('visible')); return; }
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } });
  }, { threshold: 0.25 });
  tarjetas.forEach((x) => io.observe(x));
}

function enlacesSucursales() {
  document.querySelectorAll('[data-diseno]').forEach((a) => {
    a.href = enlaceWhatsApp(`Hola Nácar, quiero reservar el diseño ${a.dataset.diseno}.`);
  });
  document.querySelectorAll('[data-sucursal]').forEach((a) => {
    a.href = enlaceWhatsApp(`Hola Nácar, quiero reservar una cita en la sucursal ${a.dataset.sucursal}.`);
  });
}

function cargarLuz() {
  const img = new Image();
  img.onload = () => {
    const tmp = document.createElement('canvas');
    tmp.width = img.naturalWidth; tmp.height = img.naturalHeight;
    const t = tmp.getContext('2d', { willReadFrequently: true });
    t.drawImage(img, 0, 0);
    try {
      luz = t.getImageData(0, 0, tmp.width, tmp.height);
      pintar(COLORES[actual].hex);
    } catch (err) {
      // abierto como file:// el navegador bloquea leer píxeles; usar un servidor local
      console.warn('No se pudo leer img/unas.png (¿abierto como file://?)', err);
    }
  };
  img.src = 'img/unas.png';
}

// ---------- Scroll suave con Lenis, sincronizado con GSAP (receta de la skill oficial de Lenis) ----------
// Un solo «motor» de cuadros: el ticker de GSAP mueve a Lenis, y Lenis avisa a ScrollTrigger.
let lenis = null;
function iniciarLenis() {
  if (!window.Lenis || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.1 }); // respectReducedMotion queda en true
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((tiempo) => lenis.raf(tiempo * 1000)); // GSAP da segundos, Lenis quiere ms
  gsap.ticker.lagSmoothing(0); // sin esto el pincel se atrasa respecto al scroll
}

// ---------- Portada: NÁC|AR (idea de «Wild Pill», MotionSites) ----------
// 1) las letras suben desde una ranura; 2) entre la C y la A aparece una raya;
// 3) la raya se abre en una rendija, luego un círculo y al final una ventana con forma de uña;
// 4) dentro aparece la mano. Al terminar se pone .abierta (el estado de reposo, definido en el CSS).
const DISENOS = ['Francesa', 'Cromo perla', 'Florcitas', 'Baby boomer', 'Rojo clásico'];

function abrirPortada() {
  const portada = document.querySelector('.portada');
  const ventana = portada.querySelector('.ventana');
  const abrir = () => portada.classList.add('abierta');
  if (!window.gsap || !window.SplitText || sinMovimiento.matches) { abrir(); return; }
  gsap.registerPlugin(SplitText);

  // La ventana SIEMPRE mide lo mismo: solo se va descubriendo con clip-path, y las letras se separan
  // con transform. Animar width/height obligaría a recalcular toda la página en cada cuadro (skill
  // review-animations: solo transform, opacity y clip-path).
  portada.classList.add('abierta');                      // medir el estado final sin pintarlo
  const W = ventana.offsetWidth, H = ventana.offsetHeight;
  portada.classList.remove('abierta');
  const em = parseFloat(getComputedStyle(portada.querySelector('.rotulo')).fontSize);
  const raya = em * 0.62, circulo = raya * 1.15;
  // recorte centrado de ancho w y alto h, con esquinas en píxeles (el % de «round» no sirve aquí)
  const recorte = (w, h, rx, arriba, abajo) =>
    `inset(${(H - h) / 2}px ${(W - w) / 2}px ${(H - h) / 2}px ${(W - w) / 2}px round ${rx}px ${rx}px ${rx}px ${rx}px / ${arriba}px ${arriba}px ${abajo}px ${abajo}px)`;
  const [izq, der] = portada.querySelectorAll('.letras');

  // GSAP no anima bien un clip-path escrito como texto (el navegador lo «normaliza» y los números ya
  // no coinciden). Por eso animamos NÚMEROS en un objeto y armamos el clip-path en cada cuadro.
  const forma = { w: 2, h: 0, rx: 1, arriba: 1, abajo: 1 };
  const dibujar = () => {
    ventana.style.clipPath = recorte(forma.w, forma.h, forma.rx, forma.arriba, forma.abajo);
    const x = (W - forma.w) / 2;              // las letras se acercan al hueco lo que le falta a la ventana
    izq.style.transform = `translateX(${x}px)`;
    der.style.transform = `translateX(${-x}px)`;
  };

  const { chars } = SplitText.create(portada.querySelectorAll('.letras .txt'), { type: 'chars', charsClass: 'char' });
  // el CSS esconde las mitades hasta que llega el JS; ahora las esconden las letras una por una
  // (se escribe a mano: GSAP no escribe translateY(0) porque es el valor por defecto)
  portada.querySelectorAll('.letras .txt').forEach((el) => { el.style.transform = 'none'; });
  gsap.set(chars, { yPercent: 118, rotate: 9, transformOrigin: '0% 100%' });
  gsap.set(ventana, { backgroundColor: '#4A3530' });
  dibujar();

  const tl = gsap.timeline({
    delay: 0.1,
    onComplete: () => {
      abrir();
      gsap.set([ventana, izq, der, '.vitrina'], { clearProps: 'all' });
    },
  });
  const paso = (vars, d, ease, pos) => tl.to(forma, { ...vars, duration: d, ease, onUpdate: dibujar }, pos);
  tl.to(chars, { yPercent: 0, rotate: 0, duration: 1.05, ease: 'expo.out', stagger: 0.06 });
  paso({ h: raya }, 0.35, 'power3.out', 0.75);                                          // la raya se dibuja
  paso({ w: 12, rx: 6, arriba: 6, abajo: 6 }, 0.22, 'power2.inOut');                    // rendija
  paso({ w: circulo, h: circulo, rx: circulo / 2, arriba: circulo / 2, abajo: circulo / 2 }, 0.3, 'power3.inOut'); // círculo
  paso({ w: W, h: H, rx: W / 2, arriba: H * 0.62, abajo: H * 0.38 }, 0.95, 'expo.inOut'); // uña: punta arriba, base ancha
  tl.to(ventana, { backgroundColor: '#EAD3C9', duration: 0.6, ease: 'power2.out' }, '<0.2')
    .fromTo('.vitrina', { opacity: 0, scale: 1.18, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.9, ease: 'power3.out' }, '-=0.55')
    .add(abrir, '-=0.5');   // los textos de abajo entran mientras la mano se asienta
  setTimeout(abrir, 4500);  // red de seguridad: nunca dejar la portada cerrada
}

function iniciarPortada() {
  let arranco = false;
  const arrancar = () => requestAnimationFrame(() => {
    if (arranco) return;
    arranco = true;
    abrirPortada();                // se divide DESPUÉS de cargar la fuente (si no, las letras miden mal)
  });
  Promise.all([
    document.querySelector('.vitrina img').decode().catch(() => {}),
    document.fonts ? document.fonts.ready : Promise.resolve(),
  ]).then(arrancar);
  setTimeout(arrancar, 1500);

  if (sinMovimiento.matches) return; // sin rotación automática
  const fotos = [...document.querySelectorAll('.vitrina img:not(.puno-portada)')];
  const vitrina = document.querySelector('.vitrina');
  const nombre = document.querySelector('#diseno-portada');
  let k = 0, visible = true, temporizador = null;
  // abierta (diseño k) → puño → abierta (diseño k+1): el cambio se esconde en el puño
  const siguiente = async () => {
    if (!visible || document.hidden) return;
    vitrina.classList.add('cerrada');
    await espera(340);
    fotos[k].classList.remove('activa');
    k = (k + 1) % fotos.length;
    fotos[k].classList.add('activa');
    await espera(160);
    vitrina.classList.remove('cerrada');
    cambiarTexto(nombre, DISENOS[k]);
  };
  // solo rota mientras la portada se ve (ahorra batería y datos)
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 })
    .observe(document.querySelector('.portada'));
  setTimeout(() => { temporizador = setInterval(siguiente, 3000); }, 4200);
}

// ---------- Manicura paso a paso: el scroll pinta las uñas (GSAP ScrollTrigger) ----------
// img/unas-avance.png guarda, para cada píxel de uña, cuánto falta de la cutícula (0) a la punta (1).
function cargarDatos(src) {
  return new Promise((ok, mal) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0);
      try { ok(x.getImageData(0, 0, c.width, c.height)); } catch (e) { mal(e); }
    };
    img.onerror = mal;
    img.src = src;
  });
}

const limitar = (v) => Math.min(1, Math.max(0, v));

async function iniciarRitual() {
  const seccion = document.querySelector('.ritual');
  if (!seccion) return;
  const lienzoR = seccion.querySelector('.unas-ritual');
  const cx = lienzoR.getContext('2d');
  const pasos = [...seccion.querySelectorAll('.paso')];
  const barra = seccion.querySelector('.ritual-barra span');
  let luzR, avance;
  try {
    [luzR, avance] = await Promise.all([cargarDatos('img/unas.png'), cargarDatos('img/unas-avance.png')]);
  } catch (e) { console.warn('Ritual sin datos (¿file://?)', e); return; }

  const [r, g, b] = hexARgb('#C8102E');
  const salida = cx.createImageData(luzR.width, luzR.height);
  let pasoActual = -1;

  // p de 0 a 1: forma → primera capa (barrido) → segunda capa (cuerpo) → brillo
  function dibujar(p) {
    const capa1 = limitar((p - 0.2) / 0.35);   // el barrido de color
    const capa2 = limitar((p - 0.55) / 0.2);   // el color gana cuerpo
    const brillo = limitar((p - 0.75) / 0.2);  // aparece el reflejo del top coat
    const L = luzR.data, T = avance.data, D = salida.data;
    const frente = capa1 * 1.1;                 // pasa un poco de 1 para cubrir la punta entera
    for (let i = 0; i < L.length; i += 4) {
      const a = L[i + 3];
      if (!a) { D[i + 3] = 0; continue; }
      const t = T[i] / 255;
      const cubre = limitar((frente - t) / 0.08); // borde suave del pincel
      if (!cubre) { D[i + 3] = 0; continue; }
      const s = (L[i] / 255) * 2.2;
      const sombra = 1 + (s - 1) * (0.45 + 0.55 * brillo); // sin top coat la laca se ve más mate
      const reflejo = Math.max(s - 1.3, 0) * 120 * brillo;
      D[i]     = Math.min(255, r * sombra + reflejo);
      D[i + 1] = Math.min(255, g * sombra + reflejo);
      D[i + 2] = Math.min(255, b * sombra + reflejo);
      D[i + 3] = a * cubre * (0.7 + 0.3 * capa2);
    }
    cx.putImageData(salida, 0, 0);
    const n = p < 0.2 ? 0 : p < 0.55 ? 1 : p < 0.75 ? 2 : 3;
    if (n !== pasoActual) {
      pasos.forEach((el, j) => el.classList.toggle('activo', j === n));
      pasoActual = n;
    }
    if (barra) barra.style.transform = `scaleX(${p})`;
  }

  const sinGsap = !window.gsap || !window.ScrollTrigger;
  if (sinGsap || sinMovimiento.matches) {
    dibujar(1);
    pasos.forEach((el) => el.classList.add('activo'));
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  const estado = { p: 0 };
  dibujar(0);
  gsap.to(estado, {
    p: 1,
    ease: 'none',
    onUpdate: () => dibujar(estado.p),
    scrollTrigger: {
      trigger: seccion,
      start: 'top top',
      end: '+=220%',   // 2,2 pantallas de scroll para toda la manicura
      pin: true,
      scrub: 0.6,      // el pincel «alcanza» al dedo con un poco de suavidad
    },
  });
}

iniciarLenis();
iniciarPortada();
iniciarRitual();
crearMuestras();
enlacesSucursales();
revelarTarjetas();
mostrarTexto(COLORES[0]);
ponerColorSala(COLORES[0]);
cargarLuz();
cargarFrasco();
