(function () {
  'use strict';

  const WORLD_COLS = 16;
  const WORLD_ROWS = 16;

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

  const PAL = {
    ink: '#181e24',
    cream: '#f8eed4',
    creamDim: '#dfd2b5',
    steel: '#e0ecf5',
    steelEdge: '#6e869e',
    gold: '#f7c631',
    goldHi: '#fff59c',
    heart: '#e63344',
    heartHi: '#ff9aa2',
    rupeeGreen: '#2fd668',
    rupeeBlue: '#3598ff',
    roof1: '#dc4538',
    roof2: '#ab2a22',
    roofHi: '#f57660',
    wall1: '#f5e7c8',
    wall2: '#d4c09b',
    door: '#3d2214',
    wood1: '#bf7c3e',
    wood2: '#854e20',
    woodHi: '#e3a668',
    foam: '#f0fdff',
  };

  const BIOMES = {
    village: {
      grass1: '#70cc40', grass2: '#5cb330', grassHi: '#97eb63', grassDark: '#3d8522',
      path1: '#ebd08a', path2: '#d1b062', pathDark: '#b38e44',
      water1: '#2382db', water2: '#46a8f5', waterDeep: '#155ca3',
      treeDark: '#1a5924', treeMid: '#2f8a33', treeHi: '#62c949',
      stone1: '#9aa6b0', stone2: '#6a7580', stoneHi: '#d0dae3',
      mini: '#61c243',
    },
    forest: {
      grass1: '#4aa336', grass2: '#398527', grassHi: '#6ec94d', grassDark: '#235919',
      path1: '#cca964', path2: '#ab8848', pathDark: '#8a6b35',
      water1: '#2075cc', water2: '#42a3f5', waterDeep: '#145094',
      treeDark: '#123b19', treeMid: '#1f6124', treeHi: '#42a339',
      stone1: '#86919b', stone2: '#5b656e', stoneHi: '#b4c0ca',
      mini: '#2e7d32',
    },
    swamp: {
      grass1: '#4d7d38', grass2: '#3d632b', grassHi: '#72a34f', grassDark: '#28451b',
      path1: '#ad9463', path2: '#8c7448', pathDark: '#6e5934',
      water1: '#275c4a', water2: '#3f856b', waterDeep: '#183b2e',
      treeDark: '#1c3320', treeMid: '#2e522e', treeHi: '#538246',
      stone1: '#7d877f', stone2: '#515953', stoneHi: '#a7b3aa',
      mini: '#4e7342',
    },
    beach: {
      grass1: '#6cc93e', grass2: '#57ad2e', grassHi: '#92e85d', grassDark: '#3b8220',
      path1: '#f5de96', path2: '#e3c36f', pathDark: '#c4a04b',
      water1: '#1a94d6', water2: '#4fc9f7', waterDeep: '#1062a3',
      treeDark: '#1e6926', treeMid: '#349138', treeHi: '#6ad152',
      stone1: '#b8b1a0', stone2: '#857e6e', stoneHi: '#ded8c8',
      mini: '#edd482',
    },
    coast: {
      grass1: '#f5de96', grass2: '#e6ca77', grassHi: '#fff0bd', grassDark: '#c4a04b',
      path1: '#f5de96', path2: '#e3c36f', pathDark: '#c4a04b',
      water1: '#1482cc', water2: '#4bc2f7', waterDeep: '#0c528f',
      treeDark: '#1e6926', treeMid: '#349138', treeHi: '#6ad152',
      stone1: '#b0aba0', stone2: '#7a756c', stoneHi: '#dad5c8',
      mini: '#2e9ee0',
    },
    prairie: {
      grass1: '#7bd448', grass2: '#64ba36', grassHi: '#a4f56c', grassDark: '#418a24',
      path1: '#ebd08a', path2: '#d1b062', pathDark: '#b38e44',
      water1: '#2382db', water2: '#46a8f5', waterDeep: '#155ca3',
      treeDark: '#1e6127', treeMid: '#348f36', treeHi: '#63cc49',
      stone1: '#a2abb5', stone2: '#737c86', stoneHi: '#cfd7e0',
      mini: '#7bd448',
    },
    castle: {
      grass1: '#5cb846', grass2: '#479935', grassHi: '#85de66', grassDark: '#2f6e22',
      path1: '#ded8c8', path2: '#bfb9a8', pathDark: '#9c9584',
      water1: '#2272c2', water2: '#4ca4f0', waterDeep: '#144c8a',
      treeDark: '#1c5425', treeMid: '#2e7d34', treeHi: '#56b54b',
      stone1: '#aeb8c2', stone2: '#76818c', stoneHi: '#e3ebf2',
      mini: '#c2cbd4',
    },
    animal: {
      grass1: '#86cc54', grass2: '#6db040', grassHi: '#aae876', grassDark: '#488029',
      path1: '#ebd294', path2: '#cfb26e', pathDark: '#ad8f4d',
      water1: '#2587db', water2: '#50b0f7', waterDeep: '#175e9e',
      treeDark: '#28592b', treeMid: '#3e853c', treeHi: '#6fc25d',
      stone1: '#c4b89c', stone2: '#8f846b', stoneHi: '#e3d9c0',
      mini: '#99d468',
    },
    desert: {
      grass1: '#e6c26b', grass2: '#cfa84e', grassHi: '#f7dc8d', grassDark: '#a68135',
      path1: '#f7dea3', path2: '#deba71', pathDark: '#bd974f',
      water1: '#1e92cc', water2: '#4ac1f0', waterDeep: '#145e8f',
      treeDark: '#1c6e38', treeMid: '#2fa04c', treeHi: '#5fd46e',
      stone1: '#cca778', stone2: '#94724a', stoneHi: '#ebd0a4',
      mini: '#e3bc62',
    },
    bay: {
      grass1: '#65bf4f', grass2: '#4ea13a', grassHi: '#88de66', grassDark: '#337024',
      path1: '#f0da9a', path2: '#d4bc77', pathDark: '#b39a57',
      water1: '#1a75c2', water2: '#3faee8', waterDeep: '#0e4980',
      treeDark: '#19542b', treeMid: '#287a3d', treeHi: '#4eb55e',
      stone1: '#9aa4ad', stone2: '#6d7882', stoneHi: '#c8d1d8',
      mini: '#3a9ce0',
    },
    rapids: {
      grass1: '#59b057', grass2: '#449143', grassHi: '#7cd477', grassDark: '#2e692c',
      path1: '#d9c492', path2: '#bfa671', pathDark: '#9e8654',
      water1: '#1d85d1', water2: '#5ac8fa', waterDeep: '#125994',
      treeDark: '#1a522a', treeMid: '#2b783b', treeHi: '#52b35d',
      stone1: '#8f9ca6', stone2: '#606c75', stoneHi: '#c0cdd6',
      mini: '#4fb8f0',
    },
    ruins: {
      grass1: '#86a352', grass2: '#6f8a40', grassHi: '#a6c767', grassDark: '#4f662b',
      path1: '#dbc596', path2: '#bfa877', pathDark: '#9e8659',
      water1: '#2e6f9e', water2: '#4a95c7', waterDeep: '#1c4a6b',
      treeDark: '#2c4a26', treeMid: '#436e36', treeHi: '#6b9c50',
      stone1: '#d4b88a', stone2: '#9c8259', stoneHi: '#f2dfb8',
      mini: '#baa070',
    },
    mountain: {
      grass1: '#6e9654', grass2: '#587a41', grassHi: '#93bd73', grassDark: '#395429',
      path1: '#ccb689', path2: '#ad966a', pathDark: '#8c764e',
      water1: '#3574a8', water2: '#5aa0d6', waterDeep: '#204d75',
      treeDark: '#1f4028', treeMid: '#31613a', treeHi: '#508f54',
      stone1: '#8e95a1', stone2: '#5b616c', stoneHi: '#c0c7d4',
      mini: '#838996',
    },
    volcano: {
      grass1: '#593b37', grass2: '#472d2a', grassHi: '#78514b', grassDark: '#2e1b19',
      path1: '#8a685e', path2: '#694d45', pathDark: '#4d3731',
      water1: '#e04f1f', water2: '#ff962e', waterDeep: '#9e260c',
      treeDark: '#33201e', treeMid: '#4d2f2b', treeHi: '#754740',
      stone1: '#756363', stone2: '#4a3d3d', stoneHi: '#a69090',
      mini: '#bd452d',
    },
    summit: {
      grass1: '#78ba63', grass2: '#609c4d', grassHi: '#9ee685', grassDark: '#427034',
      path1: '#ebe0b5', path2: '#ccb98b', pathDark: '#ab986d',
      water1: '#3aa0f2', water2: '#75cbff', waterDeep: '#1d66bc',
      treeDark: '#23592f', treeMid: '#358042', treeHi: '#5db364',
      stone1: '#9aa4ad', stone2: '#6d7882', stoneHi: '#e3ecf5',
      mini: '#f5ecc6',
    },
  };

  const INSTRUMENTS = [
    { name: 'Violonchelo', color: '#39ffb6', hi: '#d4ffef' },
    { name: 'Caracola', color: '#ff8ec7', hi: '#ffdbf0' },
    { name: 'Campana', color: '#70e0ff', hi: '#def8ff' },
    { name: 'Arpa', color: '#ffe066', hi: '#fff9d6' },
    { name: 'Marimba', color: '#ff944d', hi: '#ffe0cc' },
    { name: 'Triángulo', color: '#c084fc', hi: '#efe0ff' },
    { name: 'Órgano', color: '#ff5266', hi: '#ffd4d9' },
    { name: 'Tambor', color: '#38f9d7', hi: '#dbfff8' },
  ];

  // Authentic 16x16 Koholint Island biome map
  // Key: V=volcano M=mountain E=summit R=rapids S=swamp F=forest P=prairie
  //      C=castle U=ruins A=animal D=desert B=bay T=beach O=coast L=village
  const BIOME_CHARS = {
    V: 'volcano', M: 'mountain', E: 'summit', R: 'rapids', S: 'swamp',
    F: 'forest', P: 'prairie', C: 'castle', U: 'ruins', A: 'animal',
    D: 'desert', B: 'bay', T: 'beach', O: 'coast', L: 'village',
  };

  const REGION_ROWS = [
    'VVMMMMEMMMMMMRMM', // 0: Turtle Rock (1,0), Egg (6,0), Eagle Tower (14,0)
    'VVMMMMMMMRMRRRMM', // 1
    'VMSSSMMMMMMRRRMM', // 2: Goponga Swamp D2 (3,2), Angler Tunnel D4 (11,2)
    'FSSSSMMMPPPRRRMM', // 3
    'FFFFFPPPCCCRRRRR', // 4: Witch's Hut (5,4)
    'FFFFFPPPCCCRRRRR', // 5: Woods Chest (1,5), Kanalet Castle (9,5)
    'FFFFPPPPCCCUUURR', // 6: Face Shrine D6 (13,6)
    'FFFPPPPPPPPPUUUP', // 7
    'TLLLPPPPPPPPUUUP', // 8
    'TLLLPPPPPPPPPDDD', // 9: Mabe Village (2,9), Key Cavern D3 (6,9)
    'TLLLPPPPPPAAADDD', // 10
    'TTPPPPPPPPAAADDD', // 11: Animal Village (12,11), Yarna Desert (14,11)
    'TTPPPPPPBBAAADDD', // 12: Tail Cave D1 (3,12)
    'TTTPPPPPBBBBBTTT', // 13: Catfish's Maw D5 (9,13)
    'TTTTTTPPBBBBTTTO', // 14: Beach Sword (2,14)
    'OOOOOOOOOOOOOOOO', // 15: Southern Coast / Ocean
  ];

  // Key landmark portals & names across the 256-screen island
  const LANDMARK_META = {
    '1,0': { name: 'ROCA TORTUGA', portal: { dungeonId: 'D8', col: 10, row: 2 } },
    '6,0': { name: 'CIMA DEL HUEVO', portal: { dungeonId: 'D9', col: 7, row: 2 } },
    '14,0': { name: 'TORRE AGUILA', portal: { dungeonId: 'D7', col: 11, row: 1 } },
    '3,2': { name: 'GRUTA CANTARO', portal: { dungeonId: 'D2', col: 5, row: 2 } },
    '11,2': { name: 'TUNEL PESCA', portal: { dungeonId: 'D4', col: 5, row: 5 } },
    '5,4': { name: 'CABAÑA BRUJA' },
    '1,5': { name: 'BOSQUE COFRE' },
    '9,5': { name: 'CASTILLO KANALET' },
    '13,6': { name: 'TEMPLO ROSTRO', portal: { dungeonId: 'D6', col: 10, row: 1 } },
    '2,9': { name: 'ALDEA MABE' },
    '6,9': { name: 'CAVERNA LLAVE', portal: { dungeonId: 'D3', col: 12, row: 1 } },
    '12,11': { name: 'ALDEA ANIMAL' },
    '14,11': { name: 'DESIERTO YARNA' },
    '3,12': { name: 'CUEVA COLA', portal: { dungeonId: 'D1', col: 11, row: 5 } },
    '9,13': { name: 'FAUCES GATO', portal: { dungeonId: 'D5', col: 11, row: 2 } },
    '2,14': { name: 'PLAYA ESPADA' },
  };

  const BIOME_NAMES = {
    village: 'ALDEA MABE',
    forest: 'BOSQUE MIST.',
    swamp: 'PANTANO',
    beach: 'PLAYA TORONBO',
    coast: 'COSTA SUR',
    prairie: 'PRADERA UKUKU',
    castle: 'KANALET',
    animal: 'ALDEA ANIMAL',
    desert: 'DESIERTO YARNA',
    bay: 'BAHIA MARTHA',
    rapids: 'RAPIDOS',
    ruins: 'RUINAS ANT.',
    mountain: 'TAL TAL',
    volcano: 'MONTE VOLCAN',
    summit: 'MONTE TAMARANCH',
  };

  // Hand-crafted iconic 16x8 landmark screens (all entries strictly clear!)
  const LANDMARKS = {
    '2,9': {
      map: [
        'TTRRRGGPPFGRRRTT',
        'TTCOCGGPPGGCOCKT',
        'TGGPGFFPPFGGPGFT',
        'PPPPPPPPPPPPPPPP',
        'PPPPPVPPPPPPPPPP',
        'GFGHGGPPPGGHFHGT',
        'TTHGFGPPPGGFGHTT',
        'TTTTTGGPPGGGTTTT',
      ],
      enemies: [],
      critters: [
        { type: 'cucco', x: 152, y: 74, timer: 0.7, vx: 0, vy: 0, hop: 0, facing: -1 },
        { type: 'npc', x: 52, y: 72, facing: 1 },
        { type: 'butterfly', x: 108, y: 34, baseX: 108, baseY: 34, phase: 0.4, color: '#fff3a1' },
      ],
    },
    '2,14': {
      map: [
        'TTTTGGPPPGGGGGFF',
        'TGGMSSSSSSSMSSSS',
        'GMSSSSSSSSSSSSSS',
        'SSSSSSSSSSSSSSSS',
        'SSSSSSSSSMSSSSSS',
        'SSSSSDDSSSSSMSSS',
        'UUUUUDDUUUUUUUUU',
        'WWWWWDDBBWWWWWWW',
      ],
      enemies: [{ type: 'crab', x: 162, y: 48 }],
      critters: [{ type: 'seagull', x: 40, y: 24, speed: 18, phase: 0.2 }],
    },
    '1,5': {
      map: [
        'TTTKKKKPPTTTLLKT',
        'TTGGQGGPPGGWWTFT',
        'TGGHGGFPPGGWWGXT',
        'PPPPPPPPPPPBBPPP',
        'PPGGHHHPPPPBBPPP',
        'TGGFGGPPPGGWWGHT',
        'TTHGGGPPPGGWWTFT',
        'TTTGGGGPPGGWWTTT',
      ],
      enemies: [{ type: 'beetle', x: 108, y: 58 }],
      critters: [{ type: 'butterfly', x: 64, y: 38, baseX: 64, baseY: 38, phase: 1.5, color: '#ffa8d8' }],
    },
    '5,4': {
      map: [
        'TTTGGGGPPGGGGTTT',
        'TTTRRRGPPGGHGGFT',
        'TTTCOCGPPGGFGGGT',
        'PPPPPPPPPPPPPPPP',
        'PPPPPPFPPPPPPPPP',
        'TGGHGGPPPGGWGGFT',
        'TTGGGGPPPGGWWTTT',
        'TTTTTTTPPPTTTTTT',
      ],
      enemies: [],
      critters: [{ type: 'npc', x: 68, y: 74, facing: 1 }],
    },
    '9,5': {
      map: [
        'KKWWKKKPPKKKWWKK',
        'KWWWWKKPPKKWWWWK',
        'KWWGGIIPPIIWWGGK',
        'PPPPPPPPPPPPPPPP',
        'PPPPPPPPPPPPPPPP',
        'KWWGGIIPPIIWWGGK',
        'KWWWWKKPPKKWWWWK',
        'KKWWKKKPPKKKWWKK',
      ],
      enemies: [{ type: 'guard', x: 120, y: 60 }, { type: 'guard', x: 168, y: 60 }],
      critters: [],
    },
    '12,11': {
      map: [
        'TTRRRGGPPFGRRRTT',
        'TTCOCGGPPGGCOCTT',
        'TGGPGFFPPFGGPGFT',
        'PPPPPPPPPPPPPPPP',
        'PPPPPPFPPFPPPPPP',
        'GFGHHGGPPGGHFHGT',
        'TTCOCGGPPGGCOCTT',
        'TTRRRGGPPFGRRRTT',
      ],
      enemies: [],
      critters: [
        { type: 'cucco', x: 86, y: 74, timer: 0.6, vx: 0, vy: 0, hop: 0, facing: 1 },
        { type: 'cucco', x: 168, y: 52, timer: 1.1, vx: 0, vy: 0, hop: 0, facing: -1 },
        { type: 'npc', x: 128, y: 70, facing: -1 },
      ],
    },
    '14,11': {
      map: [
        'TTTTSSSPPSSSTTTT',
        'TSGTSSSPPSSSTSGT',
        'SSSSSSSPSSSSSSSS',
        'SSSSSSSSSSSSSSSS',
        'SSSSSSSSSSSSSSSS',
        'TSGTSSSPPSSSTSGT',
        'SSSFSSSPPSSSFSSS',
        'TTTTSSSPPSSSTTTT',
      ],
      enemies: [{ type: 'beetle', x: 156, y: 54 }],
      critters: [],
    },
    '6,0': {
      map: [
        'KKKKKKKKKKKKKKKK',
        'KKKKKGGGGGGKKKKK',
        'KKKGGGGEGGGGGKKK',
        'PPPPPPPPPPPPPPPP',
        'PPPPPPPPPPPPPPPP',
        'KKKGGGPPPPGGGKKK',
        'KKKKGGPPPPGGKKKK',
        'KKKKKKGPPGGKKKKK',
      ],
      enemies: [],
      critters: [
        { type: 'seagull', x: 40, y: 20, speed: 16, phase: 0.1 },
        { type: 'seagull', x: 188, y: 32, speed: 14, phase: 2.3 },
      ],
    },
  };

  function seedHash(x, y) {
    let h = ((x + 1) * 73856093) ^ ((y + 1) * 19349663) ^ 0x85ebca6b;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    return h >>> 0;
  }

  function generateRoom(rx, ry, biome, portal) {
    const h = seedHash(rx, ry);
    const grid = Array.from({ length: 8 }, () => Array(16).fill('G'));
    const isCoast = biome === 'coast';
    const isDesert = biome === 'desert';
    const isWatery = biome === 'swamp' || biome === 'bay' || biome === 'rapids';
    const isMountain = biome === 'mountain' || biome === 'volcano';
    const isCastle = biome === 'castle';
    const edgeChar = isMountain || isCastle ? 'K' : isCoast ? 'W' : isDesert ? 'S' : 'T';

    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 16; c += 1) {
        const border = r === 0 || r === 7 || c === 0 || c === 15;
        const n = (h + r * 31 + c * 17 + r * c * 13) % 23;
        if (isCoast) {
          if (r >= 5) grid[r][c] = 'W';
          else if (r === 4) grid[r][c] = 'U';
          else grid[r][c] = n === 0 ? 'M' : 'S';
        } else if (border) {
          grid[r][c] = edgeChar;
        } else if (isDesert) {
          grid[r][c] = n < 2 ? 'T' : n < 5 ? 'F' : 'S';
        } else if (isWatery && (c === 2 || c === 3 || c === 12 || c === 13) && (r === 1 || r === 2 || r === 5 || r === 6)) {
          grid[r][c] = 'W';
        } else if ((biome === 'ruins' || isCastle) && (c === 3 || c === 12) && (r === 1 || r === 5)) {
          grid[r][c] = 'I';
        } else if (biome === 'forest' && (r === 1 || r === 6) && (c === 2 || c === 3 || c === 12 || c === 13)) {
          grid[r][c] = 'T';
        } else if (n < 2) {
          grid[r][c] = isMountain ? 'K' : 'H';
        } else if (n < 6) {
          grid[r][c] = 'F';
        }
      }
    }

    // Add scenic waterfalls along top of rapids
    if (biome === 'rapids' && (rx + ry) % 2 === 0) {
      grid[0][4] = 'L';
      grid[1][4] = 'W';
      grid[0][11] = 'L';
      grid[1][11] = 'W';
    }

    // Clear area around any dungeon portal
    if (portal) {
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          const pr = portal.row + dr;
          const pc = portal.col + dc;
          if (pr >= 1 && pr <= 6 && pc >= 1 && pc <= 14) {
            grid[pr][pc] = 'P';
          }
        }
      }
      grid[portal.row][portal.col] = 'E';
    }

    const enemies = [];
    if (biome !== 'village' && biome !== 'coast' && biome !== 'animal' && biome !== 'summit') {
      const eType = biome === 'beach' || biome === 'bay' ? 'crab' : biome === 'forest' || biome === 'desert' ? 'beetle' : biome === 'ruins' || biome === 'mountain' || biome === 'volcano' || biome === 'castle' ? 'guard' : 'slime';
      enemies.push({ type: eType, x: 96 + (h % 64), y: 58 });
    }
    const critters = [];
    if (biome === 'beach' || biome === 'coast' || biome === 'bay' || biome === 'mountain') {
      critters.push({ type: 'seagull', x: 40 + (h % 90), y: 20 + (h % 18), speed: 15, phase: (h % 10) * 0.4 });
    } else if (biome === 'prairie' || biome === 'village' || biome === 'forest' || biome === 'animal') {
      critters.push({ type: 'butterfly', x: 80 + (h % 96), y: 36 + (h % 40), baseX: 80 + (h % 96), baseY: 36 + (h % 40), phase: h % 6, color: '#fff3a1' });
    }
    return { map: grid.map((row) => row.join('')), enemies, critters };
  }

  // Build all 256 overworld rooms & guarantee ALL 480 internal seams
  const OVERWORLD = {};
  for (let ry = 0; ry < WORLD_ROWS; ry += 1) {
    for (let rx = 0; rx < WORLD_COLS; rx += 1) {
      const key = `${rx},${ry}`;
      const ch = REGION_ROWS[ry][rx];
      const biome = BIOME_CHARS[ch] || 'prairie';
      const lm = LANDMARK_META[key] || {};
      const base = LANDMARKS[key] || generateRoom(rx, ry, biome, lm.portal || null);
      const grid = base.map.map((row) => row.split(''));
      const pathChar = biome === 'beach' || biome === 'desert' || biome === 'coast' ? 'S' : 'P';

      // Ensure smooth walkable horizontal road across rows 3,4
      for (let c = 0; c < 16; c += 1) {
        const keep = (t) => t === 'P' || t === 'S' || t === 'B' || t === 'D' || t === 'E' || t === 'V' || t === 'G' || t === 'F';
        if (!keep(grid[3][c]) && (c === 0 || c === 15 || !LANDMARKS[key])) {
          grid[3][c] = grid[3][c] === 'W' ? 'B' : pathChar;
        }
        if (!keep(grid[4][c]) && (c === 0 || c === 15 || !LANDMARKS[key])) {
          grid[4][c] = grid[4][c] === 'W' ? 'B' : pathChar;
        }
      }
      // Ensure smooth walkable vertical road across cols 7,8
      for (let r = 0; r < 8; r += 1) {
        const keep = (t) => t === 'P' || t === 'S' || t === 'B' || t === 'D' || t === 'E' || t === 'G' || t === 'F';
        if (!keep(grid[r][7]) && (r === 0 || r === 7 || !LANDMARKS[key])) {
          grid[r][7] = grid[r][7] === 'W' ? 'B' : pathChar;
        }
        if (!keep(grid[r][8]) && (r === 0 || r === 7 || !LANDMARKS[key])) {
          grid[r][8] = grid[r][8] === 'W' ? 'B' : pathChar;
        }
      }
      if (lm.portal) {
        grid[lm.portal.row][lm.portal.col] = 'E';
      }

      OVERWORLD[key] = {
        name: lm.name || BIOME_NAMES[biome] || 'KOHOLINT',
        biome,
        portal: lm.portal || null,
        map: grid.map((row) => row.join('')),
        enemies: base.enemies || [],
        critters: base.critters || [],
      };
    }
  }

  // 2-room Dungeon structure: Ante-Chamber -> North Boss Door -> Boss Arena
  const ANTE_BASE = [
    'dddddddssddddddd',
    'ddiffffffffffidd',
    'dffffffffffffffd',
    'dffffddffddffffd',
    'dffffffffffffffd',
    'dffffffffffffffd',
    'ddiffffffffffidd',
    'ddddddduuddddddd',
  ];

  const ARENA_BASE = [
    'dddddddddddddddd',
    'ddiffffffffffidd',
    'dffffffffffffffd',
    'dffffffffffffffd',
    'dffffffffffffffd',
    'dffffffffffffffd',
    'ddiffffffffffidd',
    'ddddddduuddddddd',
  ];

  const DUNGEONS = {
    D1: {
      id: 'D1', name: 'CUEVA COLA', instrumentIndex: 0, bossType: 'moldorm', bossHp: 3,
      returnRoom: '3,12', returnCol: 11, returnRow: 4,
      floor1: '#2b476e', floor2: '#203757', floorHi: '#42699c',
      wall1: '#426494', wall2: '#293e5c', wallHi: '#749cd4', accent: '#39ffb6', border: 'stone',
    },
    D2: {
      id: 'D2', name: 'GRUTA CANTARO', instrumentIndex: 1, bossType: 'genie', bossHp: 3,
      returnRoom: '3,2', returnCol: 5, returnRow: 3,
      floor1: '#3a4a38', floor2: '#2d3b2b', floorHi: '#566e52',
      wall1: '#596e52', wall2: '#374732', wallHi: '#8ba880', accent: '#ff8ec7', border: 'stone',
    },
    D3: {
      id: 'D3', name: 'CAVERNA LLAVE', instrumentIndex: 2, bossType: 'slimeEye', bossHp: 4,
      returnRoom: '6,9', returnCol: 12, returnRow: 2,
      floor1: '#284d5e', floor2: '#1e3a47', floorHi: '#3d748f',
      wall1: '#3e6f85', wall2: '#264654', wallHi: '#6cb0cf', accent: '#70e0ff', border: 'stone',
    },
    D4: {
      id: 'D4', name: 'TUNEL PESCA', instrumentIndex: 3, bossType: 'angler', bossHp: 3,
      returnRoom: '11,2', returnCol: 5, returnRow: 4,
      floor1: '#1d4c6e', floor2: '#163a54', floorHi: '#2f75a8',
      wall1: '#2d6891', wall2: '#1a425e', wallHi: '#5baae0', accent: '#ffe066', border: 'water',
    },
    D5: {
      id: 'D5', name: 'FAUCES GATO', instrumentIndex: 4, bossType: 'eel', bossHp: 4,
      returnRoom: '9,13', returnCol: 11, returnRow: 3,
      floor1: '#2f3d66', floor2: '#222d4d', floorHi: '#485d99',
      wall1: '#495b91', wall2: '#2d395e', wallHi: '#7c94db', accent: '#ff944d', border: 'water',
    },
    D6: {
      id: 'D6', name: 'TEMPLO ROSTRO', instrumentIndex: 5, bossType: 'facade', bossHp: 3,
      returnRoom: '13,6', returnCol: 10, returnRow: 2,
      floor1: '#69533b', floor2: '#52402d', floorHi: '#917456',
      wall1: '#997a54', wall2: '#665036', wallHi: '#d4b082', accent: '#c084fc', border: 'stone',
    },
    D7: {
      id: 'D7', name: 'TORRE AGUILA', instrumentIndex: 6, bossType: 'eagle', bossHp: 4,
      returnRoom: '14,0', returnCol: 11, returnRow: 2,
      floor1: '#524b6b', floor2: '#403a54', floorHi: '#756b99',
      wall1: '#756b96', wall2: '#4a4361', wallHi: '#aca0d6', accent: '#ff5266', border: 'sky',
    },
    D8: {
      id: 'D8', name: 'ROCA TORTUGA', instrumentIndex: 7, bossType: 'hotHead', bossHp: 4,
      returnRoom: '1,0', returnCol: 10, returnRow: 3,
      floor1: '#4a2f2e', floor2: '#382221', floorHi: '#734846',
      wall1: '#784641', wall2: '#4f2c29', wallHi: '#b56e67', accent: '#ff9a3c', border: 'lava',
    },
    D9: {
      id: 'D9', name: 'INTERIOR HUEVO', instrumentIndex: null, bossType: 'nightmare', bossHp: 5,
      returnRoom: '6,0', returnCol: 7, returnRow: 4,
      floor1: '#14132b', floor2: '#0e0d21', floorHi: '#2f2b5e',
      wall1: '#2e2459', wall2: '#1b1438', wallHi: '#775cd9', accent: '#00f0ff', border: 'void',
    },
  };
  Object.values(DUNGEONS).forEach((d) => {
    d.anteMap = d.id === 'D9' ? null : ANTE_BASE.map((row) => row);
    d.map = ARENA_BASE.map((row) => row);
  });

  // Full 16x16 Koholint Any% speedrun route
  const SPEEDRUN_STEPS = [
    { kind: 'item', room: '2,14', item: 'sword', col: 11, row: 3 },
    { kind: 'item', room: '1,5', item: 'key', col: 14, row: 3 },
    { kind: 'dungeon', id: 'D1', room: '3,12' },
    { kind: 'dungeon', id: 'D2', room: '3,2' },
    { kind: 'visit', room: '9,5', col: 7, row: 3 },
    { kind: 'dungeon', id: 'D3', room: '6,9' },
    { kind: 'dungeon', id: 'D4', room: '11,2' },
    { kind: 'dungeon', id: 'D5', room: '9,13' },
    { kind: 'visit', room: '12,11', col: 7, row: 3 },
    { kind: 'visit', room: '14,11', col: 7, row: 3 },
    { kind: 'dungeon', id: 'D6', room: '13,6' },
    { kind: 'dungeon', id: 'D7', room: '14,0' },
    { kind: 'dungeon', id: 'D8', room: '1,0' },
    { kind: 'ballad', room: '6,0' },
    { kind: 'dungeon', id: 'D9', room: '6,0' },
    { kind: 'ending' },
  ];

  window.AlwaysOnIslandData = {
    WORLD_COLS,
    WORLD_ROWS,
    FONT_3X5,
    PAL,
    BIOMES,
    INSTRUMENTS,
    OVERWORLD,
    DUNGEONS,
    SPEEDRUN_STEPS,
  };
})();
