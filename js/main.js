// Nácar Nail Studio — la mano probador.
// Las uñas se pintan en vivo: img/unas.png guarda la LUZ del esmalte (gris) y la
// FORMA de las uñas (canal alfa). Para cada color: color × luz + un poco de blanco
// en los reflejos. Es la misma idea que el teñido de las poleras de Uyu.

const NUMERO_WHATSAPP = ''; // vacío: WhatsApp pregunta a quién enviarlo (demo)

const COLORES = [
  { nombre: 'Rojo cereza',  hex: '#C8102E', acabado: 'Semipermanente', precio: 80 },
  { nombre: 'Nude rosado',  hex: '#E1B4AA', acabado: 'Semipermanente', precio: 80 },
  { nombre: 'Rosa chicle',  hex: '#E85A8C', acabado: 'Semipermanente', precio: 80 },
  { nombre: 'Coral',        hex: '#F06A4F', acabado: 'Esmaltado tradicional', precio: 40 },
  { nombre: 'Lila',         hex: '#AA8CD7', acabado: 'Semipermanente', precio: 80 },
  { nombre: 'Verde jade',   hex: '#468264', acabado: 'Semipermanente', precio: 80 },
  { nombre: 'Azul noche',   hex: '#19285F', acabado: 'Semipermanente', precio: 80 },
  { nombre: 'Vino',         hex: '#6B1A2A', acabado: 'Uñas en gel', precio: 150 },
  { nombre: 'Caramelo',     hex: '#A8643C', acabado: 'Esmaltado tradicional', precio: 40 },
  { nombre: 'Negro laca',   hex: '#19161A', acabado: 'Uñas en gel', precio: 150 },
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
  document.querySelector('.probador').style.setProperty('--esmalte', c.hex);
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

// «Nácar» letra por letra: cada letra sube desde la ranura con un pequeño giro.
function animarTitulo() {
  if (!window.gsap || !window.SplitText || sinMovimiento.matches) return;
  gsap.registerPlugin(SplitText);
  const palabra = document.querySelector('.titulo > .linea .palabra');
  document.documentElement.classList.add('con-split');
  const { chars } = SplitText.create(palabra, { type: 'chars', charsClass: 'char', aria: 'auto' });
  gsap.set(chars, { yPercent: 118, rotate: 9, transformOrigin: '0% 100%' }); // mismo cuadro: no parpadea
  gsap.to(chars, { yPercent: 0, rotate: 0, duration: 1.15, ease: 'expo.out', stagger: 0.065, delay: 0.08 });
}

// ---------- Portada: entrada y vitrina de diseños ----------
const DISENOS = ['Francesa', 'Cromo perla', 'Florcitas', 'Baby boomer', 'Rojo clásico'];

function iniciarPortada() {
  const raiz = document.documentElement;
  const primera = document.querySelector('.vitrina img');
  let arranco = false;
  const arrancar = () => requestAnimationFrame(() => {
    if (arranco) return;
    arranco = true;
    animarTitulo();               // se divide DESPUÉS de cargar la fuente (si no, las letras miden mal)
    raiz.classList.add('listo');
  });
  Promise.all([
    primera.decode().catch(() => {}),
    document.fonts ? document.fonts.ready : Promise.resolve(),
  ]).then(arrancar);
  setTimeout(arrancar, 1500); // por si algo tarda: nunca dejar la portada vacía

  if (sinMovimiento.matches) return; // sin rotación automática
  const fotos = [...document.querySelectorAll('.vitrina img:not(.puno-portada)')];
  const vitrina = document.querySelector('.vitrina');
  const nombre = document.querySelector('#diseno-portada');
  let k = 0, visible = true, temporizador = null;
  // abierta (diseño k) → puño → abierta (diseño k+1): el cambio se esconde en el puño
  const siguiente = async () => {
    if (!visible || document.hidden) return;
    raiz.classList.add('quieta');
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
  setTimeout(() => { temporizador = setInterval(siguiente, 3000); }, 3000);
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
cargarLuz();
