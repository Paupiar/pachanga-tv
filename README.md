# Pachanga TV

**La tele de tu equipo, hecha con los móviles de la grada.**

Web que convierte los móviles de la gente que va a un partido en las cámaras de una retransmisión en directo. Funciona en el navegador, sin instalar nada.

- **Cámaras** (`/camara?sala=ID`): dos móviles en la grada escanean un QR y envían su cámara.
- **Realizador** (`/realizador`): un portátil ve las cámaras, elige cuál sale en directo, lleva el marcador (fútbol sala o vóley), mezcla el sonido y lanza repeticiones.
- **Espectadores** (`/ver?sala=ID`): la familia abre un enlace y ve la emisión ya montada.

Proyecto de la asignatura *Entornos para Desarrollo de Aplicaciones Multimedia Multiplataforma* (EDAMM), Máster MUTAV, UPV.

🔗 **Web publicada:** https://pachanga-tv.vercel.app
🎬 **Vídeo de presentación:** _pendiente: enlace de OneDrive_
📋 **Tablero de tareas:** https://trello.com/b/Pn1I00Xc/pachanga-tv-proyecto-edamm

## Capturas

| Realizador | Espectador |
|---|---|
| ![Panel del realizador](docs/capturas/realizador.png) | ![Vista del espectador](docs/capturas/espectador.png) |
| **Cámara** | **Repetición a cámara lenta** |
| ![Móvil emitiendo](docs/capturas/camara.png) | ![Repetición en la emisión](docs/capturas/repeticion.png) |

La app es la real; la imagen de las cámaras es un partido simulado. El mockup está en [docs/mockup](docs/mockup/).

## Cómo se usa

1. En el portátil, abre la web y pulsa **Soy el realizador**.
2. Con cada móvil, escanea el QR, acepta el aviso de privacidad, pulsa **Empezar** y ponlo en horizontal.
3. Pulsa **Copiar enlace para la familia** y envíalo. También se puede entrar en **Ver un partido** con el código de la sala.
4. Cambia de plano con un clic o con las teclas `1`–`9`. El resto de atajos está en **Atajos de teclado**, bajo el monitor.

Para instalarla: **Instalar la app** en la portada (Chrome y Edge) o **Compartir → Añadir a pantalla de inicio** (iPhone).

## Cómo arrancarlo

```bash
npm install
npm run dev
```

> ⚠️ En el móvil, la cámara solo funciona con **HTTPS**. Para probar con móviles usad la web publicada, no `http://192.168…`.

## Estructura

```
src/
  views/        Camara.jsx · Realizador.jsx · Espectador.jsx
  net/          conexiones PeerJS, reconexión y calidad (rol A)
  realizacion/  compositor, marcador y atajos en canvas (rol B)
  replay/       búfer de 5 s y repetición (rol C)
  audio/        mezclador Web Audio (rol C)
  ui/           estilos, componentes comunes e instalación (rol D)
public/         manifest, service worker e iconos (PWA)
docs/           mockup, capturas, guion del vídeo y resumen
```

## Tecnologías

| Parte | Tecnología |
|---|---|
| Vídeo de los móviles al portátil y del portátil a casa | WebRTC con PeerJS |
| Cambio de plano, marcador y repetición | Canvas (`captureStream`) |
| Mezcla de la pista y el comentarista | Web Audio |
| Calidad de cada conexión | `getStats` |
| Instalable como app | PWA (manifest y service worker) |
| Interfaz | React y Vite |

## Limitaciones

- El portátil envía un vídeo a cada espectador, así que hay un máximo de 5. Para más haría falta un servidor SFU.
- Si la red impide la conexión directa, el vídeo pasa por un servidor TURN gratuito con límite de datos.
- La repetición se guarda a 640 píxeles de ancho para gastar menos memoria.
- Sin conexión, la app instalada se abre, pero no se puede emitir ni ver.

## Equipo

| Rol | Persona |
|---|---|
| A · Conexiones | Pau Pia Ricart |
| B · Realización | Dazhan Hong |
| C · Repetición y audio | Jesús Caminero |
| D · Producto | Iris Diaz |

## Normas de trabajo

- `main` siempre funciona y se publica sola.
- Una rama por tarea (`a/qr-camara`, `b/marcador`…) y Pull Request revisado por otra persona.
- Nunca subir claves: van en `.env.local` o en las variables de entorno del hosting (ver `.env.example`).
