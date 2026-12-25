# Progreso del bot autónomo LADX (AlwaysOn)

Bot 100 % de solo lectura (`readByte` sobre WRAM/HRAM y tablas de colisión de la ROM) + entradas reales de mando (cero trucos ni escrituras en memoria).

## Verificación de las Fases 1, 2 y 3A

- **Arranque en frío completo (`M0_WAKE` → `M7_D1_CLEAR`)**: `node scripts/test-bot.js 85000 --target=M7_D1_CLEAR`
  - Resultado: **exit `0`**, **10/10 hitos**, **`41,543` fotogramas (`695.54 s` / `11m 35.5s`)**, **`0` muertes**, `hp=32/32`, `sword=1`, `shield=1`, `powder=25`, `tailKey=1`, `bossKey=1`, Pluma de Roc (`0x0a`), **Violonchelo de la Luna Llena** (`0x39`), regreso limpio a `0xd3`.
- **Hitos verificados**:
  - `M0_WAKE`: `f=195` (`3.26 s`) — casa de Tarin (`0xa3`)
  - `M1_SHIELD`: `f=2166` (`36.26 s`) — Escudo Nv.1
  - `M1_EXIT_HOUSE`: `f=2268` (`37.97 s`) — Aldea Mabe (`0xa2`)
  - `M2_SWORD`: `f=6543` (`109.55 s`) — Espada Nv.1 (`0xf2`)
  - `M3_TOADSTOOL`: `f=12790` (`214.14 s`) — Seta Somnolienta (`0x50`)
  - `M4_POWDER`: `f=16786` (`281.04 s`) — Polvo Mágico (`0x65`, `powder=32`)
  - `M5_RACCOON`: `f=20400` (`341.55 s`) — Mapache transformado (`0x51`)
  - `M5_TAIL_KEY`: `f=20643` (`345.62 s`) — Llave de la Cola (`0x41`)
  - `M6_ENTER_D1`: `f=26182` (`438.36 s`) — entrada a Cueva de la Cola (`0x17`, `hp=24/24`)
  - `M7_D1_CLEAR`: `f=41543` (`695.54 s`) — D1 completada (D1 sola: `15,361 f` / `257.18 s`; desde `m6`: `16,157 f` / `270.51 s`)
- **Fase 3A verificada (`m7` → `M9_ENTER_D2`, continua)**: `node scripts/test-bot.js 25000 --from=m7 --target=M9_ENTER_D2 --save-checkpoint=m8`
  - Resultado: **exit `0`**, **12/12 hitos**, **`15,748` fotogramas (`263.66 s` / `4m 23.7s`)** desde `m7`, **`0` muertes**, `hp=12`, `bw=1`, entrada limpia a Gruta del Cántaro (`0x01:0x36`).
  - `M8_BOWWOW`: `f=10850` (`181.66 s` desde `m7`) — Cueva de los Moblins (`0x15:0xe2`, Rey Moblin vencido sin daño, BowWow rescatado, `hp=20`).
  - `M9_ENTER_D2`: `f=15748` (`263.66 s` desde `m7`; `bw → m8`: `4,604 f` / `77.08 s`) — entrada a Gruta del Cántaro (`0x01:0x36`, `hp=12`).
- **Smoke test en Chromium headless (CDP)** en `http://127.0.0.1:8765/?scene=gbc&speed=max`: `gbc-bot.js` y `bot/d1-tail-cave.js` con HTTP `200`, `window.AlwaysOnBot` listo, `0` errores de consola/página.

## Fase 3B · Gruta del Cántaro (completa)

Todas las pruebas (desde checkpoints y arranque en frío) alcanzaron `M10_D2_CLEAR` en la sala exterior `0x24`, con **13/13 hitos**, **0 muertes** y **40/40 de vida**.

| Origen | Fotogramas | Tiempo de juego |
| --- | ---: | ---: |
| `m8`, entrada a D2 | 23,832 | 399.01 s |
| `m7`, salida de D1 | 40,628 | 680.22 s |
| Arranque en frío (`f=0`) | 81,437 | 1363.48 s (`22m 43.5s`) |

Hito final del arranque en frío: `M10_D2_CLEAR` en `f=81437`, `0x00:0x24`, `hp=40/40`, `powder=20`, `tailKey=1`, `bossKey=1`, `0` muertes, `13/13` hitos (`M9_ENTER_D2` en `f=58049`, `M8_BOWWOW` en `f=53472`).

**Smoke test en Chromium headless (CDP)** sobre `http://127.0.0.1:8765/?scene=gbc&speed=max`: `gbc-bot.js`, `bot/d1-tail-cave.js`, `bot/ow-bowwow.js` y `bot/d2-bottle-grotto.js` con HTTP `200`, `window.AlwaysOnBot` disponible (`createBot` listo), `0` errores de consola y `0` errores de página.

## Fase 4 · Caverna de las Llaves (completa)

### Fase 4A · Mundo exterior M11–M12 (`bot/ow-key-cavern.js`) — VERIFICADA (`0` muertes)

- **`m9 → M12_ENTER_D3`**: `node scripts/test-bot.js 120000 --from=m9 --target=M12_ENTER_D3`
  - Resultado: **exit `0`**, **`78,016` fotogramas (`1306.20 s`)**, **`0` muertes**, **20/20 hitos**, `hp=16`, `bombs=9`, `goldenLeaves=6`, `tradeItem=5`.
  - Hitos nuevos verificados: `M11_BOWWOW_RETURNED` (`f=4274`), `M11_YOSHI_DOLL` (`f=15011`), `M11_BANANAS` (`f=22614`), `M11_SHOVEL_BOMBS` (`f=45638`), `M11_GOLDEN_LEAVES` (`f=62590`), `M11_SLIME_KEY` (`f=73234`), `M12_ENTER_D3` (`f=78016`, `0x02:0x52`).
- **`m10-leaves → M12_ENTER_D3`**: `node scripts/test-bot.js 20000 --from=m10-leaves --target=M12_ENTER_D3`
  - Resultado: **exit `0`**, **`15,201` fotogramas (`254.51 s`)**, **`0` muertes**, `hp=40`, `bombs=9`, `goldenLeaves=6`, `tradeItem=5` (checkpoint `m12.state` guardado en `14,985 f`, `hp=36`, `bombs=9`, `20` hitos).

### Fase 4B · Caverna de las Llaves (verificada en arranque en frío)

Todas las verificaciones oficiales alcanzaron `M13_D3_CLEAR` en el exterior `0xb5`, con **21/21 hitos**, **0 muertes**, **48/48 PV** y **1 bomba** restante.

| Origen | Fotogramas | Tiempo de juego | Resultado |
| --- | ---: | ---: | --- |
| `m12`, entrada de D3 | 35,570 | 595.54 s | `21/21`, `0` muertes, `48/48` PV |
| `m9`, salida de D2 | 111,563 | 1867.87 s | `21/21`, `0` muertes, `48/48` PV |
| Arranque en frío (`f=0`) | 188,930 | 3163.20 s (`52m 43.2s`) | `21/21`, `0` muertes, `48/48` PV, `bombs=1`, `rupees=27` |

- **Ajustes finales de cierre**: presupuesto adicional de `10` rupias en la tienda de Mabe cuando `hp <= 32` para comprar los 3 corazones, recolección segura de corazones/hadas (`findHealPickup`) en Kanalet interior y exterior (`0x58`, `0x5a`), y evasión con Dijkstra local respecto a Bombites pasivos y Zols en la sala `0x43` de D3.
- **Hitos finales del arranque en frío**: `M11_SHOVEL_BOMBS` (`f=127559`, `hp=33`), `M11_GOLDEN_LEAVES` (`f=143456`, `hp=12`), `M11_SLIME_KEY` (`f=153320`, `hp=24`), `M12_ENTER_D3` (`f=158109`, `0x02:0x52`, `hp=40`), `M13_D3_CLEAR` (`f=188930`, `0x00:0xb5`, `hp=48/48`, `bombs=1`, `rupees=27`, `tradeItem=5`, `goldenLeaves=6`).
- **Smoke test en Chromium headless (CDP)** sobre `http://127.0.0.1:8765/?scene=gbc&speed=max`: `gbc-bot.js`, `bot/d1-tail-cave.js`, `bot/ow-bowwow.js`, `bot/d2-bottle-grotto.js`, `bot/ow-key-cavern.js` y `bot/d3-key-cavern.js` con HTTP `200`, `window.AlwaysOnBot.createBot` listo (`botReady: true`), `0` errores de consola o página.

## Fase 5 · Túnel del Pescador (completa)

### Fase 5A · Mundo exterior M14–M15 (`bot/ow-angler-tunnel.js`) — VERIFICADA (`0` muertes)

- **`m13 → M14_ANGLER_KEY`**: `node scripts/test-bot.js 90000 --from=m13 --target=M14_ANGLER_KEY --save-checkpoint=m14`
  - Resultado: **exit `0`**, **`42,516` fotogramas (`711.83 s`)**, **`0` muertes**, **22/22 hitos**, `hp=24/48`, `rupees=20`.
- **`m13 → M15_ENTER_D4`**: `node scripts/test-bot.js 140000 --from=m13 --target=M15_ENTER_D4 --save-checkpoint=m15`
  - Resultado: **exit `0`**, **`63,096` fotogramas (`1056.4 s` / `17m 36.4s`)**, **`0` muertes**, **23/23 hitos**, entrada en `0x03:0x7a`, `link=(72,31)`, **`hp=40/48`, `bombs=11`, `rupees=2`, `tradeItem=7`, `goldenLeaves=6`**.
- **Recorrido verificado**: Tarin/Panal (`0x87`, `tradeItem=6`), Oso Chef/Piña (`0x10:0xd7`, `tradeItem=7`), Marin (`0xf5`, `0xdb73=1`), Morsa (`0xfd`), Desierto de Yarna evitando cactus (`0xcf(1,7)→0xdf(0,2)→0xde`) y Lanmola (`0xce`/`0x1f:0xf8`, `M14_ANGLER_KEY`), recarga en tienda de Mabe (`0x93→0x0e:0xa1`, priorizando bombas antes que corazones y con guardia de estante vacío) y Gran Hada (`0x52→0x53→0x52`, `48/48 PV`), cerradura del Pescador (`0x2b`), Cueva Tal Tal (`0x0a:0xb7`/`0xbb`/`0xbc`) y cascada (`ALT 0x1b → ALT 0x2b → 0x03:0x7a`).

### Fase 5B · Túnel del Pescador (verificada en arranque en frío)

Todas las verificaciones oficiales sobre la misma revisión final alcanzaron `M15_D4_CLEAR` en el exterior `0x2b` (`85,58`), con **exit `0`**, **24/24 hitos**, **0 muertes**, **56/56 PV** y **9 bombas** restantes.

| Origen | Fotogramas | Tiempo de juego | Resultado |
| --- | ---: | ---: | --- |
| `m15`, entrada de D4 | 30,461 | 510.00 s | `24/24`, `0` muertes, `56/56` PV, `bombs=9`, `rupees=16` |
| `m13`, salida de D3 | 96,820 | 1621.03 s | `24/24`, `0` muertes, `56/56` PV, `bombs=9`, `rupees=26` |
| Arranque en frío (`f=0`) | 285,010 | 4771.84 s (`1h 19m 31.8s`) | `24/24`, `0` muertes, `56/56` PV, `bombs=9`, `rupees=23` |

- **Ajustes finales de cierre**:
  - `gbc-bot.js`: lecturas de solo lectura `TILE_UNDER_LINK` (`0xffb8`) y `entity.role` (`0xc2b0 + idx`) para el controlador `0x8b` del puzle de 5 losetas.
  - `bot/d4-anglers-tunnel.js`: puzle de `0x67` con fórmula exacta de `$fffa/$ffb8` (`linkX >> 4`, `(linkY - 4) >> 4`), recuperación `step-off` cuando `tileUnderLink === 0x8d && ctrl.role === 0x8d`, Dijkstra anti-Tektite y centrado de carril; evasión de Sparks (`evadeSpark`) y `avoidEntities: true` primero en `0x78`; limpieza de Tektites y subida a `y <= 34` antes de girar al oeste en `0x79`; espera de aterrizaje y defensa contra `0x99`/`0xa0` en `0x74`; `safeNav` con `noSlash: true` y salto con guarda de agua/hoyo en `0x6f`; salto sobre bolas de fuego `0x7d` y salida por `y <= 84` en `0x68`.
  - `bot/ow-angler-tunnel.js`: eliminación del cangrejo `0xcc` antes de cargar las Botas en `0x11:0xd1`; `safePassBuzzRoom` en `OW 0xab`/`0xbb` (`noSlash: true` y salto con Pluma sobre Buzz Blobs `0xb9`/`0xba`); salto con Pluma contra Lanmola en `0xce`; ruta `passDesertCF` sin cactus (`0xcf → (1,7) → 0xdf → 0xde`) reutilizada en `handleLanmola` (`0xdf` añadido a `TO_LANMOLA`); y prioridad de bombas + guardia de estante vacío en `handleMabeShopHeal` (`0x0e:0xa1`).
- **Hitos finales del arranque en frío**: `M13_D3_CLEAR` (`f=190,840`, `3195.18 s`, `hp=48`), `M14_ANGLER_KEY` (`f=230,776`, `3863.81 s`, `0x1f:0xf8`, `hp=8`), `M15_ENTER_D4` (`f=252,017`, `4219.45 s`, `0x03:0x7a`, `hp=40`), `M15_D4_CLEAR` (`f=285,010`, `4771.84 s`, `0x00:0x2b`, `hp=56/56`, `bombs=9`, `rupees=23`, `tradeItem=7`, `goldenLeaves=6`).
- **Hitos intermedios de `m13 → M15_D4_CLEAR`**: `M14_ANGLER_KEY` (`f=45,664`, `764.54 s`, `0x00:0xce`, `hp=40`), `M15_ENTER_D4` (`f=64,692`, `1083.12 s`, `0x03:0x7a`, `hp=40`), `M15_D4_CLEAR` (`f=96,820`, `1621.03 s`, `0x00:0x2b`, `hp=56/56`, `bombs=9`, `rupees=26`).
- **Smoke test en Chromium headless (CDP)** sobre la revisión final (`node /tmp/always-browser.cjs`): `gbc-bot.js` y los 7 módulos de `bot/` con HTTP `200`, `botReady: true`, `errors: []`.
- Checkpoints temporales `roms/.checkpoints/tmp-d4-*` eliminados tras el cierre.

## Fase 6 · Fauces del Bagre (en progreso)

### Fase 6A · Mundo exterior M16 (`bot/ow-catfishs-maw.js`) — VERIFICADA (`0` muertes)

- **`m16 → M16_ENTER_D5`**: `node scripts/test-bot.js --from=m16 --target=M16_ENTER_D5 --save-checkpoint=m17`
  - Resultado: **exit `0`**, **`30,830` fotogramas (`516.18 s`)**, **`0` muertes**, **27/27 hitos** (`M16_GHOST_HOUSE`, `M16_GHOST_GRAVE`, `M16_ENTER_D5`), **`56/56` PV**, `bombs=9`, `rupees=28`, entrada limpia en `0x04:0xa1`.
  - Sin regresiones verificadas en `m15 → M15_D4_CLEAR`.

### Fase 6B · Fauces del Bagre (`bot/d5-catfishs-maw.js`) — EN CALIBRACIÓN

- Módulo completo de 9 etapas implementado y sintaxis `node -c` verificada (10 scripts en `index.html`: `gbc-bot.js` + 9 módulos en `bot/`).
- Tramo inicial de **Llave #1** (`0xa1 → 0xa0 → 0x9f → 0x9e → 0xa9 → 0xa8 → 0x81 → 0xa8 → 0xa9 → 0x9e → 0x9f → 0x9d → 0x9a → 0x95`) funcionando con **`0` muertes** (`tmp-d5-a9.state` en `1,867 f`; `tmp-d5-95.state` en `5,052 f` desde `tmp-d5-a9`, `44/56` PV, `bombs=9`).
- Lecturas de solo lectura añadidas en `gbc-bot.js` (`D5_ROOM_STATUS` `0xd980`, `HAS_INSTRUMENT5` `0xdb69`, `GHOST_FOLLOWING` `0xdb79`, `GHOST_VISITED_HOUSE` `0xdb7a`, `ENT_Z` `0xc310`, `ENT_FACING` `0xc380`, `ENT_MASK` `0xc2c0`, `ENT_IMMUNE` `0xc350`, `ENT_COUNTER` `0xc3d0`, `ENT_TIMER` `0xc2e0`, `ENT_INVULN` `0xc420`, `SLIME_EEL_HITS` `0xd204`, `LINK_DIVING` `0xff9c`, y campos `facing`/`z`/`vx`/`vy` para `0x5f`).
- Corrección aplicada en `0x88` (puente Gancho en columna `8`: `(8,7)` hacia `0x9e@(8,2)`, comprobando `gs.tiles[3..5*10+8] === 0x9d`).
- `fightMasterStalfos` actualizado con las hitboxes exactas de ROM (`07:70f3` banda horizontal de la espada en `state=6` y `03:6c9c` colisión aérea desplazada por `Z` en `state=8`).
- La prueba inicial del flanqueo derrotó al primer Master Stalfos y terminó con una muerte en `0x96`. Allí los suministros existen como entidades debajo de las vasijas. El bot ahora despeja a los Zols, levanta las vasijas con el Brazalete y recoge los suministros. En la prueba desde `tmp-d5-96-continuo`, recuperó 8 PV y salió con 8 bombas.
- El ataque giratorio y el flanqueo permitieron pasar el primer combate desde `m17` y llegar a `0x96` con **exit `0`**, **8 656 fotogramas**, **0 muertes**, **32/56 PV**, **6 bombas** y **27/27 hitos**. Checkpoint temporal `tmp-d5-96-continuo`.
- Desde ese checkpoint se verificó la llegada a `0x87` por `0x92 → 0x91 → 0x8e → 0x91 → 0x90 → 0x8d → 0x87` con **exit `0`**, **14 681 fotogramas**, **0 muertes**, **24/56 PV** y **6 bombas**. Esa entrada sur deja a Link al otro lado de la división de la sala. La ruta principal entra por el este mediante `0x8e → 0x88 → 0x87`. Cruza el foso de `0x8e` con la Pluma de Roc, levanta la vasija central de `0x87` y empuja el bloque hacia el oeste. La llegada a `0x84` desde `tmp-d5-96-continuo` se verificó con **exit `0`**, **15 326 fotogramas**, **0 muertes**, **44/56 PV** y **6 bombas**, guardada en `tmp-d5-84`. [Guía de la edición DX](https://en.01nintendo.com/zelda/zelda4/links-awakening-catfishs-maw/)
- **`M17_HOOKSHOT` verificado** con exit `0` y 0 muertes. Desde `tmp-d5-80`, **3 444 fotogramas**, **28/56 PV**, **3 bombas**, **28/28 hitos**, checkpoint `tmp-d5-hs`. Desde `m17`, **26 234 fotogramas**, **28/56 PV**, **3 bombas**, **28/28 hitos**, checkpoint `tmp-d5-hs-m17`.
- Desde `tmp-d5-9c`, el runner llegó a `0xa3` con exit `0`, **6 392 fotogramas**, 0 muertes y **2 llaves pequeñas**. En `0x9c`, dos impactos del Gancho por Iron Mask evitan cambiar de arma junto a las trampas. En `0x98`, el Gancho cruza los tres fosos por la fila 4 hacia el oeste y por la fila 3 hacia el este. La salida oeste está en la fila 2.
- Prueba preliminar de Chromium con `node /tmp/always-browser.cjs`. En el sandbox el puerto local `127.0.0.1:8765` devolvió `EPERM`. El mismo comando fuera del sandbox dio **exit `0`**, HTTP `200` en los diez scripts, `botReady: true` y `errors: []`. Queda pendiente repetirlo sobre la revisión de cierre.

### Cierre parcial de D5 y exploración de D6

| Prueba | Fotogramas | Resultado |
| --- | ---: | --- |
| `tmp-d5-hs → M17_D5_CLEAR`, revisión anterior a los últimos ajustes | 28 090 | Código `0`, cero muertes, 29/29 hitos, 64/64 PV |
| `tmp-d5-85 → M17_D5_CLEAR` | 5 158 | Código `0`, cero muertes, ocho golpes a Slime Eel, 64/64 PV |
| `tmp-d5-hs → 4:a5` | 20 359 | Código `0`, cero muertes, Llave Pesadilla, Gohma ×2 vencidos, 48/56 PV |
| `tmp-d5-a3 → 4:96` | 4 085 | Código `0`, cero muertes, Llave Pesadilla, 8/56 PV |
| `tmp-d5-end → OW 0xbb`, controlador de exploración | 2 238 | Código `0`, cero muertes, 64/64 PV |

El checkpoint local `tmp-d5-end` permite explorar D6. El cierre de D5 queda pendiente de la suite sobre una sola revisión. Los últimos ajustes conservan PV en los pasillos de regreso y retrasan el giro en `0x9c` hasta superar el bloque de la fila 4. En la revisión guardada, `m17` llegó a Gohma con 40/56 PV y terminó con una muerte en `0x93` a los 55 323 fotogramas. `m16` terminó con una muerte en `0x99` al intentar recoger el hada, a los 59 523 fotogramas. Ambas pruebas registraron 28 hitos. Logs `/tmp/always-d5-cierre-m17-v5.log` y `/tmp/always-d5-cierre-m16-v5.log`. D6 todavía no tiene un capítulo integrado.

## Checkpoints locales (ignorados por Git en `roms/.checkpoints/`)

- `m6.state` (`84,257 B`) — justo al entrar en Cueva de la Cola (`M6_ENTER_D1`, `26,182 f`).
- `m7.state` (`84,257 B`) — exterior de Cueva de la Cola (`0xd3`) tras el Violonchelo (`M7_D1_CLEAR`, `hp=32/32`).
- `bw.state` (`84,257 B`) — tras rescatar a BowWow (`M8_BOWWOW`, `0x15:0xe2`, `10,850 f` desde `m7`, `hp=20`).
- `m8.state` (`84,257 B`) — justo al entrar en Gruta del Cántaro (`M9_ENTER_D2`, `0x01:0x36`, `15,748 f` desde `m7`, `hp=12`).
- `m9.state` (`84,257 B`) — `M10_D2_CLEAR`, exterior de Gruta del Cántaro (`0x24`), `hp=40/40`.
- `m9-bowwow.state` y `m9-yoshi.state` — pruebas intermedias del borrador antiguo de D3.
- `m10-bananas.state`, `m10-trendy.state`, `m10-shop.state`, `m10-gear.state`, `m10-kanalet.state`, `m10-leaves.state` — checkpoints intermedios de la Fase 4A (OW M11).
- `m12.state` (`84,257 B`) — entrada a Caverna de las Llaves (`M12_ENTER_D3`, `0x02:0x52`, `20` hitos, `bombs=9`).
- `d3-46.state` (`84,257 B`) — D3 sala `0x46` antes de Botas de Pegaso (`hp=40`, `bombs=3`, `sk=1`, `0` muertes).
- `m13.state` (`84,257 B`) — Campana Marina recogida y regreso a `0xb5` desde arranque en frío (`M13_D3_CLEAR`, `188,930 f`, `48/48 PV`, `21/21` hitos, `bombs=1`, `rupees=27`, `0` muertes).
- `m14.state` (`84,257 B`) — `M14_ANGLER_KEY` (`42,516 f` desde `m13`, `22` hitos, `hp=24/48`, `rupees=20`, `0` muertes).
- `m15.state` (`84,257 B`) — entrada a Túnel del Pescador (`M15_ENTER_D4`, `0x03:0x7a`, `63,096 f` desde `m13`, `23` hitos, `hp=40/48`, `bombs=11`, `rupees=2`, `tradeItem=7`, `goldenLeaves=6`, `0` muertes).
- `m16.state` (`84,257 B`) — Arpa del Oleaje recogida y regreso a `0x2b` (`85,58`) desde arranque en frío (`M15_D4_CLEAR`, `285,010 f`, `56/56 PV`, `24/24` hitos, `bombs=9`, `rupees=23`, `tradeItem=7`, `goldenLeaves=6`, `0` muertes). Base para Fase 6 (D5).
- `m17.state` (`84,257 B`) — entrada a Fauces del Bagre (`M16_ENTER_D5`, `0x04:0xa1`, `30,830 f` desde `m16`, `27/27` hitos, `56/56 PV`, `bombs=9`, `rupees=28`, `0` muertes).
- `tmp-d5-a9.state` (`84,257 B`, temporal) — D5 sala `0x04:0xa9` (`1,867 f`), tras `0x9f` y `0x9e`. Eliminar al cerrar la Fase 6.
- `tmp-d5-95.state` (`84,257 B`, temporal) — D5 sala `0x04:0x95` (`5,052 f` desde `tmp-d5-a9`, `bombs=9`, `sk=0`), frente a Master Stalfos #1. Eliminar al cerrar la Fase 6.

## Hoja de ruta

- **Fase 3A (completa)**: `M8_BOWWOW` (cueva de los Moblins + rescate de BowWow) → `M9_ENTER_D2` (Pantano de Goponga + entrada a Gruta del Cántaro).
- **Fase 3B (completa)**: `M10_D2_CLEAR` — `bot/d2-bottle-grotto.js` verificada en `m8`, `m7`, arranque en frío (`81,437 f`, `0` muertes) y Chromium headless.
- **Fase 4 (completa)**: Fase 4A y 4B verificadas en `m12` (`35,570 f`), `m9` (`111,563 f`), arranque en frío (`188,930 f` / `3163.20 s`, `21/21` hitos, `0` muertes, `48/48` PV) y Chromium headless.
- **Fase 5 (completa)**: Fase 5A y 5B verificadas en `m15` (`30,461 f`), `m13` (`96,820 f`), arranque en frío (`285,010 f` / `4771.84 s`, `24/24` hitos, `0` muertes, `56/56` PV, `bombs=9`, `rupees=23`) y Chromium headless (`botReady: true`, HTTP `200` en los 8 scripts, `errors: []`).
- **Fase 6 (en progreso)**: Fase 6A (OW M16 → `m17`) verificada (`30,830 f`, `27/27` hitos, `0` muertes, `56/56` PV). Fase 6B (`bot/d5-catfishs-maw.js`) con `M17_HOOKSHOT` verificado desde `m17`. `M17_D5_CLEAR` sigue pendiente.
- **Fases 7–9**: D6 (Santuario del Rostro) → D7 (Torre del Águila) → D8 (Roca Tortuga) → Huevo del Pez del Viento (`ENDING`).

## Comandos para reanudar verificación

```bash
# Verificar Fase 2 y Fase 3B desde arranque en frío
node scripts/test-bot.js 85000 --target=M7_D1_CLEAR
node scripts/test-bot.js 115000 --target=M10_D2_CLEAR --expect-milestones=13

# Verificar Fase 4A (OW M11–M12, ya pasando con 0 muertes)
node scripts/test-bot.js 20000 --from=m10-leaves --target=M12_ENTER_D3
node scripts/test-bot.js 120000 --from=m9 --target=M12_ENTER_D3

# Continuar Fase 4B (D3) desde m12 o d3-46
node scripts/test-bot.js 55000 --from=m12 --target=M13_D3_CLEAR --dump-rooms --save-checkpoint=m13
node scripts/test-bot.js 35000 --from=d3-46 --target=M13_D3_CLEAR --dump-rooms

# Cierre completo de Fase 4 (cuando D3 pase)
node scripts/test-bot.js 160000 --from=m9 --target=M13_D3_CLEAR
node scripts/test-bot.js 260000 --target=M13_D3_CLEAR --expect-milestones=21

# Fase 5 (D4) — verificada sobre la revisión de cierre (0 muertes)
node scripts/test-bot.js 70000 --from=m15 --target=M15_D4_CLEAR --save-checkpoint=m16
node scripts/test-bot.js 180000 --from=m13 --target=M15_D4_CLEAR
node scripts/test-bot.js 340000 --target=M15_D4_CLEAR --expect-milestones=24 --save-checkpoint=m16
node /tmp/always-browser.cjs

# Fase 6 (D5) — verificación del Gancho e iteración desde ese checkpoint
node scripts/test-bot.js 60000 --from=m17 --target=M17_HOOKSHOT --save-checkpoint=tmp-d5-hs-m17
node scripts/test-bot.js 45000 --from=tmp-d5-hs --target=M17_D5_CLEAR --save-checkpoint=tmp-d5-end

# Cierre completo de Fase 6 (cuando D5 pase, todas sobre la misma revisión final)
node scripts/test-bot.js 90000 --from=m17 --target=M17_D5_CLEAR --save-checkpoint=m18
node scripts/test-bot.js 140000 --from=m16 --target=M17_D5_CLEAR
node scripts/test-bot.js 420000 --target=M17_D5_CLEAR --expect-milestones=29 --save-checkpoint=m18
node /tmp/always-browser.cjs
```
