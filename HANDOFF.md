# Plan de traspaso y continuación (HANDOFF) — Bot autónomo LADX (`AlwaysOn`)

Este documento permite que otra IA (o sesión nueva) retome el proyecto exactamente donde se quedó, sin perder contexto ni redescubrir mecánicas ya verificadas.

---

## 1. Objetivo y reglas innegociables

- **Objetivo**: completar *The Legend of Zelda: Link's Awakening DX* (GBC) de principio a fin (`M0_WAKE` → `ENDING`) mediante un bot autónomo.
- **Restricción absoluta**: **100 % solo lectura** sobre WRAM/HRAM/ROM (`runner.readByte`) + entradas reales de mando (cero escrituras en WRAM/HRAM/SRAM, cero trucos o atajos).
- **Seguridad de Git**: **NUNCA** commitear ni subir ROMs (`.gbc`, `.gb`), partidas (`.sav`, `.srm`), checkpoints (`.state`) ni nada dentro de `roms/` (ignorado en `.gitignore`).
- **Remoto**: **no hacer `git push`** sin autorización explícita del usuario.
- **Idioma**: **español** para respuestas al usuario, `PROGRESS.md` y `HANDOFF.md`.
- **Criterio de verificación**: solo reportar hitos verificados en Node.js (`scripts/test-bot.js`) con **`0` muertes**. Para ahorrar tiempo/coste, iterar siempre desde el checkpoint local más cercano (`--from=m8`, `--from=m9`, etc.) y reservar el arranque en frío (`frame 0`) para validar el cierre de cada fase.

---

## 2. Estado al pausar

- **Fase 3B (D2) completa y verificada**: `M10_D2_CLEAR` alcanzada desde `m8` (**23,832 f**), desde `m7` (**40,628 f**) y en arranque en frío completo (**81,437 f** / **1363.48 s**), todas con **13/13 hitos**, **0 muertes**, **40/40 de vida** y el Cuerno de Caracola. Smoke test en Chromium headless pasado con HTTP 200 para el núcleo y los tres capítulos, y `0` errores de consola/página.
- El checkpoint `m9` está en el exterior de D2, sala `0x24`.
- El borrador local de D3 devolvió a BowWow y consiguió a Yoshi en pruebas por checkpoint con 0 muertes. El tramo posterior obtuvo comida para perro y murió en `0xe2` al ir a casa de Sale. Quedaron guardados `m9-bowwow`, `m9-yoshi`, el borrador con su runner en `roms/.checkpoints/d3-draft/` y las trazas en `roms/.checkpoints/logs/`.
- La aplicación carga los capítulos `bot/d1-tail-cave.js`, `bot/ow-bowwow.js` y `bot/d2-bottle-grotto.js`. Los checkpoints y el borrador siguen ignorados por Git. Consulta [PROGRESS.md](PROGRESS.md) para el detalle de las verificaciones.

## 3. Conocimiento técnico ya verificado (no redescubrir)

- **Interruptor de cristal (`0xD6FB`)**: `0xDB` es transitable solo si `=== 0`, `0xDC` solo si `!== 0`. No se pueden saltar bloques levantados con la Pluma de Roc.
- **Brazalete de Poder (`0xC15A`, `0xC15C`)**:
  1. Agarrar manteniendo `[face, braceletBtn]` hasta `gs.linkBlocked === 1 && gs.linkAnim >= 54 && gs.linkAnim <= 61`.
  2. Tirar hacia atrás `[LINK_DIR_OPP[gs.linkDir], braceletBtn]` con latch de 16 frames (`bot._d2Pull`).
  3. Soltar el botón durante la animación de levantamiento (`gs.carrying === 55`, o `gs.carrying === 1 && gs.linkBlocked !== 0`).
  4. Con `gs.carrying === 1 && gs.linkBlocked === 0`, pulsar `braceletBtn` para lanzar.
- **Física 2D (`ss=2`)**:
  - `gs.linkZ` es **siempre `0`** en 2D; saltar cambia `gs.linkY`, no `gs.linkZ`.
  - Un salto completo con Pluma de Roc sube ~21 px (NO 32 px).
  - Nunca mantener `featherBtn` fijo ni usar `bot._pulse()` sin `activePulse` (`_pulse` solo devuelve el botón en el primer fotograma). Usar el contador explícito `bot._ssJumpHold` / `bot._ssJumpCool` ya implementado en `handleSideScrollD2`.
- **Sala `0x27` (puzle de orden estricto)**:
  - Primero empujar `(4,4)=0xa7` hacia abajo y `(5,4)=0xa7` hacia la derecha para abrir la jaula antes de lanzar vasijas.
  - Matar en orden estricto: **Pols Voice (`0x18`) → Keese (`0x19`) → Moblin (`0x0b`)**. Ya funciona en [bot/d2-bottle-grotto.js](file:///home/noname/AlwaysOn/bot/d2-bottle-grotto.js).
- En `0x3a`, levantar la vasija `0xd6` con el Brazalete y subir con ella a la plataforma `0xa5`. El peso permite bajar de `y=80` a `y=105`.
- En `0x2d`, rodear por el sur y cruzar los dos fosos hacia el norte con la Pluma de Roc. El Genio, su botella y sus proyectiles comparten el tipo `0x5c`. El byte de estado privado distingue sus roles. Aturdir la botella con espada, levantarla y lanzarla a una pared tres veces. Usar espada y pluma para la segunda forma.
- En el pantano, si Link llega con un corazón, usar la orilla de `0x23` para que BowWow coma la flor gigante y recoger el corazón que deja. La aproximación activa el movimiento conservador contra Hinox durante ese recorrido.

## 4. Al retomar

1. Ejecutar el arranque en frío de D2 hasta que termine. Las pruebas desde `m7` y `m8` ya completaron los 13 hitos. Repetir la prueba de Chromium si cambia la integración.
2. Trabajar desde el borrador local y `m9-yoshi` para resolver el cruce de `0xe2` hacia Sale. El runner del borrador carga una copia del núcleo anterior a los últimos ajustes de combate, por lo que su uso debe empezar en un checkpoint de D3. Ejecutarlo desde la raíz con `node roms/.checkpoints/d3-draft/key-cavern-test.cjs 15000 --from=m9-yoshi --target=M11_BANANAS --dump-ow --verbose`.
3. D3 necesita los plátanos para Kiki, cinco Hojas Doradas para Richard y la Pala para desenterrar la Llave del Limo. Integrar el capítulo cuando el tramo que vaya a quedar activo funcione desde `m9`.

El runner acepta `--room=1:3a` o `--room=ow:23` para guardar un checkpoint en la sala objetivo, y `--trace-room` usa el mismo formato. Una muerte o una cantidad de hitos distinta de `--expect-milestones` hacen fallar la ejecución. El aviso de permanencia en la misma sala imprime el estado y deja correr el presupuesto de fotogramas.

## 5. Hoja de ruta completa hasta el final (Fases 4–9)

Patrón estándar para cada fase:
1. Verificar direcciones WRAM, IDs de entidades, tablas de cofres y warps directamente desde la ROM (no adivinar).
2. Crear capítulo modular `bot/<modulo>.js` usando `Bot.registerChapter(...)` y registrarlo en [index.html](file:///home/noname/AlwaysOn/index.html) y [gbc-bot.js](file:///home/noname/AlwaysOn/gbc-bot.js).
3. Añadir hitos y soporte de checkpoint en [scripts/test-bot.js](file:///home/noname/AlwaysOn/scripts/test-bot.js).
4. Iterar rápido desde el checkpoint anterior (`--from=m9`, etc.) con `0` muertes.
5. Verificar tramo continuo + arranque en frío + smoke test en Chromium.
6. Actualizar `PROGRESS.md` y hacer commit local limpio.

| Fase | Objetivo | Contenido principal |
| --- | --- | --- |
| **Fase 4 (D3)** | `M11_SLIME_KEY` → `M12_ENTER_D3` → `M13_D3_CLEAR` | Devolver BowWow en `0x10:0xa7`, trueque inicial (Plátanos para Kiki), Castillo Kanalet (5 Hojas Doradas) → Villa de Richard → **Llave del Limo** → abrir `0xb5` → `bot/d3-key-cavern.js` (Botas de Pegaso, Slime Eyes, Campana Marina). |
| **Fase 5 (D4)** | `M14_ANGLER_KEY` → `M15_D4_CLEAR` | Desierto de Yarna (Lanmola → Llave del Pescador) + Marin/Morsa (según ruta) → cascada → `bot/d4-anglers-tunnel.js` (Aletas, Pez Pescador, Arpa del Oleaje). |
| **Fase 6 (D5)** | `M16_ENTER_D5` → `M17_D5_CLEAR` | Bahía de Martha → `bot/d5-catfishs-maw.js` (Gancho, Master Stalfos ×4, Slime Eel, Xilófono del Viento). |
| **Fase 7 (D6)** | `M18_FACE_KEY` → `M19_D6_CLEAR` | Santuario del Rostro + Armos Knight → Llave del Rostro → `bot/d6-face-shrine.js` (Brazalete Nv.2, Facade, Triángulo de Coral). |
| **Fase 8 (D7)** | `M20_BIRD_KEY` → `M21_D7_CLEAR` | Pollo volador (Balada del Sapo/Gallo) + Llave del Pájaro → `bot/d7-eagles-tower.js` (Escudo Espejo, 4 pilares con la esfera, Evil Eagle, Órgano de la Calma). |
| **Fase 9 (D8 + Final)** | `M22_D8_CLEAR` → `ENDING` | Ocarina + canciones necesarias → `bot/d8-turtle-rock.js` (Cetro de Fuego, Hot Head, Tambor del Trueno) → despertar el Huevo del Pez del Viento y vencer a las Pesadillas → créditos finales (`ENDING`). |

---
