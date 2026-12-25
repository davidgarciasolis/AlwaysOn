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

- **Fases 1, 2, 3A, 3B y 4 (D1, D2 y D3) completas y verificadas** en arranque en frío (**188,930 f** / **3163.20 s**, **21/21 hitos**, **0 muertes**, **48/48 PV**, `bombs=1`, `rupees=27`) y Chromium headless (`botReady: true`, HTTP `200` en `gbc-bot.js` y los 5 módulos `bot/*.js`, `0` errores).
- **Fase 4B (D3 Caverna de las Llaves, `bot/d3-key-cavern.js`)**: `M13_D3_CLEAR` verificado en `m12` (**35,570 f** / **595.54 s**), `m9` (**111,563 f** / **1867.87 s**) y arranque en frío (**188,930 f** / **3163.20 s**). Todas las ejecuciones terminaron en `0x00:0xb5` con **21/21 hitos, 0 muertes, 48/48 PV y 1 bomba restante**. El checkpoint `m13.state` se guardó desde arranque en frío.
- **Checkpoints clave en `roms/.checkpoints/` (ignorados por Git)**: `m6`, `m7`, `bw`, `m8`, `m9`, `m10-bananas`, `m10-trendy`, `m10-shop`, `m10-gear`, `m10-kanalet`, `m10-leaves`, `m12` (`0x02:0x52`, `bombs=9`, `20` hitos), `d3-46` (`0x02:0x46`, `hp=40`, `bombs=3`, `sk=1`), **`m13`** (`0x00:0xb5`, `48/48 PV`, `bombs=1`, `rupees=27`, `tradeItem=5`, `goldenLeaves=6`, `21` hitos).
- **Archivos activos de la app (`index.html`)**: `gbc-bot.js`, `bot/d1-tail-cave.js`, `bot/ow-bowwow.js`, `bot/d2-bottle-grotto.js`, `bot/ow-key-cavern.js`, `bot/d3-key-cavern.js`.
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

## 4. Al retomar

1. **Siguiente paso — Fase 5A (Mundo exterior `m13 → M14_ANGLER_KEY → M15_ENTER_D4`)**: implementar `bot/ow-angler-tunnel.js`, registrarlo en `index.html` y despacharlo desde `gbc-bot.js`. Desde `m13` (`0xb5`, `tradeItem=5`):
   - `0xb5 → 0xb6 → 0xb7 → 0xa7 → 0xa8 → 0x98 → 0x88 → 0x87` (Tarin `0xb4@(5,4)` y Panal `0xb3@(4,2)` → `tradeItem=6`).
   - `0x87 → 0xaa → 0x11:0xd0 → 0x11:0xd1 → 0xab → 0xdd → 0x10:0xd7` (Oso Chef `0xb5@(5,2)` → Piña `tradeItem=7`).
   - `0x10:0xd7 → OW 0xf5` (Marin `0xc1@(5,4)` aparece solo con `tradeItem >= 7`, `!0xdb73`, `!0xdb74` y morsa dormida → `0xdb73=1`).
   - `0xf5 → OW 0xfd` (Morsa `0xc4@(8,3)` → `(owStatus[0xfd] & 0x20) !== 0`).
   - `0xfd → OW 0xce` (Lanmola `0x87@(3,4)` → Llave del Pescador `0xdb12 === 1`, hito `M14_ANGLER_KEY`).
   - `0xce → OW 0x2b` (cerradura del Pescador `(owStatus[0x2b] & 0x10) !== 0`) `→ OW 0x1b → ALT 0x2b → 0x03:0x7a` (`M15_ENTER_D4`, checkpoint `m15.state`).
2. **Fase 5B (`bot/d4-anglers-tunnel.js`)**: obtener Aletas, vencer al Pez Pescador y recoger el Arpa del Oleaje (`M15_D4_CLEAR`).
3. Continuar con las Fases 6–9 tras verificar D4. El prompt de continuación está en [CONTINUAR.md](CONTINUAR.md).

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
