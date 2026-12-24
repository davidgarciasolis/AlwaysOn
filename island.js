(function () {
  'use strict';

  const TILE = 16;
  const COLS = 16;
  const ROWS = 8;
  const PLAY_W = COLS * TILE; // 256
  const PLAY_H = ROWS * TILE; // 128
  const HUD_H = 16;
  const BUF_W = PLAY_W; // 256
  const BUF_H = PLAY_H + HUD_H; // 144 (exact 16:9)
  const TRANSITION_SEC = 0.28;
  const MANUAL_TIMEOUT_SEC = 6.0;

  // Walkable / slashable base sets (Z and s handled dynamically by progression)
  const WALKABLE = new Set(['G', 'F', 'P', 'S', 'B', 'D', 'h', 'f']);
  const SLASHABLE = new Set(['H']);

  // Crisp 3x5 bitmap font for the GBC bottom status bar
  const FONT_3X5 = {
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '111', '001', '111'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'],
    '7': ['111', '001', '010', '010', '010'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111'],
    A: ['010', '101', '111', '101', '101'],
    B: ['110', '101', '110', '101', '110'],
  };

  // GBC Link's Awakening DX warm sunlit + dungeon palette
  const PAL = {
    ink: '#1d2229',
    grass1: '#6cc83f',
    grass2: '#5ab432',
    grassHi: '#8ee05c',
    grassDark: '#3f8a24',
    path1: '#e6c57a',
    path2: '#cfa95e',
    sand1: '#f4dc91',
    sand2: '#e1c271',
    sandDark: '#c7a252',
    water1: '#2886df',
    water2: '#3aa0f2',
    waterDeep: '#1d66bc',
    foam: '#e9fbff',
    treeDark: '#1c5a27',
    treeMid: '#2d8232',
    treeHi: '#56b541',
    trunk: '#7a4d2c',
    trunkDark: '#52311b',
    roof1: '#d9483b',
    roof2: '#b3342c',
    roofHi: '#f06d58',
    wall1: '#f0e2c3',
    wall2: '#cfc09e',
    door: '#422618',
    stone1: '#9aa4ad',
    stone2: '#6d7882',
    stoneHi: '#c8d1d8',
    dunFloor1: '#243a61',
    dunFloor2: '#1b2c4c',
    dunFloorHi: '#34507e',
    dunWall1: '#3d5885',
    dunWall2: '#25385a',
    dunWallHi: '#6283b8',
    wood1: '#b97b42',
    wood2: '#8c5527',
    woodHi: '#d99e63',
    heroGreen: '#2ec24d',
    heroDark: '#1b8534',
    heroHi: '#62e873',
    skin: '#f6c89e',
    hair: '#e0a92d',
    boot: '#693c1e',
    steel: '#d8e4ef',
    steelEdge: '#7d92a6',
    gold: '#f5c23b',
    goldHi: '#fff08a',
    cream: '#f4ead2',
    heart: '#e63946',
    heartHi: '#ff8a95',
    rupeeGreen: '#31d66e',
    rupeeBlue: '#3b9eff',
  };

  // Interconnected 3x2 Koholint-inspired Any% speedrun map (all seams verified)
  const ROOMS = {
    '0,0': {
      name: 'ALDEA',
      map: [
        'TTRRRGGFFGGRRRTT',
        'TTCOCGGHGGGCOCFT',
        'TGGPGFFGFFGGPGFT',
        'GGPPPPPPPPPPPPPP',
        'FGPPPVPPPPPPPPPP',
        'GFGHGGPPPGGHFHGT',
        'TTHGFGPPPGGFGHTT',
        'TTTTGGPPPGGGTTTT',
      ],
      exits: {
        E: { target: '1,0', rows: [3, 4] },
        S: { target: '0,1', cols: [6, 7, 8] },
      },
      spawnEnemies() {
        return [];
      },
      spawnCritters() {
        return [
          { type: 'cucco', x: 132, y: 74, timer: 0.7, vx: 0, vy: 0, hop: 0, facing: -1 },
          { type: 'npc', x: 48, y: 76, facing: 1 },
          { type: 'butterfly', x: 108, y: 36, baseX: 108, baseY: 36, phase: 0.4, color: '#fff3a1' },
        ];
      },
    },
    '1,0': {
      name: 'BOSQUE',
      map: [
        'TTTKKKKGTTTLLKTT',
        'TTGGQGGHGGGWWTFT',
        'TGGHGGFGGGGWWGXT',
        'PPPPPPPPPPPBBGGT',
        'PPGGHHHPPPPBBGGT',
        'TGGFGGPPPGGWWGHT',
        'TTHGGGPPPGGWWTFT',
        'TTTTGGGPPGGWWTTT',
      ],
      exits: {
        W: { target: '0,0', rows: [3, 4] },
        S: { target: '1,1', cols: [7, 8] },
      },
      spawnEnemies() {
        return [createEnemy('slime', 92, 58), createEnemy('beetle', 142, 46)];
      },
      spawnCritters() {
        return [
          { type: 'butterfly', x: 74, y: 40, baseX: 74, baseY: 40, phase: 1.2, color: '#ffa8d8' },
          { type: 'butterfly', x: 222, y: 66, baseX: 222, baseY: 66, phase: 3.5, color: '#fff3a1' },
        ];
      },
    },
    '2,0': {
      name: 'CIMA',
      map: [
        'KKKKKKKKKKKKKKKK',
        'KKKKKGGGGGGKKKKK',
        'KKKGGGGGGGGGGKKK',
        'KKGGFGGPPGGFGGKK',
        'KKGFFGPPPPGGFGKK',
        'KKKGGGPPPPGGGKKK',
        'KKKKGGPPPPGGKKKK',
        'KKKKKKGPPGGKKKKK',
      ],
      exits: {
        S: { target: '2,1', cols: [7, 8] },
      },
      spawnEnemies() {
        return [];
      },
      spawnCritters() {
        return [
          { type: 'seagull', x: 52, y: 22, speed: 16, phase: 0.2 },
          { type: 'seagull', x: 190, y: 36, speed: 12, phase: 2.1 },
        ];
      },
    },
    '0,1': {
      name: 'PLAYA',
      map: [
        'TTTTGGPPPGGGGGFF',
        'TGGMSSSSSSSMSSSS',
        'GMSSSSSSSSSSSSSS',
        'SSSSSSSSSMSSSSSS',
        'SSSSSDDSSSSSMSSS',
        'UUUUUDDUUUUUUUUU',
        'WWWWWDDWWWWWWWWW',
        'WWWWWWWWWWWWWWWW',
      ],
      exits: {
        N: { target: '0,0', cols: [6, 7, 8] },
        E: { target: '1,1', rows: [2, 3] },
      },
      spawnEnemies() {
        return [createEnemy('crab', 166, 48), createEnemy('crab', 112, 62)];
      },
      spawnCritters() {
        return [
          { type: 'seagull', x: 40, y: 26, speed: 18, phase: 0.2 },
          { type: 'seagull', x: 184, y: 54, speed: 14, phase: 2.7 },
        ];
      },
    },
    '1,1': {
      name: 'PRADERA',
      map: [
        'TTKKKKGPPGGKKKKT',
        'TFGFFGGPPGGGIIKT',
        'PPPPPPPPPPPPPPZP',
        'PPPPPPPPPPPPPPZP',
        'TFGHHGGGGFGGIIKT',
        'TGGGNNGFFIGGGGGT',
        'TFFGNNGGGFHGFFHT',
        'TTTTTTTTTTTTTTTT',
      ],
      exits: {
        N: { target: '1,0', cols: [7, 8] },
        W: { target: '0,1', rows: [2, 3] },
        E: { target: '2,1', rows: [2, 3] },
      },
      spawnEnemies() {
        return [createEnemy('slime', 102, 54), createEnemy('guard', 180, 48)];
      },
      spawnCritters() {
        return [
          { type: 'butterfly', x: 146, y: 92, baseX: 146, baseY: 92, phase: 0.9, color: '#9bf6ff' },
          { type: 'butterfly', x: 88, y: 80, baseX: 88, baseY: 80, phase: 4.1, color: '#ffe599' },
        ];
      },
    },
    '2,1': {
      name: 'MAZMORRA',
      map: [
        'dddddddssddddddd',
        'ddiffffffffffidd',
        'fffffffffffffffd',
        'fffffffffffffffd',
        'dffffffffffffffd',
        'dffffffffffffffd',
        'ddiffffffffffidd',
        'dddddddddddddddd',
      ],
      exits: {
        W: { target: '1,1', rows: [2, 3] },
        N: { target: '2,0', cols: [7, 8] },
      },
      spawnEnemies() {
        return [];
      },
      spawnCritters() {
        return [];
      },
    },
  };

  function createEnemy(type, x, y) {
    return {
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: type === 'guard' ? 2 : type === 'crab' || type === 'beetle' ? 2 : 1,
      flash: 0,
      kbX: 0,
      kbY: 0,
      kbTimer: 0,
      timer: 0.6 + Math.random() * 1.0,
      phase: Math.random() * Math.PI * 2,
      dead: false,
      shootTimer: 2.0 + Math.random() * 1.6,
    };
  }

  function createBoss() {
    const segs = [];
    for (let i = 0; i < 5; i += 1) {
      segs.push({ x: 162 + i * 8, y: 64 });
    }
    return {
      x: 162,
      y: 64,
      angle: 2.4,
      turnTimer: 0.8,
      speed: 38,
      hp: 4,
      maxHp: 4,
      flash: 0,
      hitCooldown: 0,
      dead: false,
      dyingTimer: 0,
      puffIndex: 0,
      segments: segs,
      history: Array.from({ length: 40 }, (_, idx) => ({ x: 162 + idx, y: 64 })),
    };
  }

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
            if (glyph[r][c] === '1') {
              ctx.fillRect(cursor + c, baseY + r, 1, 1);
            }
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

  // Deterministic room-to-room routing table for the Any% speedrun
  function nextExitBetween(fromKey, toKey) {
    if (fromKey === '0,0' && toKey === '0,1') return 'S';
    if (fromKey === '0,1' && toKey === '1,0') return 'E';
    if (fromKey === '1,1' && toKey === '1,0') return 'N';
    if (fromKey === '1,0' && toKey === '2,1') return 'S';
    if (fromKey === '1,1' && toKey === '2,1') return 'E';
    if (fromKey === '2,1' && toKey === '2,0') return 'N';
    // Fallback if manual control moved elsewhere
    if (fromKey === '0,0') return toKey === '1,0' ? 'E' : 'S';
    if (fromKey === '0,1') return toKey === '0,0' ? 'N' : 'E';
    if (fromKey === '1,0') return 'S';
    if (fromKey === '1,1') return toKey === '0,1' ? 'W' : toKey === '1,0' ? 'N' : 'E';
    if (fromKey === '2,1') return toKey === '2,0' ? 'N' : 'W';
    if (fromKey === '2,0') return 'S';
    return null;
  }

  // ---------------------------------------------------------------------------
  // Tile renderers (16x16 logical pixel tiles)
  // ---------------------------------------------------------------------------
  function drawTile(ctx, code, col, row, time, world) {
    const x = col * TILE;
    const y = row * TILE;
    const hash = (col * 37 + row * 17) & 7;

    if (code === 'S' || code === 'M') {
      drawSandTile(ctx, x, y, hash);
    } else if (code === 'P' || code === 'V') {
      drawPathTile(ctx, x, y, hash);
    } else if (code === 'f' || code === 'i' || code === 's' || code === 'd') {
      drawDungeonFloorTile(ctx, x, y, (col + row) % 2 === 0);
    } else if (code === 'W' || code === 'L' || code === 'N' || code === 'U' || code === 'B' || code === 'D') {
      drawWaterTile(ctx, x, y, time, code === 'L' || code === 'N');
    } else {
      drawGrassTile(ctx, x, y, hash);
    }

    switch (code) {
      case 'F':
        drawFlowers(ctx, x, y, hash, time);
        break;
      case 'U':
        drawSurfEdge(ctx, x, y, time);
        break;
      case 'L':
        drawWaterfall(ctx, x, y, time);
        break;
      case 'B':
        drawBridge(ctx, x, y);
        break;
      case 'D':
        drawPier(ctx, x, y, row);
        break;
      case 'T':
        drawTree(ctx, x, y);
        break;
      case 'M':
        drawPalm(ctx, x, y, time);
        break;
      case 'H':
        drawBush(ctx, x, y);
        break;
      case 'h':
        drawCutStump(ctx, x, y);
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
        drawCliffRock(ctx, x, y);
        break;
      case 'I':
        drawPillar(ctx, x, y, row === 1 || row === 4, time);
        break;
      case 'Z':
        drawDungeonGate(ctx, x, y, world.hasKey, time);
        break;
      case 'd':
        drawDungeonWall(ctx, x, y);
        break;
      case 'i':
        drawDungeonTorchPillar(ctx, x, y, time);
        break;
      case 's':
        drawDungeonStairs(ctx, x, y, world.hasInstrument, time);
        break;
      case 'V':
        drawWeathervane(ctx, x, y, time);
        break;
      case 'Q':
        drawOwlStatue(ctx, x, y);
        break;
      case 'X':
        drawChest(ctx, x, y, world.hasKey);
        break;
      case 'N':
        drawPondRim(ctx, x, y, time);
        break;
      default:
        break;
    }
  }

  function drawGrassTile(ctx, x, y, hash) {
    pxRect(ctx, x, y, 16, 16, PAL.grass1);
    pxRect(ctx, x + ((hash * 3) % 12), y + ((hash * 5) % 12), 2, 2, PAL.grass2);
    pxRect(ctx, x + ((hash * 7 + 2) % 13), y + ((hash * 2 + 4) % 12), 2, 1, PAL.grassHi);
    pxRect(ctx, x + ((hash * 4 + 9) % 14), y + ((hash * 3 + 9) % 13), 1, 2, PAL.grass2);
  }

  function drawFlowers(ctx, x, y, hash, time) {
    const sway = Math.sin(time * 2.4 + hash) > 0.35 ? 1 : 0;
    const spots = [
      [3, 4, '#fff6a6'],
      [11, 6, '#ffffff'],
      [6, 12, '#ff8cb8'],
    ];
    for (let i = 0; i < spots.length; i += 1) {
      const [ox, oy, c] = spots[i];
      pxRect(ctx, x + ox + sway, y + oy, 2, 2, c);
      pxRect(ctx, x + ox + sway, y + oy + 2, 1, 1, PAL.grassDark);
    }
  }

  function drawPathTile(ctx, x, y, hash) {
    pxRect(ctx, x, y, 16, 16, PAL.path1);
    pxRect(ctx, x + ((hash * 5) % 12), y + 2, 3, 2, PAL.path2);
    pxRect(ctx, x + ((hash * 3 + 7) % 12), y + 10, 2, 2, PAL.path2);
    pxRect(ctx, x + 2, y + ((hash * 2 + 5) % 12), 1, 1, '#f4dfb0');
  }

  function drawSandTile(ctx, x, y, hash) {
    pxRect(ctx, x, y, 16, 16, PAL.sand1);
    pxRect(ctx, x + ((hash * 4) % 12), y + 4, 3, 1, PAL.sand2);
    pxRect(ctx, x + ((hash * 7 + 1) % 11), y + 11, 2, 1, PAL.sandDark);
    pxRect(ctx, x + ((hash * 3 + 5) % 13), y + 7, 1, 1, '#fff3c4');
  }

  function drawDungeonFloorTile(ctx, x, y, alt) {
    pxRect(ctx, x, y, 16, 16, alt ? PAL.dunFloor1 : PAL.dunFloor2);
    pxRect(ctx, x, y, 15, 1, PAL.dunFloorHi);
    pxRect(ctx, x, y, 1, 15, PAL.dunFloorHi);
    pxRect(ctx, x + 15, y, 1, 16, PAL.ink);
    pxRect(ctx, x, y + 15, 16, 1, PAL.ink);
  }

  function drawDungeonWall(ctx, x, y) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y + 1, 14, 14, PAL.dunWall2);
    pxRect(ctx, x + 1, y + 1, 14, 6, PAL.dunWall1);
    pxRect(ctx, x + 2, y + 2, 12, 2, PAL.dunWallHi);
    pxRect(ctx, x + 7, y + 7, 2, 8, PAL.ink);
    pxRect(ctx, x + 2, y + 9, 4, 4, PAL.dunWall1);
    pxRect(ctx, x + 10, y + 9, 4, 4, PAL.dunWall1);
  }

  function drawDungeonTorchPillar(ctx, x, y, time) {
    pxRect(ctx, x + 2, y + 12, 12, 4, PAL.ink);
    pxRect(ctx, x + 3, y + 4, 10, 10, PAL.dunWall1);
    pxRect(ctx, x + 4, y + 5, 8, 8, PAL.dunWall2);
    pxRect(ctx, x + 3, y + 3, 10, 2, PAL.dunWallHi);
    // Flickering pixel flame
    const fl = Math.sin(time * 16 + x) > 0 ? 1 : 0;
    pxRect(ctx, x + 5, y + 0, 6, 4, '#ff6d1f');
    pxRect(ctx, x + 6, y - 1 + fl, 4, 4, '#ffbc38');
    pxRect(ctx, x + 7, y + 0 + fl, 2, 2, '#fff8a6');
  }

  function drawDungeonGate(ctx, x, y, unlocked, time) {
    if (unlocked) {
      pxRect(ctx, x, y, 16, 16, PAL.path1);
      const glow = Math.sin(time * 6) > 0 ? '#00f0ff' : '#39ffb6';
      pxRect(ctx, x + 5, y + 1, 6, 14, '#131d33');
      pxRect(ctx, x + 6, y + 2, 4, 12, glow);
      return;
    }
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y + 1, 14, 14, PAL.stone2);
    // Locked iron bars + gold keyhole
    for (let i = 0; i < 3; i += 1) {
      pxRect(ctx, x + 3 + i * 4, y + 2, 2, 12, PAL.stoneHi);
    }
    pxRect(ctx, x + 5, y + 5, 6, 6, PAL.gold);
    pxRect(ctx, x + 7, y + 7, 2, 3, PAL.ink);
  }

  function drawDungeonStairs(ctx, x, y, unlocked, time) {
    if (!unlocked) {
      drawDungeonWall(ctx, x, y);
      pxRect(ctx, x + 5, y + 5, 6, 6, '#39ffb6');
      pxRect(ctx, x + 6, y + 6, 4, 4, PAL.ink);
      return;
    }
    // Glowing golden-cyan stairs ascending to Mount Tamaranch
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    const pulse = Math.sin(time * 6) > 0 ? PAL.goldHi : '#8ef7ff';
    for (let i = 0; i < 4; i += 1) {
      pxRect(ctx, x + 1, y + 1 + i * 3.5, 14, 2.5, i === 0 ? pulse : PAL.stoneHi);
    }
  }

  function drawWaterTile(ctx, x, y, time, isRiver) {
    const wave = Math.floor(time * 2.5) % 2;
    pxRect(ctx, x, y, 16, 16, PAL.water1);
    const shift = isRiver ? Math.floor(time * 12) % 8 : wave * 2;
    if (isRiver) {
      pxRect(ctx, x + 3, y + shift, 2, 4, PAL.water2);
      pxRect(ctx, x + 10, y + ((shift + 5) % 12), 2, 3, PAL.foam);
    } else {
      pxRect(ctx, x + 2 + shift, y + 4, 4, 1, PAL.water2);
      pxRect(ctx, x + 9 - shift, y + 10, 4, 1, PAL.foam);
      pxRect(ctx, x + 4, y + 13, 3, 1, PAL.waterDeep);
    }
  }

  function drawSurfEdge(ctx, x, y, time) {
    const bob = Math.round(Math.sin(time * 2.6 + x * 0.1) * 1.5);
    pxRect(ctx, x, y, 16, 6 + bob, PAL.sand1);
    pxRect(ctx, x, y + 5 + bob, 16, 2, PAL.foam);
    pxRect(ctx, x + 2, y + 7 + bob, 5, 1, PAL.foam);
    pxRect(ctx, x + 10, y + 7 + bob, 4, 1, PAL.foam);
  }

  function drawWaterfall(ctx, x, y, time) {
    const scroll = Math.floor(time * 20) % 8;
    pxRect(ctx, x, y, 16, 16, PAL.water2);
    pxRect(ctx, x, y, 16, 2, PAL.stone1);
    for (let s = 0; s < 3; s += 1) {
      const sy = (scroll + s * 6) % 14;
      pxRect(ctx, x + 2, y + sy, 2, 3, PAL.foam);
      pxRect(ctx, x + 8, y + ((sy + 3) % 14), 2, 3, PAL.foam);
      pxRect(ctx, x + 13, y + ((sy + 5) % 14), 2, 2, PAL.foam);
    }
    pxRect(ctx, x, y + 13, 16, 3, PAL.foam);
  }

  function drawPondRim(ctx, x, y, time) {
    const gl = Math.sin(time * 3 + x) > 0.4;
    pxRect(ctx, x, y, 16, 1, PAL.stone2);
    if (gl) pxRect(ctx, x + 6, y + 6, 3, 1, PAL.foam);
  }

  function drawBridge(ctx, x, y) {
    pxRect(ctx, x, y, 16, 16, PAL.wood1);
    for (let i = 0; i < 4; i += 1) {
      pxRect(ctx, x + i * 4, y, 1, 16, PAL.wood2);
      pxRect(ctx, x + i * 4 + 1, y + 1, 2, 14, PAL.woodHi);
    }
    pxRect(ctx, x, y, 16, 2, PAL.trunkDark);
    pxRect(ctx, x, y + 14, 16, 2, PAL.trunkDark);
  }

  function drawPier(ctx, x, y, row) {
    pxRect(ctx, x, y, 16, 16, PAL.wood1);
    for (let i = 0; i < 4; i += 1) {
      pxRect(ctx, x, y + i * 4, 16, 1, PAL.wood2);
      pxRect(ctx, x + 1, y + i * 4 + 1, 14, 2, PAL.woodHi);
    }
    pxRect(ctx, x, y, 2, 16, PAL.trunkDark);
    pxRect(ctx, x + 14, y, 2, 16, PAL.trunkDark);
    if (row === 6) {
      pxRect(ctx, x + 1, y + 13, 3, 3, PAL.trunkDark);
      pxRect(ctx, x + 12, y + 13, 3, 3, PAL.trunkDark);
    }
  }

  function drawTree(ctx, x, y) {
    pxRect(ctx, x + 2, y + 13, 12, 3, PAL.grassDark);
    pxRect(ctx, x + 5, y + 10, 6, 5, PAL.trunk);
    pxRect(ctx, x + 5, y + 10, 2, 5, PAL.trunkDark);
    pxRect(ctx, x + 2, y + 2, 12, 9, PAL.ink);
    pxRect(ctx, x + 1, y + 4, 14, 7, PAL.ink);
    pxRect(ctx, x + 3, y + 1, 10, 2, PAL.ink);
    pxRect(ctx, x + 2, y + 3, 12, 8, PAL.treeDark);
    pxRect(ctx, x + 3, y + 2, 10, 7, PAL.treeMid);
    pxRect(ctx, x + 4, y + 3, 4, 3, PAL.treeHi);
    pxRect(ctx, x + 9, y + 4, 3, 2, PAL.treeHi);
    pxRect(ctx, x + 6, y + 7, 3, 2, PAL.treeHi);
  }

  function drawPalm(ctx, x, y, time) {
    const sway = Math.round(Math.sin(time * 1.9 + x * 0.2) * 0.7);
    pxRect(ctx, x + 4, y + 13, 9, 2, PAL.sandDark);
    pxRect(ctx, x + 7, y + 10, 3, 4, PAL.wood2);
    pxRect(ctx, x + 6, y + 6, 3, 5, PAL.wood1);
    pxRect(ctx, x + 7 + sway, y + 4, 3, 3, PAL.woodHi);
    pxRect(ctx, x + 1 + sway, y + 2, 6, 3, PAL.treeMid);
    pxRect(ctx, x + 9 + sway, y + 2, 6, 3, PAL.treeMid);
    pxRect(ctx, x + 3 + sway, y + 0, 10, 3, PAL.treeHi);
    pxRect(ctx, x + 6 + sway, y + 4, 2, 2, PAL.trunkDark);
    pxRect(ctx, x + 8 + sway, y + 4, 2, 2, PAL.trunkDark);
  }

  function drawBush(ctx, x, y) {
    pxRect(ctx, x + 2, y + 12, 12, 3, PAL.grassDark);
    pxRect(ctx, x + 2, y + 3, 12, 10, PAL.ink);
    pxRect(ctx, x + 1, y + 5, 14, 7, PAL.ink);
    pxRect(ctx, x + 2, y + 4, 12, 8, PAL.treeDark);
    pxRect(ctx, x + 3, y + 3, 10, 7, PAL.treeMid);
    pxRect(ctx, x + 4, y + 4, 3, 2, PAL.treeHi);
    pxRect(ctx, x + 9, y + 5, 3, 2, PAL.treeHi);
    pxRect(ctx, x + 5, y + 8, 2, 1, PAL.treeHi);
  }

  function drawCutStump(ctx, x, y) {
    pxRect(ctx, x + 4, y + 9, 8, 4, PAL.grassDark);
    pxRect(ctx, x + 5, y + 8, 6, 4, PAL.trunk);
    pxRect(ctx, x + 6, y + 8, 4, 2, PAL.path1);
  }

  function drawRoof(ctx, x, y) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x, y + 2, 16, 13, PAL.roof2);
    pxRect(ctx, x, y + 2, 16, 9, PAL.roof1);
    pxRect(ctx, x + 1, y + 3, 14, 2, PAL.roofHi);
    pxRect(ctx, x + 2, y + 7, 4, 1, PAL.roof2);
    pxRect(ctx, x + 9, y + 7, 4, 1, PAL.roof2);
    pxRect(ctx, x + 5, y + 11, 5, 1, PAL.roofHi);
    pxRect(ctx, x, y + 14, 16, 2, PAL.ink);
  }

  function drawCottageWall(ctx, x, y) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y, 14, 15, PAL.wall1);
    pxRect(ctx, x + 1, y + 12, 14, 3, PAL.wall2);
    pxRect(ctx, x + 4, y + 4, 8, 6, PAL.ink);
    pxRect(ctx, x + 5, y + 5, 6, 4, '#6ec5f5');
    pxRect(ctx, x + 5, y + 5, 2, 2, '#d9f4ff');
    pxRect(ctx, x + 7, y + 5, 1, 4, PAL.wood2);
  }

  function drawCottageDoor(ctx, x, y) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y, 14, 15, PAL.wall1);
    pxRect(ctx, x + 3, y + 3, 10, 12, PAL.ink);
    pxRect(ctx, x + 4, y + 4, 8, 11, PAL.wood1);
    pxRect(ctx, x + 5, y + 5, 6, 10, PAL.door);
    pxRect(ctx, x + 9, y + 9, 1, 1, PAL.gold);
  }

  function drawCliffRock(ctx, x, y) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y + 1, 14, 13, PAL.stone2);
    pxRect(ctx, x + 2, y + 1, 12, 9, PAL.stone1);
    pxRect(ctx, x + 3, y + 2, 6, 3, PAL.stoneHi);
    pxRect(ctx, x + 1, y + 11, 14, 2, '#4f5861');
  }

  function drawPillar(ctx, x, y, withTorch, time) {
    pxRect(ctx, x + 2, y + 13, 12, 3, PAL.grassDark);
    pxRect(ctx, x + 3, y + 1, 10, 14, PAL.ink);
    pxRect(ctx, x + 4, y + 2, 8, 12, PAL.stone2);
    pxRect(ctx, x + 4, y + 2, 8, 3, PAL.stoneHi);
    pxRect(ctx, x + 5, y + 5, 3, 8, PAL.stone1);
    if (withTorch) {
      const fl = Math.sin(time * 14 + x) > 0 ? 1 : 0;
      pxRect(ctx, x + 6, y - 1, 4, 4, '#ff7b24');
      pxRect(ctx, x + 7, y - 2 + fl, 2, 3, '#fff078');
    }
  }

  function drawWeathervane(ctx, x, y, time) {
    pxRect(ctx, x + 2, y + 12, 12, 4, PAL.stone2);
    pxRect(ctx, x + 3, y + 11, 10, 3, PAL.stoneHi);
    pxRect(ctx, x + 7, y + 3, 2, 9, PAL.steelEdge);
    const flip = Math.sin(time * 1.4) > 0 ? 0 : 1;
    pxRect(ctx, x + 4 + flip, y + 3, 8, 2, PAL.gold);
    pxRect(ctx, x + 6, y + 1, 4, 2, PAL.roof1);
  }

  function drawOwlStatue(ctx, x, y) {
    pxRect(ctx, x + 3, y + 13, 10, 3, PAL.grassDark);
    pxRect(ctx, x + 4, y + 2, 8, 13, PAL.ink);
    pxRect(ctx, x + 5, y + 3, 6, 11, PAL.stone1);
    pxRect(ctx, x + 5, y + 2, 2, 2, PAL.stoneHi);
    pxRect(ctx, x + 9, y + 2, 2, 2, PAL.stoneHi);
    pxRect(ctx, x + 6, y + 5, 1, 1, PAL.ink);
    pxRect(ctx, x + 9, y + 5, 1, 1, PAL.ink);
    pxRect(ctx, x + 7, y + 6, 2, 1, PAL.gold);
    pxRect(ctx, x + 4, y + 12, 8, 2, PAL.stone2);
  }

  function drawChest(ctx, x, y, opened) {
    pxRect(ctx, x + 2, y + 12, 12, 3, PAL.grassDark);
    pxRect(ctx, x + 2, y + 4, 12, 10, PAL.ink);
    if (opened) {
      pxRect(ctx, x + 3, y + 5, 10, 4, '#2b1b12');
      pxRect(ctx, x + 3, y + 9, 10, 4, PAL.wood1);
      pxRect(ctx, x + 3, y + 2, 10, 3, PAL.gold);
    } else {
      pxRect(ctx, x + 3, y + 5, 10, 4, PAL.goldHi);
      pxRect(ctx, x + 3, y + 9, 10, 4, PAL.gold);
      pxRect(ctx, x + 3, y + 8, 10, 1, '#b88212');
      pxRect(ctx, x + 7, y + 7, 2, 3, PAL.ink);
    }
  }

  // Iconic giant speckled Wind Fish Egg on Mount Tamaranch (2,0)
  function drawWindFishEgg(ctx, time, crackPhase) {
    const cx = 128;
    const baseY = 50;
    // Ground stone pedestal shadow
    pxRect(ctx, cx - 22, baseY - 3, 44, 7, 'rgba(0,0,0,0.28)');

    // Golden light beams bursting during finale
    if (crackPhase > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beamAlpha = Math.min(0.65, crackPhase * 0.75);
      ctx.fillStyle = `rgba(255, 244, 150, ${beamAlpha.toFixed(3)})`;
      pxRect(ctx, cx - 3, 0, 6, baseY - 12, ctx.fillStyle);
      ctx.fillStyle = `rgba(120, 250, 255, ${(beamAlpha * 0.65).toFixed(3)})`;
      pxRect(ctx, cx - 14 - Math.round(crackPhase * 8), 0, 4, baseY - 18, ctx.fillStyle);
      pxRect(ctx, cx + 10 + Math.round(crackPhase * 8), 0, 4, baseY - 18, ctx.fillStyle);
      ctx.restore();
    }

    // Layered pixel oval egg (34 x 38)
    const rows = [
      [10, '#1d2229'],
      [14, '#1d2229'],
      [18, '#f5f2e6'],
      [22, '#f5f2e6'],
      [26, '#fffdf5'],
      [28, '#fffdf5'],
      [30, '#f5f2e6'],
      [32, '#f5f2e6'],
      [32, '#e6e0cc'],
      [32, '#e6e0cc'],
      [30, '#d8d0b8'],
      [26, '#c4bca2'],
      [18, '#1d2229'],
    ];
    const startY = baseY - rows.length * 3;
    for (let i = 0; i < rows.length; i += 1) {
      const [rw, col] = rows[i];
      const ry = startY + i * 3;
      if (i > 1 && i < rows.length - 1) {
        pxRect(ctx, cx - rw / 2 - 2, ry, rw + 4, 3, PAL.ink);
      }
      pxRect(ctx, cx - rw / 2, ry, rw, 3, col);
    }

    // Pastel sky/emerald speckles
    const pulse = Math.sin(time * 3) > 0 ? '#6ee7ff' : '#8efcb4';
    pxRect(ctx, cx - 9, startY + 12, 4, 4, '#f082b4');
    pxRect(ctx, cx + 6, startY + 15, 4, 3, pulse);
    pxRect(ctx, cx - 4, startY + 23, 5, 4, '#f5c23b');
    pxRect(ctx, cx + 8, startY + 25, 3, 3, '#f082b4');
    pxRect(ctx, cx - 11, startY + 27, 3, 3, pulse);

    // Crack glowing seam during finale
    if (crackPhase > 0.15) {
      pxRect(ctx, cx - 2, startY + 12, 3, 6, PAL.goldHi);
      pxRect(ctx, cx - 5, startY + 18, 4, 3, PAL.goldHi);
      pxRect(ctx, cx + 1, startY + 19, 5, 3, '#ffffff');
      if (crackPhase > 0.45) {
        pxRect(ctx, cx - 1, startY + 6, 3, 6, '#ffffff');
      }
    }
  }

  // Beach Sword gleaming in sand on Playa (0,1)
  function drawBeachSword(ctx, x, y, time) {
    const gl = Math.sin(time * 8) > 0;
    pxRect(ctx, x - 3, y + 4, 6, 2, PAL.sandDark);
    pxRect(ctx, x - 1, y - 8, 2, 11, PAL.steelEdge);
    pxRect(ctx, x, y - 7, 1, 9, gl ? '#ffffff' : PAL.steel);
    pxRect(ctx, x - 4, y + 1, 8, 2, PAL.gold);
    pxRect(ctx, x - 1, y + 3, 2, 2, PAL.wood2);
    if (gl) {
      pxRect(ctx, x + 3, y - 9, 2, 2, '#fff7a8');
      pxRect(ctx, x - 5, y - 5, 1, 1, '#9ef8ff');
    }
  }

  // Floating Instrument (golden conch-lyre) dropped by Boss in Mazmorra (2,1)
  function drawInstrument(ctx, x, y, time) {
    const bob = Math.round(Math.sin(time * 5) * 2);
    const ix = Math.round(x);
    const iy = Math.round(y + bob);
    // Soft radiant aura
    pxRect(ctx, ix - 6, iy - 6, 12, 12, 'rgba(255, 240, 120, 0.25)');
    pxRect(ctx, ix - 5, iy - 5, 10, 10, PAL.ink);
    pxRect(ctx, ix - 4, iy - 4, 8, 8, PAL.gold);
    pxRect(ctx, ix - 2, iy - 3, 4, 5, '#00f0ff');
    pxRect(ctx, ix - 1, iy - 2, 2, 3, '#ffffff');
    pxRect(ctx, ix - 3, iy + 2, 6, 1, PAL.goldHi);
  }

  // ---------------------------------------------------------------------------
  // Entity & hero pixel sprites
  // ---------------------------------------------------------------------------
  function drawHero(ctx, hero, world, time) {
    const hopOffset = Math.round(hero.z || 0);
    const x = Math.round(hero.x - 8);
    const y = Math.round(hero.y - 10 - hopOffset);
    const step = hero.moving ? Math.floor(time * 13) % 2 : 0;

    // Ground shadow stays on floor when hopping
    pxRect(ctx, x + 3, Math.round(hero.y + 3), 10, 3, 'rgba(0,0,0,0.3)');

    // Overhead item-get pose!
    if (world.itemGetTimer > 0) {
      pxRect(ctx, x + 4, y + 12, 3, 3, PAL.boot);
      pxRect(ctx, x + 9, y + 12, 3, 3, PAL.boot);
      pxRect(ctx, x + 3, y + 7, 10, 6, PAL.ink);
      pxRect(ctx, x + 4, y + 8, 8, 4, PAL.heroGreen);
      // Raised arms
      pxRect(ctx, x + 2, y + 3, 3, 5, PAL.heroGreen);
      pxRect(ctx, x + 11, y + 3, 3, 5, PAL.heroGreen);
      pxRect(ctx, x + 3, y + 2, 10, 6, PAL.ink);
      pxRect(ctx, x + 4, y + 4, 8, 4, PAL.skin);
      pxRect(ctx, x + 4, y + 3, 8, 2, PAL.hair);
      pxRect(ctx, x + 5, y + 5, 1, 2, PAL.ink);
      pxRect(ctx, x + 10, y + 5, 1, 2, PAL.ink);
      pxRect(ctx, x + 3, y + 1, 10, 3, PAL.ink);
      pxRect(ctx, x + 4, y + 1, 8, 2, PAL.heroGreen);
      // Held item above head
      if (world.itemGetType === 'sword') {
        drawBeachSword(ctx, hero.x, hero.y - 16, time);
      } else if (world.itemGetType === 'key') {
        pxRect(ctx, hero.x - 2, hero.y - 23, 5, 5, PAL.gold);
        pxRect(ctx, hero.x - 1, hero.y - 22, 3, 3, PAL.goldHi);
        pxRect(ctx, hero.x - 1, hero.y - 18, 2, 5, PAL.gold);
        pxRect(ctx, hero.x + 1, hero.y - 16, 2, 1, PAL.gold);
      } else if (world.itemGetType === 'instrument') {
        drawInstrument(ctx, hero.x, hero.y - 18, time);
      }
      return;
    }

    if (hero.slashTimer > 0 && hero.facing === 'up') {
      drawSwordSlash(ctx, hero, hopOffset);
    }

    // Boots
    pxRect(ctx, x + 4, y + 12 - step, 3, 3, PAL.boot);
    pxRect(ctx, x + 9, y + 12 - (1 - step) * (hero.moving ? 1 : 0), 3, 3, PAL.boot);

    // Tunic & belt
    pxRect(ctx, x + 3, y + 7, 10, 6, PAL.ink);
    pxRect(ctx, x + 4, y + 8, 8, 4, PAL.heroGreen);
    pxRect(ctx, x + 4, y + 10, 8, 1, PAL.boot);
    pxRect(ctx, x + 7, y + 10, 2, 1, PAL.gold);

    // Head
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
      if (hero.facing === 'left') {
        pxRect(ctx, x + 11, y + 2, 3, 3, PAL.heroDark);
      } else if (hero.facing === 'right') {
        pxRect(ctx, x + 2, y + 2, 3, 3, PAL.heroDark);
      } else {
        pxRect(ctx, x + 6, y, 4, 2, PAL.heroGreen);
      }
    }

    // Shield
    if (hero.facing === 'down' || hero.facing === 'left') {
      pxRect(ctx, x + 11, y + 8, 4, 5, PAL.ink);
      pxRect(ctx, x + 12, y + 9, 2, 3, PAL.steel);
      pxRect(ctx, x + 12, y + 9, 2, 1, PAL.gold);
    } else if (hero.facing === 'right') {
      pxRect(ctx, x + 1, y + 8, 4, 5, PAL.ink);
      pxRect(ctx, x + 2, y + 9, 2, 3, PAL.steel);
      pxRect(ctx, x + 2, y + 9, 2, 1, PAL.gold);
    }

    if (hero.slashTimer > 0 && hero.facing !== 'up') {
      drawSwordSlash(ctx, hero, hopOffset);
    }
  }

  function drawSwordSlash(ctx, hero, hopOffset) {
    const progress = 1 - hero.slashTimer / 0.18;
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

  function drawBoss(ctx, boss, time) {
    if (boss.dead) return;
    const flash = boss.flash > 0;
    // Draw from tail to head
    for (let i = boss.segments.length - 1; i >= 0; i -= 1) {
      const seg = boss.segments[i];
      const isTail = i === boss.segments.length - 1;
      const sz = isTail ? 10 : 12;
      const half = Math.floor(sz / 2);
      const sx = Math.round(seg.x - half);
      const sy = Math.round(seg.y - half);
      pxRect(ctx, sx + 1, sy + sz - 1, sz - 2, 3, 'rgba(0,0,0,0.35)');
      pxRect(ctx, sx, sy, sz, sz, PAL.ink);
      const fill = flash
        ? '#ffffff'
        : isTail
          ? Math.sin(time * 16) > 0
            ? '#ff2e63'
            : '#ffae42'
          : i % 2 === 0
            ? '#f59e0b'
            : '#facc15';
      pxRect(ctx, sx + 1, sy + 1, sz - 2, sz - 2, fill);
      if (isTail && !flash) {
        pxRect(ctx, sx + 3, sy + 3, 4, 4, '#fff7a8');
      }
    }
    // Head with menacing eyes & mandibles
    const hx = Math.round(boss.x - 8);
    const hy = Math.round(boss.y - 8);
    pxRect(ctx, hx + 1, hy + 13, 14, 3, 'rgba(0,0,0,0.38)');
    pxRect(ctx, hx, hy, 16, 15, PAL.ink);
    pxRect(ctx, hx + 1, hy + 1, 14, 13, flash ? '#ffffff' : '#d9483b');
    pxRect(ctx, hx + 2, hy + 2, 12, 5, flash ? '#ffffff' : '#ff7b61');
    pxRect(ctx, hx + 4, hy + 6, 3, 3, '#fff');
    pxRect(ctx, hx + 9, hy + 6, 3, 3, '#fff');
    pxRect(ctx, hx + 5, hy + 7, 1, 2, PAL.ink);
    pxRect(ctx, hx + 10, hy + 7, 1, 2, PAL.ink);
    pxRect(ctx, hx + 3, hy + 12, 3, 3, PAL.goldHi);
    pxRect(ctx, hx + 10, hy + 12, 3, 3, PAL.goldHi);
  }

  function drawEnemy(ctx, en, time) {
    const x = Math.round(en.x - 7);
    const y = Math.round(en.y - 8);
    const flash = en.flash > 0;
    pxRect(ctx, x + 2, y + 11, 10, 3, 'rgba(0,0,0,0.24)');

    if (en.type === 'slime') {
      const bounce = Math.abs(Math.sin(time * 5 + en.phase)) * 3;
      const sy = y - Math.round(bounce);
      pxRect(ctx, x + 2, sy + 5, 10, 7, PAL.ink);
      pxRect(ctx, x + 1, sy + 7, 12, 4, PAL.ink);
      pxRect(ctx, x + 2, sy + 6, 10, 5, flash ? '#ffffff' : '#28c7d4');
      pxRect(ctx, x + 3, sy + 6, 4, 2, flash ? '#ffffff' : '#8ef7ff');
      pxRect(ctx, x + 4, sy + 8, 2, 2, PAL.ink);
      pxRect(ctx, x + 8, sy + 8, 2, 2, PAL.ink);
    } else if (en.type === 'crab') {
      const scuttle = Math.floor(time * 8 + en.phase) % 2;
      pxRect(ctx, x + 2, y + 5, 10, 7, PAL.ink);
      pxRect(ctx, x + 3, y + 6, 8, 5, flash ? '#ffffff' : '#e04f3e');
      pxRect(ctx, x + 4, y + 6, 3, 2, flash ? '#ffffff' : '#ff8c7a');
      pxRect(ctx, x + 0, y + 4 + scuttle, 3, 3, flash ? '#ffffff' : '#e04f3e');
      pxRect(ctx, x + 11, y + 4 + (1 - scuttle), 3, 3, flash ? '#ffffff' : '#e04f3e');
      pxRect(ctx, x + 5, y + 7, 1, 2, PAL.ink);
      pxRect(ctx, x + 8, y + 7, 1, 2, PAL.ink);
    } else if (en.type === 'beetle') {
      pxRect(ctx, x + 2, y + 4, 10, 8, PAL.ink);
      pxRect(ctx, x + 3, y + 5, 8, 6, flash ? '#ffffff' : '#7b4be0');
      pxRect(ctx, x + 4, y + 6, 4, 2, flash ? '#ffffff' : '#b794ff');
      pxRect(ctx, x + 5, y + 8, 1, 1, '#fff078');
      pxRect(ctx, x + 8, y + 8, 1, 1, '#fff078');
    } else {
      const step = Math.floor(time * 6 + en.phase) % 2;
      pxRect(ctx, x + 3, y + 10 - step, 3, 3, PAL.boot);
      pxRect(ctx, x + 8, y + 10, 3, 3, PAL.boot);
      pxRect(ctx, x + 2, y + 2, 10, 9, PAL.ink);
      pxRect(ctx, x + 3, y + 3, 8, 7, flash ? '#ffffff' : '#c93a4c');
      pxRect(ctx, x + 4, y + 4, 6, 2, flash ? '#ffffff' : '#ff7b89');
      pxRect(ctx, x + 5, y + 6, 1, 2, '#fff');
      pxRect(ctx, x + 8, y + 6, 1, 2, '#fff');
      pxRect(ctx, x + 12, y + 4, 2, 7, PAL.wood2);
      pxRect(ctx, x + 12, y + 2, 2, 2, PAL.steel);
    }
  }

  function drawDrop(ctx, drop, time) {
    const bob = Math.round(Math.sin(time * 6 + drop.phase) * 1.2);
    const x = Math.round(drop.x);
    const y = Math.round(drop.y + bob);
    if (drop.type === 'heart') {
      pxRect(ctx, x - 3, y - 3, 6, 5, PAL.ink);
      pxRect(ctx, x - 2, y - 2, 2, 2, PAL.heart);
      pxRect(ctx, x + 1, y - 2, 2, 2, PAL.heart);
      pxRect(ctx, x - 1, y - 1, 3, 2, PAL.heart);
      pxRect(ctx, x - 2, y - 2, 1, 1, PAL.heartHi);
    } else {
      const col = drop.type === 'rupeeBlue' ? PAL.rupeeBlue : PAL.rupeeGreen;
      pxRect(ctx, x - 2, y - 4, 5, 8, PAL.ink);
      pxRect(ctx, x - 1, y - 3, 3, 6, col);
      pxRect(ctx, x, y - 2, 1, 3, '#e8fff2');
    }
  }

  function drawCritter(ctx, cr, time) {
    if (cr.type === 'cucco') {
      const x = Math.round(cr.x - 5);
      const y = Math.round(cr.y - 6 - cr.hop);
      pxRect(ctx, x + 1, Math.round(cr.y + 1), 7, 2, 'rgba(0,0,0,0.2)');
      pxRect(ctx, x + 1, y + 1, 8, 6, PAL.ink);
      pxRect(ctx, x + 2, y + 2, 6, 4, '#ffffff');
      pxRect(ctx, x + 3, y, 2, 2, PAL.roof1);
      pxRect(ctx, x + (cr.facing > 0 ? 7 : 1), y + 3, 2, 1, PAL.gold);
    } else if (cr.type === 'npc') {
      const x = Math.round(cr.x - 6);
      const y = Math.round(cr.y - 9);
      const bob = Math.sin(time * 2.4) > 0.5 ? 1 : 0;
      pxRect(ctx, x + 2, y + 12, 8, 3, 'rgba(0,0,0,0.22)');
      pxRect(ctx, x + 2, y + 2 + bob, 8, 11, PAL.ink);
      pxRect(ctx, x + 3, y + 7 + bob, 6, 5, '#3b73c9');
      pxRect(ctx, x + 3, y + 3 + bob, 6, 4, PAL.skin);
      pxRect(ctx, x + 3, y + 2 + bob, 6, 2, '#693c1e');
      pxRect(ctx, x + 4, y + 5 + bob, 1, 1, PAL.ink);
      pxRect(ctx, x + 7, y + 5 + bob, 1, 1, PAL.ink);
    } else if (cr.type === 'butterfly') {
      const flap = Math.sin(time * 18 + cr.phase) > 0;
      const bx = Math.round(cr.x);
      const by = Math.round(cr.y);
      pxRect(ctx, bx - (flap ? 2 : 1), by, flap ? 2 : 1, 2, cr.color);
      pxRect(ctx, bx + 1, by, flap ? 2 : 1, 2, cr.color);
    } else if (cr.type === 'seagull') {
      const flap = Math.sin(time * 5 + cr.phase) > 0 ? -1 : 1;
      const gx = Math.round(cr.x);
      const gy = Math.round(cr.y);
      pxRect(ctx, gx - 4, gy + flap, 3, 1, '#ffffff');
      pxRect(ctx, gx - 1, gy, 3, 1, '#dce8f5');
      pxRect(ctx, gx + 2, gy + flap, 3, 1, '#ffffff');
    }
  }

  function drawEffect(ctx, fx) {
    const p = 1 - fx.life / fx.maxLife;
    if (fx.type === 'puff') {
      const r = Math.round(3 + p * 6);
      ctx.globalAlpha = 1 - p;
      pxRect(ctx, fx.x - r, fx.y - r + 1, r * 2, r * 2 - 2, '#ffffff');
      pxRect(ctx, fx.x - r + 1, fx.y - r, r * 2 - 2, r * 2, '#d8f4ff');
      ctx.globalAlpha = 1;
    } else if (fx.type === 'dust') {
      ctx.globalAlpha = (1 - p) * 0.72;
      pxRect(ctx, fx.x - 1, fx.y - 1, 3, 2, '#f5ecd4');
      ctx.globalAlpha = 1;
    } else if (fx.type === 'leaf') {
      pxRect(ctx, fx.x, fx.y, 2, 2, p < 0.5 ? PAL.treeHi : PAL.treeMid);
    } else if (fx.type === 'sparkle') {
      ctx.globalAlpha = 1 - p;
      pxRect(ctx, fx.x - 1, fx.y - 3, 2, 6, '#fff7a8');
      pxRect(ctx, fx.x - 3, fx.y - 1, 6, 2, '#fff7a8');
      ctx.globalAlpha = 1;
    } else if (fx.type === 'note') {
      ctx.globalAlpha = 1 - p * 0.85;
      const nx = Math.round(fx.x);
      const ny = Math.round(fx.y);
      pxRect(ctx, nx, ny, 2, 2, fx.color);
      pxRect(ctx, nx + 2, ny - 4, 1, 5, fx.color);
      pxRect(ctx, nx + 2, ny - 4, 3, 1, fx.color);
      ctx.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------------------
  // Classic 256x16 GBC Bottom Status Bar (NO clock or timer!)
  // ---------------------------------------------------------------------------
  function drawStatusBar(ctx, world) {
    const y0 = PLAY_H;
    pxRect(ctx, 0, y0, BUF_W, HUD_H, PAL.cream);
    pxRect(ctx, 0, y0, BUF_W, 2, PAL.ink);

    // [B] Sword slot
    pxRect(ctx, 6, y0 + 4, 24, 10, PAL.ink);
    pxRect(ctx, 7, y0 + 5, 22, 8, world.hasSword ? '#fff9eb' : '#dcd2bd');
    drawBitmapText(ctx, 'B', 9, y0 + 7, PAL.ink);
    if (world.hasSword) {
      pxRect(ctx, 19, y0 + 6, 2, 5, PAL.steelEdge);
      pxRect(ctx, 18, y0 + 10, 4, 1, PAL.gold);
    }

    // [A] Pegasus / Feather slot
    pxRect(ctx, 34, y0 + 4, 24, 10, PAL.ink);
    pxRect(ctx, 35, y0 + 5, 22, 8, '#fff9eb');
    drawBitmapText(ctx, 'A', 37, y0 + 7, PAL.ink);
    pxRect(ctx, 47, y0 + 7, 5, 4, '#2f82e6');
    pxRect(ctx, 48, y0 + 6, 4, 2, '#9eeeff');

    // Rupee counter
    pxRect(ctx, 70, y0 + 6, 5, 7, PAL.ink);
    pxRect(ctx, 71, y0 + 7, 3, 5, PAL.rupeeGreen);
    const rupeeStr = String(Math.min(999, world.rupees)).padStart(3, '0');
    drawBitmapText(ctx, rupeeStr, 78, y0 + 7, PAL.ink);

    // Key & Instrument mini status icons
    if (world.hasKey) {
      pxRect(ctx, 97, y0 + 6, 4, 4, PAL.gold);
      pxRect(ctx, 98, y0 + 7, 2, 2, PAL.goldHi);
      pxRect(ctx, 98, y0 + 10, 2, 3, PAL.gold);
    }
    if (world.hasInstrument) {
      pxRect(ctx, 105, y0 + 6, 5, 6, PAL.ink);
      pxRect(ctx, 106, y0 + 7, 3, 4, PAL.gold);
      pxRect(ctx, 107, y0 + 8, 1, 2, '#00f0ff');
    }

    // 5 scalloped pixel hearts
    const heartRows = [
      '0110110',
      '1221221',
      '1222221',
      '0122210',
      '0012100',
      '0001000',
    ];
    for (let i = 0; i < 5; i += 1) {
      const hx = 122 + i * 10;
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

    // Live 3x2 Koholint minimap
    const mx = 216;
    const my = y0 + 4;
    pxRect(ctx, mx - 2, my - 1, 35, 11, PAL.ink);
    pxRect(ctx, mx - 1, my, 33, 9, '#93c8df');
    const blink = Math.floor(world.time * 5) % 2 === 0;
    for (let ry = 0; ry < 2; ry += 1) {
      for (let rx = 0; rx < 3; rx += 1) {
        const key = `${rx},${ry}`;
        const current = key === world.roomKey;
        const fill = current
          ? rx === 2 && ry === 1
            ? '#3b67a8'
            : '#56b541'
          : rx === 2 && ry === 1
            ? '#243a61'
            : '#c9d7aa';
        pxRect(ctx, mx + rx * 11, my + ry * 5, 9, 4, fill);
        if (current && blink) {
          pxRect(ctx, mx + rx * 11 + 3, my + ry * 5 + 1, 3, 2, '#ff2e4c');
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // IslandWorld — Full looping Any% speedrun simulation + renderer
  // ---------------------------------------------------------------------------
  class IslandWorld {
    constructor(options) {
      const opts = options || {};
      this.compact = Boolean(opts.compact);
      this.time = 0;
      this.runCount = 0;
      this.initialRoomOverride =
        opts.initialRoom && ROOMS[opts.initialRoom] ? opts.initialRoom : null;

      // Offscreen pixel-art buffers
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

      this.resetRun(this.initialRoomOverride);
      this.renderPlayfield(this.playCtx);
    }

    resetRun(overrideRoom) {
      this.phase = 'GET_SWORD';
      this.hasSword = false;
      this.hasKey = false;
      this.hasInstrument = false;
      this.rupees = 0;
      this.hearts = 5;
      this.boss = null;
      this.instrumentDrop = null;
      this.itemGetTimer = 0;
      this.itemGetType = null;
      this.finaleTimer = 0;
      this.fadeFlash = 0;
      this.transition = null;
      this.noteTimer = 0;
      this.dashTimer = 0.6;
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
        baseSpeed: 76,
        dashSpeed: 118,
      };

      this.manualTimer = 0;
      this.heldDirs = new Set();

      this.aiPath = [];
      this.aiTarget = null;
      this.aiRetargetTimer = 0;
      this.aiStuckTimer = 0;
      this.aiLastX = this.hero.x;
      this.aiLastY = this.hero.y;

      const startRoom = overrideRoom && ROOMS[overrideRoom] ? overrideRoom : '0,0';
      if (startRoom === '2,1') {
        this.hasSword = true;
        this.hasKey = true;
        this.phase = 'BOSS_FIGHT';
        this.hero.x = 2.5 * TILE;
        this.hero.y = 3.5 * TILE;
      } else if (startRoom === '2,0') {
        this.hasSword = true;
        this.hasKey = true;
        this.hasInstrument = true;
        this.phase = 'TO_SUMMIT';
        this.hero.x = 7.5 * TILE;
        this.hero.y = 5.5 * TILE;
      }
      this.loadRoom(startRoom, null);
    }

    getRoomName() {
      const room = ROOMS[this.roomKey];
      return room ? room.name : 'ALDEA';
    }

    loadRoom(key, enterDir) {
      const room = ROOMS[key] || ROOMS['0,0'];
      this.roomKey = key;
      this.grid = room.map.map((row) => row.split(''));
      this.enemies = room.spawnEnemies();
      this.critters = room.spawnCritters();
      this.drops = [];
      this.projectiles = [];
      this.effects = [];
      this.aiPath = [];
      this.aiTarget = null;
      this.aiRetargetTimer = 0;
      this.exitCooldown = 0.25;

      if (key === '2,1' && !this.hasInstrument) {
        this.boss = createBoss();
        this.instrumentDrop = null;
        if (this.phase === 'TO_DUNGEON') {
          this.phase = 'BOSS_FIGHT';
        }
      } else {
        this.boss = null;
      }

      if (enterDir === 'E') {
        this.hero.x = 14;
        this.hero.facing = 'right';
      } else if (enterDir === 'W') {
        this.hero.x = PLAY_W - 14;
        this.hero.facing = 'left';
      } else if (enterDir === 'S') {
        this.hero.y = 14;
        this.hero.facing = 'down';
      } else if (enterDir === 'N') {
        this.hero.y = PLAY_H - 14;
        this.hero.facing = 'up';
      }
      this.aiLastX = this.hero.x;
      this.aiLastY = this.hero.y;
    }

    tileAt(col, row) {
      if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
      return this.grid[row][col];
    }

    isWalkableTile(col, row) {
      const t = this.tileAt(col, row);
      if (t === null) return false;
      if (t === 'Z') return this.hasKey;
      if (t === 's') return this.hasInstrument;
      return WALKABLE.has(t);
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
        const col = Math.floor(corners[i][0] / TILE);
        const row = Math.floor(corners[i][1] / TILE);
        if (!this.isWalkableTile(col, row)) return true;
      }
      return false;
    }

    triggerHop() {
      if (this.hero.z <= 0.1) {
        this.hero.vz = 92;
      }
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
      this.hero.slashTimer = 0.18;
      this.hero.slashCooldown = 0.24;
      this.checkSwordHits();
    }

    checkSwordHits() {
      const { dx, dy } = dirVec(this.hero.facing);
      const sx = this.hero.x + dx * 14;
      const sy = this.hero.y + dy * 14;

      // Cut bushes directly ahead (even mid-stride)
      const col = Math.floor(sx / TILE);
      const row = Math.floor(sy / TILE);
      const t = this.tileAt(col, row);
      if (t !== null && SLASHABLE.has(t)) {
        this.grid[row][col] = 'h';
        const bx = col * TILE + 8;
        const by = row * TILE + 8;
        for (let i = 0; i < 4; i += 1) {
          this.effects.push({
            type: 'leaf',
            x: bx,
            y: by,
            vx: (i % 2 === 0 ? -1 : 1) * (18 + Math.random() * 14),
            vy: (i < 2 ? -1 : 1) * (12 + Math.random() * 14),
            life: 0.36,
            maxLife: 0.36,
          });
        }
        if (Math.random() < 0.65) {
          this.spawnDrop(bx, by, 'rupeeGreen');
        }
      }

      // Hit standard enemies
      for (let i = 0; i < this.enemies.length; i += 1) {
        const en = this.enemies[i];
        if (en.dead) continue;
        if (Math.hypot(en.x - sx, en.y - sy) < 18) {
          en.hp -= 1;
          en.flash = 0.15;
          const ang = Math.atan2(en.y - this.hero.y, en.x - this.hero.x);
          en.kbX = Math.cos(ang) * 72;
          en.kbY = Math.sin(ang) * 72;
          en.kbTimer = 0.14;
          if (en.hp <= 0) {
            en.dead = true;
            this.effects.push({ type: 'puff', x: en.x, y: en.y, vx: 0, vy: 0, life: 0.3, maxLife: 0.3 });
            this.spawnDrop(en.x, en.y, Math.random() < 0.45 ? 'rupeeBlue' : 'rupeeGreen');
          }
        }
      }

      // Hit Moldorm Boss (head or glowing tail!)
      if (this.boss && !this.boss.dead && this.boss.dyingTimer <= 0 && this.boss.hitCooldown <= 0) {
        const tail = this.boss.segments[this.boss.segments.length - 1];
        const hitHead = Math.hypot(this.boss.x - sx, this.boss.y - sy) < 18;
        const hitTail = tail && Math.hypot(tail.x - sx, tail.y - sy) < 18;
        if (hitHead || hitTail) {
          this.boss.hp -= 1;
          this.boss.flash = 0.2;
          this.boss.hitCooldown = 0.45;
          this.boss.speed += 12;
          this.boss.angle += Math.PI * 0.7;
          this.rupees = Math.min(999, this.rupees + 5);
          this.effects.push({
            type: 'sparkle',
            x: hitTail ? tail.x : this.boss.x,
            y: hitTail ? tail.y : this.boss.y,
            vx: 0,
            vy: -12,
            life: 0.28,
            maxLife: 0.28,
          });
          if (this.boss.hp <= 0) {
            this.boss.dyingTimer = 1.1;
            this.boss.puffIndex = 0;
          }
        }
      }
    }

    spawnDrop(x, y, type) {
      this.drops.push({ x, y, type, phase: Math.random() * Math.PI * 2, life: 10 });
    }

    update(dt, isAwake) {
      if (!isAwake) return;
      const safeDt = Math.min(Math.max(dt, 0.001), 0.06);
      this.time += safeDt;

      if (this.fadeFlash > 0) {
        this.fadeFlash = Math.max(0, this.fadeFlash - safeDt * 1.4);
      }

      // Vertical hop physics (Roc's Feather)
      if (this.hero.z > 0 || this.hero.vz !== 0) {
        this.hero.z += this.hero.vz * safeDt;
        this.hero.vz -= 380 * safeDt;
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

      if (this.itemGetTimer > 0) {
        this.itemGetTimer = Math.max(0, this.itemGetTimer - safeDt);
        this.updateEffects(safeDt);
        return;
      }

      // Finale musical notes + Egg cracking sequence
      if (this.phase === 'FINALE') {
        this.finaleTimer += safeDt;
        this.noteTimer -= safeDt;
        if (this.noteTimer <= 0) {
          this.noteTimer = 0.22;
          const colors = ['#00f0ff', '#39ffb6', '#fff078', '#ff70b8'];
          this.effects.push({
            type: 'note',
            x: 108 + Math.random() * 40,
            y: 42 + Math.random() * 14,
            vx: (Math.random() - 0.5) * 14,
            vy: -24 - Math.random() * 12,
            life: 1.1,
            maxLife: 1.1,
            color: colors[Math.floor(Math.random() * colors.length)],
          });
        }
        this.updateEffects(safeDt);
        this.updateCritters(safeDt);
        if (this.finaleTimer >= 2.8) {
          this.runCount += 1;
          this.resetRun(null);
          this.fadeFlash = 1.0;
          this.renderPlayfield(this.playCtx);
        }
        return;
      }

      this.exitCooldown = Math.max(0, this.exitCooldown - safeDt);
      this.hero.slashTimer = Math.max(0, this.hero.slashTimer - safeDt);
      this.hero.slashCooldown = Math.max(0, this.hero.slashCooldown - safeDt);

      // Pegasus dash cadence
      if (this.dashTimer > 0) {
        this.dashTimer -= safeDt;
        if (this.hero.moving) {
          this.dustTimer -= safeDt;
          if (this.dustTimer <= 0) {
            this.dustTimer = 0.08;
            this.effects.push({
              type: 'dust',
              x: this.hero.x,
              y: this.hero.y + 4,
              vx: (Math.random() - 0.5) * 10,
              vy: -6,
              life: 0.26,
              maxLife: 0.26,
            });
          }
        }
      } else {
        this.dashCooldown -= safeDt;
        if (this.dashCooldown <= 0) {
          this.dashTimer = 0.9;
          this.dashCooldown = 1.1;
        }
      }

      if (this.manualTimer > 0) {
        this.manualTimer = Math.max(0, this.manualTimer - safeDt);
        this.updateManualHero(safeDt);
      } else {
        this.updateSpeedrunAi(safeDt);
      }

      this.checkPickupsAndObjectives();
      this.checkRoomTransition();
      this.updateBoss(safeDt);
      this.updateEnemies(safeDt);
      this.updateProjectiles(safeDt);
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

      this.hero.facing =
        Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      const len = Math.hypot(dx, dy);
      const spd = this.hero.baseSpeed * 1.1;
      this.moveHeroBy((dx / len) * spd * dt, (dy / len) * spd * dt);
      this.hero.moving = true;
    }

    moveHeroBy(mx, my) {
      const nx = this.hero.x + mx;
      if (!this.isSolidWorldPos(nx, this.hero.y)) {
        this.hero.x = Math.max(4, Math.min(PLAY_W - 4, nx));
      }
      const ny = this.hero.y + my;
      if (!this.isSolidWorldPos(this.hero.x, ny)) {
        this.hero.y = Math.max(4, Math.min(PLAY_H - 4, ny));
      }
    }

    checkPickupsAndObjectives() {
      // Beach Sword in Playa (0,1)
      if (!this.hasSword && this.roomKey === '0,1') {
        if (Math.hypot(this.hero.x - 11.5 * TILE, this.hero.y - 3.5 * TILE) < 16) {
          this.hasSword = true;
          this.phase = 'GET_KEY';
          this.itemGetType = 'sword';
          this.itemGetTimer = 0.5;
          this.aiPath = [];
          this.aiTarget = null;
          this.rupees = Math.min(999, this.rupees + 10);
          return;
        }
      }

      // Master Key chest in Bosque (1,0)
      if (!this.hasKey && this.roomKey === '1,0') {
        if (Math.hypot(this.hero.x - 14.5 * TILE, this.hero.y - 2.5 * TILE) < 22) {
          this.hasKey = true;
          this.phase = 'TO_DUNGEON';
          this.itemGetType = 'key';
          this.itemGetTimer = 0.5;
          this.aiPath = [];
          this.aiTarget = null;
          this.rupees = Math.min(999, this.rupees + 25);
          return;
        }
      }

      // Instrument dropped by Boss in Mazmorra (2,1)
      if (this.instrumentDrop && this.roomKey === '2,1') {
        if (Math.hypot(this.hero.x - this.instrumentDrop.x, this.hero.y - this.instrumentDrop.y) < 16) {
          this.instrumentDrop = null;
          this.hasInstrument = true;
          this.phase = 'TO_SUMMIT';
          this.itemGetType = 'instrument';
          this.itemGetTimer = 0.55;
          this.aiPath = [];
          this.aiTarget = null;
          return;
        }
      }

      // Summit Egg finale in Cima (2,0)
      if (this.phase === 'TO_SUMMIT' && this.roomKey === '2,0') {
        if (Math.hypot(this.hero.x - 8 * TILE, this.hero.y - 4.0 * TILE) < 18) {
          this.phase = 'FINALE';
          this.finaleTimer = 0;
          this.noteTimer = 0;
          this.hero.moving = false;
          this.hero.facing = 'up';
        }
      }
    }

    checkRoomTransition() {
      if (this.exitCooldown > 0) return;
      const room = ROOMS[this.roomKey];
      const h = this.hero;
      const col = Math.floor(h.x / TILE);
      const row = Math.floor(h.y / TILE);

      let exitDir = null;
      let nextKey = null;

      if (h.x >= PLAY_W - 8 && room.exits.E && room.exits.E.rows.includes(row)) {
        exitDir = 'E';
        nextKey = room.exits.E.target;
      } else if (h.x <= 8 && room.exits.W && room.exits.W.rows.includes(row)) {
        exitDir = 'W';
        nextKey = room.exits.W.target;
      } else if (h.y >= PLAY_H - 8 && room.exits.S && room.exits.S.cols.includes(col)) {
        exitDir = 'S';
        nextKey = room.exits.S.target;
      } else if (h.y <= 8 && room.exits.N && room.exits.N.cols.includes(col)) {
        exitDir = 'N';
        nextKey = room.exits.N.target;
      }

      if (exitDir && nextKey && ROOMS[nextKey]) {
        this.renderPlayfield(this.prevCtx);
        this.loadRoom(nextKey, exitDir);
        this.renderPlayfield(this.playCtx);
        this.transition = { dir: exitDir, t: 0 };
      }
    }

    // BFS shortest path treating slashable bushes as traversable so runner slices right through!
    findPath(startCol, startRow, goalCol, goalRow) {
      if (startCol === goalCol && startRow === goalRow) return [];
      const visited = new Set([`${startCol},${startRow}`]);
      const queue = [{ c: startCol, r: startRow, path: [] }];
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];

      while (queue.length > 0) {
        const cur = queue.shift();
        for (let i = 0; i < dirs.length; i += 1) {
          const nc = cur.c + dirs[i][0];
          const nr = cur.r + dirs[i][1];
          const id = `${nc},${nr}`;
          if (visited.has(id) || nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
          const tile = this.tileAt(nc, nr);
          const isGoal = nc === goalCol && nr === goalRow;
          const passable = this.isWalkableTile(nc, nr) || SLASHABLE.has(tile) || (isGoal && tile === 'X');
          if (!passable) continue;
          const nextPath = cur.path.concat([{ c: nc, r: nr }]);
          if (isGoal) return nextPath;
          visited.add(id);
          queue.push({ c: nc, r: nr, path: nextPath });
        }
      }
      return [];
    }

    chooseSpeedrunTarget() {
      const room = ROOMS[this.roomKey];
      const makeExitTarget = (dir) => {
        const info = room.exits[dir];
        if (!info) return null;
        if (dir === 'E') return { c: COLS - 1, r: info.rows[0], kind: 'exit', exitDir: 'E' };
        if (dir === 'W') return { c: 0, r: info.rows[0], kind: 'exit', exitDir: 'W' };
        if (dir === 'S') return { c: info.cols[Math.min(1, info.cols.length - 1)], r: ROWS - 1, kind: 'exit', exitDir: 'S' };
        if (dir === 'N') return { c: info.cols[0], r: 0, kind: 'exit', exitDir: 'N' };
        return null;
      };

      if (this.phase === 'GET_SWORD') {
        if (this.roomKey === '0,1') return { c: 11, r: 3, kind: 'goal' };
        return makeExitTarget(nextExitBetween(this.roomKey, '0,1'));
      }

      if (this.phase === 'GET_KEY') {
        if (this.roomKey === '1,0') return { c: 14, r: 3, kind: 'goal' };
        return makeExitTarget(nextExitBetween(this.roomKey, '1,0'));
      }

      if (this.phase === 'TO_DUNGEON') {
        if (this.roomKey === '2,1') {
          this.phase = 'BOSS_FIGHT';
        } else {
          return makeExitTarget(nextExitBetween(this.roomKey, '2,1'));
        }
      }

      if (this.phase === 'BOSS_FIGHT') {
        if (this.roomKey !== '2,1') {
          return makeExitTarget(nextExitBetween(this.roomKey, '2,1'));
        }
        if (this.boss && !this.boss.dead && this.boss.dyingTimer <= 0) {
          const tail = this.boss.segments[this.boss.segments.length - 1];
          const tgt = tail || this.boss;
          return {
            c: Math.max(1, Math.min(COLS - 2, Math.floor(tgt.x / TILE))),
            r: Math.max(1, Math.min(ROWS - 2, Math.floor(tgt.y / TILE))),
            kind: 'boss',
          };
        }
        return { c: 7, r: 4, kind: 'goal' };
      }

      if (this.phase === 'GET_INSTRUMENT') {
        if (this.instrumentDrop) {
          return {
            c: Math.floor(this.instrumentDrop.x / TILE),
            r: Math.floor(this.instrumentDrop.y / TILE),
            kind: 'goal',
          };
        }
        return { c: 7, r: 4, kind: 'goal' };
      }

      if (this.phase === 'TO_SUMMIT') {
        if (this.roomKey === '2,0') return { c: 7, r: 4, kind: 'goal' };
        return makeExitTarget(nextExitBetween(this.roomKey, '2,0'));
      }

      return { c: 7, r: 3, kind: 'goal' };
    }

    updateSpeedrunAi(dt) {
      this.aiRetargetTimer -= dt;

      // Occasional Roc's Feather speedrun micro-hop while sprinting outside boss
      if (this.hero.moving && this.phase !== 'BOSS_FIGHT') {
        this.hopTimer -= dt;
        if (this.hopTimer <= 0) {
          this.hopTimer = 1.6 + Math.random() * 1.4;
          this.triggerHop();
        }
      }

      // Running slash against nearby enemies / boss without stopping!
      for (let i = 0; i < this.enemies.length; i += 1) {
        const en = this.enemies[i];
        if (!en.dead && Math.hypot(en.x - this.hero.x, en.y - this.hero.y) < 24) {
          this.hero.facing =
            Math.abs(en.x - this.hero.x) >= Math.abs(en.y - this.hero.y)
              ? en.x >= this.hero.x
                ? 'right'
                : 'left'
              : en.y >= this.hero.y
                ? 'down'
                : 'up';
          this.triggerSlash();
        }
      }

      if (this.boss && !this.boss.dead && this.boss.dyingTimer <= 0 && this.roomKey === '2,1') {
        const tail = this.boss.segments[this.boss.segments.length - 1];
        const nearHead = Math.hypot(this.boss.x - this.hero.x, this.boss.y - this.hero.y) < 26;
        const nearTail = tail && Math.hypot(tail.x - this.hero.x, tail.y - this.hero.y) < 26;
        if (nearHead || nearTail) {
          const tgt = nearTail ? tail : this.boss;
          this.hero.facing =
            Math.abs(tgt.x - this.hero.x) >= Math.abs(tgt.y - this.hero.y)
              ? tgt.x >= this.hero.x
                ? 'right'
                : 'left'
              : tgt.y >= this.hero.y
                ? 'down'
                : 'up';
          this.triggerSlash();
        }
      }

      // Anti-stuck safeguard
      if (Math.hypot(this.hero.x - this.aiLastX, this.hero.y - this.aiLastY) < 0.15) {
        this.aiStuckTimer += dt;
        if (this.aiStuckTimer > 0.9) {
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

      const shouldRepath = !this.aiTarget || this.aiRetargetTimer <= 0 || (this.aiPath.length === 0 && this.aiTarget.kind !== 'exit');
      if (shouldRepath) {
        this.aiTarget = this.chooseSpeedrunTarget();
        if (this.aiTarget) {
          this.aiPath = this.findPath(
            Math.floor(this.hero.x / TILE),
            Math.floor(this.hero.y / TILE),
            this.aiTarget.c,
            this.aiTarget.r
          );
          this.aiRetargetTimer =
            this.aiTarget.kind === 'boss' ? 0.25 : this.aiTarget.kind === 'exit' ? 8.0 : 1.8;
        }
      }

      // Exit off screen edge once standing on the exit tile
      if (this.aiTarget && this.aiTarget.kind === 'exit' && this.aiPath.length === 0) {
        const dirName =
          this.aiTarget.exitDir === 'E'
            ? 'right'
            : this.aiTarget.exitDir === 'W'
              ? 'left'
              : this.aiTarget.exitDir === 'S'
                ? 'down'
                : 'up';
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

      if (SLASHABLE.has(this.tileAt(next.c, next.r)) && dist < 19) {
        this.hero.facing =
          Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'down' : 'up';
        this.triggerSlash();
      }

      if (dist < 3.0) {
        this.aiPath.shift();
        return;
      }

      this.hero.facing =
        Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';

      const step = Math.min(dist, this.currentSpeed() * dt);
      this.moveHeroBy((dx / dist) * step, (dy / dist) * step);
      this.hero.moving = true;
    }

    updateBoss(dt) {
      const boss = this.boss;
      if (!boss || boss.dead) return;
      boss.flash = Math.max(0, boss.flash - dt);
      boss.hitCooldown = Math.max(0, boss.hitCooldown - dt);

      if (boss.dyingTimer > 0) {
        boss.dyingTimer -= dt;
        const expectedPuffs = Math.floor((1.1 - boss.dyingTimer) / 0.16);
        if (expectedPuffs > boss.puffIndex) {
          boss.puffIndex = expectedPuffs;
          const seg = boss.segments[Math.min(boss.segments.length - 1, expectedPuffs % boss.segments.length)] || boss;
          this.effects.push({ type: 'puff', x: seg.x, y: seg.y, vx: 0, vy: 0, life: 0.36, maxLife: 0.36 });
        }
        if (boss.dyingTimer <= 0) {
          boss.dead = true;
          this.instrumentDrop = { x: 7.5 * TILE, y: 4.0 * TILE };
          this.phase = 'GET_INSTRUMENT';
          this.aiPath = [];
          this.aiTarget = null;
          this.rupees = Math.min(999, this.rupees + 50);
          for (let i = 0; i < 6; i += 1) {
            this.effects.push({
              type: 'sparkle',
              x: 7.5 * TILE + (Math.random() - 0.5) * 28,
              y: 4.0 * TILE + (Math.random() - 0.5) * 24,
              vx: 0,
              vy: -14,
              life: 0.48,
              maxLife: 0.48,
            });
          }
        }
        return;
      }

      // Winding Moldorm motion inside arena bounds
      boss.turnTimer -= dt;
      if (boss.turnTimer <= 0) {
        boss.turnTimer = 0.35 + Math.random() * 0.5;
        boss.angle += (Math.random() - 0.5) * 2.2;
      }

      const nx = boss.x + Math.cos(boss.angle) * boss.speed * dt;
      const ny = boss.y + Math.sin(boss.angle) * boss.speed * dt;
      if (nx < 34 || nx > PLAY_W - 34) {
        boss.angle = Math.PI - boss.angle;
      } else {
        boss.x = nx;
      }
      if (ny < 30 || ny > PLAY_H - 30) {
        boss.angle = -boss.angle;
      } else {
        boss.y = ny;
      }

      boss.history.unshift({ x: boss.x, y: boss.y });
      if (boss.history.length > 50) boss.history.pop();
      for (let i = 0; i < boss.segments.length; i += 1) {
        const idx = Math.min(boss.history.length - 1, (i + 1) * 7);
        boss.segments[i].x = boss.history[idx].x;
        boss.segments[i].y = boss.history[idx].y;
      }
    }

    updateEnemies(dt) {
      for (let i = 0; i < this.enemies.length; i += 1) {
        const en = this.enemies[i];
        if (en.dead) continue;
        en.flash = Math.max(0, en.flash - dt);

        if (en.kbTimer > 0) {
          en.kbTimer -= dt;
          const nx = en.x + en.kbX * dt;
          const ny = en.y + en.kbY * dt;
          if (!this.isSolidWorldPos(nx, ny)) {
            en.x = Math.max(10, Math.min(PLAY_W - 10, nx));
            en.y = Math.max(10, Math.min(PLAY_H - 10, ny));
          }
          continue;
        }

        en.timer -= dt;
        if (en.timer <= 0) {
          en.timer = 0.7 + Math.random() * 1.1;
          const speed = en.type === 'crab' ? 24 : en.type === 'guard' ? 20 : 14;
          const angle = Math.random() * Math.PI * 2;
          en.vx = Math.cos(angle) * speed;
          en.vy = en.type === 'crab' ? Math.sin(angle) * speed * 0.35 : Math.sin(angle) * speed;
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

        if (en.type === 'beetle') {
          en.shootTimer -= dt;
          if (en.shootTimer <= 0) {
            en.shootTimer = 3.2 + Math.random() * 2.0;
            const ang = Math.atan2(this.hero.y - en.y, this.hero.x - en.x);
            this.projectiles.push({ x: en.x, y: en.y, vx: Math.cos(ang) * 52, vy: Math.sin(ang) * 52, life: 2.0 });
          }
        }
      }
    }

    updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        if (pr.life <= 0 || pr.x < 0 || pr.x > PLAY_W || pr.y < 0 || pr.y > PLAY_H) {
          this.projectiles.splice(i, 1);
        }
      }
    }

    updateCritters(dt) {
      for (let i = 0; i < this.critters.length; i += 1) {
        const cr = this.critters[i];
        if (cr.type === 'cucco') {
          cr.timer -= dt;
          if (cr.timer <= 0) {
            cr.timer = 1.0 + Math.random() * 1.4;
            cr.vx = (Math.random() - 0.5) * 20;
            cr.vy = (Math.random() - 0.5) * 14;
            cr.facing = cr.vx >= 0 ? 1 : -1;
          }
          cr.hop = Math.abs(Math.sin(this.time * 7)) * 2.2;
          const nx = cr.x + cr.vx * dt;
          const ny = cr.y + cr.vy * dt;
          if (!this.isSolidWorldPos(nx, ny)) {
            cr.x = nx;
            cr.y = ny;
          }
        } else if (cr.type === 'butterfly') {
          cr.x = cr.baseX + Math.sin(this.time * 1.7 + cr.phase) * 14;
          cr.y = cr.baseY + Math.cos(this.time * 2.3 + cr.phase) * 8;
        } else if (cr.type === 'seagull') {
          cr.x += cr.speed * dt;
          cr.y += Math.sin(this.time * 1.4 + cr.phase) * 6 * dt;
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
          if (d.type === 'heart') this.hearts = Math.min(5, this.hearts + 1);
          else if (d.type === 'rupeeBlue') this.rupees = Math.min(999, this.rupees + 5);
          else this.rupees = Math.min(999, this.rupees + 1);
          this.effects.push({ type: 'sparkle', x: d.x, y: d.y - 3, vx: 0, vy: -12, life: 0.34, maxLife: 0.34 });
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
      for (let r = 0; r < ROWS; r += 1) {
        for (let c = 0; c < COLS; c += 1) {
          drawTile(ctx, this.grid[r][c], c, r, this.time, this);
        }
      }

      if (this.roomKey === '2,0') {
        const crackPhase = this.phase === 'FINALE' ? Math.min(1, this.finaleTimer / 2.2) : 0;
        drawWindFishEgg(ctx, this.time, crackPhase);
      }
      if (this.roomKey === '0,1' && !this.hasSword) {
        drawBeachSword(ctx, 11.5 * TILE, 3.5 * TILE, this.time);
      }
      if (this.roomKey === '2,1' && this.instrumentDrop) {
        drawInstrument(ctx, this.instrumentDrop.x, this.instrumentDrop.y, this.time);
      }

      for (let i = 0; i < this.drops.length; i += 1) {
        drawDrop(ctx, this.drops[i], this.time);
      }

      const drawables = [];
      for (let i = 0; i < this.critters.length; i += 1) {
        const cr = this.critters[i];
        if (cr.type !== 'seagull' && cr.type !== 'butterfly') {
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

      for (let i = 0; i < this.projectiles.length; i += 1) {
        const pr = this.projectiles[i];
        pxRect(ctx, pr.x - 2, pr.y - 2, 4, 4, PAL.ink);
        pxRect(ctx, pr.x - 1, pr.y - 1, 2, 2, '#f4c869');
      }
      for (let i = 0; i < this.effects.length; i += 1) {
        drawEffect(ctx, this.effects[i]);
      }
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
          const shift = Math.round(e * PLAY_W);
          bCtx.drawImage(this.prevCanvas, -shift, 0);
          bCtx.drawImage(this.playCanvas, PLAY_W - shift, 0);
        } else if (dir === 'W') {
          const shift = Math.round(e * PLAY_W);
          bCtx.drawImage(this.prevCanvas, shift, 0);
          bCtx.drawImage(this.playCanvas, -PLAY_W + shift, 0);
        } else if (dir === 'S') {
          const shift = Math.round(e * PLAY_H);
          bCtx.drawImage(this.prevCanvas, 0, -shift);
          bCtx.drawImage(this.playCanvas, 0, PLAY_H - shift);
        } else {
          const shift = Math.round(e * PLAY_H);
          bCtx.drawImage(this.prevCanvas, 0, shift);
          bCtx.drawImage(this.playCanvas, 0, -PLAY_H + shift);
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
        const heroNorm = Math.max(0, Math.min(1, this.hero.x / PLAY_W));
        drawX = Math.max(width - drawW, Math.min(0, width * 0.5 - heroNorm * drawW));
      }

      ctx.drawImage(
        this.bufferCanvas,
        0,
        0,
        BUF_W,
        BUF_H,
        Math.round(drawX),
        Math.round(drawY),
        Math.round(drawW),
        Math.round(drawH)
      );

      if (!isAwake) {
        ctx.fillStyle = 'rgba(4, 6, 13, 0.52)';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    }
  }

  window.AlwaysOnIsland = { IslandWorld };
})();
