# AlwaysOn // Isla DX · Mapa Completo 16×16 (256 pantallas)

Aplicación web estática, sin dependencias y 100 % offline para mantener tu equipo despierto **sin relojes ni distracciones en pantalla**, con un **speedrun completo en bucle** sobre un **mapa completo `16×16` (256 pantallas)** de estilo GBC *Link's Awakening DX* (arte pixel-art 100 % original), **mazmorras de 2 salas**, **mapa interactivo (`M`)**, 4 escenas relajantes y **Picture-in-Picture (PiP)**.

## Características

- **Pantalla limpia sin relojes**: sin reloj central ni superior; solo aparece un chip discreto dentro de la barra inferior si activas un límite de apagado automático (`15m`–`4h`).
- **Isla DX (`1`, por defecto) — Mapa completo `16×16` (256 pantallas) + gráficos GBC DX mejorados**:
  - **256 pantallas interconectadas** siguiendo la geografía clásica de la isla (*Aldea Mabe*, *Playa Toronbo*, *Bosque Misterioso*, *Cabaña de la Bruja*, *Pantano Goponga*, *Castillo Kanalet*, *Pradera Ukuku*, *Aldea Animal*, *Desierto Yarna*, *Bahía Martha*, *Rápidos*, *Ruinas del Rostro*, *Cordillera Tal Tal*, *Volcán/Roca Tortuga*, *Cima del Huevo* y *Costa Sur*).
  - **Auto-tiling y sprites de matriz pixel-art** ([island-sprites.js](file:///home/noname/AlwaysOn/island-sprites.js)): héroe en 4 direcciones × 2 frames + pose de ítem, aldeana inspirada en Marin, cuco animado, 4 enemigos animados, 9 jefes detallados, **Huevo esculpido**, **Pez Viento alado (`64×36`)**, bosques continuos, bordes de camino redondeados, orillas de agua, acantilados con sombra proyectada, sombras e iluminación de antorchas en mazmorras y nubes suaves en el overworld.
  - **Mazmorras de 2 salas (`D1`–`D8`) + `D9` final**: antesala con enemigos y puerta norte al jefe → combate contra los 9 jefes → Instrumento → regreso al mapa.
  - **Speedrun Any% autónomo en bucle**: *Playa Espada* → *Bosque Cofre (Llave)* → `D1`–`D8` (pasando por *Castillo Kanalet*, *Aldea Animal* y *Desierto Yarna*) → *Balada del Huevo* → `D9 Pesadilla` → *Final del Pez Viento* → nueva run.
  - **Mapa interactivo `16×16` (`MAPA` / tecla `M`)**: las 256 casillas coloreadas por bioma, contador de pantallas visitadas (`XX/256`), mazmorras `1`–`8`, Cima del Huevo, posición parpadeante y clic para teletransportarte a cualquier pantalla.
  - **Control manual opcional**: `↑↓←→` / `WASD` (mover), `Z`/`X`/`Enter` (espada) y `Shift` (saltar). Tras 6 s sin pulsar teclas retoma el speedrun automáticamente.
- **Otras 4 escenas relajantes**: `Lluvia` (`2`), `Ondas` (`3`), `Cristal` (`4`) y `Cielo` (`5`).
- **Keep-Awake multicapa + HUD auto-ocultable + PiP limpio**: Screen Wake Lock API, Wake Lock en Document PiP, stream de vídeo silencioso continuo, **Document PiP** y **PiP de vídeo**.

## Cómo usar

### Opción 1: Abrir directamente
Haz doble clic en `index.html`. Parámetros opcionales: `?scene=island|rain|ripples|window|nightsky`, `?room=X,Y` (p. ej. `?room=9,5`), `?dungeon=D1..D9`, `?ending=1` y `?map=1`.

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
| `M` | Abrir / Cerrar mapa completo `16×16` |
| `P` | Abrir / Cerrar Picture-in-Picture |
| `1` – `5` | Cambiar escena (`Isla DX`, `Lluvia`, `Ondas`, `Cristal`, `Cielo`) |
| `T` | Siguiente escena |
| `F` | Alternar pantalla completa (o doble clic en el fondo) |
| `Esc` | Cerrar mapa / mostrar controles |

> **Nota:** *Isla DX* usa gráficos, diseños y código 100 % originales generados por procedimiento (no incluye ROM ni recursos de terceros).
