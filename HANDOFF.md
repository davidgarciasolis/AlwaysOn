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

- **Fases 1, 2, 3A, 3B y 4 (D1, D2 y D3) completas y verificadas** en arranque en frío (**188,930 f** / **3163.20 s**, **21/21 hitos**, **0 muertes**, **48/48 PV**, `bombs=1`, `rupees=27`).
- **Fase 5A (OW M14–M15, `bot/ow-angler-tunnel.js`) completa y verificada** con **`0` muertes**:
  - `m13 → M14_ANGLER_KEY` (`--save-checkpoint=m14`): **42,516 f** (`711.83 s`), **22/22 hitos**, `hp=24/48`, `rupees=20`, `0` muertes.
  - `m13 → M15_ENTER_D4` (`--save-checkpoint=m15`): **63,096 f** (`1056.4 s` / `17m 36.4s`), **23/23 hitos**, entrada en `0x03:0x7a`, `link=(72,31)`, `hp=40/48`, `bombs=11`, `rupees=2`, `tradeItem=7`, `goldenLeaves=6`, `0` muertes.
- **Fase 5B (D4 Túnel del Pescador, `bot/d4-anglers-tunnel.js`) en calibración** (`0` muertes hasta la entrada de `0x7b`):
  - Segmento A verificado (`m15` → suelo de `0x77`, checkpoint temporal `roms/.checkpoints/tmp-d4-77b.state`, `sk=2`, `bombs=9`, `hp=20/48`, `0` muertes).
  - Primera mitad del Segmento B verificada desde `tmp-d4-77b` (`0x77` y `0x78` despejadas, entrada a `0x7b` con `hp=24/48`, `sk=2`, `bombs=9`, `0` muertes).
  - Parada actual diagnosticada en `0x7b` (`f=3616` desde `tmp-d4-77b`, ver diagnóstico exacto en la sección 3).
- **Checkpoints clave en `roms/.checkpoints/` (ignorados por Git)**: `m6`, `m7`, `bw`, `m8`, `m9`, `m10-bananas`, `m10-trendy`, `m10-shop`, `m10-gear`, `m10-kanalet`, `m10-leaves`, `m12` (`0x02:0x52`, `bombs=9`, `20` hitos), `d3-46` (`0x02:0x46`, `hp=40`, `bombs=3`, `sk=1`), `m13` (`0x00:0xb5`, `48/48 PV`, `bombs=1`, `rupees=27`, `tradeItem=5`, `goldenLeaves=6`, `21` hitos), **`m14`** (`42,516 f`, `22` hitos, `hp=24/48`), **`m15`** (`0x03:0x7a`, `63,096 f`, `23` hitos, `hp=40/48`, `bombs=11`, `tradeItem=7`), y temporal **`tmp-d4-77b`** (suelo de `0x77` tras Segmento A de D4; borrar al cerrar Fase 5).
- **Archivos activos de la app (`index.html`)**: `gbc-bot.js`, `bot/d1-tail-cave.js`, `bot/ow-bowwow.js`, `bot/d2-bottle-grotto.js`, `bot/ow-key-cavern.js`, `bot/d3-key-cavern.js`, `bot/ow-angler-tunnel.js`, `bot/d4-anglers-tunnel.js` (sintaxis `node -c` OK y smoke test en Chromium headless con HTTP `200` en los 8 scripts, `botReady: true`, `errors: []`).
- **ADVERTENCIA**: **NUNCA** copiar `roms/.checkpoints/d3-draft/key-cavern-core.js` sobre `gbc-bot.js` (carece del fix de velocidad de Hinox y de las mejoras de Fase 4).
- Consulta [PROGRESS.md](PROGRESS.md) para el detalle completo de verificaciones.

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

### Fase 4 (OW M11–M12 + D3 Caverna de las Llaves)

- **WRAM / lectura**:
  - `ROOM_OBJECTS` (`0xd711`) tiene **stride `16`** (`0xd711 + ty * 16 + tx`), NO `10`.
  - `bombCount` (`0xdb4d`) se almacena en **BCD** (`fromBcd`: `0x10` = 10, `0x09` = 9).
  - `goldenLeaves` (`0xdb15`) debe compararse por **igualdad exacta** (`=== 5`, `=== 0xff`, `=== 6`), nunca `>= 5` ni `>= 6`.
- **Mejoras ya integradas en `gbc-bot.js`**:
  - Centrado general de puertas dobles (`0x7c/0x7d` N/S y `0x7e/0x7f` E/O) en `_exitDungeonDoor`.
  - Cintas transportadoras interiores (`phys 0xf0..0xf3`) y tierra cavada en exterior (`phys 0x09`) transitables.
  - Opción `avoidPitBush` en `isTileWalkable`/`_findPath`/`_navigateToTile` (bloquea `0xd3`).
  - Rango de corte de arbustos ajustado a `<= 19` con cooldown `14` (evita bloqueo `blk=1` fuera de alcance).
- **Campo de Hoyos (`OW 0xc6..0xd7`) y entrada a D3 (`OW 0xb5`)**:
  - `0x5c` se corta a suelo transitable `0x04`; **`0xd3` descubre hoyo `0xe8` (`phys=0x50`)**.
  - Al salir de la Cueva de Richard en `OW 0xc6 (3,4)=e1`, es obligatorio bajar primero a `(3,6)` antes de ir al este para no cortar `(4,5)=0xd3` en hoyo.
  - La Llave de Baba (`0x3c`) se desentierra en `OW 0xc6 (7,2)` (`0xcc`, `phys=0x09`) y salta a `(98,69)`.
  - LADX clampa `linkY` en `12` mientras `linkZ > 0`: **no** se puede cambiar de sala al norte saltando.
  - En `OW 0xb5`, empujar `(6,5)=0xc0` abre `(6,1)` (`0xc2 → 0xe3`), pero se llega rodeando `0xb5 → c5 → c6 → d6 → d7 → c7 → b7 → a7 → b7 → b6 → b5 (9,2)` saltando agua `0x0e` con la Pluma de Roc.
- **Tablas ROM verificadas de D3 (`mapId=0x02`)**:
  - Minimapa: `0x50299..0x502e0` (incluye fila superior `0x40..0x43`).
  - Cofres (`indoor1`): `0x50660` (`0x46=0x05` Botas, `0x47=0x19` Llave Pesadilla, `0x51=0x1a`, `0x53=0x1a`, `0x4f=0x22` trampa Zol).
  - Eventos (`indoor1`): `0x50000` (`0x20` puertas, `0x60` cofre, `0x80` caída de llave `0x30`, `0xc0` minijefe).
  - Entidades (`indoor1`): `0x58200` (punteros a banco `0x16`, base `0x54000`).
  - Objetos de sala (`indoor1`): `0x28000` (punteros a banco `0x0a`, base `0x24000`).
- **Por qué D3 exige 5 Llaves Pequeñas (y no 2)**:
  - Las escaleras `0x4a (1,2)=be` y el bloque `0x4a (2,2)=de` están sobre una plataforma elevada inaccesible desde el sur o el este; solo se llega desde el norte tras el corredor obligatorio de **4 bloques con cerradura (`0xde`)**:
    `0x49 (8,2)` → `0x45 (8,5)` → `0x46 (2,5)` → `0x4a (2,2)` → `0x4a (1,2)=be` → `0xaa → 0xab → 0x5c → 0x5b → 0x5a → 0x59`.
  - Las 3 salas tras puertas cerradas en `0x56` (`0x54`, `0x55`, `0x58`) son de saldo neto `0` (`-1` puerta, `+1` caída).
  - Las **5 llaves netas positivas** son:
    1. `0x51` (cofre `(8,2)` tras matar enemigos, `ev=0x61`).
    2. `0x4d` (caída tras matar `5×0x9b`, `ev=0x81`).
    3. `0x48` (caída tras matar `2×0x57` + `2×0x9b`, `ev=0x81`).
    4. `0x41` (caída tras matar `3×0x55`, `ev=0x81`), accesible vía `0x4a` norte `(7..8,0)` → `0x46` pasillo derecho `(9,2)` → `0x47` oeste → `0x43` → `0x42` (bombardear pared Oeste `(0,3)=0x49`) → `0x41`.
    5. `0x53` (cofre `(8,2)` al este de `0x52`), detrás del soplador cíclico `0x53@(120,64)` (`state=1` libre `64 f`, `state=0` soplando oeste `~1.25 px/f` durante `256 f`). Caminando solo llega a `maxX=74` (probado con salto, carriles `y=58/78`, escudo, bomba y espada): **requiere Botas de Pegaso**.
- **Presupuesto de bombas en D3**: entrada con `9` → `6` en Dodongo Snakes `0x45` (`3` libres, ya 100 % exacto) → `1` en `0x4a (9,3)=0x4a` (`2` libres) → `1` en `0x42 (0,3)=0x49` (`1` libre).
- **Saltos con Botas de Pegaso (`dashJumpRunway` en `bot/d3-key-cavern.js`)**:
  - `0x47` (foso `y=4..5`): norte hasta `linkY <= 66`, sur hasta `linkY >= 112`.
  - `0x4b` (foso de 3 tiles `x=4..6`): este con carrera directa (`x<=28`, salto `x>=56`); oeste requiere **`chargeInPlace=28`** (encarar `'left'` y cargar Botas sin caminar antes de soltar hacia el foso).
- **Pairodds y suministros**. En `0x48`, perseguir a los Pairodds con la espada cargada y soltar el ataque giratorio a corta distancia. En `0x5c`, romper los cristales con las Botas y alinear la embestida con los Pairodds restantes. El bit `0x10` de `0xd940 + (sala - 0x40)` marca tanto los cofres abiertos como las llaves recogidas. En `0x4a` hay un corazón debajo de la vasija `(7,6)`. En `0x41` hay un hada debajo de la vasija `(4,4)`.
- **Pasaje 2D y jefe**. Embestir contra el Thwomp desde la plataforma superior de `0xaa`. En `0xab`, saltar con las Botas y la Pluma hacia la primera escalera y cruzar el tubo cuando baje la planta. En `0x5a`, un choque con la pared hace caer el ojo. Golpear con la espada hasta que `0xc2b0 + idx` valga `4`, cargar las Botas y embestir por el centro. Usar la Pluma y la Espada para los dos ojos separados.

### Fase 5 (OW M14–M15 + D4 Túnel del Pescador)

- **Mejoras ya integradas en `gbc-bot.js`**:
  - Lectura de `D4_ROOM_STATUS` (`0xd960..0xd97f`), `HAS_INSTRUMENT4` (`0xdb68`), `MARIN_FOLLOWING` (`0xdb73`), `MARIN_AT_VILLAGE` (`0xdb74`) y `hasFlippers`.
  - Avance de diálogo solo con `'a'` en `gameplayType === 0x09` (cinemática de playa con Marin) y `OW 0xf5`.
  - Opción `allowDeepWater` (`phys === 0x07` cuando `hasFlippers !== 0`) en `isTileWalkable`, `_findPath`, `_exitRoom`, `_exitDungeonDoor` y `_followStepRoute`.
  - Esquinas de pasarela elevada transitables (`phys 0x88..0x8b`, tiles `0x93`/`0x94`).
- **Mecánicas verificadas de Fase 5A (`bot/ow-angler-tunnel.js`)**:
  - Interacción con Marin en `OW 0xf5` a `<= 18 px` (a mayor distancia pulsa Espada).
  - Ruta segura sin cactus al desierto: `0xcf(1,7)→0xdf(0,2)→0xde`.
  - Recarga en Tienda de Mabe (`0x93→0x0e:0xa1`) + Gran Hada (`0x52→0x53→0x52`, `48/48 PV`).
  - Puzle exacto de Cueva Tal Tal `0x0a:0xb7`: `DROP(2,3)U → matar Zol 0x9b → romper (5,2)=0xdd de 1 espadazo [NO Brazalete] → PUSH(6,2)R → PUSH(6,3)D → escaleras (7,3)`.
  - Entrada por la cascada `ALT 0x1b`: alinear `x∈[68..84]` en `y=5` antes de bajar a `(4,6)=0x4a`.
- **Minimapa real 8×8 de D4 (`Bank 0x14`, `0x502e0..0x5031f`)**:
  ```text
  row 0: .. .. .. .. .. .. .. ..
  row 1: .. .. .. 60 61 .. .. ..
  row 2: .. 62 .. 63 64 .. 65 ..
  row 3: ef 66 67 68 69 6a 6b ..
  row 4: ff 6c 6d 6e 6f 70 71 ..
  row 5: 7c 7d 72 73 74 75 .. ..
  row 6: 1e 1f 76 77 78 79 .. ..
  row 7: 5e 5f .. 7a 7b .. .. ..
  ```
- **5 Llaves Pequeñas y 5 cerraduras de D4**:
  - Llaves: `0x71` cofre (`0x1a`), `0x65` cofre (`0x1a`), `0x7b` cofre `(4,4)` (`0x1a`), `0x69` (`ev=0x81`, cae como `0x30@(3,2)` en `0x7c`), `0x68` cofre (`0x1a`).
  - Cerraduras: `0x78↔0x79` (`(9,5)=33/34`, `phys=0x93`), `0x79↔0x75` (`(6,0)`), `0x6a` bloque llave (`(5,5)=0xde`), `0x69↔0x64` (`(4,0)`), `0x6e` bloque llave (`(2,2)=0xde`).
- **Tiles, entidades y puzles verificados de D4**:
  - `0xdd` (`phys=0x30`, p. ej. `0x7b` y `0x0a:0xb7`): bloque agrietado que se rompe con **1 espadazo** (NO Brazalete).
  - `0xa9` (`phys=0x30` en `0x71` y `0x65`): bloque agrietado rompible con **1 Bomba**.
  - `0x16`/`0x17`: Sparks indestructibles (no incluir nunca en objetivos para abrir puertas).
  - `0x2c`: Spiked Beetles (voltear con Escudo hasta `state >= 3` y rematar con Espada; priorizar el objetivo más cercano entre `0x2c`, `0x1b`, `0x1c`).
  - `0x15`: Bari/Slime (`hp=4`, electrocuta al contacto).
  - `0x8e` (`0x64`, Cue Ball, `file 0x18b7a`): `hp=8`, circula alrededor del bloque central `(3..6,3..4)`, vulnerable por laterales y retaguardia (el frente rebota).
  - **Puzle de 5 losetas en `0x67` (`0x8b`, `Bank 0x36:6e36`, `file 0xdae36`)**: HRAM `$ffb9 & 3` elige uno de 4 patrones sobre las cinco losetas `0x8d` `(2,2),(7,2),(5,3),(2,4),(7,4)`. La entidad `0x8b` escribe dinámicamente las `(x,y)` de la loseta objetivo actual en su propia posición (`$c200+i`, `$c210+i`) al avanzar `$c3d0+i` de `0→4`; pisar otra `0x8d` reinicia a `0`. `solveFiveTilePuzzle0x67` ya implementa BFS nadando al `(x,y)` de `0x8b` y bloqueando las otras cuatro `0x8d`.
  - `0x65` (`0xff`, Pez Pescador, `file 0x15576`): jefe subacuático 2D (entrada por `0x66 (4,4)=0xbe → 0xef → 0xff`), punto débil en el señuelo/boca a su izquierda; al subir de vuelta a `0x66` abre el norte `(4,0)` hacia `0x62` (Arpa del Oleaje `0x39@(4,2)`).
  - Estado de salas D4 en `0xd960..0xd97f` (`gs.d4Status[room - 0x60]`): bit `0x10` = cofre/recompensa, bit `0x20` = evento/jefe (verificar en vivo en `0x69`, `0x67` y `0x66` durante la calibración).
- **Diagnóstico exacto de la parada actual en `0x7b`**:
  - Mapa en vivo de `0x7b` (`y=1..6`): el cofre `(4,4)=a0` está rodeado por `0xc0` a izquierda/derecha, `0xdd` al norte `(4..5,3)` y una fila completa de `0xdd` en `y=5` `(3..7,5)` + columna `(7,3..4)=0xdd`; `(3..6,2)` y `(4..7,6)` son agua profunda `0x0e`.
  - Fix exacto pendiente en `bot/d4-anglers-tunnel.js`: desde `(7,2)` romper con Espada la secuencia `(7,3)→(7,4)→(7,5)→(6,5)→(5,5)→(4,5)` (y `(3,5)` si hace falta), abrir el cofre `(4,4)` desde `(4,5)` mirando `'up'` (Llave #3), y para cualquier `0x99` sobre agua profunda `0x0e`, navegar al tile transitable (`phys 0x00`/`0x05`) alcanzable más cercano a la entidad y atacar con Espada a `<= 28 px` (esto abre la puerta norte `(4,0)/(5,0)=35/36` hacia `0x78`).

## 4. Al retomar

1. **Corregir `0x7b` y calibrar el resto del Segmento B** en `bot/d4-anglers-tunnel.js` desde `tmp-d4-77b` (`node scripts/test-bot.js 40000 --from=tmp-d4-77b --target=M15_D4_CLEAR --dump-rooms`): `0x7b` (corredor `0xdd` por `(7,2)` → cofre `(4,4)` → rematar `0x99` sobre `0x0e` desde tile transitable cercano) `→ 0x78 → 0x79 → 0x75 → 0x70 salto norte → 0x6a → 0x69 → 0x7d/0x7c` (Llave #4) `→ 0x69` puerta norte `→ 0x64`, guardando checkpoints temporales (`tmp-d4-*`) si conviene.
2. **Calibrar Segmentos C, D y E hasta `M15_D4_CLEAR`**:
   - Segmento C: `0x64` Cue Ball (con `--trace-room=3:64`), `0x61`, `0x60` (Aletas).
   - Segmento D: `0x63 → 0x68` (Llave #5) `→ 0x67` (puzle 5 losetas `0x8b`) `→ 0x1f/0x1e/0x72 → 0x76` (Llave Pesadilla).
   - Segmento E: `0x73 → 0x6e → 0x5f/0x5e → 0x6d → 0x6c → 0x66 → 0xef/0xff` Pez Pescador (con `--trace-room=3:ff`) `→ 0x62` (Arpa del Oleaje) `→ M15_D4_CLEAR`.
3. **Ejecutar las 4 verificaciones de cierre de Fase 5** (todas con exit `0`, `0` muertes):
   1. `node scripts/test-bot.js 70000 --from=m15 --target=M15_D4_CLEAR --save-checkpoint=m16`
   2. `node scripts/test-bot.js 180000 --from=m13 --target=M15_D4_CLEAR`
   3. `node scripts/test-bot.js 340000 --target=M15_D4_CLEAR --expect-milestones=24 --save-checkpoint=m16`
   4. Smoke test en Chromium headless (`node /tmp/always-browser.cjs` o script CDP equivalente: HTTP `200` en todos los scripts, `botReady: true`, `errors: []`).
4. **Limpieza, docs y commit local**: borrar checkpoints temporales (`rm -f roms/.checkpoints/tmp-d4-*`), actualizar `PROGRESS.md`, `HANDOFF.md` y `CONTINUAR.md`, y hacer commit local (sin `git push`, sin `roms/`).
5. **Continuar con las Fases 6–9** (D5–D8 + Huevo del Pez del Viento hasta `ENDING`). El prompt de continuación está en [CONTINUAR.md](CONTINUAR.md).

El runner `scripts/test-bot.js` acepta `--room=2:4a` o `--room=ow:c6` para guardar checkpoints en una sala objetivo, y `--trace-room` usa el mismo formato (`ow:<hex>` o `<mapHex>:<roomHex>`). Una muerte o un número de hitos distinto de `--expect-milestones` hacen fallar la ejecución.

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
