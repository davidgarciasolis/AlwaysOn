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

## Fase 4 · Caverna de las Llaves (en progreso)

### Fase 4A · Mundo exterior M11–M12 (`bot/ow-key-cavern.js`) — VERIFICADA (`0` muertes)

- **`m9 → M12_ENTER_D3`**: `node scripts/test-bot.js 120000 --from=m9 --target=M12_ENTER_D3`
  - Resultado: **exit `0`**, **`78,016` fotogramas (`1306.20 s`)**, **`0` muertes**, **20/20 hitos**, `hp=16`, `bombs=9`, `goldenLeaves=6`, `tradeItem=5`.
  - Hitos nuevos verificados: `M11_BOWWOW_RETURNED` (`f=4274`), `M11_YOSHI_DOLL` (`f=15011`), `M11_BANANAS` (`f=22614`), `M11_SHOVEL_BOMBS` (`f=45638`), `M11_GOLDEN_LEAVES` (`f=62590`), `M11_SLIME_KEY` (`f=73234`), `M12_ENTER_D3` (`f=78016`, `0x02:0x52`).
- **`m10-leaves → M12_ENTER_D3`**: `node scripts/test-bot.js 20000 --from=m10-leaves --target=M12_ENTER_D3`
  - Resultado: **exit `0`**, **`15,201` fotogramas (`254.51 s`)**, **`0` muertes**, `hp=40`, `bombs=9`, `goldenLeaves=6`, `tradeItem=5` (checkpoint `m12.state` guardado en `14,985 f`, `hp=36`, `bombs=9`, `20` hitos).

### Fase 4B · Caverna de las Llaves

`scripts/test-bot.js` verificó `M13_D3_CLEAR` en el exterior `0xb5`, con **21/21 hitos, 0 muertes, 48 PV y una bomba restante**.

| Origen | Fotogramas |
| --- | ---: |
| `m9`, salida de D2 | 109.381 |
| `m12`, entrada de D3 | 34.334 |
| `d3-46`, antes de las Botas de Pegaso | 26.908 |
| `d3-5a`, entrada al jefe | 3.754 |

La ruta recoge la tercera llave con ataques giratorios en `0x48` tras obtener las Botas de Pegaso. Usa una bomba en la pared este de `0x4a` para conseguir la Llave Pesadilla y otra en la pared oeste de `0x42` para llegar a la cuarta llave en `0x41`. La quinta se recoge en `0x53` con las Botas. Link abre los cuatro bloques con cerradura, atraviesa el pasaje 2D y recoge la Campana Marina tras vencer a Slime Eyes.

Desde `m9`, Link entró en D3 con 16 PV. El hada de `0x41` y los corazones de `0x4a` permitieron recuperar vida durante la ruta. Queda por cerrar la verificación en arranque en frío.

- **Chromium headless por CDP** en `http://127.0.0.1:8765/?scene=gbc&speed=max`. `gbc-bot.js` y los cinco módulos del bot respondieron HTTP 200. `window.AlwaysOnBot.createBot` estuvo disponible y CDP registró 0 errores de consola o de página.
- **Regresiones encontradas al arrancar en frío**. Se ajustaron la puerta y la escalera de D1, la espera para que BowWow despeje el pantano, la evasión contra Hinox y el acceso al cofre de rupias desde `0xa1` al salir de la casa de Madam MeowMeow. Desde `cold-d2-swamp`, el runner verificó `M10_D2_CLEAR` en 25.493 f con 13/13 hitos y 0 muertes.
- **Pendiente**. La prueba desde `cold-d2-clear` recogió la llave de `0x41` y terminó con una muerte al volver a `0x43` (`f=91.538`). La ejecución posterior desde arranque en frío se registró en `/tmp/always-cold-m13-route-final.log`. Hace falta confirmar su resultado final.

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
- `m13.state` (`84.257 B`) — Campana Marina recogida y regreso a `0xb5` (`M13_D3_CLEAR`, `48/48 PV`, `21/21` hitos, `0` muertes).

## Hoja de ruta

- **Fase 3A (completa)**: `M8_BOWWOW` (cueva de los Moblins + rescate de BowWow) → `M9_ENTER_D2` (Pantano de Goponga + entrada a Gruta del Cántaro).
- **Fase 3B (completa)**: `M10_D2_CLEAR` — `bot/d2-bottle-grotto.js` verificada en `m8`, `m7`, arranque en frío (`81,437 f`, `0` muertes) y Chromium headless.
- **Fase 4 (en progreso)**: Fase 4A verificada (`m9 → M12_ENTER_D3`, `78,016 f`, `0` muertes, `20/20` hitos); Fase 4B alcanza `M13_D3_CLEAR` desde `m12`, `d3-46` y `d3-5a`. El recorrido desde `m9` llegó también a `M13_D3_CLEAR` en 109.381 f. Queda la prueba en arranque en frío.
- **Fases 5–9**: D4 (Túnel del Pescador) → D5 (Fauces del Bagre) → D6 (Santuario del Rostro) → D7 (Torre del Águila) → D8 (Roca Tortuga) → Huevo del Pez del Viento (`ENDING`).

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
```
