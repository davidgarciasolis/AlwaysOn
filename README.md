# AlwaysOn // Link's Awakening DX

Aplicación web estática para mantener tu equipo despierto **sin relojes ni distracciones en pantalla**, ahora con:

- **Gameplay 100% (`1`, por defecto)**: reproducción continua sin cortes del TAS oficial 100% de *The Legend of Zelda: Link's Awakening DX* de principio a fin (todas las mazmorras + Mazmorra de Color + jefe final y créditos), con barra de progreso interactiva, selector entre **100% (51m)** y **Any% sin warp glitch (27m)**, velocidad `1×/1.5×/2×`, audio opcional, soporte para **MP4/WebM local** y **Picture-in-Picture**.
- **GBC Real (`2`)**: emulador real de Game Boy Color (**Gambatte Libretro WASM**) ejecutando directamente tu archivo ROM `.gbc` en el navegador, con **bot autónomo opcional (`BOT: ON/OFF`)** que juega solo mediante pulsaciones reales de mando (sin trucos ni escrituras en memoria), selector de velocidad (`1×/2×/4×/8×/16×/MAX`), guardado SRAM automático (`localStorage`), save states rápidos (`IndexedDB`), audio opcional y soporte de arrastrar y soltar.
- **Isla DX (`3`)**: tributo pixel-art 100 % original con mapa completo `16×16` (256 pantallas), mazmorras de 2 salas, speedrun autónomo en bucle y mapa interactivo (`M`).
- **Otras 4 escenas relajantes**: `Lluvia` (`4`), `Ondas` (`5`), `Cristal` (`6`) y `Cielo` (`7`).

## Características

- **Pantalla limpia sin relojes**: sin reloj central ni superior; solo aparece un chip discreto en la barra inferior si activas un límite de apagado automático (`15m`–`4h`).
- **ROM guardada localmente (no se sube a GitHub)**: tu copia `.gbc` se guarda en `roms/` y está excluida mediante `.gitignore` (`roms/`, `*.gbc`, `*.gb`, `*.sav`, `*.srm`, `*.state`, `*.mp4`, `*.mkv`, `*.webm`).
- **Keep-Awake multicapa + HUD auto-ocultable + PiP limpio**: Screen Wake Lock API, Wake Lock en Document PiP, stream de vídeo silencioso continuo, **Document PiP** (incrusta el vídeo TAS o el emulador GBC en vivo) y **PiP de vídeo** nativo.
- **Persistencia local en `file://` y `localhost`**:
  - Con `./start.sh` (`localhost`), `GBC Real` carga automáticamente la ROM desde `roms/`.
  - Abriendo `index.html` directamente (`file://`), puedes pulsar **CARGAR .GBC** o arrastrar tu `.gbc`/`.gb` a la ventana: la ROM se guarda en `IndexedDB` para que arranque sola la próxima vez.
  - También puedes arrastrar cualquier archivo `.mp4`/`.webm` sobre la ventana para reproducirlo dentro de **Gameplay 100%**.

## Cómo usar

### Opción 1: Servidor local con `./start.sh` (recomendado)
```bash
./start.sh
```
Abre `http://127.0.0.1:8080` en Chrome o Edge para activar:
- Carga automática de tu ROM en `roms/` dentro de **GBC Real**.
- **Screen Wake Lock** nativo y **Document PiP** interactivo.

Puedes pasar un puerto personalizado con `./start.sh 8000`.

### Opción 2: Abrir directamente
Haz doble clic en `index.html`. Parámetros opcionales: `?scene=tas|gbc|island|rain|ripples|window|nightsky`, `?room=X,Y`, `?dungeon=D1..D9`, `?ending=1` y `?map=1`.

## Bot autónomo en GBC Real

**GBC Real** incluye un bot autónomo modular de solo lectura ([gbc-bot.js](file:///home/noname/AlwaysOn/gbc-bot.js) + [bot/d1-tail-cave.js](file:///home/noname/AlwaysOn/bot/d1-tail-cave.js)) que lee el estado del juego desde WRAM/HRAM y tablas de colisión de la propia ROM (`readByte`), enviando exclusivamente entradas reales de cruceta y botones (cero trucos ni modificaciones de memoria):

- **Controles**: botón `BOT: ON/OFF` y velocidad `1×/2×/4×/8×/16×/MAX` en la barra superior. Al pulsar cualquier tecla manual en el juego, el bot se pausa automáticamente para cederte el control (`?bot=0` inicia directamente en modo manual).
- **Alcance verificado (Fases 1–2, hitos `M0`–`M7`, `41,543` fotogramas / `695.5 s`, `0` muertes)**: desde arranque en frío hasta completar la Mazmorra 1 (**Cueva de la Cola**), pasando por la intro y nueva partida, escudo de Tarin, espada en la playa (empujando erizos), Bosque Misterioso y puzle de bloques, Seta Somnolienta, Polvo Mágico de la bruja, transformación del mapache, Llave de la Cola, las 3 llaves pequeñas, escarabajos con pinchos, **Pluma de Roc**, Llave Pesadilla, **Rolling Bones**, **Moldorm**, Contenedor de Corazón (`32/32 HP`) y el **Violonchelo de la Luna Llena** hasta regresar a `0xd3`.
- **Pruebas headless y checkpoints en Node.js** (los checkpoints se guardan en `roms/.checkpoints/`, ignorados por Git):
  ```bash
  # Arranque en frío completo (M0–M7)
  node scripts/test-bot.js 85000 --target=M7_D1_CLEAR

  # Generar o reanudar desde un checkpoint
  node scripts/test-bot.js 60000 --save-checkpoint=m6 --target=M6_ENTER_D1
  node scripts/test-bot.js 35000 --from=m6 --target=M7_D1_CLEAR --save-checkpoint=m7
  ```

## Atajos de teclado

| Tecla | Acción |
| --- | --- |
| `Espacio` | Activar / Pausar |
| `↑↓←→` / `WASD` | Cruceta en *GBC Real* o mover héroe en *Isla DX* |
| `Z` / `J` | Botón `A` en *GBC Real* / espada en *Isla DX* |
| `X` / `K` | Botón `B` en *GBC Real* / espada en *Isla DX* |
| `Enter` | `START` en *GBC Real* |
| `Shift` | `SELECT` en *GBC Real* / saltar en *Isla DX* |
| `M` | Abrir / Cerrar mapa completo `16×16` (*Isla DX*) |
| `P` | Abrir / Cerrar Picture-in-Picture |
| `1` – `7` | Cambiar escena (`Gameplay 100%`, `GBC Real`, `Isla DX`, `Lluvia`, `Ondas`, `Cristal`, `Cielo`) |
| `T` | Siguiente escena |
| `F` | Alternar pantalla completa (o doble clic en el fondo) |
| `Esc` | Cerrar mapa / mostrar controles |

## Atribuciones y licencias

- **Gameplay 100% / Any% sin warp glitch (TAS)**: Tool-Assisted Speedruns realizados por **TwistedTammer** y publicados en [TASVideos](https://tasvideos.org/) (`#4929M` *100%* y `#4017M` *Any% no warp glitch*), distribuidos bajo licencia **CC BY 2.0** a través de Archive.org. Se muestran etiquetados explícitamente como TAS (*Tool-Assisted Speedrun*).
- **Emulador GBC Real**: núcleo **Gambatte Libretro** compilado a WebAssembly ([`libretro/gambatte-libretro`](https://github.com/libretro/gambatte-libretro), empaquetado por [`romdev-core-gambatte@0.12.4`](https://github.com/monteslu/romdev)), bajo licencia **GPL-2.0-only**. Ver [NOTICE.txt](file:///home/noname/AlwaysOn/vendor/NOTICE.txt).
- **Isla DX**: arte pixel-art, diseños y código 100 % originales generados por procedimiento.
- **Aviso de copyright**: este repositorio no incluye ni distribuye archivos ROM de Nintendo. Cada usuario debe aportar su propia copia en `roms/` (ignorada por Git).
