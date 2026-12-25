# Prompt de continuación para otra IA

Trabaja en `/home/noname/AlwaysOn`. Lee `HANDOFF.md` y `PROGRESS.md` antes de editar. El objetivo es que el bot complete Link’s Awakening DX hasta `ENDING`.

El bot solo puede leer WRAM, HRAM y ROM mediante `runner.readByte` y enviar entradas reales de mando. Usa los checkpoints existentes para pruebas locales. Quedan prohibidos los trucos y las escrituras en memoria del juego. Nunca añadas a Git ROMs, partidas, checkpoints ni archivos bajo `roms/`. No hagas `git push` sin autorización explícita. Nunca copies `roms/.checkpoints/d3-draft/key-cavern-core.js` sobre `gbc-bot.js`. Compara los estados de `goldenLeaves` por igualdad exacta (`=== 5`, `=== 0xff`, `=== 6`). Responde y actualiza la documentación en español. Solo da por verificados los hitos que pasen `scripts/test-bot.js` con cero muertes.

**Punto de partida.** Fase 4 (D3 Caverna de las Llaves) está completa y verificada en arranque en frío (`0 → M13_D3_CLEAR`): `188,930` f (`3163.20 s`), `21/21` hitos, `0` muertes, `48/48` PV, `bombs=1`, `rupees=27`. También pasó desde `m12` (`35,570` f) y `m9` (`111,563` f) con `0` muertes y `48/48` PV. El checkpoint `roms/.checkpoints/m13.state` se actualizó desde arranque en frío. El smoke test por CDP cargó `gbc-bot.js` y todos los `bot/*.js` con HTTP `200` y cero errores de página o consola.

1. Continúa la Fase 5 desde `m13`. Implementa `bot/ow-angler-tunnel.js` para Tarin/panal (`0x87`, `tradeItem=6`), Oso Chef/piña (`0x10:0xd7`, `tradeItem=7`), Marin (`0xf5`, `0xdb73=1`), morsa (`0xfd`), Lanmola (`0xce`, `M14_ANGLER_KEY`) y entrada a D4 (`0x2b → 0x1b → ALT 0x2b → 0x03:0x7a`, `M15_ENTER_D4`, checkpoint `m15.state`).
2. Después implementa `bot/d4-anglers-tunnel.js` y verifica `M15_D4_CLEAR` con `0` muertes.
3. Sigue con D5, D6, D7, D8 y el Huevo del Pez del Viento según la tabla de `HANDOFF.md`. En cada fase registra el capítulo en los puntos de entrada del proyecto, guarda el checkpoint, verifica el tramo continuo y el arranque en frío con cero muertes, repite el smoke test y actualiza ambos documentos antes de hacer un commit local.
