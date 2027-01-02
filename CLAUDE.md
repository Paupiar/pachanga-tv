# Pachanga TV

Proyecto de EDAMM (Máster MUTAV, UPV), grupo de 4. Entrega: **11 ene 2027, 13:00** (Git + PDF de 2 páginas + vídeo de 5–10 min). El 15 % de la nota son los roles y aportaciones a Git.
Web React + Vite: 2 móviles-cámara → portátil realizador → espectadores.
Publicada: https://pachanga-tv.vercel.app (se actualiza sola al fusionar en `main`).

## Ahorrar contexto

- Respuestas cortas. Leer solo los archivos y líneas necesarios; no repasar el repo entero.
- Trello: **nunca** `list_by_board` (devuelve 110 000 caracteres). Usar `trelloReadList` `get` con el id de la lista y abrir solo la tarjeta que toque. Agrupar los cambios al final.
- Filtrar la salida de los comandos (`| tail`, `grep`).

## Normas

- Pau es el rol **A · Conexiones** (`src/net/`). B · Realización (`src/realizacion/`): Dazhan. C · Repetición y audio (`src/replay/`, `src/audio/`): Jesús. D · Producto (`src/ui/`, PWA, docs).
- No hacer tarjetas de otros roles salvo que Pau lo pida. La autoría en Trello y Git debe reflejar quién hizo qué.
- Una tarjeta = una rama (`a/…`) + PR. Nunca push a `main`; preguntar antes de subir ramas. No hay `gh`: dar el enlace `compare/main...rama?expand=1`. Fusionar con «Create a merge commit».
- Commits en castellano: `feat(zona): …`, `fix: …`.
- Tras cada cambio: `npm run build` y `npx oxlint src` sin avisos.
- Comandos para Pau en PowerShell. Sin claves en el repo: lo que empieza por `VITE_` es público en la web.
- Preguntar antes de decidir arquitectura, librerías o canal de audio. «Hecho» lo decide Pau.

## Código

- `net/useSala.js`: red del realizador. `net/enlace.js`: latido cada 2 s y 10 reintentos. `net/calidad.js`: getStats.
- `net/emisora.js`: emite a los espectadores. Audio (C): `emisora.setSalida(new MediaStream([...vídeo, ...audio]))`.
- `realizacion/compositor.js`: `setCapa(nombre, fn)`. Repetición (C): `iniciarRepeticion({ pintar, camara, alAcabar })` y `terminarRepeticion()`.
- `realizacion/marcador.js`: para nombres y colores, pasar `equipos` con la forma de `EQUIPOS`.
- Cámara: solo trasera y solo en horizontal (decisión de Pau). `sessionStorage` guarda sala, cámara y marcador.
- `?relay=1` en `/camara` o `/ver` obliga a usar el TURN.

## Trello

Tablero: https://trello.com/b/Pn1I00Xc. Ids: `ari:cloud:trello::list/workspace/66fce9c99faa32c8dc2f13ff/<id>`
Pendiente `6b2a9f32c2c5d2a70f87097d` · Esta semana `6b2a9f329fd682b2692b732a` · En curso `6b2a9f32df2dd8fe04a65bb4` · En revisión `6b2a9f331e856cfccc76e009` · Hecho `6b2a9f33d010e1cdc76925a6`

## Estado (2 ene 2027)

- En `main`: todo A, B (marcador, equipos editables, atajos) y C (audio y repetición de 5 s a 0,5×), más `/privacidad` con consentimiento (Dazhan). Build y lint sin avisos.
- **TURN: ExpressTURN gratis** (1000 GB/mes, solo puerto 3478), comprobado con `?relay=1` en la web publicada. Credenciales temporales: aplazadas.
- Hitos 1, 2 y 3 y pruebas en móviles reales: hechos, según Pau. Tarjetas [A] en «Hecho». Sin probar: Firefox y eduroam.
- C: medir la memoria del búfer; selector de velocidad (opcional).
- D (Iris): mockup, PWA, diseño de las vistas y README, en ramas `d/…`; guion y borrador del PDF en `docs/entrega/`. Faltan las tomas, el vídeo (OneDrive) y el PDF final.
- El marcador por defecto es el de fútbol sala; el de vóley se elige en el panel.
- Medido con dispositivos simulados: 3 espectadores, 25 % de CPU y 5,2 Mb/s de subida.
- Fechas: partido real, 4 ene (el informe de B dice 6, por confirmar) · congelación, 7 ene.
