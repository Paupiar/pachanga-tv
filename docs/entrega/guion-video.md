# Guion del vídeo · Pachanga TV

**Duración: unos 8 minutos** (el enunciado pide entre 5 y 10). Cada persona habla al menos 1 minuto seguido, con su nombre y su rol en un rótulo.

| Bloque | Quién | Duración | Acaba en |
|---|---|---|---|
| 1 · El problema y la idea | Iris | 1:30 | 1:30 |
| 2 · Demo en directo | Los cuatro | 2:00 | 3:30 |
| 3 · Conexiones | Pau | 1:15 | 4:45 |
| 4 · Realización | Dazhan | 1:15 | 6:00 |
| 5 · Repetición y audio | Jesús | 1:15 | 7:15 |
| 6 · Producto y cierre | Iris | 0:45 | 8:00 |

El texto es una base: que cada uno lo diga con sus palabras. La demo está escrita para fútbol sala; si el partido es de vóley, sirve igual con un final de set 24-23.

## 1 · El problema y la idea — Iris (1:30)

**En pantalla:** grada de un pabellón → portada de la app → las tres láminas del mockup.

> Hola, somos Iris, Pau, Dazhan y Jesús, y esto es Pachanga TV.
>
> Es sábado y juega el equipo del barrio. En la grada hay cuatro familiares con el móvil en la mano. En casa, la abuela no ha podido ir, y lo único que va a ver son clips sueltos por WhatsApp. Un club pequeño no puede pagar cámaras ni una realización.
>
> Pero las cámaras ya están en la grada. Nuestra idea es unirlas. Dos móviles graban, un portátil hace de mesa de realización y la familia lo ve en directo con un enlace. Todo desde el navegador, sin cuentas y sin instalar nada.
>
> Son tres pantallas. La cámara tiene lo mínimo, porque quien graba está mirando el partido. El realizador lo tiene todo a la vista, porque va con prisa. Y el espectador solo tiene que darle a «Activar sonido». Vamos a verlo en un partido.

## 2 · Demo en directo — los cuatro (2:00)

**Montaje:** pantalla partida cuando se pueda: grada, portátil y móvil del espectador a la vez.

| Tiempo | Qué se ve | Quién lo cuenta |
|---|---|---|
| 0:00 | Un móvil escanea el QR, acepta el aviso y entra como Cam 1. Entra Cam 2. | Pau |
| 0:25 | El espectador abre el enlace y activa el sonido. | Iris |
| 0:40 | Empate a 2. Plano general. Cambio a la cámara de la portería con la tecla `2`. | Dazhan |
| 0:55 | **Gol.** Tecla `D`: el marcador pasa a 3-2 en la emisión. | Dazhan |
| 1:05 | Tecla `R`: cortinilla y repetición a cámara lenta, con el comentarista narrando. | Jesús |
| 1:25 | Vuelve sola al directo. Tecla `E`: estadísticas. | Jesús |
| 1:40 | La emisión en el móvil de casa: se ve y se oye todo ya montado. | Iris |

## 3 · Conexiones — Pau (1:15)

**En pantalla:** esquema móviles → portátil → espectadores; `src/net/enlace.js`; semáforo de calidad.

> Soy Pau y me he encargado de las conexiones. El vídeo viaja con WebRTC, usando PeerJS. El realizador crea una sala, y el QR lleva su código: el móvil lo escanea y llama al portátil.
>
> El portátil recibe las cámaras y envía una única señal, ya montada, a cada espectador. Por eso hay un máximo de cinco: cada uno gasta subida y procesador. Para llegar a más gente haría falta un servidor SFU.
>
> En un pabellón la red falla. Los dispositivos se mandan un latido cada dos segundos. Si en ocho no llega nada, damos la conexión por caída y reintentamos hasta diez veces. La cámara vuelve con su mismo nombre.
>
> Y si la red no deja conectar directamente, el vídeo pasa por un servidor TURN. Con getStats medimos los fotogramas, el bitrate y las pérdidas de cada cámara, y lo resumimos en un semáforo.

**Enseñar:** apagar la wifi de un móvil y ver cómo se reconecta.

## 4 · Realización — Dazhan (1:15)

**En pantalla:** panel del realizador; `src/realizacion/compositor.js`; ayuda de atajos.

> Soy Dazhan y me he encargado de la realización. El centro es el compositor: un canvas de 1280 por 720 que pinta la cámara elegida a 30 fotogramas por segundo. Con captureStream, ese canvas se convierte en el vídeo que se emite.
>
> Encima se pintan capas: el marcador, las estadísticas, el rótulo de repetición. Como van dentro de la imagen, el espectador no tiene que cargar nada más.
>
> Si el realizador cambia de pestaña, el navegador frena las animaciones. Por eso, en segundo plano pasamos a un temporizador y la emisión no se congela.
>
> El marcador sirve para fútbol sala, con reloj y partes, y para vóley, con puntos y sets. Los nombres y colores se editan en el panel. Y para no perder la jugada hay atajos en la mano izquierda: D y F suman, C y V restan, R repite.

**Enseñar:** cambiar el nombre y el color de un equipo y que se vea en la emisión.

## 5 · Repetición y audio — Jesús (1:15)

**En pantalla:** repetición en marcha; `src/replay/buffer.js`; faders y vúmetros.

> Soy Jesús y me he encargado de la repetición y el audio. De cada cámara guardamos siempre los últimos cinco segundos en la memoria del portátil: entra un fotograma nuevo y sale el más viejo. Así podemos repetir desde la portería aunque en directo saliera el plano general.
>
> Cada fotograma lleva la hora a la que se grabó. Al repetir, elegimos el que toca por tiempo, y la cámara lenta va siempre a la mitad de velocidad aunque el portátil vaya justo.
>
> El sonido se mezcla con Web Audio. Hay dos fuentes: el micro de una cámara, para el ambiente, y el del portátil, para el comentarista. Cada una tiene su fader y su vúmetro, y un limitador evita que la suma sature.
>
> El realizador no oye la mezcla a propósito: si sonara por los altavoces, el micro la recogería y habría eco.

**Enseñar:** mover un fader y que se note en el sonido del vídeo.

## 6 · Producto y cierre — Iris (0:45)

**En pantalla:** instalar la app; casilla de consentimiento; Trello y Git; los cuatro.

> Pachanga TV se puede instalar como una app, porque es una PWA. Y la privacidad va por delante: la cámara no se enciende hasta aceptar el aviso, el vídeo viaja cifrado y no se guarda en ningún servidor.
>
> Nos hemos organizado con un tablero de Trello y ramas de Git con pull request. El siguiente paso sería un servidor para llegar a más espectadores. Pachanga TV: la tele de tu equipo, hecha con los móviles de la grada. Gracias.

## Tomas que hay que grabar

- [ ] La grada y la pista, sin menores ni personas que no hayan dado permiso
- [ ] Un móvil escaneando el QR y entrando como cámara
- [ ] Pantalla del realizador durante el partido (captura de pantalla con sonido)
- [ ] Móvil del espectador en otra red
- [ ] Un gol completo: jugada, marcador, repetición y vuelta al directo
- [ ] Reconexión: wifi apagada y encendida en un móvil
- [ ] Instalación de la PWA
- [ ] Intervención de cada persona, de al menos 1 minuto

## Antes de subirlo

- [ ] Dura entre 5 y 10 minutos
- [ ] Cada persona habla al menos 1 minuto
- [ ] Se ve la app funcionando y se entiende el sonido
- [ ] El enlace de OneDrive se abre en una ventana de incógnito
- [ ] El enlace está en el PDF y en el README
