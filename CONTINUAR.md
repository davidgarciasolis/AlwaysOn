# Prompt de continuación para otra IA

Trabaja en `/home/noname/AlwaysOn`. Lee `HANDOFF.md` y `PROGRESS.md` antes de editar. El objetivo es que el bot complete *The Legend of Zelda: Link's Awakening DX* hasta `ENDING`.

**Reglas innegociables:**
- Bot 100 % de solo lectura sobre WRAM, HRAM y ROM (`runner.readByte`) + entradas reales de mando. Cero trucos y cero escrituras en memoria del juego.
- Nunca añadas ni commitees ROMs, partidas, checkpoints ni ningún archivo bajo `roms/` (ignorado en `.gitignore`).
- No hagas `git push` sin autorización explícita del usuario.
- Nunca copies `roms/.checkpoints/d3-draft/key-cavern-core.js` sobre `gbc-bot.js`.
- Compara `goldenLeaves` (`0xdb15`) siempre por igualdad exacta (`=== 5`, `=== 0xff`, `=== 6`).
- Responde y actualiza la documentación (`PROGRESS.md`, `HANDOFF.md`, `CONTINUAR.md`) en español.
- Solo da por verificados los hitos que pasen `scripts/test-bot.js` con **`0` muertes**.

**Punto de partida exacto:**
- **Fases 1–4 (D1, D2 y D3)**: completas y verificadas en arranque en frío (`0 → M13_D3_CLEAR`, `188,930` f / `3163.20 s`, `21/21` hitos, `0` muertes, `48/48` PV).
- **Fase 5A (`bot/ow-angler-tunnel.js`)**: completa y verificada con `0` muertes:
  - `m13 → M14_ANGLER_KEY` (`m14`): `42,516` f (`711.83 s`), `22/22` hitos, `hp=24/48`, `rupees=20`.
  - `m13 → M15_ENTER_D4` (`m15`): `63,096` f (`1056.4 s`), `23/23` hitos, entrada en `0x03:0x7a`, `link=(72,31)`, `hp=40/48`, `bombs=11`, `rupees=2`, `tradeItem=7`, `goldenLeaves=6`.
- **Fase 5B (`bot/d4-anglers-tunnel.js`)**: en calibración con `0` muertes hasta la entrada de `0x7b`:
  - Segmento A verificado (`m15` → suelo de `0x77`, checkpoint temporal `roms/.checkpoints/tmp-d4-77b.state`, `sk=2`, `bombs=9`, `hp=20/48`).
  - Despejadas `0x77` y `0x78` desde `tmp-d4-77b`, entrando en `0x7b` con `hp=24/48`, `sk=2`, `bombs=9`, `0` muertes.
  - **Parada actual diagnosticada en `0x7b`**: el último Water Tektite `0x99` flota sobre agua profunda `0x0e` en `(4,6)` (intransitable sin Aletas) y tanto `combatClearExplicit` como la lógica de `0x7b` intentan caminar hacia `(4,6)`. Fix exacto: bajar por el este `(7,2)` rompiendo con Espada (1 espadazo cada `0xdd`) el corredor `(7,3)→(7,4)→(7,5)→(6,5)→(5,5)→(4,5)` (y `(3,5)`), abrir el cofre `(4,4)=a0` (Llave #3) desde `(4,5)` mirando `'up'`, y rematar cualquier `0x99` sobre `0x0e` navegando al tile transitable (`phys 0x00`/`0x05`) más cercano y atacando a `<= 28 px`.
- **Smoke test en Chromium headless (`node /tmp/always-browser.cjs`)**: HTTP `200` en `/gbc-bot.js` y los 7 módulos `/bot/*.js`, `botReady: true`, `errors: []`.

**Qué hacer ahora (en orden):**
1. Corrige `0x7b` en `bot/d4-anglers-tunnel.js` e itera desde `tmp-d4-77b` (`node scripts/test-bot.js 40000 --from=tmp-d4-77b --target=M15_D4_CLEAR --dump-rooms`).
2. Calibra el resto del Segmento B (`0x7b → 0x78 → 0x79 → 0x75 → 0x70 salto norte → 0x6a → 0x69 → 0x7d/0x7c Llave #4 → 0x69 puerta norte → 0x64`), Segmento C (`0x64` Cue Ball con `--trace-room=3:64`, `0x61`, `0x60` Aletas), Segmento D (`0x63 → 0x68` Llave #5 → `0x67` puzle 5 losetas `0x8b` → `0x1f/0x1e/0x72` → `0x76` Llave Pesadilla) y Segmento E (`0x73 → 0x6e → 0x5f/0x5e → 0x6d → 0x6c → 0x66 → 0xef/0xff` Pez Pescador con `--trace-room=3:ff` → `0x62` Arpa del Oleaje → `M15_D4_CLEAR`).
3. Ejecuta las 4 verificaciones de cierre de Fase 5 (todas exit `0`, `0` muertes):
   - `node scripts/test-bot.js 70000 --from=m15 --target=M15_D4_CLEAR --save-checkpoint=m16`
   - `node scripts/test-bot.js 180000 --from=m13 --target=M15_D4_CLEAR`
   - `node scripts/test-bot.js 340000 --target=M15_D4_CLEAR --expect-milestones=24 --save-checkpoint=m16`
   - `node /tmp/always-browser.cjs` (HTTP `200` en todos los scripts, `botReady: true`, `errors: []`).
4. Borra `roms/.checkpoints/tmp-d4-*`, actualiza `PROGRESS.md`, `HANDOFF.md` y `CONTINUAR.md` con métricas verificadas y haz un commit local limpio (sin `roms/`, sin `git push`).
5. Continúa con las Fases 6–9 (D5–D8 y Huevo del Pez del Viento hasta `ENDING`) según la tabla de `HANDOFF.md`.
