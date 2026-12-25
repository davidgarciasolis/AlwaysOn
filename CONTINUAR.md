# Continuar el bot autónomo de Link’s Awakening DX

Trabaja en `/home/noname/AlwaysOn`. Antes de editar, lee `HANDOFF.md`, `PROGRESS.md` y este archivo. El objetivo es completar el juego desde arranque en frío hasta `ENDING`, con cero muertes.

## Reglas

- Usa únicamente lecturas de WRAM, HRAM y ROM y entradas reales del mando. No escribas en la memoria del juego ni alteres checkpoints.
- Mantén `roms/`, las ROMs, las partidas y los checkpoints fuera de Git. Haz commits solo en local. Cualquier `git push` requiere autorización explícita.
- Nunca copies `roms/.checkpoints/d3-draft/key-cavern-core.js` sobre `gbc-bot.js`.
- Compara `goldenLeaves` (`0xdb15`) con igualdad exacta (`=== 5`, `=== 0xff`, `=== 6`).
- Responde en español y actualiza `PROGRESS.md`, `HANDOFF.md` y `CONTINUAR.md` en español.
- Da un hito por verificado únicamente para la prueba en la que `scripts/test-bot.js` terminó con código `0` y cero muertes. D5 se cierra con las tres pruebas Node y Chromium sobre la misma revisión.

## Estado guardado

- Fases 1–5 cerradas en `6b099d4`. Arranque en frío hasta D4 en 285 010 fotogramas, 24/24 hitos, cero muertes y 56/56 PV.
- Fase 6A ya verificada de `m16` a `M16_ENTER_D5` en 30 830 fotogramas, 27/27 hitos, cero muertes y 56/56 PV. La entrada es `m17` en `0x04:0xa1`.
- Fase 6B completada **en una prueba desde el checkpoint del Gancho**. `tmp-d5-hs → M17_D5_CLEAR` dio código `0`, 28 090 fotogramas, 29/29 hitos, cero muertes y 64/64 PV. El checkpoint `tmp-d5-end` está en el exterior `0xd9`. La revisión de aquella prueba precede a los últimos ajustes de navegación. **El cierre continuo de D5 sigue pendiente.**
- `M17_HOOKSHOT` se verificó desde `m17` en 26 234 fotogramas y desde `tmp-d5-80` en 3 444 fotogramas. Ambas pruebas dieron código `0`, cero muertes, 28/28 hitos, 28/56 PV y 3 bombas. Checkpoints `tmp-d5-hs-m17` y `tmp-d5-hs`.
- Slime Eel se verificó desde `tmp-d5-85` en 5 158 fotogramas hasta `M17_D5_CLEAR`. El bot asestó ocho golpes y salió con 64/64 PV y cero muertes. Se queda junto a la pared izquierda entre ataques y dispara a los agujeros de la izquierda cuando la cabeza está expuesta.
- Chromium devolvió HTTP `200` en los diez scripts, `botReady: true` y `errors: []` fuera del sandbox sobre una revisión previa. Dentro del sandbox, abrir `127.0.0.1:8765` devolvió `EPERM`. Repetir sobre la revisión de cierre.
- La exploración hacia D6 llegó a `OW 0xbb` desde `tmp-d5-end` en 2 238 fotogramas, código `0`, cero muertes y 64/64 PV. El checkpoint local `tmp-d6-bb` conserva la partida. Esta exploración usó entradas reales y un controlador temporal `/tmp/always-d6-scout.cjs`. Todavía falta integrar el capítulo D6.

## Primero, cerrar D5

1. Revisa los resultados definitivos de las pruebas más recientes. En `/tmp/always-d5-cierre-m17-v5.log` y `/tmp/always-d5-cierre-m16-v5.log` quedaron las pruebas lanzadas con el código guardado. `/tmp/always-d5-cierre-frio.log` corresponde a una revisión anterior. Si los logs de `/tmp` ya no existen, ejecuta las pruebas de nuevo.
2. En revisiones anteriores, las pruebas continuas fallaron entre `0x9c`, `0x97`, `0x9d` y `0x9a` por falta de PV, y una llegó a Gohma con poca vida. El último atasco aislado estaba en el regreso este de `0x9c`, con Link en `(110,64)` contra el bloque de la fila 4. El código guardado retrasa el giro al sur hasta `x >= 119`. Verifica este ajuste en las pruebas continuas. En `0x9a` hay que matar a los Stalfos si el norte está cerrado, incluso después de obtener el Gancho. En `0x99` ya se pudo levantar el jarrón y recoger el hada antes de Gohma. La ruta también intenta curarse en la primera visita si llega con poca vida.
3. Usa el checkpoint más cercano y `--trace-room=4:XX --dump-rooms --verbose`. Los temporales útiles son `tmp-d5-84`, `tmp-d5-80`, `tmp-d5-hs`, `tmp-d5-hs-m17`, `tmp-d5-9c`, `tmp-d5-a3`, `tmp-d5-96-jefe`, `tmp-d5-a5` y `tmp-d5-85`. Para probar el tramo hasta la salida:

   ```bash
   node scripts/test-bot.js 45000 --from=tmp-d5-hs --target=M17_D5_CLEAR --save-checkpoint=tmp-d5-end
   ```

4. Ejecuta las cuatro comprobaciones sobre la misma revisión. Corre los dos comandos que guardan `m18` en secuencia para conservar el resultado del arranque en frío.

   ```bash
   node scripts/test-bot.js 90000 --from=m17 --target=M17_D5_CLEAR --save-checkpoint=m18
   node scripts/test-bot.js 140000 --from=m16 --target=M17_D5_CLEAR
   node scripts/test-bot.js 420000 --target=M17_D5_CLEAR --expect-milestones=29 --save-checkpoint=m18
   node /tmp/always-browser.cjs
   ```

5. Cuando las tres pruebas Node den código `0` con cero muertes y Chromium pase, registra las métricas, elimina `roms/.checkpoints/tmp-d5-*` y haz un commit local de cierre.

## Después, completar D6–D8 y el final

- Desde el exterior de D5, sumérgete en `(72,95)` para entrar en `0x11:0xc1`. Baja hasta `y >= 92` y nada al oeste a `0xc0`. Baja a `y >= 90`, nada a la izquierda hasta `x <= 38` y sube. Desde `0xd9` toma el norte por el carril 0, luego `0xc9` este por el carril 3, `0xca` norte por el carril 5 y `0xba` este por el carril 5 hasta `0xbb`. La costa al este de `0xca` bloquea el paso a `0xcb`.
- Integra el mundo exterior de D6 y verifica `M18_FACE_KEY` tras derrotar a Armos Knight en el Santuario del Sur. Sigue al Santuario del Rostro y verifica `M19_D6_CLEAR`.
- Continúa con el Gallo y la Llave del Pájaro, Torre del Águila, Roca Tortuga y el Huevo del Pez del Viento. Consulta la hoja de ruta de `HANDOFF.md` y valida `ENDING` desde arranque en frío con cero muertes.
