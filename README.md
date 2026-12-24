# AlwaysOn // Isla DX Speedrun

Aplicación web estática, sin dependencias y 100 % offline para mantener tu equipo despierto **sin relojes ni distracciones en pantalla**, con un **speedrun Any% autónomo** (y jugable) inspirado en *Link's Awakening DX*, más 4 escenas relajantes y modo **Picture-in-Picture (PiP)**.

## Características

- **Pantalla limpia (sin reloj central ni superior)**: disfruta del gameplay o la escena al completo. Si eliges un límite de apagado automático (`15m`–`4h`), verás solo un discreto chip dentro de la barra inferior cuando pases el ratón.
- **Isla DX (`1`, por defecto) — Speedrun Any% en bucle de 6 pantallas (`3×2`)**:
  - **Aldea (`0,0`)** → **Playa (`0,1`)**: recoge la **Espada** en la arena.
  - **Pradera (`1,1`)** → **Bosque (`1,0`)**: cruza el puente junto a la cascada y abre el cofre dorado para conseguir la **Llave**.
  - **Pradera (`1,1`)** → **Mazmorra (`2,1`)**: desbloquea la verja y vence al **jefe segmentado estilo Moldorm** (4 HP) para conseguir el **Instrumento**.
  - **Cima (`2,0`)**: sube al Monte Tamaranch frente al **Huevo gigante del Pez Viento**, que se resquebraja entre rayos de luz y notas musicales antes de reiniciar una nueva run.
  - **Técnicas de speedrun**: sprint rápido, ráfagas de **Botas de Pegaso** con polvo, micro-saltos con **Pluma de Roc**, espadazos en carrera a través de arbustos y transiciones rápidas (`0,28 s`).
  - **Control manual opcional**: `↑↓←→` / `WASD` (mover), `Z`/`X`/`Enter` (espada) y `Shift` (saltar). Tras 6 s sin pulsar teclas retoma el speedrun automáticamente.
- **Otras 4 escenas relajantes en Canvas 2D**:
  - **Lluvia** (`2`), **Ondas** (`3`), **Cristal** (`4`) y **Cielo** (`5`).
- **HUD auto-ocultable tipo reproductor**: la barra superior, el dock inferior y el cursor desaparecen tras ~2,8 s de inactividad cuando está activo y vuelven al mover el ratón o pulsar teclas de interfaz.
- **Protección multicapa contra bloqueo**: Screen Wake Lock API, Wake Lock en Document PiP y stream de vídeo silencioso continuo como respaldo.
- **PiP limpio y sin relojes**: tanto **Document PiP** (`PiP`, con controles que aparecen al pasar el ratón) como **PiP de vídeo** (`PiP vídeo`) muestran el speedrun/escena al completo con un pequeño chip de estado y barra inferior.

## Cómo usar

### Opción 1: Abrir directamente
Haz doble clic en `index.html`. Puedes abrir una escena concreta con `?scene=island`, `?scene=rain`, `?scene=ripples`, `?scene=window` o `?scene=nightsky` (y en *Isla DX*, `?room=2,1` para ir directo a la mazmorra o `?room=2,0` para la cima).

### Opción 2: Servidor local (recomendado)
```bash
python3 -m http.server 8000
```
Y abre `http://localhost:8000` en Chrome o Edge para desbloquear Wake Lock nativo y Document PiP interactivo.

## Atajos de teclado

| Tecla | Acción |
| --- | --- |
| `Espacio` | Activar / Pausar |
| `↑↓←→` / `WASD` | Mover al héroe en *Isla DX* |
| `Z` / `X` / `Enter` | Espadazo en *Isla DX* |
| `Shift` | Saltar en *Isla DX* |
| `P` | Abrir / Cerrar Picture-in-Picture |
| `1` – `5` | Cambiar escena (`Isla DX`, `Lluvia`, `Ondas`, `Cristal`, `Cielo`) |
| `T` | Siguiente escena |
| `F` | Alternar pantalla completa (o doble clic en el fondo) |
| `Esc` | Mostrar controles |

> **Nota:** Las políticas de energía administradas por tu sistema operativo o empresa pueden seguir bloqueando la pantalla aunque una página web solicite mantenerla despierta.
