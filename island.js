(function () {
  'use strict';

  const DATA = window.AlwaysOnIslandData;
  if (!DATA) return;

  const { FONT_3X5, PAL, BIOMES, INSTRUMENTS, OVERWORLD, DUNGEONS, SPEEDRUN_STEPS } = DATA;

  const TILE = 16;
  const COLS = 16;
  const ROWS = 8;
  const PLAY_W = COLS * TILE; // 256
  const PLAY_H = ROWS * TILE; // 128
  const HUD_H = 16;
  const BUF_W = PLAY_W; // 256
  const BUF_H = PLAY_H + HUD_H; // 144 (exact 16:9)
  const TRANSITION_SEC = 0.24;
  const MANUAL_TIMEOUT_SEC = 6.0;

  const WALKABLE = new Set(['G', 'F', 'P', 'S', 'B', 'D', 'h', 'f', 'u', 'E']);
  const SLASHABLE = new Set(['H']);

  function pxRect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawBitmapText(ctx, text, x, y, color) {
    let cursor = Math.round(x);
    const baseY = Math.round(y);
    ctx.fillStyle = color;
    for (let i = 0; i < text.length; i += 1) {
      const glyph = FONT_3X5[text[i]];
      if (glyph) {
        for (let r = 0; r < glyph.length; r += 1) {
          for (let c = 0; c < glyph[r].length; c += 1) {
            if (glyph[r][c] === '1') ctx.fillRect(cursor + c, baseY + r, 1, 1);
          }
        }
      }
      cursor += 4;
    }
  }

  function dirVec(facing) {
    switch (facing) {
      case 'up':
        return { dx: 0, dy: -1 };
      case 'down':
        return { dx: 0, dy: 1 };
      case 'left':
        return { dx: -1, dy: 0 };
      case 'right':
      default:
        return { dx: 1, dy: 0 };
    }
  }

  function parseRoomCoord(key) {
    const [cx, cy] = key.split(',').map(Number);
    return { x: cx, y: cy };
  }

  function roomKey(x, y) {
    return `${x},${y}`;
  }

  // BFS across the 4x3 Koholint overworld graph
  function findOverworldNextDir(fromKey, toKey) {
    if (fromKey === toKey) return null;
    const visited = new Set([fromKey]);
    const queue = [{ key: fromKey, firstDir: null }];
    const moves = [
      { dir: 'E', dx: 1, dy: 0 },
      { dir: 'W', dx: -1, dy: 0 },
      { dir: 'S', dx: 0, dy: 1 },
      { dir: 'N', dx: 0, dy: -1 },
    ];
    while (queue.length > 0) {
      const cur = queue.shift();
      const { x, y } = parseRoomCoord(cur.key);
      for (let i = 0; i < moves.length; i += 1) {
        const m = moves[i];
        const nk = roomKey(x + m.dx, y + m.dy);
        if (!OVERWORLD[nk] || visited.has(nk)) continue;
        const first = cur.firstDir || m.dir;
        if (nk === toKey) return first;
        visited.add(nk);
        queue.push({ key: nk, firstDir: first });
      }
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Boss factories (9 unique Koholint bosses)
  // ---------------------------------------------------------------------------
  function createBossForDungeon(d) {
    const type = d.bossType;
    const base = {
      type,
      x: 158,
      y: 62,
      vx: 44,
      vy: 30,
      angle: 2.3,
      turnTimer: 0.7,
      speed: 44,
      hp: d.bossHp,
      maxHp: d.bossHp,
      flash: 0,
      hitCooldown: 0,
      dead: false,
      dyingTimer: 0,
      puffIndex: 0,
      phase: 0,
      segments: [],
      history: [],
      projectiles: [],
      shootTimer: 1.4,
      split: false,
      twinX: 120,
      twinY: 62,
      color: d.accent,
    };

    if (type === 'moldorm' || type === 'eel') {
      const count = type === 'eel' ? 6 : 5;
      base.segments = Array.from({ length: count }, (_, i) => ({ x: 158 + i * 7, y: 62 }));
      base.history = Array.from({ length: 56 }, (_, i) => ({ x: 158 + i, y: 62 }));
      base.speed = type === 'eel' ? 56 : 44;
    } else if (type === 'facade') {
      base.x = 128;
      base.y = 58;
      base.speed = 0;
    } else if (type === 'angler') {
      base.x = 178;
      base.y = 60;
      base.speed = 64;
    } else if (type === 'eagle') {
      base.x = 176;
      base.y = 44;
      base.speed = 70;
    }
    return base;
  }

  // ---------------------------------------------------------------------------
  // Procedural 16x16 Biome & Dungeon Tile Renderer
  // ---------------------------------------------------------------------------
  function drawTile(ctx, code, col, row, time, world) {
    const x = col * TILE;
    const y = row * TILE;
    const hash = (col * 37 + row * 17) & 7;

    if (world.inDungeon) {
      const d = DUNGEONS[world.inDungeon];
      drawDungeonFloor(ctx, x, y, (col + row) % 2 === 0, d);
      if (code === 'd') drawDungeonWall(ctx, x, y, d, time);
      else if (code === 'i') drawDungeonTorch(ctx, x, y, d, time);
      else if (code === 'u') drawDungeonExitMat(ctx, x, y, d, time);
      return;
    }

    const room = OVERWORLD[world.roomKey];
    const b = BIOMES[room.biome] || BIOMES.village;

    if (code === 'S' || code === 'M') {
      drawSandTile(ctx, x, y, hash, room.biome === 'desert');
    } else if (code === 'P' || code === 'V' || code === 'E') {
      drawPathTile(ctx, x, y, hash, b);
    } else if (code === 'W' || code === 'L' || code === 'U' || code === 'B' || code === 'D') {
      drawWaterTile(ctx, x, y, time, code === 'L', b, room.biome === 'volcano');
    } else {
      drawGrassTile(ctx, x, y, hash, b);
    }

    switch (code) {
      case 'F':
        drawBiomeDetail(ctx, x, y, hash, time, room.biome);
        break;
      case 'U':
        drawSurfEdge(ctx, x, y, time, b);
        break;
      case 'L':
        drawWaterfall(ctx, x, y, time, b);
        break;
      case 'B':
        drawBridge(ctx, x, y);
        break;
      case 'D':
        drawPier(ctx, x, y, row);
        break;
      case 'T':
        if (room.biome === 'desert') drawCactus(ctx, x, y);
        else drawTree(ctx, x, y, b);
        break;
      case 'M':
        drawPalm(ctx, x, y, time, b);
        break;
      case 'H':
        drawBush(ctx, x, y, b);
        break;
      case 'h':
        drawStump(ctx, x, y, b);
        break;
      case 'R':
        drawRoof(ctx, x, y);
        break;
      case 'C':
        drawCottageWall(ctx, x, y);
        break;
      case 'O':
        drawCottageDoor(ctx, x, y);
        break;
      case 'K':
        drawCliffRock(ctx, x, y, b);
        break;
      case 'I':
        drawPillar(ctx, x, y, b, time);
        break;
      case 'V':
        drawWeathervane(ctx, x, y, time);
        break;
      case 'Q':
        drawOwlStatue(ctx, x, y, b);
        break;
      case 'X':
        drawChest(ctx, x, y, world.hasKey, b);
        break;
      case 'E':
        drawDungeonPortal(ctx, x, y, room.portal ? room.portal.dungeonId : null, world, time);
        break;
      default:
        break;
    }
  }

  function drawGrassTile(ctx, x, y, hash, b) {
    pxRect(ctx, x, y, 16, 16, b.grass1);
    pxRect(ctx, x + ((hash * 3) % 12), y + ((hash * 5) % 12), 2, 2, b.grass2);
    pxRect(ctx, x + ((hash * 7 + 2) % 13), y + ((hash * 2 + 4) % 12), 2, 1, b.grassHi);
  }

  function drawPathTile(ctx, x, y, hash, b) {
    pxRect(ctx, x, y, 16, 16, b.path1);
    pxRect(ctx, x + ((hash * 5) % 12), y + 2, 3, 2, b.path2);
    pxRect(ctx, x + ((hash * 3 + 7) % 12), y + 10, 2, 2, b.path2);
  }

  function drawSandTile(ctx, x, y, hash, isDesert) {
    pxRect(ctx, x, y, 16, 16, isDesert ? '#ebcb78' : '#f4dc91');
    pxRect(ctx, x + ((hash * 4) % 12), y + 4, 3, 1, isDesert ? '#cfa953' : '#e1c271');
    pxRect(ctx, x + ((hash * 7 + 1) % 11), y + 11, 2, 1, isDesert ? '#b58d3c' : '#c7a252');
  }

  function drawBiomeDetail(ctx, x, y, hash, time, biome) {
    const sway = Math.sin(time * 2.4 + hash) > 0.35 ? 1 : 0;
    if (biome === 'swamp') {
      pxRect(ctx, x + 4, y + 5, 6, 5, '#468a4d');
      pxRect(ctx, x + 6, y + 4, 3, 3, '#ff77aa');
    } else if (biome === 'desert') {
      pxRect(ctx, x + 5, y + 7, 4, 2, '#94734d');
      pxRect(ctx, x + 10, y + 11, 2, 2, '#735738');
    } else {
      pxRect(ctx, x + 3 + sway, y + 4, 2, 2, '#fff6a6');
      pxRect(ctx, x + 11 + sway, y + 6, 2, 2, '#ffffff');
      pxRect(ctx, x + 6 + sway, y + 12, 2, 2, '#ff8cb8');
    }
  }

  function drawWaterTile(ctx, x, y, time, isRiver, b, isLava) {
    const wave = Math.floor(time * 3) % 2;
    pxRect(ctx, x, y, 16, 16, b.water1);
    const shift = isRiver ? Math.floor(time * 12) % 8 : wave * 2;
    if (isLava) {
      pxRect(ctx, x + 2 + shift, y + 3, 5, 2, '#ffbc38');
      pxRect(ctx, x + 8 - shift, y + 10, 5, 2, '#fff078');
    } else if (isRiver) {
      pxRect(ctx, x + 3, y + shift, 2, 4, b.water2);
      pxRect(ctx, x + 10, y + ((shift + 5) % 12), 2, 3, PAL.foam);
    } else {
      pxRect(ctx, x + 2 + shift, y + 4, 4, 1, b.water2);
      pxRect(ctx, x + 9 - shift, y + 10, 4, 1, PAL.foam);
      pxRect(ctx, x + 4, y + 13, 3, 1, b.waterDeep);
    }
  }

  function drawSurfEdge(ctx, x, y, time, b) {
    const bob = Math.round(Math.sin(time * 2.6 + x * 0.1) * 1.5);
    pxRect(ctx, x, y, 16, 6 + bob, b.path1);
    pxRect(ctx, x, y + 5 + bob, 16, 2, PAL.foam);
  }

  function drawWaterfall(ctx, x, y, time, b) {
    const scroll = Math.floor(time * 20) % 8;
    pxRect(ctx, x, y, 16, 16, b.water2);
    pxRect(ctx, x, y, 16, 2, b.stone1);
    for (let s = 0; s < 3; s += 1) {
      const sy = (scroll + s * 6) % 14;
      pxRect(ctx, x + 2, y + sy, 2, 3, PAL.foam);
      pxRect(ctx, x + 9, y + ((sy + 3) % 14), 2, 3, PAL.foam);
    }
    pxRect(ctx, x, y + 13, 16, 3, PAL.foam);
  }

  function drawBridge(ctx, x, y) {
    pxRect(ctx, x, y, 16, 16, PAL.wood1);
    for (let i = 0; i < 4; i += 1) {
      pxRect(ctx, x + i * 4, y, 1, 16, PAL.wood2);
      pxRect(ctx, x + i * 4 + 1, y + 1, 2, 14, PAL.woodHi);
    }
    pxRect(ctx, x, y, 16, 2, '#52311b');
    pxRect(ctx, x, y + 14, 16, 2, '#52311b');
  }

  function drawPier(ctx, x, y, row) {
    pxRect(ctx, x, y, 16, 16, PAL.wood1);
    for (let i = 0; i < 4; i += 1) {
      pxRect(ctx, x, y + i * 4, 16, 1, PAL.wood2);
      pxRect(ctx, x + 1, y + i * 4 + 1, 14, 2, PAL.woodHi);
    }
    if (row === 6) {
      pxRect(ctx, x + 1, y + 13, 3, 3, '#52311b');
      pxRect(ctx, x + 12, y + 13, 3, 3, '#52311b');
    }
  }

  function drawTree(ctx, x, y, b) {
    pxRect(ctx, x + 2, y + 13, 12, 3, b.grassDark);
    pxRect(ctx, x + 5, y + 10, 6, 5, '#7a4d2c');
    pxRect(ctx, x + 2, y + 2, 12, 9, PAL.ink);
    pxRect(ctx, x + 1, y + 4, 14, 7, PAL.ink);
    pxRect(ctx, x + 3, y + 1, 10, 2, PAL.ink);
    pxRect(ctx, x + 2, y + 3, 12, 8, b.treeDark);
    pxRect(ctx, x + 3, y + 2, 10, 7, b.treeMid);
    pxRect(ctx, x + 4, y + 3, 4, 3, b.treeHi);
    pxRect(ctx, x + 9, y + 4, 3, 2, b.treeHi);
  }

  function drawCactus(ctx, x, y) {
    pxRect(ctx, x + 5, y + 13, 6, 2, '#a68238');
    pxRect(ctx, x + 6, y + 3, 4, 11, PAL.ink);
    pxRect(ctx, x + 7, y + 4, 2, 9, '#2fa04c');
    pxRect(ctx, x + 3, y + 6, 4, 3, PAL.ink);
    pxRect(ctx, x + 4, y + 7, 3, 1, '#5fd46e');
    pxRect(ctx, x + 9, y + 5, 4, 3, PAL.ink);
    pxRect(ctx, x + 9, y + 6, 3, 1, '#5fd46e');
  }

  function drawPalm(ctx, x, y, time, b) {
    const sway = Math.round(Math.sin(time * 1.9 + x * 0.2) * 0.7);
    pxRect(ctx, x + 4, y + 13, 9, 2, '#c7a252');
    pxRect(ctx, x + 7, y + 10, 3, 4, PAL.wood2);
    pxRect(ctx, x + 6, y + 6, 3, 5, PAL.wood1);
    pxRect(ctx, x + 1 + sway, y + 2, 6, 3, b.treeMid);
    pxRect(ctx, x + 9 + sway, y + 2, 6, 3, b.treeMid);
    pxRect(ctx, x + 3 + sway, y, 10, 3, b.treeHi);
  }

  function drawBush(ctx, x, y, b) {
    pxRect(ctx, x + 2, y + 12, 12, 3, b.grassDark);
    pxRect(ctx, x + 2, y + 3, 12, 10, PAL.ink);
    pxRect(ctx, x + 2, y + 4, 12, 8, b.treeDark);
    pxRect(ctx, x + 3, y + 3, 10, 7, b.treeMid);
    pxRect(ctx, x + 4, y + 4, 3, 2, b.treeHi);
    pxRect(ctx, x + 9, y + 5, 3, 2, b.treeHi);
  }

  function drawStump(ctx, x, y, b) {
    pxRect(ctx, x + 4, y + 9, 8, 4, b.grassDark);
    pxRect(ctx, x + 5, y + 8, 6, 4, '#7a4d2c');
    pxRect(ctx, x + 6, y + 8, 4, 2, b.path1);
  }

  function drawRoof(ctx, x, y) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x, y + 2, 16, 13, PAL.roof2);
    pxRect(ctx, x, y + 2, 16, 9, PAL.roof1);
    pxRect(ctx, x + 1, y + 3, 14, 2, PAL.roofHi);
    pxRect(ctx, x + 2, y + 7, 4, 1, PAL.roof2);
    pxRect(ctx, x + 9, y + 7, 4, 1, PAL.roof2);
  }

  function drawCottageWall(ctx, x, y) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y, 14, 15, PAL.wall1);
    pxRect(ctx, x + 4, y + 4, 8, 6, PAL.ink);
    pxRect(ctx, x + 5, y + 5, 6, 4, '#6ec5f5');
    pxRect(ctx, x + 5, y + 5, 2, 2, '#d9f4ff');
  }

  function drawCottageDoor(ctx, x, y) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y, 14, 15, PAL.wall1);
    pxRect(ctx, x + 3, y + 3, 10, 12, PAL.ink);
    pxRect(ctx, x + 4, y + 4, 8, 11, PAL.wood1);
    pxRect(ctx, x + 5, y + 5, 6, 10, PAL.door);
    pxRect(ctx, x + 9, y + 9, 1, 1, PAL.gold);
  }

  function drawCliffRock(ctx, x, y, b) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y + 1, 14, 13, b.stone2);
    pxRect(ctx, x + 2, y + 1, 12, 9, b.stone1);
    pxRect(ctx, x + 3, y + 2, 6, 3, b.stoneHi);
  }

  function drawPillar(ctx, x, y, b, time) {
    pxRect(ctx, x + 2, y + 13, 12, 3, b.grassDark);
    pxRect(ctx, x + 3, y + 1, 10, 14, PAL.ink);
    pxRect(ctx, x + 4, y + 2, 8, 12, b.stone2);
    pxRect(ctx, x + 4, y + 2, 8, 3, b.stoneHi);
    const fl = Math.sin(time * 14 + x) > 0 ? 1 : 0;
    pxRect(ctx, x + 6, y - 1, 4, 4, '#ff7b24');
    pxRect(ctx, x + 7, y - 2 + fl, 2, 3, '#fff078');
  }

  function drawWeathervane(ctx, x, y, time) {
    pxRect(ctx, x + 2, y + 12, 12, 4, '#6d7882');
    pxRect(ctx, x + 3, y + 11, 10, 3, '#c8d1d8');
    pxRect(ctx, x + 7, y + 3, 2, 9, PAL.steelEdge);
    pxRect(ctx, x + 4 + (Math.sin(time * 1.4) > 0 ? 0 : 1), y + 3, 8, 2, PAL.gold);
    pxRect(ctx, x + 6, y + 1, 4, 2, PAL.roof1);
  }

  function drawOwlStatue(ctx, x, y, b) {
    pxRect(ctx, x + 3, y + 13, 10, 3, b.grassDark);
    pxRect(ctx, x + 4, y + 2, 8, 13, PAL.ink);
    pxRect(ctx, x + 5, y + 3, 6, 11, b.stone1);
    pxRect(ctx, x + 6, y + 5, 1, 1, PAL.ink);
    pxRect(ctx, x + 9, y + 5, 1, 1, PAL.ink);
    pxRect(ctx, x + 7, y + 6, 2, 1, PAL.gold);
  }

  function drawChest(ctx, x, y, opened, b) {
    pxRect(ctx, x + 2, y + 12, 12, 3, b.grassDark);
    pxRect(ctx, x + 2, y + 4, 12, 10, PAL.ink);
    if (opened) {
      pxRect(ctx, x + 3, y + 5, 10, 4, '#2b1b12');
      pxRect(ctx, x + 3, y + 9, 10, 4, PAL.wood1);
      pxRect(ctx, x + 3, y + 2, 10, 3, PAL.gold);
    } else {
      pxRect(ctx, x + 3, y + 5, 10, 4, PAL.goldHi);
      pxRect(ctx, x + 3, y + 9, 10, 4, PAL.gold);
      pxRect(ctx, x + 7, y + 7, 2, 3, PAL.ink);
    }
  }

  function drawDungeonPortal(ctx, x, y, dungeonId, world, time) {
    const d = dungeonId ? DUNGEONS[dungeonId] : null;
    const accent = d ? d.accent : '#00f0ff';
    const cleared = dungeonId && world.clearedDungeons.has(dungeonId);
    const readyD9 = dungeonId === 'D9' && world.instrumentsCount() >= 8;
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y + 1, 14, 14, d ? d.wall1 : '#6d7882');
    pxRect(ctx, x + 2, y + 1, 12, 3, d ? d.wallHi : '#c8d1d8');
    pxRect(ctx, x + 3, y + 5, 10, 11, '#070a12');
    const pulse = Math.sin(time * 5) > 0;
    if (cleared) {
      pxRect(ctx, x + 6, y + 9, 4, 2, '#5a6a7a');
    } else if (dungeonId !== 'D9' || readyD9) {
      pxRect(ctx, x + 6, y + 7, 4, 7, pulse ? accent : '#ffffff');
      pxRect(ctx, x + 7, y + 8, 2, 5, '#070a12');
    }
  }

  // Dungeon indoor tiles
  function drawDungeonFloor(ctx, x, y, alt, d) {
    pxRect(ctx, x, y, 16, 16, alt ? d.floor1 : d.floor2);
    pxRect(ctx, x, y, 15, 1, d.floorHi);
    pxRect(ctx, x, y, 1, 15, d.floorHi);
    pxRect(ctx, x + 15, y, 1, 16, PAL.ink);
    pxRect(ctx, x, y + 15, 16, 1, PAL.ink);
  }

  function drawDungeonWall(ctx, x, y, d, time) {
    if (d.border === 'lava' && (y === 0 || y === PLAY_H - 16)) {
      pxRect(ctx, x, y, 16, 16, '#9e260c');
      pxRect(ctx, x + 2, y + 3, 12, 10, Math.sin(time * 6 + x) > 0 ? '#ff962e' : '#e04f1f');
      return;
    }
    if (d.border === 'void') {
      pxRect(ctx, x, y, 16, 16, '#080614');
      if (Math.sin(time * 4 + x * 1.3 + y) > 0.35) pxRect(ctx, x + 7, y + 7, 2, 2, '#b99cff');
      return;
    }
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y + 1, 14, 14, d.wall2);
    pxRect(ctx, x + 1, y + 1, 14, 6, d.wall1);
    pxRect(ctx, x + 2, y + 2, 12, 2, d.wallHi);
    pxRect(ctx, x + 7, y + 7, 2, 8, PAL.ink);
  }

  function drawDungeonTorch(ctx, x, y, d, time) {
    pxRect(ctx, x + 2, y + 12, 12, 4, PAL.ink);
    pxRect(ctx, x + 3, y + 4, 10, 10, d.wall1);
    pxRect(ctx, x + 4, y + 5, 8, 8, d.wall2);
    const fl = Math.sin(time * 16 + x) > 0 ? 1 : 0;
    pxRect(ctx, x + 5, y, 6, 4, '#ff6d1f');
    pxRect(ctx, x + 6, y - 1 + fl, 4, 4, d.accent);
    pxRect(ctx, x + 7, y + fl, 2, 2, '#fff8a6');
  }

  function drawDungeonExitMat(ctx, x, y, d, time) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y + 1, 14, 14, '#0c101a');
    pxRect(ctx, x + 3, y + 4, 10, 2, Math.sin(time * 6) > 0 ? d.accent : '#fff');
  }

  // Wind Fish Egg + Ballad of the Wind Fish orbiting instruments
  function drawWindFishEgg(ctx, time, crackPhase, showBallad, world) {
    const cx = 128;
    const baseY = 44;
    pxRect(ctx, cx - 22, baseY - 3, 44, 7, 'rgba(0,0,0,0.28)');

    if (crackPhase > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 244, 150, ${(Math.min(0.7, crackPhase * 0.8)).toFixed(3)})`;
      pxRect(ctx, cx - 3, 0, 6, baseY - 12, ctx.fillStyle);
      ctx.fillStyle = `rgba(120, 250, 255, ${(Math.min(0.5, crackPhase * 0.6)).toFixed(3)})`;
      pxRect(ctx, cx - 14, 0, 4, baseY - 16, ctx.fillStyle);
      pxRect(ctx, cx + 10, 0, 4, baseY - 16, ctx.fillStyle);
      ctx.restore();
    }

    const rows = [
      [12, '#1a1f26'],
      [18, '#f5f2e6'],
      [24, '#f5f2e6'],
      [28, '#fffdf5'],
      [30, '#fffdf5'],
      [32, '#f5f2e6'],
      [32, '#e6e0cc'],
      [30, '#d8d0b8'],
      [26, '#c4bca2'],
      [18, '#1a1f26'],
    ];
    const startY = baseY - rows.length * 3;
    for (let i = 0; i < rows.length; i += 1) {
      const [rw, col] = rows[i];
      const ry = startY + i * 3;
      if (i > 0 && i < rows.length - 1) pxRect(ctx, cx - rw / 2 - 2, ry, rw + 4, 3, PAL.ink);
      pxRect(ctx, cx - rw / 2, ry, rw, 3, col);
    }
    pxRect(ctx, cx - 8, startY + 9, 4, 3, '#f082b4');
    pxRect(ctx, cx + 6, startY + 12, 4, 3, '#6ee7ff');
    pxRect(ctx, cx - 3, startY + 18, 5, 4, '#f5c23b');

    if (crackPhase > 0.1) {
      pxRect(ctx, cx - 2, startY + 9, 3, 7, PAL.goldHi);
      pxRect(ctx, cx - 5, startY + 16, 4, 3, '#ffffff');
      pxRect(ctx, cx + 1, startY + 17, 4, 3, PAL.goldHi);
    }

    // 8 Instruments orbiting the Egg during Ballad!
    if (showBallad) {
      for (let i = 0; i < 8; i += 1) {
        if (!world.instruments[i]) continue;
        const ang = time * 2.8 + (i * Math.PI) / 4;
        const ox = cx + Math.cos(ang) * 44;
        const oy = baseY - 12 + Math.sin(ang) * 18;
        pxRect(ctx, ox - 3, oy - 3, 6, 6, PAL.ink);
        pxRect(ctx, ox - 2, oy - 2, 4, 4, INSTRUMENTS[i].color);
        pxRect(ctx, ox - 1, oy - 1, 2, 2, INSTRUMENTS[i].hi);
      }
    }
  }

  function drawBeachSword(ctx, x, y, time) {
    const gl = Math.sin(time * 8) > 0;
    pxRect(ctx, x - 3, y + 4, 6, 2, '#c7a252');
    pxRect(ctx, x - 1, y - 8, 2, 11, PAL.steelEdge);
    pxRect(ctx, x, y - 7, 1, 9, gl ? '#ffffff' : PAL.steel);
    pxRect(ctx, x - 4, y + 1, 8, 2, PAL.gold);
    pxRect(ctx, x - 1, y + 3, 2, 2, PAL.wood2);
    if (gl) pxRect(ctx, x + 3, y - 9, 2, 2, '#fff7a8');
  }

  function drawInstrumentDrop(ctx, drop, time) {
    const inst = INSTRUMENTS[drop.index] || INSTRUMENTS[0];
    const bob = Math.round(Math.sin(time * 6) * 2);
    const ix = Math.round(drop.x);
    const iy = Math.round(drop.y + bob);
    pxRect(ctx, ix - 7, iy - 7, 14, 14, 'rgba(255, 244, 150, 0.25)');
    pxRect(ctx, ix - 5, iy - 5, 10, 10, PAL.ink);
    pxRect(ctx, ix - 4, iy - 4, 8, 8, inst.color);
    pxRect(ctx, ix - 2, iy - 2, 4, 4, inst.hi);
  }

  // ---------------------------------------------------------------------------
  // 9 Unique Boss Sprites
  // ---------------------------------------------------------------------------
  function drawBoss(ctx, boss, time) {
    if (boss.dead) return;
    const fl = boss.flash > 0;

    if (boss.type === 'moldorm' || boss.type === 'eel') {
      for (let i = boss.segments.length - 1; i >= 0; i -= 1) {
        const seg = boss.segments[i];
        const isTail = i === boss.segments.length - 1;
        const sz = isTail ? 10 : 12;
        const half = Math.floor(sz / 2);
        pxRect(ctx, seg.x - half, seg.y - half, sz, sz, PAL.ink);
        const col = fl
          ? '#fff'
          : boss.type === 'eel'
            ? i % 2 === 0 ? '#00f0ff' : '#ff2e93'
            : isTail
              ? Math.sin(time * 16) > 0 ? '#ff2e63' : '#ffae42'
              : i % 2 === 0 ? '#f59e0b' : '#facc15';
        pxRect(ctx, seg.x - half + 1, seg.y - half + 1, sz - 2, sz - 2, col);
      }
      const hx = Math.round(boss.x - 8);
      const hy = Math.round(boss.y - 8);
      pxRect(ctx, hx, hy, 16, 15, PAL.ink);
      pxRect(ctx, hx + 1, hy + 1, 14, 13, fl ? '#fff' : boss.type === 'eel' ? '#5838a8' : '#d9483b');
      pxRect(ctx, hx + 4, hy + 5, 3, 3, '#fff');
      pxRect(ctx, hx + 9, hy + 5, 3, 3, '#fff');
      pxRect(ctx, hx + 5, hy + 6, 1, 2, PAL.ink);
      pxRect(ctx, hx + 10, hy + 6, 1, 2, PAL.ink);
      return;
    }

    const bx = Math.round(boss.x);
    const by = Math.round(boss.y);

    if (boss.type === 'genie') {
      // Orbiting flame orbs
      for (let i = 0; i < 4; i += 1) {
        const a = time * 4 + (i * Math.PI) / 2;
        pxRect(ctx, bx + Math.cos(a) * 18 - 3, by + Math.sin(a) * 14 - 3, 6, 6, '#ff962e');
        pxRect(ctx, bx + Math.cos(a) * 18 - 1, by + Math.sin(a) * 14 - 1, 2, 2, '#fff8a6');
      }
      pxRect(ctx, bx - 9, by - 11, 18, 20, PAL.ink);
      pxRect(ctx, bx - 8, by - 10, 16, 14, fl ? '#fff' : '#9b4de0');
      pxRect(ctx, bx - 5, by - 14, 10, 5, PAL.gold);
      pxRect(ctx, bx - 4, by - 6, 3, 2, '#fff');
      pxRect(ctx, bx + 2, by - 6, 3, 2, '#fff');
      pxRect(ctx, bx - 4, by + 4, 8, 5, fl ? '#fff' : '#d86eff');
    } else if (boss.type === 'slimeEye') {
      if (boss.split) {
        const drawHalf = (hx, hy) => {
          pxRect(ctx, hx - 7, hy - 6, 14, 12, PAL.ink);
          pxRect(ctx, hx - 6, hy - 5, 12, 10, fl ? '#fff' : '#32c7e0');
          pxRect(ctx, hx - 3, hy - 2, 6, 5, '#fff');
          pxRect(ctx, hx - 1, hy - 1, 2, 3, PAL.ink);
        };
        drawHalf(bx, by);
        drawHalf(boss.twinX, boss.twinY);
      } else {
        pxRect(ctx, bx - 13, by - 10, 26, 20, PAL.ink);
        pxRect(ctx, bx - 12, by - 9, 24, 18, fl ? '#fff' : '#28c7d4');
        pxRect(ctx, bx - 8, by - 4, 6, 6, '#fff');
        pxRect(ctx, bx + 2, by - 4, 6, 6, '#fff');
        pxRect(ctx, bx - 6, by - 2, 2, 3, PAL.ink);
        pxRect(ctx, bx + 4, by - 2, 2, 3, PAL.ink);
      }
    } else if (boss.type === 'angler') {
      pxRect(ctx, bx - 14, by - 9, 28, 18, PAL.ink);
      pxRect(ctx, bx - 13, by - 8, 24, 16, fl ? '#fff' : '#1b72b5');
      pxRect(ctx, bx + 11, by - 5, 5, 10, fl ? '#fff' : '#38a6e8');
      pxRect(ctx, bx - 10, by - 4, 4, 4, '#fff');
      pxRect(ctx, bx - 10, by - 3, 2, 2, PAL.ink);
      pxRect(ctx, bx - 12, by + 4, 10, 3, '#fff');
      // Glowing lantern bulb
      pxRect(ctx, bx - 18, by - 12, 5, 5, Math.sin(time * 12) > 0 ? '#fff078' : '#00f0ff');
    } else if (boss.type === 'facade') {
      pxRect(ctx, bx - 18, by - 14, 36, 28, PAL.ink);
      pxRect(ctx, bx - 16, by - 12, 32, 24, fl ? '#fff' : '#9c825a');
      pxRect(ctx, bx - 12, by - 7, 7, 5, '#1a1f26');
      pxRect(ctx, bx + 5, by - 7, 7, 5, '#1a1f26');
      pxRect(ctx, bx - 9, by - 5, 3, 2, Math.sin(time * 8) > 0 ? '#ff5266' : '#c084fc');
      pxRect(ctx, bx + 7, by - 5, 3, 2, Math.sin(time * 8) > 0 ? '#ff5266' : '#c084fc');
      pxRect(ctx, bx - 10, by + 5, 20, 4, '#1a1f26');
    } else if (boss.type === 'eagle') {
      const wing = Math.sin(time * 14) > 0 ? -5 : 4;
      pxRect(ctx, bx - 22, by + wing, 14, 8, fl ? '#fff' : '#c93a4c');
      pxRect(ctx, bx + 8, by + wing, 14, 8, fl ? '#fff' : '#c93a4c');
      pxRect(ctx, bx - 10, by - 8, 20, 16, PAL.ink);
      pxRect(ctx, bx - 9, by - 7, 18, 14, fl ? '#fff' : '#d9483b');
      pxRect(ctx, bx - 3, by - 2, 6, 4, PAL.gold);
      pxRect(ctx, bx - 6, by - 5, 3, 2, '#fff');
      pxRect(ctx, bx + 3, by - 5, 3, 2, '#fff');
    } else if (boss.type === 'hotHead') {
      const flare = Math.sin(time * 16) > 0 ? 2 : 0;
      pxRect(ctx, bx - 13 - flare, by - 13, 26 + flare * 2, 26, '#ff6d1f');
      pxRect(ctx, bx - 11, by - 11, 22, 22, fl ? '#fff' : '#ffd23f');
      pxRect(ctx, bx - 7, by - 4, 4, 4, PAL.ink);
      pxRect(ctx, bx + 3, by - 4, 4, 4, PAL.ink);
      pxRect(ctx, bx - 5, by + 4, 10, 3, '#c92a2a');
    } else {
      // D9 Shadow Nightmare (morphs between shadow slime -> mage -> cosmic cyclops!)
      const form = Math.floor(time * 0.9) % 3;
      for (let i = 0; i < 4; i += 1) {
        const a = time * 3.6 + (i * Math.PI) / 2;
        pxRect(ctx, bx + Math.cos(a) * 20 - 3, by + Math.sin(a) * 16 - 3, 6, 6, '#00f0ff');
      }
      if (form === 2) {
        // Cosmic cyclops eye
        pxRect(ctx, bx - 14, by - 14, 28, 28, '#ff2e93');
        pxRect(ctx, bx - 12, by - 12, 24, 24, fl ? '#fff' : '#180d36');
        pxRect(ctx, bx - 6, by - 6, 12, 12, '#00f0ff');
        pxRect(ctx, bx - 2, by - 2, 4, 4, '#fff');
      } else {
        pxRect(ctx, bx - 12, by - 13, 24, 26, '#7c3aed');
        pxRect(ctx, bx - 10, by - 11, 20, 22, fl ? '#fff' : '#0f0824');
        pxRect(ctx, bx - 6, by - 4, 4, 4, '#00f0ff');
        pxRect(ctx, bx + 2, by - 4, 4, 4, '#ff2e93');
      }
    }

    // Floating boss projectiles
    for (let i = 0; i < boss.projectiles.length; i += 1) {
      const p = boss.projectiles[i];
      pxRect(ctx, p.x - 3, p.y - 3, 6, 6, PAL.ink);
      pxRect(ctx, p.x - 2, p.y - 2, 4, 4, boss.color);
    }
  }

  function drawHero(ctx, hero, world, time) {
    const hopOffset = Math.round(hero.z || 0);
    const x = Math.round(hero.x - 8);
    const y = Math.round(hero.y - 10 - hopOffset);
    const step = hero.moving ? Math.floor(time * 13) % 2 : 0;

    pxRect(ctx, x + 3, Math.round(hero.y + 3), 10, 3, 'rgba(0,0,0,0.3)');

    if (world.itemGetTimer > 0) {
      pxRect(ctx, x + 4, y + 12, 3, 3, PAL.boot);
      pxRect(ctx, x + 9, y + 12, 3, 3, PAL.boot);
      pxRect(ctx, x + 3, y + 7, 10, 6, PAL.ink);
      pxRect(ctx, x + 4, y + 8, 8, 4, PAL.heroGreen);
      pxRect(ctx, x + 2, y + 3, 3, 5, PAL.heroGreen);
      pxRect(ctx, x + 11, y + 3, 3, 5, PAL.heroGreen);
      pxRect(ctx, x + 3, y + 2, 10, 6, PAL.ink);
      pxRect(ctx, x + 4, y + 4, 8, 4, PAL.skin);
      pxRect(ctx, x + 4, y + 3, 8, 2, PAL.hair);
      pxRect(ctx, x + 5, y + 5, 1, 2, PAL.ink);
      pxRect(ctx, x + 10, y + 5, 1, 2, PAL.ink);
      pxRect(ctx, x + 3, y + 1, 10, 3, PAL.ink);
      pxRect(ctx, x + 4, y + 1, 8, 2, PAL.heroGreen);

      if (world.itemGetType === 'sword') {
        drawBeachSword(ctx, hero.x, hero.y - 16, time);
      } else if (world.itemGetType === 'key') {
        pxRect(ctx, hero.x - 2, hero.y - 23, 5, 5, PAL.gold);
        pxRect(ctx, hero.x - 1, hero.y - 22, 3, 3, PAL.goldHi);
        pxRect(ctx, hero.x - 1, hero.y - 18, 2, 5, PAL.gold);
      } else if (typeof world.itemGetType === 'number') {
        drawInstrumentDrop(ctx, { x: hero.x, y: hero.y - 18, index: world.itemGetType }, time);
      }
      return;
    }

    if (hero.slashTimer > 0 && hero.facing === 'up') drawSwordSlash(ctx, hero, hopOffset);

    pxRect(ctx, x + 4, y + 12 - step, 3, 3, PAL.boot);
    pxRect(ctx, x + 9, y + 12 - (1 - step) * (hero.moving ? 1 : 0), 3, 3, PAL.boot);
    pxRect(ctx, x + 3, y + 7, 10, 6, PAL.ink);
    pxRect(ctx, x + 4, y + 8, 8, 4, PAL.heroGreen);
    pxRect(ctx, x + 4, y + 10, 8, 1, PAL.boot);
    pxRect(ctx, x + 7, y + 10, 2, 1, PAL.gold);
    pxRect(ctx, x + 3, y + 2, 10, 6, PAL.ink);
    if (hero.facing === 'up') {
      pxRect(ctx, x + 4, y + 3, 8, 5, PAL.heroDark);
      pxRect(ctx, x + 5, y + 1, 6, 4, PAL.heroGreen);
      pxRect(ctx, x + 6, y, 4, 2, PAL.heroHi);
    } else {
      pxRect(ctx, x + 4, y + 4, 8, 4, PAL.skin);
      pxRect(ctx, x + 4, y + 3, 8, 2, PAL.hair);
      if (hero.facing === 'down') {
        pxRect(ctx, x + 5, y + 5, 1, 2, PAL.ink);
        pxRect(ctx, x + 10, y + 5, 1, 2, PAL.ink);
      } else if (hero.facing === 'left') {
        pxRect(ctx, x + 5, y + 5, 1, 2, PAL.ink);
        pxRect(ctx, x + 10, y + 4, 2, 2, PAL.hair);
      } else {
        pxRect(ctx, x + 10, y + 5, 1, 2, PAL.ink);
        pxRect(ctx, x + 4, y + 4, 2, 2, PAL.hair);
      }
      pxRect(ctx, x + 3, y + 1, 10, 3, PAL.ink);
      pxRect(ctx, x + 4, y + 1, 8, 2, PAL.heroGreen);
      pxRect(ctx, x + 5, y + 1, 4, 1, PAL.heroHi);
    }

    if (hero.facing === 'down' || hero.facing === 'left') {
      pxRect(ctx, x + 11, y + 8, 4, 5, PAL.ink);
      pxRect(ctx, x + 12, y + 9, 2, 3, PAL.steel);
    } else if (hero.facing === 'right') {
      pxRect(ctx, x + 1, y + 8, 4, 5, PAL.ink);
      pxRect(ctx, x + 2, y + 9, 2, 3, PAL.steel);
    }

    if (hero.slashTimer > 0 && hero.facing !== 'up') drawSwordSlash(ctx, hero, hopOffset);
  }

  function drawSwordSlash(ctx, hero, hopOffset) {
    const progress = 1 - hero.slashTimer / 0.16;
    const cx = Math.round(hero.x);
    const cy = Math.round(hero.y - hopOffset);
    const { dx, dy } = dirVec(hero.facing);
    const bx = cx + dx * 12;
    const by = cy + dy * 12;
    const sweep = Math.round((progress - 0.5) * 14);
    const ax = bx + (dy !== 0 ? sweep : 0);
    const ay = by + (dx !== 0 ? sweep : 0);
    pxRect(ctx, ax - 3, ay - 3, 6, 6, '#ffffff');
    pxRect(ctx, ax - 2, ay - 2, 4, 4, '#9ef8ff');
    if (dx !== 0) {
      pxRect(ctx, Math.min(cx, bx) + (dx > 0 ? 4 : -4), cy - 1, 13, 3, PAL.steelEdge);
      pxRect(ctx, Math.min(cx, bx) + (dx > 0 ? 5 : -3), cy, 11, 1, PAL.steel);
    } else {
      pxRect(ctx, cx - 1, Math.min(cy, by) + (dy > 0 ? 4 : -4), 3, 13, PAL.steelEdge);
      pxRect(ctx, cx, Math.min(cy, by) + (dy > 0 ? 5 : -3), 1, 11, PAL.steel);
    }
  }

  function drawEnemy(ctx, en, time) {
    const x = Math.round(en.x - 7);
    const y = Math.round(en.y - 8);
    const fl = en.flash > 0;
    pxRect(ctx, x + 2, y + 11, 10, 3, 'rgba(0,0,0,0.24)');
    if (en.type === 'slime') {
      const sy = y - Math.round(Math.abs(Math.sin(time * 5 + en.phase)) * 3);
      pxRect(ctx, x + 2, sy + 5, 10, 7, PAL.ink);
      pxRect(ctx, x + 2, sy + 6, 10, 5, fl ? '#fff' : '#28c7d4');
      pxRect(ctx, x + 4, sy + 8, 2, 2, PAL.ink);
      pxRect(ctx, x + 8, sy + 8, 2, 2, PAL.ink);
    } else if (en.type === 'crab') {
      pxRect(ctx, x + 2, y + 5, 10, 7, PAL.ink);
      pxRect(ctx, x + 3, y + 6, 8, 5, fl ? '#fff' : '#e04f3e');
      pxRect(ctx, x + 0, y + 4, 3, 3, fl ? '#fff' : '#e04f3e');
      pxRect(ctx, x + 11, y + 4, 3, 3, fl ? '#fff' : '#e04f3e');
    } else if (en.type === 'beetle') {
      pxRect(ctx, x + 2, y + 4, 10, 8, PAL.ink);
      pxRect(ctx, x + 3, y + 5, 8, 6, fl ? '#fff' : '#7b4be0');
      pxRect(ctx, x + 5, y + 8, 1, 1, '#fff078');
      pxRect(ctx, x + 8, y + 8, 1, 1, '#fff078');
    } else {
      pxRect(ctx, x + 2, y + 2, 10, 9, PAL.ink);
      pxRect(ctx, x + 3, y + 3, 8, 7, fl ? '#fff' : '#c93a4c');
      pxRect(ctx, x + 12, y + 4, 2, 7, PAL.wood2);
      pxRect(ctx, x + 12, y + 2, 2, 2, PAL.steel);
    }
  }

  function drawCritter(ctx, cr, time) {
    if (cr.type === 'cucco') {
      const x = Math.round(cr.x - 5);
      const y = Math.round(cr.y - 6 - cr.hop);
      pxRect(ctx, x + 1, y + 1, 8, 6, PAL.ink);
      pxRect(ctx, x + 2, y + 2, 6, 4, '#fff');
      pxRect(ctx, x + 3, y, 2, 2, PAL.roof1);
    } else if (cr.type === 'npc') {
      const x = Math.round(cr.x - 6);
      const y = Math.round(cr.y - 9);
      pxRect(ctx, x + 2, y + 2, 8, 11, PAL.ink);
      pxRect(ctx, x + 3, y + 7, 6, 5, '#3b73c9');
      pxRect(ctx, x + 3, y + 3, 6, 4, PAL.skin);
      pxRect(ctx, x + 3, y + 2, 6, 2, '#693c1e');
    } else if (cr.type === 'butterfly') {
      const flap = Math.sin(time * 18 + cr.phase) > 0;
      pxRect(ctx, cr.x - (flap ? 2 : 1), cr.y, flap ? 2 : 1, 2, cr.color);
      pxRect(ctx, cr.x + 1, cr.y, flap ? 2 : 1, 2, cr.color);
    } else if (cr.type === 'seagull') {
      const flap = Math.sin(time * 5 + cr.phase) > 0 ? -1 : 1;
      pxRect(ctx, cr.x - 4, cr.y + flap, 3, 1, '#fff');
      pxRect(ctx, cr.x - 1, cr.y, 3, 1, '#dce8f5');
      pxRect(ctx, cr.x + 2, cr.y + flap, 3, 1, '#fff');
    }
  }

  function drawDrop(ctx, drop, time) {
    const y = Math.round(drop.y + Math.sin(time * 6 + drop.phase));
    const col = drop.type === 'rupeeBlue' ? PAL.rupeeBlue : PAL.rupeeGreen;
    pxRect(ctx, drop.x - 2, y - 4, 5, 8, PAL.ink);
    pxRect(ctx, drop.x - 1, y - 3, 3, 6, col);
  }

  function drawEffect(ctx, fx) {
    const p = 1 - fx.life / fx.maxLife;
    ctx.globalAlpha = Math.max(0, 1 - p);
    if (fx.type === 'puff') {
      const r = Math.round(3 + p * 6);
      pxRect(ctx, fx.x - r, fx.y - r + 1, r * 2, r * 2 - 2, '#fff');
    } else if (fx.type === 'dust') {
      pxRect(ctx, fx.x - 1, fx.y - 1, 3, 2, '#f5ecd4');
    } else if (fx.type === 'leaf') {
      pxRect(ctx, fx.x, fx.y, 2, 2, PAL.heroHi);
    } else if (fx.type === 'sparkle') {
      pxRect(ctx, fx.x - 1, fx.y - 3, 2, 6, '#fff7a8');
      pxRect(ctx, fx.x - 3, fx.y - 1, 6, 2, '#fff7a8');
    } else if (fx.type === 'note') {
      pxRect(ctx, fx.x, fx.y, 2, 2, fx.color);
      pxRect(ctx, fx.x + 2, fx.y - 4, 1, 5, fx.color);
      pxRect(ctx, fx.x + 2, fx.y - 4, 3, 1, fx.color);
    }
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // Wind Fish Awakening Ending Scene (twilight sky + raft + flying winged whale!)
  // ---------------------------------------------------------------------------
  function renderEndingScene(ctx, time, endingT) {
    // Twilight starry sky
    const sky = ctx.createLinearGradient(0, 0, 0, 86);
    sky.addColorStop(0, '#070b1f');
    sky.addColorStop(0.55, '#192a5e');
    sky.addColorStop(1, '#4c4680');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, PLAY_W, 86);

    // Twinkling pixel stars
    for (let i = 0; i < 28; i += 1) {
      const sx = (i * 47 + 13) % PLAY_W;
      const sy = (i * 29 + 7) % 64;
      const tw = Math.sin(time * 5 + i) > 0;
      pxRect(ctx, sx, sy, tw ? 2 : 1, tw ? 2 : 1, i % 3 === 0 ? '#fff6a6' : '#d8f4ff');
    }

    // Moonlit shimmering ocean
    pxRect(ctx, 0, 86, PLAY_W, PLAY_H - 86, '#143866');
    for (let r = 0; r < 6; r += 1) {
      const wy = 90 + r * 6;
      const shift = Math.floor(time * (10 + r * 2)) % 32;
      pxRect(ctx, 16 + shift, wy, 20, 1, '#58b4eb');
      pxRect(ctx, 120 - shift, wy + 2, 24, 1, '#a8e8ff');
      pxRect(ctx, 200 + (shift % 18), wy, 18, 1, '#58b4eb');
    }

    // Hero peacefully floating on wooden raft
    const rx = 120;
    const ry = 98 + Math.round(Math.sin(time * 2.4) * 1.5);
    pxRect(ctx, rx - 14, ry, 28, 6, PAL.ink);
    pxRect(ctx, rx - 13, ry + 1, 26, 4, PAL.wood1);
    pxRect(ctx, rx - 13, ry + 2, 26, 1, PAL.woodHi);
    pxRect(ctx, rx - 4, ry - 9, 8, 9, PAL.ink);
    pxRect(ctx, rx - 3, ry - 5, 6, 4, PAL.heroGreen);
    pxRect(ctx, rx - 3, ry - 8, 6, 3, PAL.skin);
    pxRect(ctx, rx - 3, ry - 10, 6, 2, PAL.heroGreen);

    // Winged Wind Fish gliding across the twilight sky
    const prog = Math.min(1, endingT / 4.5);
    const fx = Math.round(-36 + prog * (PLAY_W + 72));
    const fy = Math.round(42 + Math.sin(time * 2.2) * 7);
    const wingY = Math.round(Math.sin(time * 5.2) * 8);

    // Stardust trail
    for (let i = 0; i < 6; i += 1) {
      pxRect(ctx, fx - 24 - i * 8, fy + Math.round(Math.sin(time * 6 + i) * 4), 2, 2, i % 2 === 0 ? '#fff08a' : '#70f0ff');
    }
    // Sweeping pastel wings
    pxRect(ctx, fx - 14, fy - 12 + wingY, 22, 9, '#a8e8ff');
    pxRect(ctx, fx - 12, fy - 10 + wingY, 18, 5, '#ffffff');
    // Whale body & tail
    pxRect(ctx, fx - 22, fy - 3, 10, 7, '#2da8d8');
    pxRect(ctx, fx - 28, fy - 7, 8, 5, '#7de0ff');
    pxRect(ctx, fx - 28, fy + 2, 8, 5, '#7de0ff');
    pxRect(ctx, fx - 14, fy - 6, 30, 14, PAL.ink);
    pxRect(ctx, fx - 13, fy - 5, 28, 12, '#3bb2e6');
    pxRect(ctx, fx - 11, fy + 1, 24, 5, '#f2fbff');
    pxRect(ctx, fx + 10, fy - 2, 3, 3, PAL.ink);
    pxRect(ctx, fx + 11, fy - 2, 1, 1, '#fff');
    // Golden crown fin
    pxRect(ctx, fx + 2, fy - 9, 8, 4, PAL.gold);
  }

  // ---------------------------------------------------------------------------
  // Upgraded 256x16 GBC Bottom Status Bar (8 Instrument sockets + 4x3 Minimap)
  // ---------------------------------------------------------------------------
  function drawStatusBar(ctx, world) {
    const y0 = PLAY_H;
    pxRect(ctx, 0, y0, BUF_W, HUD_H, PAL.cream);
    pxRect(ctx, 0, y0, BUF_W, 2, PAL.ink);

    // [B] Sword slot
    pxRect(ctx, 4, y0 + 4, 21, 10, PAL.ink);
    pxRect(ctx, 5, y0 + 5, 19, 8, world.hasSword ? '#fff9eb' : '#dcd2bd');
    drawBitmapText(ctx, 'B', 7, y0 + 7, PAL.ink);
    if (world.hasSword) {
      pxRect(ctx, 17, y0 + 6, 2, 5, PAL.steelEdge);
      pxRect(ctx, 16, y0 + 10, 4, 1, PAL.gold);
    }

    // [A] Boots/Feather slot
    pxRect(ctx, 27, y0 + 4, 21, 10, PAL.ink);
    pxRect(ctx, 28, y0 + 5, 19, 8, '#fff9eb');
    drawBitmapText(ctx, 'A', 30, y0 + 7, PAL.ink);
    pxRect(ctx, 39, y0 + 7, 5, 4, '#2f82e6');
    pxRect(ctx, 40, y0 + 6, 4, 2, '#9eeeff');

    // Rupee counter
    pxRect(ctx, 52, y0 + 6, 4, 7, PAL.ink);
    pxRect(ctx, 53, y0 + 7, 2, 5, PAL.rupeeGreen);
    drawBitmapText(ctx, String(Math.min(999, world.rupees)).padStart(3, '0'), 58, y0 + 7, PAL.ink);

    // 8 Instrument gem sockets
    for (let i = 0; i < 8; i += 1) {
      const ix = 74 + i * 7;
      const iy = y0 + 6;
      const has = Boolean(world.instruments[i]);
      pxRect(ctx, ix, iy, 6, 6, PAL.ink);
      pxRect(ctx, ix + 1, iy + 1, 4, 4, has ? INSTRUMENTS[i].color : '#c9bfa8');
      if (has) pxRect(ctx, ix + 1, iy + 1, 2, 2, INSTRUMENTS[i].hi);
    }

    // Master Key mini-icon
    if (world.hasKey) {
      pxRect(ctx, 132, y0 + 6, 3, 3, PAL.gold);
      pxRect(ctx, 133, y0 + 9, 1, 3, PAL.gold);
    }

    // 5 scalloped pixel hearts
    const heartRows = ['0110110', '1221221', '1222221', '0122210', '0012100', '0001000'];
    for (let i = 0; i < 5; i += 1) {
      const hx = 140 + i * 9;
      const hy = y0 + 6;
      const full = i < world.hearts;
      for (let r = 0; r < heartRows.length; r += 1) {
        for (let c = 0; c < heartRows[r].length; c += 1) {
          const ch = heartRows[r][c];
          if (ch === '1') pxRect(ctx, hx + c, hy + r, 1, 1, PAL.ink);
          else if (ch === '2') pxRect(ctx, hx + c, hy + r, 1, 1, full ? PAL.heart : '#d8cdb5');
        }
      }
      if (full) pxRect(ctx, hx + 1, hy + 1, 1, 1, PAL.heartHi);
    }

    // Live 4x3 biome-colored Koholint minimap
    const mx = 196;
    const my = y0 + 3;
    const frameCol = world.inDungeon ? PAL.gold : PAL.ink;
    pxRect(ctx, mx - 2, my - 1, 56, 12, frameCol);
    pxRect(ctx, mx - 1, my, 54, 10, '#14263b');
    const blink = Math.floor(world.time * 5) % 2 === 0;
    for (let ry = 0; ry < 3; ry += 1) {
      for (let rx = 0; rx < 4; rx += 1) {
        const key = roomKey(rx, ry);
        const rm = OVERWORLD[key];
        const b = rm ? BIOMES[rm.biome] : BIOMES.village;
        const current = key === world.roomKey;
        pxRect(ctx, mx + rx * 13 + 1, my + ry * 3 + 1, 11, 2, b.mini);
        if (current && blink) {
          pxRect(ctx, mx + rx * 13 + 5, my + ry * 3 + 1, 3, 2, world.inDungeon ? '#fff078' : '#ff2e4c');
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // IslandWorld — Full 12-room, 8-dungeon + D9 + Ending Any% Speedrun
  // ---------------------------------------------------------------------------
  class IslandWorld {
    constructor(options) {
      const opts = options || {};
      this.compact = Boolean(opts.compact);
      this.time = 0;
      this.runCount = 0;
      this.initialRoom = opts.initialRoom && OVERWORLD[opts.initialRoom] ? opts.initialRoom : null;
      this.initialDungeon = opts.initialDungeon && DUNGEONS[opts.initialDungeon] ? opts.initialDungeon : null;
      this.initialEnding = Boolean(opts.initialEnding);

      this.playCanvas = document.createElement('canvas');
      this.playCanvas.width = PLAY_W;
      this.playCanvas.height = PLAY_H;
      this.playCtx = this.playCanvas.getContext('2d', { alpha: false });
      this.playCtx.imageSmoothingEnabled = false;

      this.prevCanvas = document.createElement('canvas');
      this.prevCanvas.width = PLAY_W;
      this.prevCanvas.height = PLAY_H;
      this.prevCtx = this.prevCanvas.getContext('2d', { alpha: false });
      this.prevCtx.imageSmoothingEnabled = false;

      this.bufferCanvas = document.createElement('canvas');
      this.bufferCanvas.width = BUF_W;
      this.bufferCanvas.height = BUF_H;
      this.bufferCtx = this.bufferCanvas.getContext('2d', { alpha: false });
      this.bufferCtx.imageSmoothingEnabled = false;

      this.resetRun(this.initialRoom, this.initialDungeon, this.initialEnding);
      this.renderPlayfield(this.playCtx);
    }

    instrumentsCount() {
      let c = 0;
      for (let i = 0; i < 8; i += 1) if (this.instruments[i]) c += 1;
      return c;
    }

    resetRun(overrideRoom, overrideDungeon, forceEnding) {
      this.stepIndex = 0;
      this.hasSword = false;
      this.hasKey = false;
      this.instruments = Array(8).fill(false);
      this.clearedDungeons = new Set();
      this.rupees = 0;
      this.hearts = 5;
      this.inDungeon = null;
      this.boss = null;
      this.instrumentDrop = null;
      this.itemGetTimer = 0;
      this.itemGetType = null;
      this.balladTimer = 0;
      this.endingTimer = 0;
      this.fadeFlash = 0;
      this.transition = null;
      this.noteTimer = 0;
      this.dashTimer = 0.7;
      this.dashCooldown = 0;
      this.dustTimer = 0;
      this.hopTimer = 1.1;

      this.hero = {
        x: 7.5 * TILE,
        y: 3.5 * TILE,
        z: 0,
        vz: 0,
        facing: 'down',
        moving: false,
        slashTimer: 0,
        slashCooldown: 0,
        baseSpeed: 84,
        dashSpeed: 126,
      };

      this.manualTimer = 0;
      this.heldDirs = new Set();
      this.aiPath = [];
      this.aiTarget = null;
      this.aiRetargetTimer = 0;
      this.aiStuckTimer = 0;
      this.aiLastX = this.hero.x;
      this.aiLastY = this.hero.y;

      if (forceEnding) {
        this.hasSword = true;
        this.hasKey = true;
        this.instruments.fill(true);
        this.stepIndex = SPEEDRUN_STEPS.length - 1;
        this.loadOverworld('2,0', null);
        return;
      }

      if (overrideDungeon && DUNGEONS[overrideDungeon]) {
        const d = DUNGEONS[overrideDungeon];
        this.hasSword = true;
        this.hasKey = true;
        if (overrideDungeon === 'D9') {
          this.instruments.fill(true);
        } else if (d.instrumentIndex !== null) {
          for (let i = 0; i < d.instrumentIndex; i += 1) this.instruments[i] = true;
        }
        const idx = SPEEDRUN_STEPS.findIndex((s) => s.kind === 'dungeon' && s.id === overrideDungeon);
        if (idx >= 0) this.stepIndex = idx;
        this.roomKey = d.returnRoom;
        this.enterDungeon(overrideDungeon);
        return;
      }

      this.loadOverworld(overrideRoom || '1,1', null);
    }

    currentStep() {
      return SPEEDRUN_STEPS[Math.min(this.stepIndex, SPEEDRUN_STEPS.length - 1)];
    }

    getRoomName() {
      if (this.inDungeon) return DUNGEONS[this.inDungeon].name;
      return OVERWORLD[this.roomKey] ? OVERWORLD[this.roomKey].name : 'ALDEA';
    }

    loadOverworld(key, enterDir) {
      this.inDungeon = null;
      this.boss = null;
      this.instrumentDrop = null;
      this.roomKey = key;
      const room = OVERWORLD[key];
      this.grid = room.map.map((row) => row.split(''));
      this.enemies = (room.enemies || []).map((e) => ({
        type: e.type,
        x: e.x,
        y: e.y,
        vx: 0,
        vy: 0,
        hp: 1,
        flash: 0,
        kbX: 0,
        kbY: 0,
        kbTimer: 0,
        timer: 0.6 + Math.random(),
        phase: Math.random() * 6,
        dead: false,
      }));
      this.critters = (room.critters || []).map((c) => Object.assign({}, c));
      this.drops = [];
      this.effects = [];
      this.aiPath = [];
      this.aiTarget = null;
      this.aiRetargetTimer = 0;
      this.exitCooldown = 0.2;

      if (enterDir === 'E') {
        this.hero.x = 14;
        this.hero.y = 3.5 * TILE;
        this.hero.facing = 'right';
      } else if (enterDir === 'W') {
        this.hero.x = PLAY_W - 14;
        this.hero.y = 3.5 * TILE;
        this.hero.facing = 'left';
      } else if (enterDir === 'S') {
        this.hero.x = 7.5 * TILE;
        this.hero.y = 14;
        this.hero.facing = 'down';
      } else if (enterDir === 'N') {
        this.hero.x = 7.5 * TILE;
        this.hero.y = PLAY_H - 14;
        this.hero.facing = 'up';
      }
      this.aiLastX = this.hero.x;
      this.aiLastY = this.hero.y;
    }

    enterDungeon(dungeonId) {
      const d = DUNGEONS[dungeonId];
      if (!d) return;
      this.inDungeon = dungeonId;
      this.grid = d.map.map((row) => row.split(''));
      this.enemies = [];
      this.critters = [];
      this.drops = [];
      this.effects = [];
      this.instrumentDrop = null;
      this.boss = createBossForDungeon(d);
      this.hero.x = 7.5 * TILE;
      this.hero.y = PLAY_H - 22;
      this.hero.facing = 'up';
      this.aiPath = [];
      this.aiTarget = null;
      this.aiRetargetTimer = 0;
      this.exitCooldown = 0.35;
      this.fadeFlash = 0.75;
    }

    exitDungeon() {
      const d = DUNGEONS[this.inDungeon];
      if (!d) return;
      this.loadOverworld(d.returnRoom, null);
      this.hero.x = d.returnCol * TILE + 8;
      this.hero.y = d.returnRow * TILE + 8;
      this.fadeFlash = 0.65;
    }

    tileAt(col, row) {
      if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
      return this.grid[row][col];
    }

    isWalkableTile(col, row) {
      const t = this.tileAt(col, row);
      return t !== null && WALKABLE.has(t);
    }

    isSolidWorldPos(x, y) {
      const halfW = 5;
      const halfH = 4;
      const corners = [
        [x - halfW, y - halfH + 2],
        [x + halfW, y - halfH + 2],
        [x - halfW, y + halfH],
        [x + halfW, y + halfH],
      ];
      for (let i = 0; i < corners.length; i += 1) {
        if (!this.isWalkableTile(Math.floor(corners[i][0] / TILE), Math.floor(corners[i][1] / TILE))) {
          return true;
        }
      }
      return false;
    }

    triggerHop() {
      if (this.hero.z <= 0.1) this.hero.vz = 96;
    }

    handleInput(action, dirOrDown, downFlag) {
      const wasManual = this.manualTimer > 0;
      this.manualTimer = MANUAL_TIMEOUT_SEC;
      if (action === 'key') {
        if (downFlag) this.heldDirs.add(dirOrDown);
        else this.heldDirs.delete(dirOrDown);
      } else if (action === 'slash') {
        this.triggerSlash();
      } else if (action === 'hop') {
        this.triggerHop();
      } else if (action === 'clear') {
        this.heldDirs.clear();
        return false;
      }
      return !wasManual;
    }

    triggerSlash() {
      if (this.hero.slashCooldown > 0 || this.transition || this.itemGetTimer > 0) return;
      this.hero.slashTimer = 0.16;
      this.hero.slashCooldown = 0.2;
      this.checkSwordHits();
    }

    checkSwordHits() {
      const { dx, dy } = dirVec(this.hero.facing);
      const sx = this.hero.x + dx * 15;
      const sy = this.hero.y + dy * 15;

      const col = Math.floor(sx / TILE);
      const row = Math.floor(sy / TILE);
      if (SLASHABLE.has(this.tileAt(col, row))) {
        this.grid[row][col] = 'h';
        for (let i = 0; i < 4; i += 1) {
          this.effects.push({
            type: 'leaf',
            x: col * TILE + 8,
            y: row * TILE + 8,
            vx: (i % 2 === 0 ? -1 : 1) * 20,
            vy: (i < 2 ? -1 : 1) * 14,
            life: 0.34,
            maxLife: 0.34,
          });
        }
        if (Math.random() < 0.6) this.spawnDrop(col * TILE + 8, row * TILE + 8, 'rupeeGreen');
      }

      for (let i = 0; i < this.enemies.length; i += 1) {
        const en = this.enemies[i];
        if (!en.dead && Math.hypot(en.x - sx, en.y - sy) < 20) {
          en.hp -= 1;
          if (en.hp <= 0) {
            en.dead = true;
            this.effects.push({ type: 'puff', x: en.x, y: en.y, vx: 0, vy: 0, life: 0.28, maxLife: 0.28 });
            this.spawnDrop(en.x, en.y, 'rupeeGreen');
          }
        }
      }

      if (this.boss && !this.boss.dead && this.boss.dyingTimer <= 0 && this.boss.hitCooldown <= 0) {
        let hit = Math.hypot(this.boss.x - sx, this.boss.y - sy) < 22;
        let hx = this.boss.x;
        let hy = this.boss.y;
        if (!hit && this.boss.segments.length > 0) {
          const tail = this.boss.segments[this.boss.segments.length - 1];
          if (Math.hypot(tail.x - sx, tail.y - sy) < 22) {
            hit = true;
            hx = tail.x;
            hy = tail.y;
          }
        }
        if (!hit && this.boss.split && Math.hypot(this.boss.twinX - sx, this.boss.twinY - sy) < 20) {
          hit = true;
          hx = this.boss.twinX;
          hy = this.boss.twinY;
        }
        if (hit) {
          this.boss.hp -= 1;
          this.boss.flash = 0.16;
          this.boss.hitCooldown = 0.28;
          this.boss.speed += 10;
          if (this.boss.type === 'slimeEye' && this.boss.hp <= Math.ceil(this.boss.maxHp / 2)) {
            this.boss.split = true;
          }
          this.rupees = Math.min(999, this.rupees + 5);
          this.effects.push({ type: 'sparkle', x: hx, y: hy, vx: 0, vy: -12, life: 0.24, maxLife: 0.24 });
          if (this.boss.hp <= 0) {
            this.boss.dyingTimer = 0.65;
            this.boss.puffIndex = 0;
          }
        }
      }
    }

    spawnDrop(x, y, type) {
      this.drops.push({ x, y, type, phase: Math.random() * 6, life: 8 });
    }

    update(dt, isAwake) {
      if (!isAwake) return;
      const safeDt = Math.min(Math.max(dt, 0.001), 0.06);
      this.time += safeDt;

      if (this.fadeFlash > 0) this.fadeFlash = Math.max(0, this.fadeFlash - safeDt * 2.2);

      if (this.hero.z > 0 || this.hero.vz !== 0) {
        this.hero.z += this.hero.vz * safeDt;
        this.hero.vz -= 390 * safeDt;
        if (this.hero.z <= 0) {
          this.hero.z = 0;
          this.hero.vz = 0;
        }
      }

      if (this.transition) {
        this.transition.t += safeDt / TRANSITION_SEC;
        if (this.transition.t >= 1) this.transition = null;
        return;
      }

      const step = this.currentStep();
      if (step.kind === 'ending') {
        this.endingTimer += safeDt;
        if (this.endingTimer >= 4.5) {
          this.runCount += 1;
          this.resetRun(null, null, false);
          this.fadeFlash = 1.0;
          this.renderPlayfield(this.playCtx);
        }
        return;
      }

      if (this.itemGetTimer > 0) {
        this.itemGetTimer = Math.max(0, this.itemGetTimer - safeDt);
        this.updateEffects(safeDt);
        return;
      }

      // Ballad of the Wind Fish on Mount Tamaranch (2,0)
      if (step.kind === 'ballad' && this.roomKey === '2,0' && !this.inDungeon && this.balladTimer > 0) {
        this.balladTimer += safeDt;
        this.noteTimer -= safeDt;
        if (this.noteTimer <= 0) {
          this.noteTimer = 0.2;
          this.effects.push({
            type: 'note',
            x: 108 + Math.random() * 40,
            y: 44 + Math.random() * 14,
            vx: (Math.random() - 0.5) * 14,
            vy: -24,
            life: 0.9,
            maxLife: 0.9,
            color: INSTRUMENTS[Math.floor(Math.random() * 8)].color,
          });
        }
        this.updateEffects(safeDt);
        if (this.balladTimer >= 2.1) {
          this.balladTimer = 0;
          this.stepIndex += 1;
          this.aiPath = [];
          this.aiTarget = null;
        }
        return;
      }

      this.exitCooldown = Math.max(0, this.exitCooldown - safeDt);
      this.hero.slashTimer = Math.max(0, this.hero.slashTimer - safeDt);
      this.hero.slashCooldown = Math.max(0, this.hero.slashCooldown - safeDt);

      // Pegasus Boots dash cycle
      if (this.dashTimer > 0) {
        this.dashTimer -= safeDt;
        if (this.hero.moving) {
          this.dustTimer -= safeDt;
          if (this.dustTimer <= 0) {
            this.dustTimer = 0.08;
            this.effects.push({ type: 'dust', x: this.hero.x, y: this.hero.y + 4, vx: 0, vy: -6, life: 0.22, maxLife: 0.22 });
          }
        }
      } else {
        this.dashCooldown -= safeDt;
        if (this.dashCooldown <= 0) {
          this.dashTimer = 0.95;
          this.dashCooldown = 0.95;
        }
      }

      if (this.manualTimer > 0) {
        this.manualTimer = Math.max(0, this.manualTimer - safeDt);
        this.updateManualHero(safeDt);
      } else {
        this.updateSpeedrunAi(safeDt);
      }

      this.checkObjectivesAndPortals();
      this.checkRoomTransition();
      this.updateBoss(safeDt);
      this.updateEnemies(safeDt);
      this.updateCritters(safeDt);
      this.updateDrops(safeDt);
      this.updateEffects(safeDt);
    }

    currentSpeed() {
      return this.dashTimer > 0 ? this.hero.dashSpeed : this.hero.baseSpeed;
    }

    updateManualHero(dt) {
      let dx = 0;
      let dy = 0;
      if (this.heldDirs.has('left')) dx -= 1;
      if (this.heldDirs.has('right')) dx += 1;
      if (this.heldDirs.has('up')) dy -= 1;
      if (this.heldDirs.has('down')) dy += 1;
      if (dx === 0 && dy === 0) {
        this.hero.moving = false;
        return;
      }
      this.hero.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      const len = Math.hypot(dx, dy);
      this.moveHeroBy((dx / len) * 90 * dt, (dy / len) * 90 * dt);
      this.hero.moving = true;
    }

    moveHeroBy(mx, my) {
      const nx = this.hero.x + mx;
      if (!this.isSolidWorldPos(nx, this.hero.y)) this.hero.x = Math.max(4, Math.min(PLAY_W - 4, nx));
      const ny = this.hero.y + my;
      if (!this.isSolidWorldPos(this.hero.x, ny)) this.hero.y = Math.max(4, Math.min(PLAY_H - 4, ny));
    }

    checkObjectivesAndPortals() {
      const step = this.currentStep();

      // Instrument pickup inside dungeon
      if (this.inDungeon && this.instrumentDrop) {
        if (Math.hypot(this.hero.x - this.instrumentDrop.x, this.hero.y - this.instrumentDrop.y) < 18) {
          const idx = this.instrumentDrop.index;
          this.instruments[idx] = true;
          this.instrumentDrop = null;
          this.clearedDungeons.add(this.inDungeon);
          this.itemGetType = idx;
          this.itemGetTimer = 0.42;
          this.aiPath = [];
          this.aiTarget = null;
          this.stepIndex += 1;
          return;
        }
      }

      // Overworld objectives
      if (!this.inDungeon) {
        if (step.kind === 'item' && step.item === 'sword' && this.roomKey === step.room) {
          if (Math.hypot(this.hero.x - 11.5 * TILE, this.hero.y - 3.5 * TILE) < 18) {
            this.hasSword = true;
            this.itemGetType = 'sword';
            this.itemGetTimer = 0.4;
            this.rupees = Math.min(999, this.rupees + 10);
            this.stepIndex += 1;
            this.aiPath = [];
            this.aiTarget = null;
            return;
          }
        } else if (step.kind === 'item' && step.item === 'key' && this.roomKey === step.room) {
          if (Math.hypot(this.hero.x - 14.5 * TILE, this.hero.y - 2.5 * TILE) < 24) {
            this.hasKey = true;
            this.itemGetType = 'key';
            this.itemGetTimer = 0.4;
            this.rupees = Math.min(999, this.rupees + 25);
            this.stepIndex += 1;
            this.aiPath = [];
            this.aiTarget = null;
            return;
          }
        } else if (step.kind === 'ballad' && this.roomKey === '2,0' && this.balladTimer === 0) {
          if (Math.hypot(this.hero.x - 8 * TILE, this.hero.y - 3.8 * TILE) < 22) {
            this.balladTimer = 0.01;
            this.hero.moving = false;
            this.hero.facing = 'up';
            return;
          }
        } else if (step.kind === 'dungeon' && this.roomKey === step.room) {
          const portal = OVERWORLD[this.roomKey].portal;
          if (portal && portal.dungeonId === step.id && this.exitCooldown <= 0) {
            const px = portal.col * TILE + 8;
            const py = portal.row * TILE + 8;
            if (Math.hypot(this.hero.x - px, this.hero.y - py) < 15) {
              this.enterDungeon(portal.dungeonId);
              return;
            }
          }
        }
      }
    }

    checkRoomTransition() {
      if (this.exitCooldown > 0) return;

      if (this.inDungeon) {
        if (this.boss && this.boss.dead && !this.instrumentDrop && this.hero.y >= PLAY_H - 18) {
          this.exitDungeon();
        }
        return;
      }

      const h = this.hero;
      const { x, y } = parseRoomCoord(this.roomKey);
      let exitDir = null;
      let nextKey = null;

      if (h.x >= PLAY_W - 8 && OVERWORLD[roomKey(x + 1, y)]) {
        exitDir = 'E';
        nextKey = roomKey(x + 1, y);
      } else if (h.x <= 8 && OVERWORLD[roomKey(x - 1, y)]) {
        exitDir = 'W';
        nextKey = roomKey(x - 1, y);
      } else if (h.y >= PLAY_H - 8 && OVERWORLD[roomKey(x, y + 1)]) {
        exitDir = 'S';
        nextKey = roomKey(x, y + 1);
      } else if (h.y <= 8 && OVERWORLD[roomKey(x, y - 1)]) {
        exitDir = 'N';
        nextKey = roomKey(x, y - 1);
      }

      if (exitDir && nextKey) {
        this.renderPlayfield(this.prevCtx);
        this.loadOverworld(nextKey, exitDir);
        this.renderPlayfield(this.playCtx);
        this.transition = { dir: exitDir, t: 0 };
      }
    }

    findTilePath(sc, sr, gc, gr) {
      if (sc === gc && sr === gr) return [];
      const visited = new Set([`${sc},${sr}`]);
      const queue = [{ c: sc, r: sr, path: [] }];
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      while (queue.length > 0) {
        const cur = queue.shift();
        for (let i = 0; i < dirs.length; i += 1) {
          const nc = cur.c + dirs[i][0];
          const nr = cur.r + dirs[i][1];
          const id = `${nc},${nr}`;
          if (visited.has(id) || nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
          const t = this.tileAt(nc, nr);
          const isGoal = nc === gc && nr === gr;
          const pass = this.isWalkableTile(nc, nr) || SLASHABLE.has(t) || (isGoal && (t === 'X' || t === 'E'));
          if (!pass) continue;
          const next = cur.path.concat([{ c: nc, r: nr }]);
          if (isGoal) return next;
          visited.add(id);
          queue.push({ c: nc, r: nr, path: next });
        }
      }
      return [];
    }

    chooseTarget() {
      const step = this.currentStep();

      if (this.inDungeon) {
        if (this.instrumentDrop) {
          return { c: Math.floor(this.instrumentDrop.x / TILE), r: Math.floor(this.instrumentDrop.y / TILE), kind: 'goal' };
        }
        if (this.boss && !this.boss.dead && this.boss.dyingTimer <= 0) {
          let tx = this.boss.x;
          let ty = this.boss.y;
          if (this.boss.segments.length > 0) {
            const tail = this.boss.segments[this.boss.segments.length - 1];
            tx = tail.x;
            ty = tail.y;
          } else if (this.boss.split) {
            tx = this.boss.twinX;
            ty = this.boss.twinY;
          }
          return { c: Math.max(1, Math.min(COLS - 2, Math.floor(tx / TILE))), r: Math.max(1, Math.min(ROWS - 2, Math.floor(ty / TILE))), kind: 'boss' };
        }
        return { c: 7, r: 7, kind: 'exit', exitDir: 'S' };
      }

      const targetRoom = step.room || '1,1';
      if (this.roomKey !== targetRoom) {
        const dir = findOverworldNextDir(this.roomKey, targetRoom);
        if (dir === 'E') return { c: COLS - 1, r: 3, kind: 'exit', exitDir: 'E' };
        if (dir === 'W') return { c: 0, r: 3, kind: 'exit', exitDir: 'W' };
        if (dir === 'S') return { c: 7, r: ROWS - 1, kind: 'exit', exitDir: 'S' };
        if (dir === 'N') return { c: 7, r: 0, kind: 'exit', exitDir: 'N' };
      }

      if (step.kind === 'item') return { c: step.col, r: step.row, kind: 'goal' };
      if (step.kind === 'ballad') return { c: 7, r: 3, kind: 'goal' };
      if (step.kind === 'dungeon') {
        const portal = OVERWORLD[this.roomKey].portal;
        if (portal) return { c: portal.col, r: portal.row, kind: 'goal' };
      }
      return { c: 7, r: 3, kind: 'goal' };
    }

    updateSpeedrunAi(dt) {
      this.aiRetargetTimer -= dt;

      if (this.hero.moving && !this.inDungeon) {
        this.hopTimer -= dt;
        if (this.hopTimer <= 0) {
          this.hopTimer = 1.6 + Math.random() * 1.4;
          this.triggerHop();
        }
      }

      // Reactive mid-stride slashes
      for (let i = 0; i < this.enemies.length; i += 1) {
        const en = this.enemies[i];
        if (!en.dead && Math.hypot(en.x - this.hero.x, en.y - this.hero.y) < 24) {
          this.hero.facing = Math.abs(en.x - this.hero.x) >= Math.abs(en.y - this.hero.y) ? (en.x >= this.hero.x ? 'right' : 'left') : en.y >= this.hero.y ? 'down' : 'up';
          this.triggerSlash();
        }
      }

      if (this.boss && !this.boss.dead && this.boss.dyingTimer <= 0) {
        let tx = this.boss.x;
        let ty = this.boss.y;
        let dist = Math.hypot(tx - this.hero.x, ty - this.hero.y);
        if (this.boss.segments.length > 0) {
          const tail = this.boss.segments[this.boss.segments.length - 1];
          const dt2 = Math.hypot(tail.x - this.hero.x, tail.y - this.hero.y);
          if (dt2 < dist) {
            tx = tail.x;
            ty = tail.y;
            dist = dt2;
          }
        }
        if (this.boss.split) {
          const dt3 = Math.hypot(this.boss.twinX - this.hero.x, this.boss.twinY - this.hero.y);
          if (dt3 < dist) {
            tx = this.boss.twinX;
            ty = this.boss.twinY;
            dist = dt3;
          }
        }
        if (dist < 28) {
          this.hero.facing = Math.abs(tx - this.hero.x) >= Math.abs(ty - this.hero.y) ? (tx >= this.hero.x ? 'right' : 'left') : ty >= this.hero.y ? 'down' : 'up';
          this.triggerSlash();
        }
      }

      // Anti-stuck recovery
      if (Math.hypot(this.hero.x - this.aiLastX, this.hero.y - this.aiLastY) < 0.15) {
        this.aiStuckTimer += dt;
        if (this.aiStuckTimer > 0.8) {
          this.aiPath = [];
          this.aiTarget = null;
          this.aiRetargetTimer = 0;
          this.aiStuckTimer = 0;
        }
      } else {
        this.aiStuckTimer = 0;
      }
      this.aiLastX = this.hero.x;
      this.aiLastY = this.hero.y;

      const repath = !this.aiTarget || this.aiRetargetTimer <= 0 || (this.aiPath.length === 0 && this.aiTarget.kind !== 'exit');
      if (repath) {
        this.aiTarget = this.chooseTarget();
        this.aiPath = this.findTilePath(
          Math.floor(this.hero.x / TILE),
          Math.floor(this.hero.y / TILE),
          this.aiTarget.c,
          this.aiTarget.r
        );
        this.aiRetargetTimer = this.aiTarget.kind === 'boss' ? 0.22 : this.aiTarget.kind === 'exit' ? 8.0 : 1.6;
      }

      if (this.aiTarget && this.aiTarget.kind === 'exit' && this.aiPath.length === 0) {
        const dirName = this.aiTarget.exitDir === 'E' ? 'right' : this.aiTarget.exitDir === 'W' ? 'left' : this.aiTarget.exitDir === 'S' ? 'down' : 'up';
        const { dx, dy } = dirVec(dirName);
        this.hero.facing = dirName;
        this.moveHeroBy(dx * this.currentSpeed() * dt, dy * this.currentSpeed() * dt);
        this.hero.moving = true;
        return;
      }

      const next = this.aiPath[0];
      if (!next) {
        this.hero.moving = false;
        return;
      }

      const tx = next.c * TILE + 8;
      const ty = next.r * TILE + 8;
      const dx = tx - this.hero.x;
      const dy = ty - this.hero.y;
      const dist = Math.hypot(dx, dy);

      if (SLASHABLE.has(this.tileAt(next.c, next.r)) && dist < 20) {
        this.hero.facing = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'down' : 'up';
        this.triggerSlash();
      }
      if (dist < 3.5) {
        this.aiPath.shift();
        return;
      }
      this.hero.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      const stepDist = Math.min(dist, this.currentSpeed() * dt);
      this.moveHeroBy((dx / dist) * stepDist, (dy / dist) * stepDist);
      this.hero.moving = true;
    }

    updateBoss(dt) {
      const b = this.boss;
      if (!b || b.dead) return;
      b.flash = Math.max(0, b.flash - dt);
      b.hitCooldown = Math.max(0, b.hitCooldown - dt);

      if (b.dyingTimer > 0) {
        b.dyingTimer -= dt;
        const pIdx = Math.floor((0.65 - b.dyingTimer) / 0.14);
        if (pIdx > b.puffIndex) {
          b.puffIndex = pIdx;
          this.effects.push({ type: 'puff', x: b.x + (Math.random() - 0.5) * 20, y: b.y + (Math.random() - 0.5) * 16, vx: 0, vy: 0, life: 0.34, maxLife: 0.34 });
        }
        if (b.dyingTimer <= 0) {
          b.dead = true;
          const d = DUNGEONS[this.inDungeon];
          if (d && d.id === 'D9') {
            this.clearedDungeons.add('D9');
            this.stepIndex += 1; // straight to Wind Fish Ending!
            this.endingTimer = 0;
            this.fadeFlash = 1.0;
          } else if (d && d.instrumentIndex !== null) {
            this.instrumentDrop = { x: 7.5 * TILE, y: 4.0 * TILE, index: d.instrumentIndex };
            this.rupees = Math.min(999, this.rupees + 40);
          }
          this.aiPath = [];
          this.aiTarget = null;
        }
        return;
      }

      if (b.type === 'facade') {
        b.shootTimer -= dt;
        if (b.shootTimer <= 0) {
          b.shootTimer = 1.4;
          const a = Math.atan2(this.hero.y - b.y, this.hero.x - b.x);
          b.projectiles.push({ x: b.x, y: b.y, vx: Math.cos(a) * 58, vy: Math.sin(a) * 58, life: 2.0 });
        }
      } else {
        b.turnTimer -= dt;
        if (b.turnTimer <= 0) {
          b.turnTimer = 0.4 + Math.random() * 0.5;
          b.angle += (Math.random() - 0.5) * 2.0;
        }
        const nx = b.x + Math.cos(b.angle) * b.speed * dt;
        const ny = b.y + Math.sin(b.angle) * b.speed * dt;
        if (nx < 34 || nx > PLAY_W - 34) b.angle = Math.PI - b.angle;
        else b.x = nx;
        if (ny < 30 || ny > PLAY_H - 30) b.angle = -b.angle;
        else b.y = ny;

        if (b.split) {
          b.twinX = PLAY_W - b.x;
          b.twinY = PLAY_H - b.y;
        }
        if (b.segments.length > 0) {
          b.history.unshift({ x: b.x, y: b.y });
          if (b.history.length > 56) b.history.pop();
          for (let i = 0; i < b.segments.length; i += 1) {
            const idx = Math.min(b.history.length - 1, (i + 1) * 7);
            b.segments[i].x = b.history[idx].x;
            b.segments[i].y = b.history[idx].y;
          }
        }
      }

      for (let i = b.projectiles.length - 1; i >= 0; i -= 1) {
        const p = b.projectiles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0 || p.x < 0 || p.x > PLAY_W || p.y < 0 || p.y > PLAY_H) b.projectiles.splice(i, 1);
      }
    }

    updateEnemies(dt) {
      for (let i = 0; i < this.enemies.length; i += 1) {
        const en = this.enemies[i];
        if (en.dead) continue;
        en.timer -= dt;
        if (en.timer <= 0) {
          en.timer = 0.8 + Math.random();
          const a = Math.random() * Math.PI * 2;
          en.vx = Math.cos(a) * 16;
          en.vy = Math.sin(a) * 16;
        }
        const nx = en.x + en.vx * dt;
        const ny = en.y + en.vy * dt;
        if (nx > 12 && nx < PLAY_W - 12 && ny > 12 && ny < PLAY_H - 12 && !this.isSolidWorldPos(nx, ny)) {
          en.x = nx;
          en.y = ny;
        } else {
          en.vx *= -1;
          en.vy *= -1;
        }
      }
    }

    updateCritters(dt) {
      for (let i = 0; i < this.critters.length; i += 1) {
        const cr = this.critters[i];
        if (cr.type === 'cucco') {
          cr.timer -= dt;
          if (cr.timer <= 0) {
            cr.timer = 1.0 + Math.random();
            cr.vx = (Math.random() - 0.5) * 18;
            cr.vy = (Math.random() - 0.5) * 12;
          }
          cr.hop = Math.abs(Math.sin(this.time * 7)) * 2;
          const nx = cr.x + cr.vx * dt;
          const ny = cr.y + cr.vy * dt;
          if (!this.isSolidWorldPos(nx, ny)) {
            cr.x = nx;
            cr.y = ny;
          }
        } else if (cr.type === 'butterfly') {
          cr.x = cr.baseX + Math.sin(this.time * 1.7 + cr.phase) * 12;
          cr.y = cr.baseY + Math.cos(this.time * 2.3 + cr.phase) * 8;
        } else if (cr.type === 'seagull') {
          cr.x += cr.speed * dt;
          if (cr.x > PLAY_W + 12) cr.x = -12;
        }
      }
    }

    updateDrops(dt) {
      for (let i = this.drops.length - 1; i >= 0; i -= 1) {
        const d = this.drops[i];
        d.life -= dt;
        if (d.life <= 0) {
          this.drops.splice(i, 1);
          continue;
        }
        if (Math.hypot(d.x - this.hero.x, d.y - this.hero.y) < 16) {
          this.rupees = Math.min(999, this.rupees + 1);
          this.drops.splice(i, 1);
        }
      }
    }

    updateEffects(dt) {
      for (let i = this.effects.length - 1; i >= 0; i -= 1) {
        const fx = this.effects[i];
        fx.life -= dt;
        fx.x += fx.vx * dt;
        fx.y += fx.vy * dt;
        if (fx.life <= 0) this.effects.splice(i, 1);
      }
    }

    renderPlayfield(ctx) {
      ctx.imageSmoothingEnabled = false;
      if (this.currentStep().kind === 'ending') {
        renderEndingScene(ctx, this.time, this.endingTimer);
        return;
      }

      for (let r = 0; r < ROWS; r += 1) {
        for (let c = 0; c < COLS; c += 1) {
          drawTile(ctx, this.grid[r][c], c, r, this.time, this);
        }
      }

      if (!this.inDungeon) {
        if (this.roomKey === '2,0') {
          const step = this.currentStep();
          const showBallad = this.balladTimer > 0 || step.kind === 'ballad';
          const crack = this.balladTimer > 0 ? Math.min(1, this.balladTimer / 1.9) : this.instrumentsCount() >= 8 ? 0.25 : 0;
          drawWindFishEgg(ctx, this.time, crack, showBallad && this.balladTimer > 0, this);
        }
        if (this.roomKey === '0,2' && !this.hasSword) {
          drawBeachSword(ctx, 11.5 * TILE, 3.5 * TILE, this.time);
        }
      }

      if (this.inDungeon && this.instrumentDrop) drawInstrumentDrop(ctx, this.instrumentDrop, this.time);
      for (let i = 0; i < this.drops.length; i += 1) drawDrop(ctx, this.drops[i], this.time);

      const drawables = [];
      for (let i = 0; i < this.critters.length; i += 1) {
        if (this.critters[i].type !== 'seagull' && this.critters[i].type !== 'butterfly') {
          const cr = this.critters[i];
          drawables.push({ y: cr.y, fn: () => drawCritter(ctx, cr, this.time) });
        }
      }
      for (let i = 0; i < this.enemies.length; i += 1) {
        const en = this.enemies[i];
        if (!en.dead) drawables.push({ y: en.y, fn: () => drawEnemy(ctx, en, this.time) });
      }
      if (this.boss && !this.boss.dead) {
        drawables.push({ y: this.boss.y, fn: () => drawBoss(ctx, this.boss, this.time) });
      }
      drawables.push({ y: this.hero.y, fn: () => drawHero(ctx, this.hero, this, this.time) });
      drawables.sort((a, b) => a.y - b.y);
      for (let i = 0; i < drawables.length; i += 1) drawables[i].fn();

      for (let i = 0; i < this.effects.length; i += 1) drawEffect(ctx, this.effects[i]);
      for (let i = 0; i < this.critters.length; i += 1) {
        const cr = this.critters[i];
        if (cr.type === 'seagull' || cr.type === 'butterfly') drawCritter(ctx, cr, this.time);
      }
    }

    render(ctx, width, height, isAwake) {
      this.renderPlayfield(this.playCtx);
      const bCtx = this.bufferCtx;
      bCtx.imageSmoothingEnabled = false;

      if (this.transition) {
        const rawT = Math.min(1, this.transition.t);
        const e = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
        const dir = this.transition.dir;
        if (dir === 'E') {
          const s = Math.round(e * PLAY_W);
          bCtx.drawImage(this.prevCanvas, -s, 0);
          bCtx.drawImage(this.playCanvas, PLAY_W - s, 0);
        } else if (dir === 'W') {
          const s = Math.round(e * PLAY_W);
          bCtx.drawImage(this.prevCanvas, s, 0);
          bCtx.drawImage(this.playCanvas, -PLAY_W + s, 0);
        } else if (dir === 'S') {
          const s = Math.round(e * PLAY_H);
          bCtx.drawImage(this.prevCanvas, 0, -s);
          bCtx.drawImage(this.playCanvas, 0, PLAY_H - s);
        } else {
          const s = Math.round(e * PLAY_H);
          bCtx.drawImage(this.prevCanvas, 0, s);
          bCtx.drawImage(this.playCanvas, 0, -PLAY_H + s);
        }
      } else {
        bCtx.drawImage(this.playCanvas, 0, 0);
      }

      if (this.fadeFlash > 0) {
        bCtx.fillStyle = `rgba(255, 250, 220, ${(this.fadeFlash * 0.85).toFixed(3)})`;
        bCtx.fillRect(0, 0, PLAY_W, PLAY_H);
      }

      drawStatusBar(bCtx, this);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#04060d';
      ctx.fillRect(0, 0, width, height);

      const targetAspect = BUF_W / BUF_H;
      const viewAspect = width / height;
      let drawW = width;
      let drawH = height;
      let drawX = 0;
      let drawY = 0;
      if (viewAspect >= targetAspect) {
        drawW = width;
        drawH = width / targetAspect;
        drawY = (height - drawH) * 0.5;
      } else {
        drawH = height;
        drawW = height * targetAspect;
        drawX = Math.max(width - drawW, Math.min(0, width * 0.5 - (this.hero.x / PLAY_W) * drawW));
      }
      ctx.drawImage(this.bufferCanvas, 0, 0, BUF_W, BUF_H, Math.round(drawX), Math.round(drawY), Math.round(drawW), Math.round(drawH));
      if (!isAwake) {
        ctx.fillStyle = 'rgba(4, 6, 13, 0.52)';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    }
  }

  window.AlwaysOnIsland = { IslandWorld };
})();
