# Progreso del bot autónomo LADX (AlwaysOn)

Bot 100 % de solo lectura (`readByte` sobre WRAM/HRAM y tablas de colisión de la ROM) + entradas reales de mando (cero trucos ni escrituras en memoria).

## Estado verificado (Fases 1 y 2 completas)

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
- **Smoke test en Chromium headless (CDP)** en `http://127.0.0.1:8765/?scene=gbc&speed=max`: `gbc-bot.js` y `bot/d1-tail-cave.js` con HTTP `200`, `window.AlwaysOnBot` listo, `0` errores de consola/página (pendiente repetir al cerrar Fase 3 incluyendo `bot/ow-bowwow.js` y `bot/d2-bottle-grotto.js`).

## Checkpoints locales (ignorados por Git en `roms/.checkpoints/`)

- `m6.state` (`84,257 B`) — justo al entrar en Cueva de la Cola (`M6_ENTER_D1`, `26,182 f`).
- `m7.state` (`84,257 B`) — exterior de Cueva de la Cola (`0xd3`) tras el Violonchelo (`M7_D1_CLEAR`, `hp=32/32`).
- `bw.state` (`84,257 B`) — tras rescatar a BowWow (`M8_BOWWOW`, `0x15:0xe2`, `10,850 f` desde `m7`, `hp=20`).
- `m8.state` (`84,257 B`) — justo al entrar en Gruta del Cántaro (`M9_ENTER_D2`, `0x01:0x36`, `15,748 f` desde `m7`, `hp=12`).

## Hoja de ruta

- **Fase 3A (completa)**: `M8_BOWWOW` (cueva de los Moblins + rescate de BowWow) → `M9_ENTER_D2` (Pantano de Goponga + entrada a Gruta del Cántaro).
- **Fase 3B (siguiente)**: `M10_D2_CLEAR` — `bot/d2-bottle-grotto.js` (Brazalete de Poder, puzle Pols Voice/Keese/Stalfos, Llave Pesadilla, Hinox, Genie, Cuerno de Caracola).
- **Fase 4**: `M11_SLIME_KEY` → `M12_ENTER_D3` → `M13_D3_CLEAR` (Caverna de las Llaves).

## Comandos para reanudar verificación

```bash
# Verificar Fase 2 desde arranque en frío
node scripts/test-bot.js 85000 --target=M7_D1_CLEAR

# Re-generar checkpoint m7 desde m6
node scripts/test-bot.js 35000 --from=m6 --target=M7_D1_CLEAR --save-checkpoint=m7

# Re-generar checkpoint bw y m8 desde m7 (Fase 3A)
node scripts/test-bot.js 15000 --from=m7 --target=M8_BOWWOW --save-checkpoint=bw
node scripts/test-bot.js 25000 --from=m7 --target=M9_ENTER_D2 --save-checkpoint=m8

# Probar Fase 3B desde m8
node scripts/test-bot.js 35000 --from=m8 --target=M10_D2_CLEAR --save-checkpoint=m9 --dump-rooms --verbose
```
