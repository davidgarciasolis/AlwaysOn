# AlwaysOn // Terminal Nocturna & Isla DX

Aplicación web estática, sin dependencias y 100 % offline para mantener tu equipo despierto, con un gameplay pixel-art autónomo inspirado en *Link's Awakening DX*, estética **retro / cyberpunk** y modo **Picture-in-Picture (PiP)**.

## Características

- **5 escenas en Canvas 2D**:
  - **Isla DX** (`1`, por defecto): gameplay pixel-art (`256×144` reescalado nítido `imageSmoothingEnabled = false`) inspirado en *Link's Awakening DX*, con mapa `2×2` interconectado (**Aldea**, **Bosque**, **Playa** y **Ruinas**) y transiciones deslizantes entre pantallas. Corre en modo autónomo con pathfinding BFS (recoge rupias/corazones, corta arbustos, combate enemigos y recorre toda la isla) y permite tomar el control en cualquier momento con `↑↓←→` / `WASD` y espada (`Z` / `X` / `Enter`). Tras 6 s sin pulsar teclas vuelve automáticamente al modo autónomo.
  - **Lluvia** (`2`): skyline cyberpunk bajo la lluvia con letreros neón y reflejos en el asfalto mojado.
  - **Ondas** (`3`): agua nocturna vista desde arriba con ondas concéntricas e interacción al hacer clic.
  - **Cristal** (`4`): ventana con lluvia y luces bokeh desenfocadas de ciudad.
  - **Cielo** (`5`): cielo nocturno con Vía Láctea, estrellas centelleantes, estrellas fugaces y silueta de montañas con torre balizada.
- **Estética retro / cyberpunk**: tipografía monoespaciada, marcos finos en cian, verde menta, magenta y ámbar, más scanlines sutiles.
- **Interfaz tipo reproductor / salvapantallas**: el HUD y el cursor se ocultan suavemente tras ~2,8 s de inactividad cuando está activo y reaparecen al mover el ratón, tocar o pulsar una tecla (puedes fijar el reloj central con el botón `RELOJ` o la tecla `C`).
- **Protección multicapa contra bloqueo**:
  - **Screen Wake Lock API** nativa en la ventana principal (se reactiva automáticamente al volver a la pestaña).
  - **Wake Lock en Document PiP** para mantener el equipo despierto aunque minimices la ventana principal.
  - **Stream de vídeo silencioso continuo** como respaldo automático en entornos sin `navigator.wakeLock`.
- **Picture-in-Picture (PiP) dual + respaldo**:
  - **Document PiP interactivo** (`PiP`): mini ventana flotante con la escena seleccionada en vivo (incluido *Isla DX*), reloj, temporizador y controles (`PAUSAR`/`ACTIVAR`, cambio de escena y `VOLVER`).
  - **PiP de vídeo** (`PiP vídeo`, compatible con Safari y `file://`): HUD en tiempo real actualizado mediante un Web Worker en segundo plano.
  - **Mini ventana emergente** como alternativa automática en navegadores sin APIs de PiP (p. ej. Firefox).
- **Temporizador opcional**: infinito (`∞`), `15m`, `30m`, `1h`, `2h` y `4h`.

## Cómo usar

### Opción 1: Abrir directamente
Haz doble clic en `index.html`. Puedes preseleccionar una escena con `?scene=island`, `?scene=rain`, `?scene=ripples`, `?scene=window` o `?scene=nightsky`.

### Opción 2: Servidor local (recomendado)
Para desbloquear la **Screen Wake Lock API** nativa y la ventana **Document PiP interactiva** en Chrome o Edge, sírvelo desde `localhost`:

```bash
python3 -m http.server 8000
```

Y abre `http://localhost:8000` en tu navegador.

## Atajos de teclado

| Tecla | Acción |
| --- | --- |
| `Espacio` | Activar / Pausar |
| `↑↓←→` / `WASD` | Mover al héroe en *Isla DX* (vuelve a IA tras 6 s) |
| `Z` / `X` / `Enter` | Espadazo en *Isla DX* |
| `P` | Abrir / Cerrar Picture-in-Picture |
| `1` – `5` | Cambiar escena (`Isla DX`, `Lluvia`, `Ondas`, `Cristal`, `Cielo`) |
| `T` | Siguiente escena |
| `C` | Fijar / auto-ocultar reloj y temporizador |
| `F` | Alternar pantalla completa (también doble clic en el fondo) |
| `Esc` | Mostrar controles |

> **Nota:** Las políticas de energía administradas por tu sistema operativo o empresa pueden seguir bloqueando la pantalla aunque una página web solicite mantenerla despierta.
