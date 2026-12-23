# Pachanga TV

**La tele de tu equipo, hecha con los móviles de la grada.**

Web que convierte los móviles de la gente que va a un partido en las cámaras de una retransmisión en directo. Funciona en el navegador, sin instalar nada.

- **Cámaras** (`/camara?sala=ID`): dos móviles en la grada escanean un QR y envían su cámara.
- **Realizador** (`/realizador`): un portátil ve las cámaras, elige cuál sale en directo, suma los puntos y lanza repeticiones.
- **Espectadores** (`/ver?sala=ID`): la familia abre un enlace y ve la emisión ya montada.

Proyecto de la asignatura *Entornos para Desarrollo de Aplicaciones Multimedia Multiplataforma* (EDAMM), Máster MUTAV, UPV.

🔗 **Web publicada:** _(pegar aquí la URL de Vercel/Netlify)_
📋 **Tablero de tareas:** https://trello.com/b/Pn1I00Xc/pachanga-tv-proyecto-edamm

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
  net/          peer.js          → conexiones PeerJS (rol A)
  realizacion/  compositor y marcador en canvas (rol B)
  replay/       búfer de 5 s y repetición (rol C)
  audio/        mezclador Web Audio (rol C)
  ui/           estilos y componentes comunes (rol D)
public/         _redirects, iconos, manifest (PWA)
docs/mockup/    mockup de las 3 vistas
```

## Tecnologías

| Parte | Tecnología |
|---|---|
| Vídeo de los móviles al portátil y del portátil a casa | WebRTC con PeerJS |
| Cambio de plano, marcador y repetición | Canvas |
| Mezcla de la pista y el comentarista | Web Audio |
| Instalable como app | PWA |

## Equipo

| Rol | Persona |
|---|---|
| A · Conexiones | |
| B · Realización | |
| C · Repetición y audio | |
| D · Producto | |

## Normas de trabajo

- `main` siempre funciona y se publica sola.
- Una rama por tarea (`a/qr-camara`, `b/marcador`…) y Pull Request revisado por otra persona.
- Nunca subir claves: van en `.env.local` o en las variables de entorno del hosting (ver `.env.example`).
