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

## Fase 5 · Túnel del Pescador (en progreso: 5A verificada, 5B en calibración)

### Fase 5A · Mundo exterior M14–M15 (`bot/ow-angler-tunnel.js`) — VERIFICADA (`0` muertes)

- **`m13 → M14_ANGLER_KEY`**: `node scripts/test-bot.js 90000 --from=m13 --target=M14_ANGLER_KEY --save-checkpoint=m14`
  - Resultado: **exit `0`**, **`42,516` fotogramas (`711.83 s`)**, **`0` muertes**, **22/22 hitos**, `hp=24/48`, `rupees=20`.
- **`m13 → M15_ENTER_D4`**: `node scripts/test-bot.js 140000 --from=m13 --target=M15_ENTER_D4 --save-checkpoint=m15`
  - Resultado: **exit `0`**, **`63,096` fotogramas (`1056.4 s` / `17m 36.4s`)**, **`0` muertes**, **23/23 hitos**, entrada en `0x03:0x7a`, `link=(72,31)`, **`hp=40/48`, `bombs=11`, `rupees=2`, `tradeItem=7`, `goldenLeaves=6`**.
- **Recorrido verificado**: Tarin/Panal (`0x87`, `tradeItem=6`), Oso Chef/Piña (`0x10:0xd7`, `tradeItem=7`), Marin (`0xf5`, `0xdb73=1`), Morsa (`0xfd`), Desierto de Yarna evitando cactus (`0xcf(1,7)→0xdf(0,2)→0xde`) y Lanmola (`0xce`, `M14_ANGLER_KEY`), recarga en tienda de Mabe (`0x93→0x0e:0xa1`) y Gran Hada (`0x52→0x53→0x52`, `48/48 PV`), cerradura del Pescador (`0x2b`), Cueva Tal Tal (`0x0a:0xb7`/`0xbb`/`0xbc`) y cascada (`ALT 0x1b → ALT 0x2b → 0x03:0x7a`).

### Fase 5B · Túnel del Pescador (`bot/d4-anglers-tunnel.js`) — EN CALIBRACIÓN (`0` muertes hasta `0x7b`)

- **Segmento A verificado (`m15` → suelo de `0x77`, checkpoint temporal `roms/.checkpoints/tmp-d4-77b.state`)**: pasarela elevada `0x7a → 0x77 → 0x78 → 0x74 → 0x6f → 0x70`, salto este de 3 tiles con Botas+Pluma → `0x71` (bomba `(6,4)=0xa9`, empuje `(7,4)=0xa7`, Llave #1) → `0x6b` → `0x65` (bomba `(5,4)=0xa9`, Llave #2) → regreso con salto oeste de 3 tiles en `0x70` → suelo de `0x77` (`sk=2`, `bombs=9`, `hp=20/48`, `0` muertes).
- **Primera mitad del Segmento B verificada desde `tmp-d4-77b`**: despeje de `0x77` (`2× 0x2c` + `0x1b`) y `0x78` (`2× 0x2c` + `0x1b`, ignorando Spark `0x16`), entrada a `0x7b` con **`hp=24/48`, `sk=2`, `bombs=9`, `0` muertes**.
- **Parada actual diagnosticada**: sala `0x7b` (`f=3616` desde `tmp-d4-77b`, `link=(69,38)` / `(75,38)`, `t=(4,2)`, `hp=24/48`, `0` muertes). El último Water Tektite `0x99` (`(66,110)`, tile `(4,6)`) flota sobre agua profunda `0x0e` (intransitable sin Aletas) y el código actual intenta caminar a `(4,6)` tanto en `combatClearExplicit` como para romper `(4,5)=0xdd`. Fix pendiente: bajar por el este `(7,2)` rompiendo con Espada `(7,3)→(7,4)→(7,5)→(6,5)→(5,5)→(4,5)` (y `(3,5)`), abrir el cofre `(4,4)=a0` (Llave #3) desde `(4,5)` mirando `'up'`, y rematar cualquier `0x99` sobre `0x0e` desde el tile transitable más cercano a `<= 28 px`.
- **Pendiente hasta `M15_D4_CLEAR`**: resto de Segmento B (`0x7b → 0x78 → 0x79 → 0x75 → 0x70 salto norte → 0x6a → 0x69 → 0x7d/0x7c Llave #4 → 0x69 puerta norte → 0x64`), Segmento C (`0x64` Cue Ball → `0x61` → `0x60` Aletas), Segmento D (`0x63 → 0x68` Llave #5 → `0x67` puzle 5 losetas `0x8b` → `0x1f/0x1e/0x72` → `0x76` Llave Pesadilla) y Segmento E (`0x73 → 0x6e → 0x5f/0x5e → 0x6d → 0x6c → 0x66 → 0xef/0xff` Pez Pescador → `0x62` Arpa del Oleaje → `M15_D4_CLEAR`).
- **Sintaxis JS y smoke test en Chromium headless (CDP)** (`node -c gbc-bot.js bot/*.js` y `node /tmp/always-browser.cjs`): exit `0`, HTTP `200` en `/gbc-bot.js` y los 7 módulos `/bot/*.js` (`d1-tail-cave.js`, `ow-bowwow.js`, `d2-bottle-grotto.js`, `ow-key-cavern.js`, `d3-key-cavern.js`, `ow-angler-tunnel.js`, `d4-anglers-tunnel.js`), `botReady: true`, `errors: []`.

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
- `tmp-d4-77b.state` (`84,257 B`, temporal de calibración — borrar al cerrar Fase 5) — suelo de `0x77` tras completar el Segmento A de D4 (`sk=2`, `bombs=9`, `hp=20/48`, `0` muertes).

## Hoja de ruta

- **Fase 3A (completa)**: `M8_BOWWOW` (cueva de los Moblins + rescate de BowWow) → `M9_ENTER_D2` (Pantano de Goponga + entrada a Gruta del Cántaro).
- **Fase 3B (completa)**: `M10_D2_CLEAR` — `bot/d2-bottle-grotto.js` verificada en `m8`, `m7`, arranque en frío (`81,437 f`, `0` muertes) y Chromium headless.
- **Fase 4 (completa)**: Fase 4A y 4B verificadas en `m12` (`35,570 f`), `m9` (`111,563 f`), arranque en frío (`188,930 f` / `3163.20 s`, `21/21` hitos, `0` muertes, `48/48` PV) y Chromium headless.
- **Fase 5 (en progreso: 5A verificada, 5B en calibración desde `0x7b`)**: D4 (Túnel del Pescador) — `bot/ow-angler-tunnel.js` verificada (`m14`, `m15`, `0` muertes); `bot/d4-anglers-tunnel.js` verificada hasta la entrada de `0x7b` (`tmp-d4-77b`, `0` muertes).
- **Fases 6–9**: D5 (Fauces del Bagre) → D6 (Santuario del Rostro) → D7 (Torre del Águila) → D8 (Roca Tortuga) → Huevo del Pez del Viento (`ENDING`).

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

# Fase 5B (D4) — iteración rápida desde tmp-d4-77b (parado en 0x7b)
node scripts/test-bot.js 40000 --from=tmp-d4-77b --target=M15_D4_CLEAR --dump-rooms

# Verificación y cierre de Fase 5 (cuando D4 pase)
node scripts/test-bot.js 70000 --from=m15 --target=M15_D4_CLEAR --save-checkpoint=m16
node scripts/test-bot.js 180000 --from=m13 --target=M15_D4_CLEAR
node scripts/test-bot.js 340000 --target=M15_D4_CLEAR --expect-milestones=24 --save-checkpoint=m16
```
