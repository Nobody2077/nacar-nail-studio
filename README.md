# Nácar Nail Studio · Prueba tu color

**[Ver la demo en vivo →](https://nobody2077.github.io/nacar-nail-studio/)**

Página para un salón de uñas **inventado** de La Paz. La clienta prueba colores de esmalte sobre una mano,
mira cómo se pinta una manicura paso a paso y reserva por WhatsApp con el color ya escrito en el mensaje.

![Portada: «Nác» y «ar» separados por una ventana con forma de uña que muestra la mano](docs/capturas/portada.jpg)

## La portada: una uña que se abre

Entre la C y la A aparece una raya fina. La raya se abre en una rendija, después en un círculo y al final en
una **ventana con forma de uña almendra**, que separa las letras. Adentro, la mano se cierra en puño y se abre
con otro diseño cada 3 segundos.

![Cinco momentos de la intro: letras, raya, rendija, círculo y uña](docs/capturas/intro.jpg)

## El probador: el color inunda la página

Al tocar un color, un panel lo lleva de derecha a izquierda por toda la sección, el nombre gigante cambia detrás
de la mano y las uñas se pintan mientras la mano se cierra y se vuelve a abrir. Al lado, un **frasco de esmalte
en 3D** da un giro y cambia de color en pleno giro. También se puede girar con el dedo.

![Probador en la computadora con el color Azul noche](docs/capturas/probador.jpg)

## En el celular

![Cuatro pantallas de celular: portada, paso a paso, Rojo cereza y Rosa chicle](docs/capturas/celular.jpg)

## Cómo está hecho

**Uñas pintadas con código, no 10 fotos.**
- `img/unas.png` guarda la **luz** del esmalte (en gris) y la **forma** de las uñas (en el canal alfa).
- Para cada color, un canvas calcula `color × luz + reflejo`. Agregar un color es una línea en `COLORES` ([`js/main.js`](js/main.js)).

**Paso a paso con el scroll (GSAP ScrollTrigger).**
- La sección queda fija y el scroll pinta la uña desde la cutícula hasta la punta.
- `img/unas-avance.png` guarda, para cada píxel, cuánto le falta a la uña de la cutícula a la punta.

**La intro, solo con propiedades que mueve la tarjeta gráfica.**
- La ventana siempre mide lo mismo: se descubre con `clip-path`, y las letras se separan con `transform`.
- GSAP anima números en un objeto y el `clip-path` se arma en cada cuadro, porque el navegador «normaliza»
  el texto de un `clip-path` y GSAP ya no puede emparejar los números.

**El frasco 3D está modelado con código** ([`js/frasco3d.js`](js/frasco3d.js)).
- Vidrio, esmalte y tapa son perfiles 2D girados en un torno (`LatheGeometry`); la etiqueta se dibuja en un canvas.
- Three.js se descarga **solo cuando el probador está cerca** (`import()` + `IntersectionObserver`): quien
  solo mira la portada no gasta esos datos.
- Los frascos desenfocados del fondo son **fotos del mismo frasco 3D**, tomadas una vez por color.
- Deja de dibujar cuando no se ve. Si no hay WebGL, la página funciona igual, sin el frasco.

**Para todos.**
- Respeta `prefers-reduced-motion`: sin intro, sin barrido y sin giros; el color cambia directo.
- Los colores se eligen con el teclado (flechas) y un lector de pantalla anuncia el color aplicado.
- Scroll suave con Lenis, sincronizado con GSAP en un solo motor de cuadros.

**Sin dependencias externas.** GSAP, Lenis, Three.js y las fuentes van dentro del repo. No hay build.

## Créditos

- Ideas de movimiento tomadas de dos diseños gratuitos de [MotionSites](https://motionsites.ai):
  **Wild Pill** (la raya entre letras que se abre en una ventana) y **Smoothie Slider** (el color que inunda la
  pantalla con la palabra gigante detrás del producto). Marca, textos, colores, imágenes y frasco son propios.
- [GSAP](https://gsap.com) (licencia estándar sin costo) · [Lenis](https://lenis.darkroom.engineering) (MIT) ·
  [Three.js](https://threejs.org) (MIT) · [Bodoni Moda](https://fonts.google.com/specimen/Bodoni+Moda) y
  [Jost](https://fonts.google.com/specimen/Jost) (SIL OFL).

*Nácar Nail Studio es una marca inventada para portafolio. Las sucursales, los precios y las direcciones son de ejemplo.*
