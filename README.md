# AlwaysOn // Isla DX Full Any% Speedrun

Aplicación web estática, sin dependencias y 100 % offline para mantener tu equipo despierto **sin relojes ni distracciones en pantalla**, con un **speedrun completo en bucle** inspirado en la progresión de *Link's Awakening DX* (con arte pixel-art original), más 4 escenas relajantes y modo **Picture-in-Picture (PiP)**.

## Características

- **Pantalla limpia sin relojes**: el centro y la barra superior no muestran reloj ni temporizador; solo verás un discreto chip dentro de la barra inferior si activas un límite de apagado automático (`15m`–`4h`).
- **Isla DX (`1`, por defecto) — Speedrun completo de 12 zonas (`4×3`), 8 mazmorras + jefe final + ending**:
  - **Overworld `4×3`**: *Pantano*, *Tal Tal*, *Cima del Huevo*, *Volcán*, *Bosque*, *Aldea*, *Pradera*, *Templo*, *Playa*, *Cola*, *Desierto* y *Bahía*.
  - **Ruta Any% autónoma en bucle**:
    1. **Playa** → recoge la **Espada**.
    2. **Bosque** → abre el cofre dorado para conseguir la **Llave**.
    3. **8 mazmorras y 8 jefes** para reunir los **8 Instrumentos**:
       - `D1` *Cueva Cola* (**Moldorm**) · `D2` *Gruta Cántaro* (**Genio**) · `D3` *Caverna Llave* (**Ojo de Baba**) · `D4` *Túnel Pescador* (**Pez Abisal**) · `D5` *Fauces Gato* (**Anguila Limo**) · `D6` *Templo Rostro* (**Fachada**) · `D7` *Torre Águila* (**Águila**) · `D8` *Roca Tortuga* (**Cabeza Ardiente**).
    4. **Cima del Huevo**: balada con los 8 Instrumentos orbitando mientras el Huevo se resquebraja.
    5. **`D9` Interior del Huevo**: derrota a **Pesadilla** (jefe cambiante).
    6. **Final del Pez Viento**: atardecer estrellado en balsa mientras el Pez Viento alado cruza el cielo antes de reiniciar una nueva run.
  - **Barra inferior `256×16` estilo GBC**: ranuras `[B]`/`[A]`, rupias, **8 engastes luminosos de Instrumentos**, Llave, 5 corazones y **minimapa `4×3` coloreado por bioma**.
  - **Control manual opcional**: `↑↓←→` / `WASD` (mover), `Z`/`X`/`Enter` (espada) y `Shift` (saltar). Tras 6 s sin pulsar teclas retoma el speedrun automáticamente.
- **Otras 4 escenas relajantes**: `Lluvia` (`2`), `Ondas` (`3`), `Cristal` (`4`) y `Cielo` (`5`).
- **HUD auto-ocultable + Keep-Awake multicapa + PiP limpio**: Screen Wake Lock API, Wake Lock en Document PiP, stream de vídeo silencioso continuo, **Document PiP** y **PiP de vídeo**.

## Cómo usar

### Opción 1: Abrir directamente
Haz doble clic en `index.html`. Parámetros opcionales: `?scene=island|rain|ripples|window|nightsky`, `?room=X,Y` (p. ej. `?room=3,0`), `?dungeon=D1..D9` (p. ej. `?dungeon=D9`) y `?ending=1`.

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

> **Nota:** *Isla DX* usa gráficos, diseños y código 100 % originales creados por procedimiento (no incluye ROM ni recursos de terceros). Las políticas de energía administradas por tu sistema operativo pueden seguir bloqueando la pantalla.
