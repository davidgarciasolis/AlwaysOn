# AlwaysOn // Terminal Nocturna

Aplicación web estática, sin dependencias y 100 % offline para mantener tu equipo despierto, con estética **retro / tech / cyberpunk**, escenas relajantes a pantalla completa y modo **Picture-in-Picture (PiP)**.

## Características

- **Estética retro / cyberpunk**: tipografía monoespaciada, marcos finos en cian (`#00f0ff`), verde menta (`#39ffb6`), magenta y ámbar, más scanlines sutiles.
- **Interfaz tipo reproductor / salvapantallas**: el HUD y el cursor se ocultan suavemente tras ~2,8 s de inactividad cuando está activo y reaparecen al mover el ratón, tocar o pulsar una tecla (puedes fijar el reloj central con el botón `RELOJ` o la tecla `C`).
- **4 escenas relajantes procedurales en Canvas 2D**:
  - **Lluvia** (`1`): skyline cyberpunk bajo la lluvia con letreros neón y reflejos en el asfalto mojado.
  - **Ondas** (`2`): agua nocturna vista desde arriba con ondas concéntricas e interacción al hacer clic.
  - **Cristal** (`3`): ventana con lluvia y luces bokeh desenfocadas de ciudad.
  - **Cielo** (`4`): cielo nocturno con Vía Láctea, estrellas centelleantes, estrellas fugaces y silueta de montañas con torre balizada.
- **Protección multicapa contra bloqueo**:
  - **Screen Wake Lock API** nativa en la ventana principal (se reactiva automáticamente al volver a la pestaña).
  - **Wake Lock en Document PiP** para mantener el equipo despierto aunque minimices la ventana principal.
  - **Stream de vídeo silencioso continuo** como respaldo automático en entornos sin `navigator.wakeLock`.
- **Picture-in-Picture (PiP) dual + respaldo**:
  - **Document PiP interactivo** (`PiP`): mini ventana flotante retro-tech con escena en vivo, reloj, temporizador y controles (`PAUSAR`/`ACTIVAR`, cambio de escena y `VOLVER`).
  - **PiP de vídeo** (`PiP vídeo`, compatible con Safari y `file://`): HUD en tiempo real actualizado mediante un Web Worker en segundo plano.
  - **Mini ventana emergente** como alternativa automática en navegadores sin APIs de PiP (p. ej. Firefox).
- **Temporizador opcional**: infinito (`∞`), `15m`, `30m`, `1h`, `2h` y `4h`.

## Cómo usar

### Opción 1: Abrir directamente
Haz doble clic en `index.html`. Puedes preseleccionar una escena con `?scene=rain`, `?scene=ripples`, `?scene=window` o `?scene=nightsky`.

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
| `P` | Abrir / Cerrar Picture-in-Picture |
| `1` – `4` | Cambiar escena (`Lluvia`, `Ondas`, `Cristal`, `Cielo`) |
| `T` | Siguiente escena |
| `C` | Fijar / auto-ocultar reloj y temporizador |
| `F` | Alternar pantalla completa (también doble clic en el fondo) |
| `Esc` | Mostrar controles |

> **Nota:** Las políticas de energía administradas por tu sistema operativo o empresa pueden seguir bloqueando la pantalla aunque una página web solicite mantenerla despierta.
