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

- **Fases 1, 2, 3A y 3B (D1 y D2) completas y verificadas** en arranque en frío (**81,437 f** / **1363.48 s**, **13/13 hitos**, **0 muertes**, **40/40 HP**) y Chromium headless.
- **Fase 4A (OW M11–M12, `bot/ow-key-cavern.js`) completa y verificada con `0` muertes**:
  - `m9 → M12_ENTER_D3`: **exit `0`**, **`78,016` f (`1306.20 s`)**, **`0` muertes**, **20/20 hitos**, `hp=16`, `bombs=9`, `goldenLeaves=6`, `tradeItem=5`.
  - `m10-leaves → M12_ENTER_D3`: **exit `0`**, **`15,201` f (`254.51 s`)**, **`0` muertes**, `hp=40`, `bombs=9`.
- **Fase 4B (D3 Caverna de las Llaves, `bot/d3-key-cavern.js`) en progreso (parcialmente verificada con `0` muertes)**:
  - Desde `m12` hasta `0x46` (`d3-46.state`): `0x52 → 0x51 → 0x4f → 0x4e → 0x4c → 0x56 (Este) → 0x57 → 0x4d → 0x4a → 0x49 → 0x45` (**2× Dodongo Snakes `0x60` muertas con `6/6` bombas, `hp=40`, `bombs=3`, `0` muertes**) → `0x46`.
  - Desde `d3-46` hasta regreso a `0x4a` con **Llave Pesadilla (`bk=1`)**: `0x46` puzle bloques (**Botas de Pegaso**) → `0x4a` (mata `0xb`, bombardea pared Este `(9,3)=0x4a`) → `0x4b` salto dash Este → `0x47` salto dash Norte → **Llave Pesadilla** → `0x47` salto Sur → `0x4b` salto dash Oeste (`chargeInPlace=28`) → `0x4a` (`hp=40`, `bombs=2`, `sk=1`, `0` muertes).
  - **Bloqueo exacto al pausar**: sala `0x48` (2× Pairodd `0x57`). El bot se quedó esperando en `(59,51)` con `hp=28` mientras ambos Pairodds permanecían en `(120,96)` y `(114,114)`.
- **Checkpoints clave en `roms/.checkpoints/` (ignorados por Git)**: `m6`, `m7`, `bw`, `m8`, `m9`, `m10-bananas`, `m10-trendy`, `m10-shop`, `m10-gear`, `m10-kanalet`, `m10-leaves`, **`m12`** (`0x02:0x52`, `bombs=9`, `20` hitos), **`d3-46`** (`0x02:0x46`, `hp=40`, `bombs=3`, `sk=1`).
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
- **Bloqueo actual en `0x48` (Pairodd `0x57` ×2)**:
  - `0x57` (`hp=2`) dispara proyectiles `0x58` y se teletransporta al punto espejo `(160-x, 144-y)` (`(40,48)↔(120,96)`, `(46,30)↔(114,114)`).
  - Prueba en vivo (quieto `240 f`): `0x57` **no** se teletransporta solo si Link no se acerca (< ~40 px), por lo que acampar en `(59,51)` deja a ambos inmóviles indefinidamente.
  - **Solución recomendada**: posponer `0x48` hasta **después** de obtener las Botas de Pegaso en `0x46` (sin rodeo extra, porque se regresa por `0x49`), y usar **dash con Botas + Espada** o cerrar rápido hacia `0x57` y golpear durante `state=1` (al disparar `0x58`, ya funciona el salto de esquiva sobre `0x58`). Reutilizar esa misma táctica en `0x5c` (`3×0x57`).
- **Advertencia**: `m9 → M12_ENTER_D3` entra a D3 con `hp=16` (mientras `m12.state` tiene `hp=36`); comprobar que el tramo completo `m9 → M13_D3_CLEAR` sobreviva `0x51..0x5a` o recoger corazones / comprar corazón extra en la tienda si hiciera falta.

## 4. Al retomar

1. **Desbloquear `0x48` en `bot/d3-key-cavern.js`**: cambiar el orden para visitar `0x48` tras conseguir las Botas en `0x46` (o ajustar el combate frente a Pairodd `0x57` sin acampada pasiva), y verificar desde `m12` y `d3-46`.
2. **Completar y calibrar el resto de D3 hasta `M13_D3_CLEAR` (guardar `m13.state`)**:
   - `0x43 → 0x42` (bomba oeste `(0,3)=0x49`) → `0x41` (Llave #4 caída).
   - `0x4a → 0x4d → 0x57 (cintas este/norte/oeste) → 0x56 (escalera) → 0x4c → 0x4e → 0x4f → 0x51 → 0x52 → 0x53` (Llave #5 con Botas de Pegaso) → regreso a `0x4a`.
   - Corredor de 4 bloques con cerradura: `0x49 (8,2) → 0x45 (8,5) → 0x46 (2,5) → 0x4a (2,2) → escalera (1,2)=be`.
   - Tramo 2D `0xaa → 0xab → 0x5c` (romper cristales `0x88` con Botas, vencer `3×0x57`) → `0x5b` (cintas a puerta jefe) → `0x5a` (**Slime Eyes `0x5b`**, trazar con `--trace-room=2:5a`) → `0x59` (**Campana Marina `0x39@(4,2)`** → `OW 0xb5` → `M13_D3_CLEAR`).
3. **Verificación integral de Fase 4**:
   - `node scripts/test-bot.js 160000 --from=m9 --target=M13_D3_CLEAR` (`0` muertes).
   - `node scripts/test-bot.js 260000 --target=M13_D3_CLEAR --expect-milestones=21` (`0` muertes, `21/21` hitos).
   - Smoke test en Chromium headless (CDP) sobre `http://127.0.0.1:8765/?scene=gbc&speed=max`: HTTP `200` en `gbc-bot.js` y todos los `bot/*.js`, `0` errores de consola/página.
   - Actualizar `PROGRESS.md` y `HANDOFF.md` en español y hacer commit local (sin `git push` ni `roms/`).
4. **Continuar con las Fases 5–9** hasta los créditos finales (`ENDING`).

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
