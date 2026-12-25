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

- **Fases 1–5 (D1–D4) cerradas y verificadas** en el commit `6b099d4` (arranque en frío `285 010 f`, `24/24` hitos, `0` muertes, `56/56 PV`).
- **Avance de Fase 6 guardado en commit local WIP** encima de `6b099d4` (sintaxis `node -c` OK en `gbc-bot.js`, `bot/ow-catfishs-maw.js` y `bot/d5-catfishs-maw.js`; 10 scripts en `index.html`):
  - **Fase 6A (OW M16 → `M16_ENTER_D5`, `bot/ow-catfishs-maw.js`) verificada**: **exit `0`**, **30 830 f (516,18 s)**, **0 muertes**, **27/27 hitos** (`M16_GHOST_HOUSE`, `M16_GHOST_GRAVE`, `M16_ENTER_D5`), **56/56 PV**, `bombs=9`, `rupees=28`, checkpoint local `roms/.checkpoints/m17.state` en `0x04:0xa1`. Sin regresiones en `m15 → M15_D4_CLEAR`.
  - **Fase 6B (D5 Fauces del Bagre, `bot/d5-catfishs-maw.js`) en calibración**:
    - Tramo de Llave #1 (`0xa1 → 0xa0 → 0x9f → 0x9e → 0xa9 → 0xa8 → 0x81 → 0xa8 → 0xa9 → 0x9e → 0x9f → 0x9d → 0x9a → 0x95`) funcionando con `0` muertes (`tmp-d5-a9.state` en `1 867 f`; `tmp-d5-95.state` en `5 052 f` desde `tmp-d5-a9`, `44/56 PV`, `bombs=9`).
    - Corrección ya aplicada en `0x88`: puente de Gancho en columna `8` (`(8,7)` hacia `0x9e@(8,2)`).
    - Lecturas de solo lectura añadidas en `gbc-bot.js` (incluido `ENT_Z` `0xc310` y `facing`/`z`/`vx`/`vy` en `0x5f`), y `fightMasterStalfos` actualizado con las hitboxes exactas de ROM (`07:70f3` banda de espada en `state=6` y `03:6c9c` colisión aérea desplazada por `Z` en `state=8`).
    - Última prueba `tmp-d5-95 → M17_HOOKSHOT` (`/tmp/d5-hs-run2.log`, `25 000 f`): **`0` muertes** durante toda la prueba (`hp=28`, cero daño tras `f=906`), pero entró en bucle de espadazos a `dy=-16` sin alcanzar a `0x5f@(136..138,30)`. Ya se aplicó en disco el ajuste de `inSwordRange` (`dist <= 13` / `|dy| <= 12` / `|dx| <= 16 && |dy| <= 8`) y flanqueo horizontal cuando `ms.y < 44`, **pendiente de ejecutar**.
- Checkpoints locales conservados: `m16.state`, `m17.state`, `tmp-d5-a9.state` y `tmp-d5-95.state` (eliminar `tmp-d5-*` al cerrar la Fase 6).

## Reanudación (cerrar Fase 6 · D5 Fauces del Bagre y continuar Fases 7–9)

1. Ejecuta el ajuste ya aplicado en `0x95` (Master Stalfos #1–#4 → Gancho):
   ```bash
   node scripts/test-bot.js 25000 --from=tmp-d5-95 --target=M17_HOOKSHOT --save-checkpoint=tmp-d5-hs
   ```
   Si alguna sala falla o pierde demasiada vida (`0x95`, `0x96` recarga de bombas a `>= 11`, `0x91`, `0x92`, `0x87`, `0x84`, `0x80`), usa `--trace-room=4:XX --dump-rooms` y ajusta `bot/d5-catfishs-maw.js`.
2. Continúa desde `tmp-d5-hs` hasta `M17_D5_CLEAR`:
   ```bash
   node scripts/test-bot.js 45000 --from=tmp-d5-hs --target=M17_D5_CLEAR --save-checkpoint=tmp-d5-end
   ```
   Verifica y ajusta si hace falta: Llave #3 (`0x9c..0x97`), Llave #2 (`0x8e/0x8f/0x88` col `8`), buceo y Llave Pesadilla (`0x8d/0xa3/0xa2/0x86`), Gohma ×2 (`0x94/0x93`), túnel 2D (`0xa5/0xa4` Gancho vertical en `0x8f@(6,1)`), `0x8c/0x8b`, Slime Eel (`0x85`: Gancho arriba/abajo + 8 espadazos al corazón expuesto) y Marimba del Viento (`0x82`).
3. Ejecuta las cuatro verificaciones de cierre sobre la misma revisión final (todas con exit `0` y `0` muertes):
   ```bash
   node scripts/test-bot.js 90000 --from=m17 --target=M17_D5_CLEAR --save-checkpoint=m18
   node scripts/test-bot.js 140000 --from=m16 --target=M17_D5_CLEAR
   node scripts/test-bot.js 420000 --target=M17_D5_CLEAR --expect-milestones=29 --save-checkpoint=m18
   node /tmp/always-browser.cjs
   ```
   Confirma HTTP `200` en los 10 scripts (`gbc-bot.js` + 9 módulos en `bot/`), `botReady: true`, `errors: []`. Si Chromium falla con `EPERM` en `127.0.0.1:8765`, repórtalo al usuario.
4. Elimina `roms/.checkpoints/tmp-d5-*`, actualiza `PROGRESS.md`, `HANDOFF.md` y `CONTINUAR.md` con las métricas verificadas, haz commit local limpio (sin `git push`) y continúa con las Fases 7–9 de `HANDOFF.md`: D6 (Santuario del Rostro), D7 (Torre del Águila), D8 (Roca Tortuga) y Huevo del Pez del Viento hasta `ENDING`.
