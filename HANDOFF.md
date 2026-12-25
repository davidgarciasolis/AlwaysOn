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

- **Fases 1, 2, 3A, 3B, 4 y 5 (D1, D2, D3 y D4) completas y verificadas** en arranque en frío (**285,010 f** / **4771.84 s** / `1h 19m 31.8s`, **24/24 hitos**, **0 muertes**, **56/56 PV**, `bombs=9`, `rupees=23`, `tradeItem=7`, `goldenLeaves=6`, `OW 0x2b`, `link=(85,58)`).
- **Fase 5A (OW M14–M15, `bot/ow-angler-tunnel.js`) y Fase 5B (D4, `bot/d4-anglers-tunnel.js`) verificadas** sobre la misma revisión final con **`0` muertes** y **`56/56` PV**:
  - `m15 → M15_D4_CLEAR` (`--save-checkpoint=m16`): **30,461 f** (`510.00 s`), **24/24 hitos**, `bombs=9`, `rupees=16`, `0` muertes.
  - `m13 → M15_D4_CLEAR`: **96,820 f** (`1621.03 s`), **24/24 hitos**, `M14_ANGLER_KEY` (`f=45,664`, `hp=40`), `M15_ENTER_D4` (`f=64,692`, `hp=40`), `bombs=9`, `rupees=26`, `0` muertes.
  - Arranque en frío (`f=0 → M15_D4_CLEAR`, `--expect-milestones=24 --save-checkpoint=m16`): **285,010 f** (`4771.84 s`), **24/24 hitos**, `M13_D3_CLEAR` (`f=190,840`, `hp=48`), `M14_ANGLER_KEY` (`f=230,776`, `0x1f:0xf8`, `hp=8`), `M15_ENTER_D4` (`f=252,017`, `0x03:0x7a`, `hp=40`), `M15_D4_CLEAR` (`f=285,010`, `0x00:0x2b`, `hp=56/56`, `bombs=9`, `rupees=23`), `0` muertes.
- **Fase 6A (OW M16, `bot/ow-catfishs-maw.js`) verificada** con **`0` muertes** y **`56/56` PV**: `m16 → M16_ENTER_D5` (`--save-checkpoint=m17`) completado en **30,830 f** (`516.18 s`), **27/27 hitos** (`M16_GHOST_HOUSE`, `M16_GHOST_GRAVE`, `M16_ENTER_D5`), `bombs=9`, `rupees=28`, entrada limpia en `0x04:0xa1`. Sin regresiones en `m15 → M15_D4_CLEAR`.
- **Fase 6B (D5 Fauces del Bagre, `bot/d5-catfishs-maw.js`) en progreso (WIP guardado en commit local)**:
  - Módulo completo de 9 etapas implementado (Llave #1 ya verificada hasta `0x95` con `0` muertes, `44/56` PV, `bombs=9`).
  - Corrección aplicada en `0x88` (puente Gancho en columna `8`, `(8,7) → 0x9e@(8,2)`).
  - Lecturas de solo lectura añadidas en `gbc-bot.js` (incluido `ENT_Z` `0xc310` y `facing`/`z`/`vx`/`vy` en `0x5f`).
  - El ataque giratorio y el flanqueo permitieron llegar de `m17` a `0x96` con exit `0`, 8 656 fotogramas, 0 muertes, 32/56 PV y 6 bombas. Checkpoint `tmp-d5-96-continuo`.
  - En `0x96`, despejar los Zols y levantar las vasijas permitió salir con 8 bombas y 40/56 PV. La puerta este de `0x91` requiere pisar el interruptor `0xaa` en `(5,2)`. Entrar desde el sur, empujar el bloque hacia arriba y salir al oeste. Volver, empujar hacia la derecha, pisar el interruptor y salir al norte. Volver del norte, empujar hacia abajo y salir al este.
  - Tras el segundo combate, la ruta principal sale de `0x91` al norte, salta el foso en `0x8e` con la Pluma de Roc y cruza `0x88` por la izquierda. En `0x87`, levantar la vasija `(4,3)` desde el este y empujar el bloque `(3,3)` hacia el oeste permite combatir a los Zols de ambos lados. El ensayo desde `tmp-d5-96-continuo` llegó a `0x84` con exit `0`, 15 326 fotogramas, 0 muertes, 44/56 PV y 6 bombas. Checkpoint `tmp-d5-84`. [Guía de la edición DX](https://en.01nintendo.com/zelda/zelda4/links-awakening-catfishs-maw/)
  - `M17_HOOKSHOT` verificado desde `m17` en 26 234 fotogramas, 28/28 hitos, 28/56 PV y 3 bombas. Checkpoint `tmp-d5-hs-m17`. Desde `tmp-d5-80` se obtuvo en 3 444 fotogramas con los mismos valores finales. Checkpoint `tmp-d5-hs`. Ambas pruebas dieron exit `0` y 0 muertes.
  - La llegada a `0xa3` desde `tmp-d5-9c` se verificó con exit `0`, 6 392 fotogramas, 0 muertes y dos llaves pequeñas. En `0x98`, usar el Gancho en la fila 4 hacia el oeste y la fila 3 hacia el este. El paso oeste a `0x97` está en la fila 2. El recorrido de la Llave Pesadilla seguía en calibración.
  - Chromium preliminar con exit `0`, HTTP `200` en los diez scripts, `botReady: true` y `errors: []`. El intento inicial dentro del sandbox devolvió `EPERM` en `127.0.0.1:8765`. Repetir sobre la revisión de cierre.
  - `tmp-d5-hs → M17_D5_CLEAR` pasó en 28 090 fotogramas con código `0`, 29/29 hitos, cero muertes y 64/64 PV sobre una revisión anterior a los últimos ajustes. `tmp-d5-end` conserva el exterior `0xd9`. La verificación aislada `tmp-d5-85 → M17_D5_CLEAR` pasó en 5 158 fotogramas con código `0` y cero muertes. La revisión guardada llegó desde `m17` a Gohma con 40/56 PV y terminó con una muerte en `0x93` en el fotograma 55 323. Desde `m16` terminó con una muerte en `0x99` en el fotograma 59 523 mientras intentaba recoger el hada. Los comandos y los logs están en [CONTINUAR.md](CONTINUAR.md).
  - Exploración de D6 desde `tmp-d5-end`: `0xd9 → 0x11:0xc1 → 0x11:0xc0 → 0xd9 → 0xc9 → 0xca → 0xba → 0xbb` en 2 238 fotogramas con código `0`, cero muertes y 64/64 PV. Checkpoint `tmp-d6-bb`. La ruta usa entradas reales mediante un controlador temporal. El capítulo D6 sigue pendiente de integración.
- **Checkpoints locales activos para Fase 6**: `roms/.checkpoints/m16.state` (post-D4), `roms/.checkpoints/m17.state` (`M16_ENTER_D5`, `0x04:0xa1`, `56/56 PV`, `27/27` hitos), y los temporales `tmp-d5-*`, incluida la salida en `tmp-d5-end`. Eliminar `tmp-d5-*` al cerrar la Fase 6.
- **Archivos activos de la app (`index.html`, 10 scripts)**: `gbc-bot.js`, `bot/d1-tail-cave.js`, `bot/ow-bowwow.js`, `bot/d2-bottle-grotto.js`, `bot/ow-key-cavern.js`, `bot/d3-key-cavern.js`, `bot/ow-angler-tunnel.js`, `bot/d4-anglers-tunnel.js`, `bot/ow-catfishs-maw.js`, `bot/d5-catfishs-maw.js` (sintaxis `node -c` OK; repetir smoke test en Chromium headless al cerrar Fase 6).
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
- **Cinco Llaves Pequeñas y cinco cerraduras de D4**:
  - Llaves: `0x71` cofre (`0x1a`), `0x65` cofre (`0x1a`), `0x7b` cofre `(4,4)` (`0x1a`), `0x68` cofre (`0x1a`) antes de Cue Ball y la de `0x69` (`ev=0x81`), que cae como `0x30` en `0x7c` y se recoge con las Aletas.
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
- **Corredor `0x7b`**. Entrar por `(7,2)`, romper `0xdd` hacia el sur y luego al oeste por la fila 5. Abrir el cofre en `(4,4)` desde `(4,5)` y rematar los Tektites desde suelo accesible.
- **Desvío antes de Cue Ball**. Tras despejar `0x69`, pasar por `0x6f → 0x74 → 0x73 → 0x72 → 0x6d → 0x67 → 0x68` y volver con la cuarta llave. La recompensa sumergida de `0x7c` se recupera después de las Aletas. [Guía de la edición original](https://www.zeldaspalace.com/linksawakening/soluce.php?p=8)
- **Cruces y combates**. Cue Ball se puede esperar en el carril sur, saltar sobre su carrera y atacar por detrás. En `0x61`, tirar de la palanca con el Brazalete antes de cruzar al oeste. Tras montar el Thwomp en `0x1e`, saltar hacia la escalera izquierda. En el regreso de `0xff`, subir por la escalera corta de `0xef`, saltar al rellano izquierdo y subir por la escalera de salida.
- **Estados y correcciones de cierre de Fase 5**:
  - `gbc-bot.js` lee `TILE_UNDER_LINK` (`0xffb8`) y `entity.role` (`0xc2b0 + idx`) en `0x8b`. En `0x67`, `0x8b` (`Bank 0x36:6e36`, `file 0xdae36`) compara `$ffb8` con su caché `[$c2b0 + idx]` y no reevalúa colisión mientras coincidan. `Bank 0x02:7579` calcula `$fffa`/`$ffb8` con `linkX >> 4` y `(linkY - 4) >> 4` (no `(linkY - 8) >> 4`). Por eso `solveFiveTilePuzzle0x67` usa esa fórmula exacta, recupera con `step-off` si `tileUnderLink === 0x8d && ctrl.role === 0x8d`, aplica Dijkstra anti-Tektite y centra el carril perpendicular.
  - Daño y navegación de cierre en `bot/d4-anglers-tunnel.js`: `evadeSpark` + `avoidEntities: true` primero en `0x78`; limpieza de Tektites, espera de aterrizaje y subida a `y <= 34` antes de ir al oeste en `0x79`; espera de aterrizaje este y defensa `0x99`/`0xa0` en `0x74`; `safeNav` con `noSlash: true` y salto con guarda de agua/hoyo (incluye `0x9b`) en `0x6f`; salto sobre `0x7d` y salida por `y <= 84` en `0x68`.
  - Daño y tienda de cierre en `bot/ow-angler-tunnel.js`: eliminar el cangrejo `0xcc` antes de cargar las Botas en `0x11:0xd1`; `safePassBuzzRoom` en `OW 0xab`/`0xbb` (`noSlash: true` y salto con Pluma sobre `0xb9`/`0xba`); salto con Pluma contra Lanmola (`0xce`); `passDesertCF` sin cactus (`0xcf → (1,7) → 0xdf → 0xde`) reutilizado también en `handleLanmola` (con `0xdf` en `TO_LANMOLA` por si cae a la arena movediza `0x1f:0xf8 → 0x1f:0xf9`); prioridad de bombas antes que corazones y guardia anti-estante vacío en `handleMabeShopHeal` (`0x0e:0xa1`).
  - Derrotar a los geles en `0x69` activa `0x10`. En `0x67`, el resultado visible del puzle es la escalera `0xbe` en `(8,1)`.

### Fase 6 (OW M16 + D5 Fauces del Bagre)

- **Lecturas de solo lectura añadidas en `gbc-bot.js`**: `D5_ROOM_STATUS` (`0xd980`), `HAS_INSTRUMENT5` (`0xdb69`), `GHOST_FOLLOWING` (`0xdb79`), `GHOST_VISITED_HOUSE` (`0xdb7a`), `ENT_Z` (`0xc310`), `ENT_FACING` (`0xc380`), `ENT_MASK` (`0xc2c0`), `ENT_IMMUNE` (`0xc350`), `ENT_COUNTER` (`0xc3d0`), `ENT_TIMER` (`0xc2e0`), `ENT_INVULN` (`0xc420`), `SLIME_EEL_HITS` (`0xd204`), `LINK_DIVING` (`0xff9c`), y `MAP.CATFISHS_MAW` (`0x04`) / `MAP.GHOST_HOUSE` (`0x1e`). Metadatos por entidad solo para `0x24`, `0x5d`, `0x5e` y `0x5f` (incluye `facing`, `z`, `vx`, `vy` en `0x5f`).
- **Minimapa exacto 8×8 de D5 (`Bank 0x14:$4320..$435f`)**:
  ```text
        col0  col1  col2  col3  col4  col5  col6  col7
  row0:  --    80    81    82    83    84    --    --
  row1:  --    --    --    85    86    87    88    --
  row2:  --    89    8a    8b    8c    8d    8e    8f
  row3:  --    --    --    --    --    90    91    92
  row4: [a2]  [a3]   --    93    94    95    96    --
  row5: [a4]  [a5]   97    98    99    9a    --    --
  row6: [a6]  [a7]   --    9b    9c    9d    --    --
  row7: [a8]  [a9]   --    --    9e    9f    a0    a1
  ```
- **Llaves y cerraduras de D5 (3 llaves pequeñas, 3 cerraduras obligatorias)**:
  - Llaves: `0x81` (`ev=0x87`, romper cristales `0xdd` y empujar `0xa7@(6,3)` izquierda + `0xa7@(3,3)` derecha — **ya verificado**), `0x8f` (cofre `0x1a` en `(8,3)`), `0x97` (cofre `0x1a` en `(3,2)`).
  - Cerraduras: `0x9f` puerta norte `0xec@(4,0)` (**ya verificado**; ojo: `d5Status[0x1f]` arranca en `0x83`, usar bit `0x04` o `phys !== 0x90`, nunca bit `0x01`), `0x94` bloque llave `0xde@(1,6)`, `0x8c` bloque llave `0xde@(8,4)`.
  - Llave Pesadilla: `0x86` cofre `0x19@(2,2)`.
- **Master Stalfos (`0x5f`, `b03:$48cd`, `b07:$6a7d..$7149`, `b07:$7f12`)**:
  - Orden obligatorio de spawn en ROM: `0x95` y `0x92` siempre; `0x84` requiere `($d992 & 0x30) && ($d995 & 0x30)`; `0x80` requiere los 3 y suelta el **Gancho (`0x30`)** al morir (`hp=0xc0=192`).
  - Espada derriba en pie (`state < 9 → 9..11`). En el suelo (`state 9..11`), `192 f` en `state 11`: Bomba hace `64` de daño e incrementa `hits` (`$c3d0`). Huye en `state 12` cuando `hits >= E`: `E=3` en `0x95`, `E=2` en `0x92`/`0x84`, `E=0xff` en `0x80`. Mínimo total = **10 bombas** (se entra con 9) → recargar en **`0x96`** (vasijas `(5,2)` y `(6,2)` dan `+1` bomba `0x38`; `(6,3)` da corazón `0x2d`; las vasijas reaparecen al volver de `0x95`. En el ensayo, los dos suministros ya recogidos permanecieron ausentes).
  - `07:6ede`: vuelve a saltar (`state 7`) al aterrizar si `|dx| >= 48 || |dy| >= 48`.
  - `07:70f3` (**espadazo gigante `state 6`**): solo golpea si `Link.y ∈ [ms.y + 4, ms.y + 28]` y `|Link.x - (ms.x + sx)| < 26` (`sx = ms.facing === 0 ? 8 : -8`). Fuera de esa banda es 100 % seguro.
  - `03:6c9c` (**salto `state 8`**): la colisión aérea está desplazada por `Z` en `(ms.x, ms.y - ms.z)` a lo largo de `(vx, vy)`.
- **Otros enemigos y jefes de D5**:
  - **Iron Mask (`0x24`, `b03:$7100..$711a`)**: con máscara, la espada solo daña atacando por la espalda (misma dirección que `entity.facing`); el Gancho quita la máscara y mata de 1 golpe (`2` daño).
  - **Gohma ×2 (`0x5e`, `b05:$7bfe..$7e8a`, `hp=12`)**: Espada = `0` daño; **Gancho = `2` daño** (×6 golpes) solo cuando `state === 3 && immune === 0`. Esquivar bolas de fuego `0x7d` y embestidas (`state === 2 && role === 0`).
  - **Slime Eel (`0x5d`, `b05:$6cf5..$7a52`)**: 4 agujeros N/S (`facing=0` arriba, `facing=1` abajo). En `role=1, state=1`, lanzar **Gancho arriba (`dir=2`)** para `facing=0` o **abajo (`dir=3`)** para `facing=1` (`05:73ae: AND $02`). En `state=3`, golpear con **Espada** el corazón expuesto en `(head.x, head.y + (facing === 0 ? -14 : 14))` **8 veces** (`slimeEelHits === 8`). En `role=2`, esquivar la anguila alrededor del foso central 2×2. Tras el Contenedor de Corazón `0x36`, puerta norte `(4,0)` → `0x82` Marimba del Viento (`0x39`).
- **Puentes de Gancho (`0x9e`/`0x9f → ent 0x68 → tile 0x9d phys=0x00`), buceo y túneles 2D**:
  - `0x88`: objetivo `0x9e` en columna **`8`** (`(8,2)`), disparar desde `(8,7)` (ya corregido en `bot/d5-catfishs-maw.js`). `0x99`: columna `8` (`(8,6) → (8,1)`). `0x86`: columna `7` (`(7,1) → (7,6)`).
  - `0x8d`: bucear (`B`) en `(88,80) ±8 px` (`b02:$509a..$50b2`) → `0xa3 → 0xa2 → 0x86`.
  - Túneles 2D (`isSideScroll === 2`, NO `1`): `0xa9`/`0xa8` plataformas balancín `0xa6` (superficie `ent.y - 16`, se detienen al bajarse; **ida y vuelta ya verificadas**). `0xa4`: enganche de techo `0x8f@(6,1)` (`phys=0x60`) sobre plataforma `(6,3)=0x64`.

## 4. Al retomar

1. **Regresión del Gancho**, verificada durante la calibración.
   - `node scripts/test-bot.js 60000 --from=m17 --target=M17_HOOKSHOT --save-checkpoint=tmp-d5-hs-m17`
2. **Completar y ajustar el resto de D5** desde `tmp-d5-hs` hasta `M17_D5_CLEAR`:
   - `node scripts/test-bot.js 45000 --from=tmp-d5-hs --target=M17_D5_CLEAR --save-checkpoint=tmp-d5-end`
   - Vigilar con `--trace-room=4:XX --dump-rooms`: `0x96` (recarga a `>= 11` bombas), `0x92`, `0x87` (`0x9b`), `0x84`, `0x80` (`M17_HOOKSHOT`), `0x9c`/`0x99`/`0x98`/`0x97` (Llave #3), `0x8e`/`0x8f`/`0x88` col `8` (Llave #2), `0x8d`/`0xa3`/`0xa2`/`0x86` (Llave Pesadilla), `0x94`/`0x93` (Gohma ×2), `0xa5`/`0xa4` (Gancho vertical 2D), `0x8c`/`0x8b`, `0x85` (Slime Eel) y `0x82` (Marimba del Viento).
3. **Suite obligatoria de cierre de Fase 6 (todas en la misma revisión final, `exit 0` y `0` muertes)**:
   - `node scripts/test-bot.js 90000 --from=m17 --target=M17_D5_CLEAR --save-checkpoint=m18`
   - `node scripts/test-bot.js 140000 --from=m16 --target=M17_D5_CLEAR`
   - `node scripts/test-bot.js 420000 --target=M17_D5_CLEAR --expect-milestones=29 --save-checkpoint=m18`
   - `node /tmp/always-browser.cjs` (HTTP `200` en los 10 scripts, `botReady: true`, `errors: []`). Si Chromium falla con `EPERM` en `127.0.0.1:8765`, reportarlo al usuario.
4. Al cerrar D5, eliminar `roms/.checkpoints/tmp-d5-*`, actualizar `PROGRESS.md`, `HANDOFF.md` y `CONTINUAR.md`, hacer commit local limpio (sin `git push`) y continuar con las Fases 7–9 (`D6 → D7 → D8 → Huevo del Pez del Viento → ENDING`).

El runner acepta `--room=3:67` para guardar al llegar a una sala y `--trace-room=3:67` para seguir sus fotogramas. El prompt de continuación está en [CONTINUAR.md](CONTINUAR.md).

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
