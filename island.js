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
  const TRANSITION_SEC = 0.55;
  const MANUAL_TIMEOUT_SEC = 6.0;

  const WALKABLE = new Set(['G', 'F', 'P', 'S', 'B', 'D', 'h']);
  const SLASHABLE = new Set(['H']);

  // Crisp 3x5 bitmap font for the classic GBC bottom status bar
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

  // GBC Link's Awakening DX inspired warm sunlit palette
  const PAL = {
    ink: '#1d2229',
    grass1: '#6cc83f',
    grass2: '#5ab432',
    grassHi: '#8ee05c',
    grassDark: '#3f8a24',
    path1: '#e6c57a',
    path2: '#cfa95e',
    pathDark: '#a98443',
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
    cream: '#f4ead2',
    heart: '#e63946',
    heartHi: '#ff8a95',
    rupeeGreen: '#31d66e',
    rupeeBlue: '#3b9eff',
  };

  // Interconnected 2x2 Koholint-inspired island (all shared edges verified)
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
      landmarks: [
        { x: 5.5, y: 3.5 },
        { x: 3.5, y: 2.5 },
        { x: 12.5, y: 2.5 },
      ],
      spawnEnemies() {
        return [];
      },
      spawnCritters() {
        return [
          { type: 'cucco', x: 132, y: 74, homeX: 132, homeY: 74, timer: 0.8, vx: 0, vy: 0, hop: 0, facing: -1 },
          { type: 'npc', x: 48, y: 76, phase: 0, facing: 1 },
          { type: 'butterfly', x: 108, y: 36, baseX: 108, baseY: 36, phase: 0.4, color: '#fff3a1' },
          { type: 'butterfly', x: 196, y: 82, baseX: 196, baseY: 82, phase: 2.1, color: '#8ef0ff' },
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
      landmarks: [
        { x: 4.5, y: 2.5 },
        { x: 11.5, y: 3.5 },
        { x: 14.2, y: 2.9 },
      ],
      spawnEnemies() {
        return [
          createEnemy('slime', 92, 60),
          createEnemy('beetle', 142, 46),
        ];
      },
      spawnCritters() {
        return [
          { type: 'butterfly', x: 74, y: 40, baseX: 74, baseY: 40, phase: 1.2, color: '#ffa8d8' },
          { type: 'butterfly', x: 222, y: 66, baseX: 222, baseY: 66, phase: 3.5, color: '#fff3a1' },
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
      landmarks: [
        { x: 5.5, y: 5.5 },
        { x: 11.5, y: 3.5 },
      ],
      spawnEnemies() {
        return [
          createEnemy('crab', 166, 48),
          createEnemy('crab', 112, 62),
        ];
      },
      spawnCritters() {
        return [
          { type: 'seagull', x: 40, y: 26, speed: 18, phase: 0.2 },
          { type: 'seagull', x: 184, y: 54, speed: 14, phase: 2.7 },
        ];
      },
    },
    '1,1': {
      name: 'RUINAS',
      map: [
        'TTKKKKGPPGGKKKKT',
        'TFGFFGGPPGIPEGKT',
        'PPPPPPPPPPPPPGFT',
        'PPPPPPPPPPPPPHGT',
        'TFGHHGGGGFGGHGGT',
        'TGGGNNGFFIGGGIGT',
        'TFFGNNGGGFHGFFHT',
        'TTTTTTTTTTTTTTTT',
      ],
      exits: {
        N: { target: '1,0', cols: [7, 8] },
        W: { target: '0,1', rows: [2, 3] },
      },
      landmarks: [
        { x: 11.5, y: 2.5 },
        { x: 7.5, y: 4.5 },
      ],
      spawnEnemies() {
        return [
          createEnemy('slime', 102, 54),
          createEnemy('guard', 180, 48),
        ];
      },
      spawnCritters() {
        return [
          { type: 'butterfly', x: 146, y: 92, baseX: 146, baseY: 92, phase: 0.9, color: '#9bf6ff' },
          { type: 'butterfly', x: 88, y: 80, baseX: 88, baseY: 80, phase: 4.1, color: '#ffe599' },
        ];
      },
    },
  };

  function createEnemy(type, x, y) {
    const base = {
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      homeX: x,
      homeY: y,
      hp: type === 'guard' ? 3 : type === 'crab' || type === 'beetle' ? 2 : 1,
      flash: 0,
      kbX: 0,
      kbY: 0,
      kbTimer: 0,
      timer: 0.6 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      facing: 'down',
      dead: false,
      shootTimer: 2.2 + Math.random() * 1.8,
    };
    return base;
  }

  // Integer pixel helpers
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

  function oppositeDir(dir) {
    if (dir === 'N') return 'S';
    if (dir === 'S') return 'N';
    if (dir === 'E') return 'W';
    if (dir === 'W') return 'E';
    return null;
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

  // ---------------------------------------------------------------------------
  // Tile renderer (16x16 logical pixel tiles)
  // ---------------------------------------------------------------------------
  function drawTile(ctx, code, col, row, time) {
    const x = col * TILE;
    const y = row * TILE;
    const hash = (col * 37 + row * 17) & 7;

    // Base ground first for overlay tiles
    const sandyBase = code === 'M' || code === 'D' || code === 'U';
    if (code === 'S' || code === 'M') {
      drawSandTile(ctx, x, y, hash);
    } else if (code === 'P' || code === 'V') {
      drawPathTile(ctx, x, y, hash);
    } else if (code === 'W' || code === 'L' || code === 'N' || code === 'U' || code === 'B' || code === 'D') {
      drawWaterTile(ctx, x, y, time, code === 'L' || code === 'N');
    } else if (!sandyBase) {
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
        drawPillar(ctx, x, y, row === 1, time);
        break;
      case 'E':
        drawDungeonPortal(ctx, x, y, time);
        break;
      case 'V':
        drawWeathervane(ctx, x, y, time);
        break;
      case 'Q':
        drawOwlStatue(ctx, x, y);
        break;
      case 'X':
        drawChest(ctx, x, y);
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

  function drawWaterTile(ctx, x, y, time, isRiver) {
    const wave = Math.floor(time * 2.5) % 2;
    pxRect(ctx, x, y, 16, 16, PAL.water1);
    const shift = isRiver ? (Math.floor(time * 12) % 8) : (wave * 2);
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
    // Ground shadow
    pxRect(ctx, x + 2, y + 13, 12, 3, PAL.grassDark);
    // Trunk
    pxRect(ctx, x + 5, y + 10, 6, 5, PAL.trunk);
    pxRect(ctx, x + 5, y + 10, 2, 5, PAL.trunkDark);
    // Lush rounded canopy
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
    // Curved trunk
    pxRect(ctx, x + 7, y + 10, 3, 4, PAL.wood2);
    pxRect(ctx, x + 6, y + 6, 3, 5, PAL.wood1);
    pxRect(ctx, x + 7 + sway, y + 4, 3, 3, PAL.woodHi);
    // Fronds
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
    // Shingles
    pxRect(ctx, x + 2, y + 7, 4, 1, PAL.roof2);
    pxRect(ctx, x + 9, y + 7, 4, 1, PAL.roof2);
    pxRect(ctx, x + 5, y + 11, 5, 1, PAL.roofHi);
    pxRect(ctx, x, y + 14, 16, 2, PAL.ink);
  }

  function drawCottageWall(ctx, x, y) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y, 14, 15, PAL.wall1);
    pxRect(ctx, x + 1, y + 12, 14, 3, PAL.wall2);
    // Window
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

  function drawDungeonPortal(ctx, x, y, time) {
    pxRect(ctx, x, y, 16, 16, PAL.ink);
    pxRect(ctx, x + 1, y + 1, 14, 14, PAL.stone2);
    pxRect(ctx, x + 2, y + 1, 12, 3, PAL.stoneHi);
    pxRect(ctx, x + 3, y + 5, 10, 11, '#090d14');
    // Mysterious pulsing glyph
    const glow = Math.sin(time * 3.2) > 0 ? '#00f0ff' : '#39ffb6';
    pxRect(ctx, x + 7, y + 7, 2, 2, glow);
    pxRect(ctx, x + 6, y + 9, 4, 1, glow);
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

  function drawChest(ctx, x, y) {
    pxRect(ctx, x + 2, y + 12, 12, 3, PAL.grassDark);
    pxRect(ctx, x + 2, y + 4, 12, 10, PAL.ink);
    pxRect(ctx, x + 3, y + 5, 10, 4, PAL.woodHi);
    pxRect(ctx, x + 3, y + 9, 10, 4, PAL.wood1);
    pxRect(ctx, x + 3, y + 8, 10, 1, PAL.gold);
    pxRect(ctx, x + 7, y + 7, 2, 3, PAL.gold);
  }

  // ---------------------------------------------------------------------------
  // Entity & hero pixel sprites
  // ---------------------------------------------------------------------------
  function drawHero(ctx, hero, time) {
    const x = Math.round(hero.x - 8);
    const y = Math.round(hero.y - 10);
    const step = hero.moving ? (Math.floor(time * 9) % 2) : 0;

    // Ground shadow
    pxRect(ctx, x + 3, y + 13, 10, 3, 'rgba(0,0,0,0.28)');

    // Sword behind hero during up-slash
    if (hero.slashTimer > 0 && hero.facing === 'up') {
      drawSwordSlash(ctx, hero);
    }

    // Boots
    pxRect(ctx, x + 4, y + 12 - step, 3, 3, PAL.boot);
    pxRect(ctx, x + 9, y + 12 - (1 - step) * (hero.moving ? 1 : 0), 3, 3, PAL.boot);

    // Tunic & outline
    pxRect(ctx, x + 3, y + 7, 10, 6, PAL.ink);
    pxRect(ctx, x + 4, y + 8, 8, 4, PAL.heroGreen);
    pxRect(ctx, x + 4, y + 10, 8, 1, PAL.boot); // belt
    pxRect(ctx, x + 7, y + 10, 2, 1, PAL.gold); // buckle

    // Head
    pxRect(ctx, x + 3, y + 2, 10, 6, PAL.ink);
    if (hero.facing === 'up') {
      pxRect(ctx, x + 4, y + 3, 8, 5, PAL.heroDark);
      pxRect(ctx, x + 5, y + 1, 6, 4, PAL.heroGreen);
      pxRect(ctx, x + 6, y, 4, 2, PAL.heroHi);
    } else {
      // Face & golden hair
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
      // Pointed emerald cap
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

    // Small classic shield on off-hand side
    if (hero.facing === 'down' || hero.facing === 'left') {
      pxRect(ctx, x + 11, y + 8, 4, 5, PAL.ink);
      pxRect(ctx, x + 12, y + 9, 2, 3, PAL.steel);
      pxRect(ctx, x + 12, y + 9, 2, 1, PAL.gold);
    } else if (hero.facing === 'right') {
      pxRect(ctx, x + 1, y + 8, 4, 5, PAL.ink);
      pxRect(ctx, x + 2, y + 9, 2, 3, PAL.steel);
      pxRect(ctx, x + 2, y + 9, 2, 1, PAL.gold);
    }

    // Sword slash in front
    if (hero.slashTimer > 0 && hero.facing !== 'up') {
      drawSwordSlash(ctx, hero);
    }
  }

  function drawSwordSlash(ctx, hero) {
    const progress = 1 - hero.slashTimer / 0.2;
    const cx = Math.round(hero.x);
    const cy = Math.round(hero.y);
    const { dx, dy } = dirVec(hero.facing);
    const bx = cx + dx * 11;
    const by = cy + dy * 11;

    // Sweeping white-cyan arc trail
    const sweep = Math.round((progress - 0.5) * 14);
    const ax = bx + (dy !== 0 ? sweep : 0);
    const ay = by + (dx !== 0 ? sweep : 0);
    pxRect(ctx, ax - 3, ay - 3, 6, 6, '#ffffff');
    pxRect(ctx, ax - 2, ay - 2, 4, 4, '#9ef8ff');

    // Steel blade
    if (dx !== 0) {
      pxRect(ctx, Math.min(cx, bx) + (dx > 0 ? 4 : -4), cy - 1, 12, 3, PAL.steelEdge);
      pxRect(ctx, Math.min(cx, bx) + (dx > 0 ? 5 : -3), cy, 10, 1, PAL.steel);
    } else {
      pxRect(ctx, cx - 1, Math.min(cy, by) + (dy > 0 ? 4 : -4), 3, 12, PAL.steelEdge);
      pxRect(ctx, cx, Math.min(cy, by) + (dy > 0 ? 5 : -3), 1, 10, PAL.steel);
    }
  }

  function drawEnemy(ctx, en, time) {
    const x = Math.round(en.x - 7);
    const y = Math.round(en.y - 8);
    const flash = en.flash > 0;

    // Shadow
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
      // Ruins spear guard
      const step = Math.floor(time * 6 + en.phase) % 2;
      pxRect(ctx, x + 3, y + 10 - step, 3, 3, PAL.boot);
      pxRect(ctx, x + 8, y + 10, 3, 3, PAL.boot);
      pxRect(ctx, x + 2, y + 2, 10, 9, PAL.ink);
      pxRect(ctx, x + 3, y + 3, 8, 7, flash ? '#ffffff' : '#c93a4c');
      pxRect(ctx, x + 4, y + 4, 6, 2, flash ? '#ffffff' : '#ff7b89');
      pxRect(ctx, x + 5, y + 6, 1, 2, '#fff');
      pxRect(ctx, x + 8, y + 6, 1, 2, '#fff');
      // Tiny spear tip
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
      const r = Math.round(3 + p * 5);
      const alpha = 1 - p;
      ctx.globalAlpha = alpha;
      pxRect(ctx, fx.x - r, fx.y - r + 1, r * 2, r * 2 - 2, '#ffffff');
      pxRect(ctx, fx.x - r + 1, fx.y - r, r * 2 - 2, r * 2, '#d8f4ff');
      ctx.globalAlpha = 1;
    } else if (fx.type === 'leaf') {
      pxRect(ctx, fx.x, fx.y, 2, 2, p < 0.5 ? PAL.treeHi : PAL.treeMid);
    } else if (fx.type === 'sparkle') {
      ctx.globalAlpha = 1 - p;
      pxRect(ctx, fx.x - 1, fx.y - 3, 2, 6, '#fff7a8');
      pxRect(ctx, fx.x - 3, fx.y - 1, 6, 2, '#fff7a8');
      ctx.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------------------
  // Classic 256x16 GBC Bottom Status Bar
  // ---------------------------------------------------------------------------
  function drawStatusBar(ctx, world) {
    const y0 = PLAY_H;
    pxRect(ctx, 0, y0, BUF_W, HUD_H, PAL.cream);
    pxRect(ctx, 0, y0, BUF_W, 2, PAL.ink);

    // [B] Sword slot
    pxRect(ctx, 6, y0 + 4, 24, 10, PAL.ink);
    pxRect(ctx, 7, y0 + 5, 22, 8, '#fff9eb');
    drawBitmapText(ctx, 'B', 9, y0 + 7, PAL.ink);
    // Tiny sword icon
    pxRect(ctx, 18, y0 + 6, 2, 5, PAL.steelEdge);
    pxRect(ctx, 17, y0 + 10, 4, 1, PAL.gold);

    // [A] Shield slot
    pxRect(ctx, 34, y0 + 4, 24, 10, PAL.ink);
    pxRect(ctx, 35, y0 + 5, 22, 8, '#fff9eb');
    drawBitmapText(ctx, 'A', 37, y0 + 7, PAL.ink);
    // Tiny shield icon
    pxRect(ctx, 47, y0 + 6, 5, 6, PAL.ink);
    pxRect(ctx, 48, y0 + 7, 3, 4, PAL.steel);
    pxRect(ctx, 48, y0 + 7, 3, 1, PAL.gold);

    // Rupee counter
    pxRect(ctx, 76, y0 + 6, 5, 7, PAL.ink);
    pxRect(ctx, 77, y0 + 7, 3, 5, PAL.rupeeGreen);
    const rupeeStr = String(Math.min(999, world.rupees)).padStart(3, '0');
    drawBitmapText(ctx, rupeeStr, 84, y0 + 7, PAL.ink);

    // 5 pixel hearts (classic scalloped heart shape)
    const heartRows = [
      '0110110',
      '1221221',
      '1222221',
      '0122210',
      '0012100',
      '0001000',
    ];
    for (let i = 0; i < 5; i += 1) {
      const hx = 114 + i * 10;
      const hy = y0 + 6;
      const full = i < world.hearts;
      for (let r = 0; r < heartRows.length; r += 1) {
        for (let c = 0; c < heartRows[r].length; c += 1) {
          const ch = heartRows[r][c];
          if (ch === '1') {
            pxRect(ctx, hx + c, hy + r, 1, 1, PAL.ink);
          } else if (ch === '2') {
            pxRect(ctx, hx + c, hy + r, 1, 1, full ? PAL.heart : '#d8cdb5');
          }
        }
      }
      if (full) pxRect(ctx, hx + 1, hy + 1, 1, 1, PAL.heartHi);
    }

    // Current room name miniature tag (bitmap only letters? Keep simple pixel blocks + minimap!)
    // Tiny 2x2 Koholint minimap on the right
    const mx = 224;
    const my = y0 + 4;
    pxRect(ctx, mx - 2, my - 1, 24, 11, PAL.ink);
    pxRect(ctx, mx - 1, my, 22, 9, '#93c8df');
    const blink = Math.floor(world.time * 4) % 2 === 0;
    for (let ry = 0; ry < 2; ry += 1) {
      for (let rx = 0; rx < 2; rx += 1) {
        const key = `${rx},${ry}`;
        const current = key === world.roomKey;
        pxRect(ctx, mx + rx * 11, my + ry * 5, 9, 4, current ? '#56b541' : '#c9d7aa');
        if (current && blink) {
          pxRect(ctx, mx + rx * 11 + 3, my + ry * 5 + 1, 3, 2, '#ff2e4c');
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // IslandWorld — complete live gameplay simulation + renderer
  // ---------------------------------------------------------------------------
  class IslandWorld {
    constructor(options) {
      const opts = options || {};
      this.compact = Boolean(opts.compact);
      this.time = 0;
      this.roomKey = '0,0';
      this.lastExitFrom = null;
      this.grid = [];
      this.enemies = [];
      this.critters = [];
      this.drops = [];
      this.projectiles = [];
      this.effects = [];

      this.hero = {
        x: 7.5 * TILE,
        y: 3.5 * TILE,
        facing: 'down',
        moving: false,
        slashTimer: 0,
        slashCooldown: 0,
        invulnTimer: 0,
        speed: 44,
      };
      this.rupees = 12;
      this.hearts = 5;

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

      // Room transition state
      this.transition = null; // { dir, t }
      this.exitCooldown = 0.8;

      // Autonomous AI state
      this.aiPath = [];
      this.aiTarget = null;
      this.aiRetargetTimer = 0;
      this.aiPauseTimer = 0;
      this.aiRoomTimer = 10 + Math.random() * 4;
      this.aiStuckTimer = 0;
      this.aiLastX = this.hero.x;
      this.aiLastY = this.hero.y;

      // Optional manual control state
      this.manualTimer = 0;
      this.heldDirs = new Set();

      this.loadRoom('0,0', null);
      this.renderPlayfield(this.playCtx);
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
      this.aiRetargetTimer = 0.2;
      this.aiRoomTimer = 9.5 + Math.random() * 5;
      this.exitCooldown = 0.9;

      if (enterDir === 'E') {
        this.hero.x = 12;
        this.hero.facing = 'right';
      } else if (enterDir === 'W') {
        this.hero.x = PLAY_W - 12;
        this.hero.facing = 'left';
      } else if (enterDir === 'S') {
        this.hero.y = 14;
        this.hero.facing = 'down';
      } else if (enterDir === 'N') {
        this.hero.y = PLAY_H - 12;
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
        const col = Math.floor(corners[i][0] / TILE);
        const row = Math.floor(corners[i][1] / TILE);
        if (!this.isWalkableTile(col, row)) {
          return true;
        }
      }
      return false;
    }

    handleInput(action, dirOrDown, downFlag) {
      const wasManual = this.manualTimer > 0;
      this.manualTimer = MANUAL_TIMEOUT_SEC;

      if (action === 'key') {
        if (downFlag) this.heldDirs.add(dirOrDown);
        else this.heldDirs.delete(dirOrDown);
      } else if (action === 'slash') {
        this.triggerSlash();
      } else if (action === 'clear') {
        this.heldDirs.clear();
        return false;
      }

      return !wasManual;
    }

    triggerSlash() {
      if (this.hero.slashCooldown > 0 || this.transition) return;
      this.hero.slashTimer = 0.2;
      this.hero.slashCooldown = 0.34;
      this.checkSwordHits();
    }

    checkSwordHits() {
      const { dx, dy } = dirVec(this.hero.facing);
      const sx = this.hero.x + dx * 13;
      const sy = this.hero.y + dy * 13;

      // Cut bushes in front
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
            vx: (i % 2 === 0 ? -1 : 1) * (16 + Math.random() * 14),
            vy: (i < 2 ? -1 : 1) * (12 + Math.random() * 14),
            life: 0.42,
            maxLife: 0.42,
          });
        }
        if (Math.random() < 0.6) {
          this.spawnDrop(bx, by, Math.random() < 0.25 && this.hearts < 5 ? 'heart' : 'rupeeGreen');
        }
      }

      // Hit enemies
      for (let i = 0; i < this.enemies.length; i += 1) {
        const en = this.enemies[i];
        if (en.dead) continue;
        const dist = Math.hypot(en.x - sx, en.y - sy);
        if (dist < 15) {
          en.hp -= 1;
          en.flash = 0.16;
          const angle = Math.atan2(en.y - this.hero.y, en.x - this.hero.x);
          en.kbX = Math.cos(angle) * 65;
          en.kbY = Math.sin(angle) * 65;
          en.kbTimer = 0.16;
          if (en.hp <= 0) {
            en.dead = true;
            this.effects.push({
              type: 'puff',
              x: en.x,
              y: en.y,
              vx: 0,
              vy: 0,
              life: 0.34,
              maxLife: 0.34,
            });
            if (Math.random() < 0.85) {
              const r = Math.random();
              const type = r < 0.32 && this.hearts < 5 ? 'heart' : r < 0.72 ? 'rupeeGreen' : 'rupeeBlue';
              this.spawnDrop(en.x, en.y, type);
            }
          }
        }
      }
    }

    spawnDrop(x, y, type) {
      this.drops.push({ x, y, type, phase: Math.random() * Math.PI * 2, life: 12 });
    }

    update(dt, isAwake) {
      if (!isAwake) return;
      const safeDt = Math.min(Math.max(dt, 0.001), 0.06);
      this.time += safeDt;

      // Active room-scroll transition (freezes gameplay like Link's Awakening)
      if (this.transition) {
        this.transition.t += safeDt / TRANSITION_SEC;
        if (this.transition.t >= 1) {
          this.transition = null;
        }
        return;
      }

      this.exitCooldown = Math.max(0, this.exitCooldown - safeDt);
      this.hero.slashTimer = Math.max(0, this.hero.slashTimer - safeDt);
      this.hero.slashCooldown = Math.max(0, this.hero.slashCooldown - safeDt);
      this.hero.invulnTimer = Math.max(0, this.hero.invulnTimer - safeDt);

      // Update manual vs autonomous control
      if (this.manualTimer > 0) {
        this.manualTimer = Math.max(0, this.manualTimer - safeDt);
        this.updateManualHero(safeDt);
      } else {
        this.updateAiHero(safeDt);
      }

      this.checkRoomTransition();
      this.updateEnemies(safeDt);
      this.updateProjectiles(safeDt);
      this.updateCritters(safeDt);
      this.updateDrops(safeDt);
      this.updateEffects(safeDt);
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

      if (Math.abs(dx) >= Math.abs(dy)) {
        this.hero.facing = dx > 0 ? 'right' : 'left';
      } else {
        this.hero.facing = dy > 0 ? 'down' : 'up';
      }

      const len = Math.hypot(dx, dy);
      this.moveHeroBy((dx / len) * this.hero.speed * dt, (dy / len) * this.hero.speed * dt);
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
        this.lastExitFrom = oppositeDir(exitDir);
        this.loadRoom(nextKey, exitDir);
        this.renderPlayfield(this.playCtx);
        this.transition = { dir: exitDir, t: 0 };
      }
    }

    // BFS shortest path on the 16x8 tile grid
    findPath(startCol, startRow, goalCol, goalRow, allowSlashGoal) {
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
          const isGoal = nc === goalCol && nr === goalRow;
          const canStep =
            this.isWalkableTile(nc, nr) || (allowSlashGoal && isGoal && SLASHABLE.has(this.tileAt(nc, nr)));
          if (!canStep) continue;
          const nextPath = cur.path.concat([{ c: nc, r: nr }]);
          if (isGoal) return nextPath;
          visited.add(id);
          queue.push({ c: nc, r: nr, path: nextPath });
        }
      }
      return [];
    }

    chooseAiTarget() {
      const hc = Math.floor(this.hero.x / TILE);
      const hr = Math.floor(this.hero.y / TILE);
      const room = ROOMS[this.roomKey];

      // 1. Collect dropped rupees or hearts
      if (this.drops.length > 0) {
        const d = this.drops[0];
        return { c: Math.floor(d.x / TILE), r: Math.floor(d.y / TILE), kind: 'drop' };
      }

      // 2. Engage nearest living enemy
      let nearest = null;
      let bestDist = Infinity;
      for (let i = 0; i < this.enemies.length; i += 1) {
        const en = this.enemies[i];
        if (en.dead) continue;
        const d = Math.hypot(en.x - this.hero.x, en.y - this.hero.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = en;
        }
      }
      if (nearest && this.aiRoomTimer > 2.2) {
        return { c: Math.floor(nearest.x / TILE), r: Math.floor(nearest.y / TILE), kind: 'enemy' };
      }

      // 3. Tour to a neighbor room after visiting for a while (avoid immediate backtrack)
      if (this.aiRoomTimer <= 0) {
        const exitKeys = Object.keys(room.exits);
        const candidates = exitKeys.filter((k) => k !== this.lastExitFrom);
        const pickDir =
          candidates.length > 0
            ? candidates[Math.floor(Math.random() * candidates.length)]
            : exitKeys[Math.floor(Math.random() * exitKeys.length)];
        const info = room.exits[pickDir];
        let tc = hc;
        let tr = hr;
        if (pickDir === 'E') {
          tc = COLS - 1;
          tr = info.rows[Math.floor(Math.random() * info.rows.length)];
        } else if (pickDir === 'W') {
          tc = 0;
          tr = info.rows[Math.floor(Math.random() * info.rows.length)];
        } else if (pickDir === 'S') {
          tc = info.cols[Math.floor(Math.random() * info.cols.length)];
          tr = ROWS - 1;
        } else if (pickDir === 'N') {
          tc = info.cols[Math.floor(Math.random() * info.cols.length)];
          tr = 0;
        }
        return { c: tc, r: tr, kind: 'exit', exitDir: pickDir };
      }

      // 4. Trim an occasional bush for fun & drops
      if (Math.random() < 0.45) {
        const bushes = [];
        for (let r = 0; r < ROWS; r += 1) {
          for (let c = 0; c < COLS; c += 1) {
            if (this.grid[r][c] === 'H') bushes.push({ c, r });
          }
        }
        if (bushes.length > 0) {
          const b = bushes[Math.floor(Math.random() * bushes.length)];
          return { c: b.c, r: b.r, kind: 'bush' };
        }
      }

      // 5. Pause near a scenic landmark
      if (room.landmarks && room.landmarks.length > 0) {
        const lm = room.landmarks[Math.floor(Math.random() * room.landmarks.length)];
        return { c: Math.floor(lm.x), r: Math.floor(lm.y), kind: 'landmark' };
      }

      return { c: hc, r: hr, kind: 'idle' };
    }

    updateAiHero(dt) {
      this.aiRoomTimer -= dt;
      this.aiRetargetTimer -= dt;

      if (this.aiPauseTimer > 0) {
        this.aiPauseTimer -= dt;
        this.hero.moving = false;
        return;
      }

      // Anti-stuck safeguard
      const moved = Math.hypot(this.hero.x - this.aiLastX, this.hero.y - this.aiLastY);
      this.aiLastX = this.hero.x;
      this.aiLastY = this.hero.y;
      if (moved < 0.12 && this.aiPath.length > 0) {
        this.aiStuckTimer += dt;
        if (this.aiStuckTimer > 1.1) {
          this.aiPath = [];
          this.aiTarget = null;
          this.aiRetargetTimer = 0;
          this.aiStuckTimer = 0;
        }
      } else {
        this.aiStuckTimer = 0;
      }

      // Reactive sword slash against any nearby enemy or blocking bush
      for (let i = 0; i < this.enemies.length; i += 1) {
        const en = this.enemies[i];
        if (en.dead) continue;
        const dist = Math.hypot(en.x - this.hero.x, en.y - this.hero.y);
        if (dist < 22) {
          if (Math.abs(en.x - this.hero.x) >= Math.abs(en.y - this.hero.y)) {
            this.hero.facing = en.x >= this.hero.x ? 'right' : 'left';
          } else {
            this.hero.facing = en.y >= this.hero.y ? 'down' : 'up';
          }
          this.triggerSlash();
          this.hero.moving = false;
          return;
        }
      }

      if (!this.aiTarget || this.aiRetargetTimer <= 0 || this.aiPath.length === 0) {
        this.aiTarget = this.chooseAiTarget();
        const hc = Math.floor(this.hero.x / TILE);
        const hr = Math.floor(this.hero.y / TILE);
        this.aiPath = this.findPath(
          hc,
          hr,
          this.aiTarget.c,
          this.aiTarget.r,
          this.aiTarget.kind === 'bush'
        );
        this.aiRetargetTimer =
          this.aiTarget.kind === 'enemy'
            ? 0.55
            : this.aiTarget.kind === 'exit'
              ? 8.0
              : 2.2;
        if (this.aiPath.length === 0 && this.aiTarget.kind !== 'exit') {
          this.aiPauseTimer = 0.7;
          this.hero.moving = false;
          return;
        }
      }

      // If exiting, walk right off the edge once on exit tile
      if (this.aiTarget && this.aiTarget.kind === 'exit' && this.aiPath.length === 0) {
        const { dx, dy } = dirVec(
          this.aiTarget.exitDir === 'E'
            ? 'right'
            : this.aiTarget.exitDir === 'W'
              ? 'left'
              : this.aiTarget.exitDir === 'S'
                ? 'down'
                : 'up'
        );
        this.hero.facing =
          dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
        this.moveHeroBy(dx * this.hero.speed * dt, dy * this.hero.speed * dt);
        this.hero.moving = true;
        return;
      }

      const next = this.aiPath[0];
      if (!next) {
        this.hero.moving = false;
        return;
      }

      // Slash bush right before stepping onto it
      if (SLASHABLE.has(this.tileAt(next.c, next.r))) {
        const tx = next.c * TILE + 8;
        const ty = next.r * TILE + 8;
        if (Math.abs(tx - this.hero.x) >= Math.abs(ty - this.hero.y)) {
          this.hero.facing = tx >= this.hero.x ? 'right' : 'left';
        } else {
          this.hero.facing = ty >= this.hero.y ? 'down' : 'up';
        }
        this.triggerSlash();
        this.aiPath.shift();
        this.aiPauseTimer = 0.35;
        return;
      }

      const tx = next.c * TILE + 8;
      const ty = next.r * TILE + 8;
      const dx = tx - this.hero.x;
      const dy = ty - this.hero.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 2.5) {
        this.aiPath.shift();
        if (this.aiPath.length === 0 && this.aiTarget && this.aiTarget.kind === 'landmark') {
          this.aiPauseTimer = 1.4;
        }
        return;
      }

      if (Math.abs(dx) >= Math.abs(dy)) {
        this.hero.facing = dx > 0 ? 'right' : 'left';
      } else {
        this.hero.facing = dy > 0 ? 'down' : 'up';
      }

      const step = Math.min(dist, this.hero.speed * dt);
      this.moveHeroBy((dx / dist) * step, (dy / dist) * step);
      this.hero.moving = true;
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
        if (
          nx > 12 &&
          nx < PLAY_W - 12 &&
          ny > 12 &&
          ny < PLAY_H - 12 &&
          !this.isSolidWorldPos(nx, ny)
        ) {
          en.x = nx;
          en.y = ny;
        } else {
          en.vx *= -1;
          en.vy *= -1;
        }

        // Occasional pebble projectile from woodland beetle
        if (en.type === 'beetle') {
          en.shootTimer -= dt;
          if (en.shootTimer <= 0) {
            en.shootTimer = 3.2 + Math.random() * 2.0;
            const ang = Math.atan2(this.hero.y - en.y, this.hero.x - en.x);
            this.projectiles.push({
              x: en.x,
              y: en.y,
              vx: Math.cos(ang) * 52,
              vy: Math.sin(ang) * 52,
              life: 2.2,
            });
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
        if (Math.hypot(d.x - this.hero.x, d.y - this.hero.y) < 13) {
          if (d.type === 'heart') {
            this.hearts = Math.min(5, this.hearts + 1);
          } else if (d.type === 'rupeeBlue') {
            this.rupees = Math.min(999, this.rupees + 5);
          } else {
            this.rupees = Math.min(999, this.rupees + 1);
          }
          this.effects.push({
            type: 'sparkle',
            x: d.x,
            y: d.y - 3,
            vx: 0,
            vy: -12,
            life: 0.36,
            maxLife: 0.36,
          });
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
        if (fx.life <= 0) {
          this.effects.splice(i, 1);
        }
      }
    }

    renderPlayfield(ctx) {
      ctx.imageSmoothingEnabled = false;
      for (let r = 0; r < ROWS; r += 1) {
        for (let c = 0; c < COLS; c += 1) {
          drawTile(ctx, this.grid[r][c], c, r, this.time);
        }
      }

      for (let i = 0; i < this.drops.length; i += 1) {
        drawDrop(ctx, this.drops[i], this.time);
      }

      // Draw enemies, critters, and hero sorted by Y for crisp overlap
      const drawables = [];
      for (let i = 0; i < this.critters.length; i += 1) {
        const cr = this.critters[i];
        if (cr.type !== 'seagull' && cr.type !== 'butterfly') {
          drawables.push({ y: cr.y, fn: () => drawCritter(ctx, cr, this.time) });
        }
      }
      for (let i = 0; i < this.enemies.length; i += 1) {
        const en = this.enemies[i];
        if (!en.dead) {
          drawables.push({ y: en.y, fn: () => drawEnemy(ctx, en, this.time) });
        }
      }
      drawables.push({ y: this.hero.y, fn: () => drawHero(ctx, this.hero, this.time) });
      drawables.sort((a, b) => a.y - b.y);
      for (let i = 0; i < drawables.length; i += 1) {
        drawables[i].fn();
      }

      // Projectiles
      for (let i = 0; i < this.projectiles.length; i += 1) {
        const pr = this.projectiles[i];
        pxRect(ctx, pr.x - 2, pr.y - 2, 4, 4, PAL.ink);
        pxRect(ctx, pr.x - 1, pr.y - 1, 2, 2, '#f4c869');
      }

      // Effects
      for (let i = 0; i < this.effects.length; i += 1) {
        drawEffect(ctx, this.effects[i]);
      }

      // Airborne critters above hero
      for (let i = 0; i < this.critters.length; i += 1) {
        const cr = this.critters[i];
        if (cr.type === 'seagull' || cr.type === 'butterfly') {
          drawCritter(ctx, cr, this.time);
        }
      }
    }

    render(ctx, width, height, isAwake) {
      this.renderPlayfield(this.playCtx);

      const bCtx = this.bufferCtx;
      bCtx.imageSmoothingEnabled = false;
      if (this.transition) {
        const rawT = Math.min(1, this.transition.t);
        // Smooth easeInOut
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

      drawStatusBar(bCtx, this);

      // Blit 256x144 pixel buffer onto target canvas with nearest-neighbor scaling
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
        // Wider than 16:9: cover horizontally
        drawW = width;
        drawH = width / targetAspect;
        drawY = (height - drawH) * 0.5;
      } else {
        // Narrower / portrait: fit height and pan horizontally around hero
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

      // Subtle retro dim overlay when AlwaysOn is paused
      if (!isAwake) {
        ctx.fillStyle = 'rgba(4, 6, 13, 0.52)';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    }
  }

  window.AlwaysOnIsland = { IslandWorld };
})();
