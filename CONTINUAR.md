# Prompt de continuación

Trabaja en `/home/noname/AlwaysOn`. Antes de editar, lee `HANDOFF.md`, `PROGRESS.md` y este archivo. El objetivo sigue siendo completar *The Legend of Zelda: Link's Awakening DX* hasta `ENDING` con el bot autónomo.

## Reglas

- Usa solo `runner.readByte` sobre WRAM, HRAM y ROM y entradas reales de mando. Cero trucos y cero escrituras en la memoria del juego.
- Mantén `roms/`, las ROMs, las partidas y los checkpoints fuera de Git. Haz commits solo en local. Cualquier `git push` requiere autorización explícita.
- Nunca copies `roms/.checkpoints/d3-draft/key-cavern-core.js` sobre `gbc-bot.js`.
- Compara `goldenLeaves` (`0xdb15`) con igualdad exacta (`=== 5`, `=== 0xff`, `=== 6`).
- Responde en español y actualiza `PROGRESS.md`, `HANDOFF.md` y `CONTINUAR.md` en español.
- Da por verificados los hitos únicamente cuando `scripts/test-bot.js` tenga exit `0` y **0 muertes**.

## Punto de partida

- **Fases 1–5 (D1, D2, D3 y D4) completas y verificadas** sobre la misma revisión final (commit local de cierre de Fase 5 encima de `c1add66`):
  - `m15 → M15_D4_CLEAR` (`--save-checkpoint=m16`): **exit `0`**, **30 461 f (510,00 s)**, **24/24 hitos**, **0 muertes**, **56/56 PV**, `bombs=9`, `rupees=16`.
  - `m13 → M15_D4_CLEAR`: **exit `0`**, **96 820 f (1621,03 s)**, **24/24 hitos**, **0 muertes**, **56/56 PV**, `M14_ANGLER_KEY` (`f=45 664`, `hp=40`), `M15_ENTER_D4` (`f=64 692`, `hp=40`), `bombs=9`, `rupees=26`.
  - Arranque en frío (`f=0 → M15_D4_CLEAR`, `--expect-milestones=24 --save-checkpoint=m16`): **exit `0`**, **285 010 f (4771,84 s / 1h 19m 31,8s)**, **24/24 hitos**, **0 muertes**, **56/56 PV**, `bombs=9`, `rupees=23`, `tradeItem=7`, `goldenLeaves=6`, `OW 0x2b (85,58)`.
  - Chromium headless (`node /tmp/always-browser.cjs`): HTTP `200` en `gbc-bot.js` y los 7 módulos de `bot/`, `botReady: true`, `errors: []`.
- El checkpoint local `roms/.checkpoints/m16.state` (`84 257 B`) guarda el estado tras D4 en `OW 0x2b`, Link `(85,58)`, `56/56 PV`, `bombs=9`, `rupees=23`. Los checkpoints temporales `tmp-d4-*` ya fueron eliminados.

## Reanudación (Fase 6 · D5 Fauces del Bagre)

1. Inspecciona en la ROM las tablas de la Fase 6: ruta exterior `OW 0x2b → Bahía de Martha 0xd9 → entrada D5`, minimapa de D5 (`mapId=0x04`), cofres, eventos, entidades, warps, Master Stalfos ×4, Gancho y Slime Eel.
2. Crea los módulos `bot/ow-catfishs-maw.js` y `bot/d5-catfishs-maw.js` con `Bot.registerChapter(...)`, regístralos en `index.html` y `gbc-bot.js`, y añade los hitos `M16_ENTER_D5` / `M17_D5_CLEAR` y soporte de checkpoint en `scripts/test-bot.js`.
3. Itera desde `m16` con `0` muertes hasta completar D5 (Xilófono del Viento), y al cerrar la Fase 6 valida tramo continuo + arranque en frío + `node /tmp/always-browser.cjs`.
4. Continúa con las Fases 7–9 de `HANDOFF.md`: D6 (Santuario del Rostro), D7 (Torre del Águila), D8 (Roca Tortuga) y el Huevo del Pez del Viento hasta `ENDING`.
