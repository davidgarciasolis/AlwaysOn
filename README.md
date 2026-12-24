# AlwaysOn // Isla DX · Mapa Completo 8×8

Aplicación web estática, sin dependencias y 100 % offline para mantener tu equipo despierto **sin relojes ni distracciones en pantalla**, con un **speedrun completo en bucle** sobre un **mapa completo `8×8` (64 pantallas)** de estilo GBC *Link's Awakening DX* (con arte pixel-art 100 % original), **mapa interactivo (`M`)**, 4 escenas relajantes y modo **Picture-in-Picture (PiP)**.

## Características

- **Pantalla limpia sin relojes**: sin reloj central ni superior; solo aparece un chip discreto dentro de la barra inferior si activas un límite de apagado automático (`15m`–`4h`).
- **Isla DX (`1`, por defecto) — Mapa completo `8×8` (64 pantallas) + Speedrun Any% en bucle**:
  - **14 pantallas emblemáticas hechas a mano** (*Aldea Mabe*, *Playa Espada*, *Bosque Cofre*, *Castillo Kanalet*, *Aldea Animal*, *Desierto Yarna*, *Cima del Huevo* y las entradas a las 8 mazmorras) más **50 pantallas interconectadas** cubriendo toda la isla (*Pantano Goponga*, *Cordillera Tal Tal*, *Cataratas*, *Bahía Martha*, *Templo del Rostro*, *Roca Tortuga*, *Costa Sur*…).
  - **Diseño pixel-art estilo GBC DX mejorado**: sprites de matriz `16×16` para el héroe (4 direcciones × 2 frames + pose de ítem), árboles redondeados con luces, tejados con chimeneas humeantes, acantilados escalonados, sombras proyectadas en mazmorras, aldeana detallada, Huevo esculpido y Pez Viento alado (`64×34`).
  - **Ruta Any% autónoma completa**: *Playa Espada* → *Bosque Cofre (Llave)* → **`D1`–`D8` (8 jefes distintos e 8 Instrumentos)** → *Castillo Kanalet*, *Aldea Animal*, *Desierto Yarna* → *Balada del Huevo* → **`D9` Pesadilla** → **Final del Pez Viento** en bucle.
  - **Mapa interactivo `8×8` (`M` o botón `MAPA`)**: muestra los biomas visitados, mazmorras `1`–`8`, Cima del Huevo, posición parpadeante y permite hacer clic en cualquier pantalla para teletransportarte.
  - **Barra inferior `256×16` estilo GBC**: `[B]`/`[A]`, rupias, 8 engastes de Instrumentos, Llave, 5 corazones y **minimapa `8×8` en vivo**.
  - **Control manual opcional**: `↑↓←→` / `WASD` (mover), `Z`/`X`/`Enter` (espada) y `Shift` (saltar). Tras 6 s sin pulsar teclas retoma el speedrun automáticamente.
- **Otras 4 escenas relajantes**: `Lluvia` (`2`), `Ondas` (`3`), `Cristal` (`4`) y `Cielo` (`5`).
- **Keep-Awake multicapa + HUD auto-ocultable + PiP limpio**: Screen Wake Lock API, Wake Lock en Document PiP, stream de vídeo silencioso continuo, **Document PiP** y **PiP de vídeo**.

## Cómo usar

### Opción 1: Abrir directamente
Haz doble clic en `index.html`. Parámetros opcionales: `?scene=island|rain|ripples|window|nightsky`, `?room=X,Y` (p. ej. `?room=3,2`), `?dungeon=D1..D9`, `?ending=1` y `?map=1`.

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
| `M` | Abrir / Cerrar mapa completo `8×8` |
| `P` | Abrir / Cerrar Picture-in-Picture |
| `1` – `5` | Cambiar escena (`Isla DX`, `Lluvia`, `Ondas`, `Cristal`, `Cielo`) |
| `T` | Siguiente escena |
| `F` | Alternar pantalla completa (o doble clic en el fondo) |
| `Esc` | Cerrar mapa / mostrar controles |

> **Nota:** *Isla DX* usa gráficos, diseños y código 100 % originales generados por procedimiento (no incluye ROM ni recursos de terceros).
