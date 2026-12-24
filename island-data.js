(function () {
  'use strict';

  const WORLD_COLS = 8;
  const WORLD_ROWS = 8;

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

  // Authentic warm sunlit Game Boy Color Link's Awakening DX inspired palette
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
    heroGreen: '#31c94c',
    heroDark: '#167a32',
    heroHi: '#7df07a',
    skin: '#f7c89c',
    skinShade: '#d9986c',
    hair: '#e6a825',
    hairHi: '#ffd966',
    boot: '#703d1c',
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

  // Biome/name blueprint for the full 8x8 Koholint Island
  const GRID_META = [
    // Row 0
    [
      { name: 'ROCA TORTUGA', biome: 'volcano', portal: { dungeonId: 'D8', col: 10, row: 2 } },
      { name: 'TAL TAL O.', biome: 'mountain' },
      { name: 'CORDILLERA', biome: 'mountain' },
      { name: 'CIMA HUEVO', biome: 'summit', portal: { dungeonId: 'D9', col: 7, row: 2 } },
      { name: 'CATARATAS', biome: 'rapids' },
      { name: 'TAL TAL E.', biome: 'mountain' },
      { name: 'PICOS ESTE', biome: 'mountain' },
      { name: 'TORRE AGUILA', biome: 'mountain', portal: { dungeonId: 'D7', col: 11, row: 1 } },
    ],
    // Row 1
    [
      { name: 'PANTANO O.', biome: 'swamp' },
      { name: 'GRUTA CANTARO', biome: 'swamp', portal: { dungeonId: 'D2', col: 5, row: 2 } },
      { name: 'ALTURAS O.', biome: 'mountain' },
      { name: 'ALTURAS E.', biome: 'mountain' },
      { name: 'TUNEL PESCA', biome: 'rapids', portal: { dungeonId: 'D4', col: 5, row: 5 } },
      { name: 'RAPIDOS O.', biome: 'rapids' },
      { name: 'RAPIDOS E.', biome: 'rapids' },
      { name: 'ACANTILADO E.', biome: 'mountain' },
    ],
    // Row 2
    [
      { name: 'BOSQUE COFRE', biome: 'forest' },
      { name: 'BOSQUE MIST.', biome: 'forest' },
      { name: 'LLANURA', biome: 'prairie' },
      { name: 'CASTILLO KANALET', biome: 'castle' },
      { name: 'JARDIN KANALET', biome: 'castle' },
      { name: 'RUINAS O.', biome: 'ruins' },
      { name: 'TEMPLO ROSTRO', biome: 'ruins', portal: { dungeonId: 'D6', col: 10, row: 1 } },
      { name: 'RIO ESTE', biome: 'rapids' },
    ],
    // Row 3
    [
      { name: 'BOSQUE SUR', biome: 'forest' },
      { name: 'ALDEA NORTE', biome: 'village' },
      { name: 'PRADERA O.', biome: 'prairie' },
      { name: 'CAVERNA LLAVE', biome: 'prairie', portal: { dungeonId: 'D3', col: 12, row: 1 } },
      { name: 'PRADERA E.', biome: 'prairie' },
      { name: 'SANTUARIO', biome: 'ruins' },
      { name: 'ARCOS ROSTRO', biome: 'ruins' },
      { name: 'CABO ESTE', biome: 'prairie' },
    ],
    // Row 4
    [
      { name: 'COSTA OESTE', biome: 'beach' },
      { name: 'ALDEA MABE', biome: 'village' },
      { name: 'CAMPO HOYOS', biome: 'prairie' },
      { name: 'CRUCE CENTRAL', biome: 'prairie' },
      { name: 'PUENTE BAHIA', biome: 'bay' },
      { name: 'ALDEA ANIMAL N.', biome: 'animal' },
      { name: 'DESIERTO N.', biome: 'desert' },
      { name: 'OASIS ESTE', biome: 'desert' },
    ],
    // Row 5
    [
      { name: 'PALMERAS O.', biome: 'beach' },
      { name: 'PRADERA SUR', biome: 'prairie' },
      { name: 'CUEVA COLA', biome: 'prairie', portal: { dungeonId: 'D1', col: 11, row: 5 } },
      { name: 'LABERINTO', biome: 'prairie' },
      { name: 'BAHIA MARTHA', biome: 'bay' },
      { name: 'ALDEA ANIMAL', biome: 'animal' },
      { name: 'DESIERTO YARNA', biome: 'desert' },
      { name: 'DUNAS ESTE', biome: 'desert' },
    ],
    // Row 6
    [
      { name: 'PLAYA OESTE', biome: 'beach' },
      { name: 'PLAYA ESPADA', biome: 'beach' },
      { name: 'PLAYA ESTE', biome: 'beach' },
      { name: 'ISLOTES MARTHA', biome: 'bay' },
      { name: 'FAUCES GATO', biome: 'bay', portal: { dungeonId: 'D5', col: 11, row: 2 } },
      { name: 'CALA MORSA', biome: 'beach' },
      { name: 'COSTA DESIERTO', biome: 'desert' },
      { name: 'ARRECIFE ESTE', biome: 'coast' },
    ],
    // Row 7
    [
      { name: 'MAR OESTE', biome: 'coast' },
      { name: 'ORILLA TORONBO', biome: 'coast' },
      { name: 'MUELLE SUR', biome: 'coast' },
      { name: 'FARO SUR', biome: 'coast' },
      { name: 'MAR MARTHA', biome: 'coast' },
      { name: 'ORILLA CALA', biome: 'coast' },
      { name: 'COSTA SUR', biome: 'coast' },
      { name: 'MAR ESTE', biome: 'coast' },
    ],
  ];

  // Hand-crafted iconic landmark maps (16x8, seams enforced automatically below)
  const LANDMARKS = {
    '1,4': {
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
        { type: 'cucco', x: 150, y: 74, timer: 0.8, vx: 0, vy: 0, hop: 0, facing: -1 },
        { type: 'npc', x: 50, y: 74, facing: 1 },
        { type: 'butterfly', x: 108, y: 36, baseX: 108, baseY: 36, phase: 0.4, color: '#fff3a1' },
      ],
    },
    '1,6': {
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
    '0,2': {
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
    '2,5': {
      map: [
        'TTTTGGPPPGGGGTTT',
        'TFGFFGPPPGGHGGFT',
        'TGGHGGPPPGGGGGGT',
        'PPPPPPPPPPPPPPPP',
        'PPPPPPPPPPPPPPPP',
        'TGGKGGFPGKKEGGKT',
        'TTGGGFFGGFGGGGTT',
        'TTTTTTTPPPTTTTTT',
      ],
      enemies: [{ type: 'slime', x: 118, y: 58 }],
      critters: [{ type: 'butterfly', x: 74, y: 42, baseX: 74, baseY: 42, phase: 3.1, color: '#fff3a1' }],
    },
    '1,1': {
      map: [
        'TTTWWTTPPTTTWWTT',
        'TTWWGTTTTTTWWGTT',
        'TWGGGEGGGGGGWGFT',
        'PPPPPPPPPPPPPPPP',
        'PPPPFPPPPPPPPPPP',
        'TGGGWGGPPGGWGGFT',
        'TTWWGGFPPGGWWTTT',
        'TTTTTTTPPTTRTTTT',
      ],
      enemies: [{ type: 'slime', x: 148, y: 66 }],
      critters: [{ type: 'butterfly', x: 96, y: 38, baseX: 96, baseY: 38, phase: 0.7, color: '#b5ff80' }],
    },
    '3,2': {
      // Kanalet Castle with twin stone turrets, royal moat & courtyard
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
    '3,3': {
      map: [
        'TTKKKKGPPGGKKKKT',
        'TFGFFGGPPGIPEIGT',
        'TGGHGGFPPGGPPGGT',
        'PPPPPPPPPPPPPPPP',
        'PPPPPPPPPPPPPPPP',
        'TFGHHGGPPGFGHGGT',
        'TGGGFGGPPGGGGFGT',
        'TTTTTGGPPGGGTTTT',
      ],
      enemies: [{ type: 'slime', x: 96, y: 60 }],
      critters: [{ type: 'butterfly', x: 146, y: 92, baseX: 146, baseY: 92, phase: 0.9, color: '#9bf6ff' }],
    },
    '4,1': {
      map: [
        'TTTLLGGPPSSLLTTT',
        'TGGWWGGPPSSWWGTT',
        'TGGWWGGPPSSWWGTT',
        'PPBBBPPPPPPBBPPP',
        'PPBBBPPPPPPBBPPP',
        'TGGKKEKPPSSWWGTT',
        'TGGWWGGPPSSWWGTT',
        'TTTWWGGPPSSWWTTT',
      ],
      enemies: [{ type: 'crab', x: 140, y: 58 }],
      critters: [{ type: 'seagull', x: 64, y: 20, speed: 15, phase: 0.6 }],
    },
    '4,6': {
      map: [
        'TTWWGGPPPGGGWWTT',
        'TWGGGGPPPGKKGGWT',
        'TGGWWGPPPGGEGGWT',
        'PPPPPPPPPPPPPPPP',
        'PPPPPPPPPPPPPPPP',
        'UUUUUDDUUUUUUUUU',
        'WWWWWDDWWWWWWWWW',
        'WWWWWDDPPWWWWWWW',
      ],
      enemies: [{ type: 'crab', x: 124, y: 60 }],
      critters: [{ type: 'seagull', x: 184, y: 26, speed: 15, phase: 1.1 }],
    },
    '5,5': {
      // Animal Village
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
    '6,5': {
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
    '6,2': {
      map: [
        'TTKKKKGPPGGKKKKT',
        'TGIGGGGPPGEGGIGT',
        'TGGFGGGPPGPPGGGT',
        'PPPPPPPPPPPPPPPP',
        'PPPPPPPPPPPPPPPP',
        'TGIGGGGPPGGIGGGT',
        'TGGFGGGPPGGFGGGT',
        'TTTTTGGPPGGGTTTT',
      ],
      enemies: [{ type: 'guard', x: 158, y: 62 }],
      critters: [{ type: 'butterfly', x: 88, y: 46, baseX: 88, baseY: 46, phase: 2.4, color: '#ffe599' }],
    },
    '7,0': {
      map: [
        'KKKKKKKPPKKKKKKK',
        'KKGGFGGPPGGEPKKK',
        'KGGHGGFPPGGPPGGK',
        'PPPPPPPPPPPPPPPK',
        'PPPPPPPPPGGPPPPP',
        'KGGWWBBBBGGWWGGK',
        'KKKWWBBPPGGWWKKK',
        'KKKKKKKPPKKKKKKK',
      ],
      enemies: [{ type: 'guard', x: 120, y: 60 }],
      critters: [{ type: 'seagull', x: 50, y: 24, speed: 18, phase: 0.4 }],
    },
    '0,0': {
      map: [
        'KKKKKKKKKKKKKKKK',
        'KKWWGGKGGKKWWKKK',
        'KWWGGGGGGGEGGGKK',
        'PPPPPPPPPPPPPPPP',
        'PPPPPPPPPPPPPPPP',
        'KGGWWGGPPGGWWGGK',
        'KKWWGGFPPGGWWKKK',
        'KKKKKKKPPKKKKKKK',
      ],
      enemies: [{ type: 'guard', x: 132, y: 62 }],
      critters: [],
    },
    '3,0': {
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
    let h = ((x + 1) * 73856093) ^ ((y + 1) * 19349663) ^ 0x9e3779b9;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    return h >>> 0;
  }

  function generateRoom(rx, ry, meta) {
    const biome = meta.biome;
    const h = seedHash(rx, ry);
    const grid = Array.from({ length: 8 }, () => Array(16).fill('G'));

    const isCoast = biome === 'coast';
    const isDesert = biome === 'desert';
    const isWatery = biome === 'swamp' || biome === 'bay' || biome === 'rapids';
    const isMountain = biome === 'mountain' || biome === 'volcano';
    const edgeChar = isMountain ? 'K' : isCoast ? 'W' : biome === 'desert' ? 'S' : 'T';

    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 16; c += 1) {
        const border = r === 0 || r === 7 || c === 0 || c === 15;
        const n = (h + r * 31 + c * 17 + r * c * 13) % 19;
        if (isCoast) {
          if (r >= 5) grid[r][c] = 'W';
          else if (r === 4) grid[r][c] = 'U';
          else grid[r][c] = n === 0 ? 'M' : 'S';
        } else if (border) {
          grid[r][c] = edgeChar;
        } else if (isDesert) {
          grid[r][c] = n < 2 ? 'T' : n < 4 ? 'F' : 'S';
        } else if (isWatery && (c === 2 || c === 3 || c === 12 || c === 13) && (r === 1 || r === 2 || r === 5 || r === 6)) {
          grid[r][c] = 'W';
        } else if (biome === 'ruins' && (c === 3 || c === 12) && (r === 1 || r === 5)) {
          grid[r][c] = 'I';
        } else if (n < 2) {
          grid[r][c] = isMountain ? 'K' : 'H';
        } else if (n < 5) {
          grid[r][c] = 'F';
        }
      }
    }

    const enemies = [];
    if (biome !== 'village' && biome !== 'coast' && biome !== 'animal' && biome !== 'summit') {
      const eType = biome === 'beach' || biome === 'bay' ? 'crab' : biome === 'forest' || biome === 'desert' ? 'beetle' : biome === 'ruins' || biome === 'mountain' || biome === 'volcano' ? 'guard' : 'slime';
      enemies.push({ type: eType, x: 96 + (h % 64), y: 58 });
    }
    const critters = [];
    if (biome === 'beach' || biome === 'coast' || biome === 'bay' || biome === 'mountain') {
      critters.push({ type: 'seagull', x: 40 + (h % 90), y: 20 + (h % 18), speed: 15, phase: (h % 10) * 0.4 });
    } else if (biome === 'prairie' || biome === 'village' || biome === 'forest') {
      critters.push({ type: 'butterfly', x: 80 + (h % 96), y: 36 + (h % 40), baseX: 80 + (h % 96), baseY: 36 + (h % 40), phase: h % 6, color: '#fff3a1' });
    }
    return { map: grid.map((row) => row.join('')), enemies, critters };
  }

  // Enforce every shared seam on the 8x8 island (E/W rows 3,4; N/S cols 7,8)
  const OVERWORLD = {};
  for (let ry = 0; ry < WORLD_ROWS; ry += 1) {
    for (let rx = 0; rx < WORLD_COLS; rx += 1) {
      const key = `${rx},${ry}`;
      const meta = GRID_META[ry][rx];
      const base = LANDMARKS[key] || generateRoom(rx, ry, meta);
      const grid = base.map.map((row) => row.split(''));

      const pathChar = meta.biome === 'beach' || meta.biome === 'desert' || meta.biome === 'coast' ? 'S' : 'P';
      // Guarantee smooth horizontal road across rows 3,4
      for (let c = 0; c < 16; c += 1) {
        if (grid[3][c] !== 'P' && grid[3][c] !== 'S' && grid[3][c] !== 'B' && grid[3][c] !== 'D' && grid[3][c] !== 'E' && grid[3][c] !== 'G' && grid[3][c] !== 'F') {
          if (c === 0 || c === 15 || !LANDMARKS[key]) grid[3][c] = grid[3][c] === 'W' ? 'B' : pathChar;
        }
        if (grid[4][c] !== 'P' && grid[4][c] !== 'S' && grid[4][c] !== 'B' && grid[4][c] !== 'D' && grid[4][c] !== 'E' && grid[4][c] !== 'V' && grid[4][c] !== 'G' && grid[4][c] !== 'F') {
          if (c === 0 || c === 15 || !LANDMARKS[key]) grid[4][c] = grid[4][c] === 'W' ? 'B' : pathChar;
        }
      }
      // Guarantee smooth vertical road across cols 7,8
      for (let r = 0; r < 8; r += 1) {
        if (grid[r][7] !== 'P' && grid[r][7] !== 'S' && grid[r][7] !== 'B' && grid[r][7] !== 'D' && grid[r][7] !== 'E' && grid[r][7] !== 'G' && grid[r][7] !== 'F') {
          if (r === 0 || r === 7 || !LANDMARKS[key]) grid[r][7] = grid[r][7] === 'W' ? 'B' : pathChar;
        }
        if (grid[r][8] !== 'P' && grid[r][8] !== 'S' && grid[r][8] !== 'B' && grid[r][8] !== 'D' && grid[r][8] !== 'E' && grid[r][8] !== 'G' && grid[r][8] !== 'F') {
          if (r === 0 || r === 7 || !LANDMARKS[key]) grid[r][8] = grid[r][8] === 'W' ? 'B' : pathChar;
        }
      }
      if (meta.portal) {
        grid[meta.portal.row][meta.portal.col] = 'E';
      }

      OVERWORLD[key] = {
        name: meta.name,
        biome: meta.biome,
        portal: meta.portal || null,
        map: grid.map((row) => row.join('')),
        enemies: base.enemies || [],
        critters: base.critters || [],
      };
    }
  }

  // Shared 16x8 dungeon arena base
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
      returnRoom: '2,5', returnCol: 11, returnRow: 4,
      floor1: '#2b476e', floor2: '#203757', floorHi: '#42699c',
      wall1: '#426494', wall2: '#293e5c', wallHi: '#749cd4', accent: '#39ffb6', border: 'stone',
    },
    D2: {
      id: 'D2', name: 'GRUTA CANTARO', instrumentIndex: 1, bossType: 'genie', bossHp: 3,
      returnRoom: '1,1', returnCol: 5, returnRow: 3,
      floor1: '#3a4a38', floor2: '#2d3b2b', floorHi: '#566e52',
      wall1: '#596e52', wall2: '#374732', wallHi: '#8ba880', accent: '#ff8ec7', border: 'stone',
    },
    D3: {
      id: 'D3', name: 'CAVERNA LLAVE', instrumentIndex: 2, bossType: 'slimeEye', bossHp: 4,
      returnRoom: '3,3', returnCol: 12, returnRow: 2,
      floor1: '#284d5e', floor2: '#1e3a47', floorHi: '#3d748f',
      wall1: '#3e6f85', wall2: '#264654', wallHi: '#6cb0cf', accent: '#70e0ff', border: 'stone',
    },
    D4: {
      id: 'D4', name: 'TUNEL PESCA', instrumentIndex: 3, bossType: 'angler', bossHp: 3,
      returnRoom: '4,1', returnCol: 5, returnRow: 4,
      floor1: '#1d4c6e', floor2: '#163a54', floorHi: '#2f75a8',
      wall1: '#2d6891', wall2: '#1a425e', wallHi: '#5baae0', accent: '#ffe066', border: 'water',
    },
    D5: {
      id: 'D5', name: 'FAUCES GATO', instrumentIndex: 4, bossType: 'eel', bossHp: 4,
      returnRoom: '4,6', returnCol: 11, returnRow: 3,
      floor1: '#2f3d66', floor2: '#222d4d', floorHi: '#485d99',
      wall1: '#495b91', wall2: '#2d395e', wallHi: '#7c94db', accent: '#ff944d', border: 'water',
    },
    D6: {
      id: 'D6', name: 'TEMPLO ROSTRO', instrumentIndex: 5, bossType: 'facade', bossHp: 3,
      returnRoom: '6,2', returnCol: 10, returnRow: 2,
      floor1: '#69533b', floor2: '#52402d', floorHi: '#917456',
      wall1: '#997a54', wall2: '#665036', wallHi: '#d4b082', accent: '#c084fc', border: 'stone',
    },
    D7: {
      id: 'D7', name: 'TORRE AGUILA', instrumentIndex: 6, bossType: 'eagle', bossHp: 4,
      returnRoom: '7,0', returnCol: 11, returnRow: 2,
      floor1: '#524b6b', floor2: '#403a54', floorHi: '#756b99',
      wall1: '#756b96', wall2: '#4a4361', wallHi: '#aca0d6', accent: '#ff5266', border: 'sky',
    },
    D8: {
      id: 'D8', name: 'ROCA TORTUGA', instrumentIndex: 7, bossType: 'hotHead', bossHp: 4,
      returnRoom: '0,0', returnCol: 10, returnRow: 3,
      floor1: '#4a2f2e', floor2: '#382221', floorHi: '#734846',
      wall1: '#784641', wall2: '#4f2c29', wallHi: '#b56e67', accent: '#ff9a3c', border: 'lava',
    },
    D9: {
      id: 'D9', name: 'INTERIOR HUEVO', instrumentIndex: null, bossType: 'nightmare', bossHp: 5,
      returnRoom: '3,0', returnCol: 7, returnRow: 4,
      floor1: '#14132b', floor2: '#0e0d21', floorHi: '#2f2b5e',
      wall1: '#2e2459', wall2: '#1b1438', wallHi: '#775cd9', accent: '#00f0ff', border: 'void',
    },
  };
  Object.values(DUNGEONS).forEach((d) => {
    d.map = ARENA_BASE.map((row) => row);
  });

  // Full 8x8 Koholint Any% speedrun route
  const SPEEDRUN_STEPS = [
    { kind: 'item', room: '1,6', item: 'sword', col: 11, row: 3 },
    { kind: 'item', room: '0,2', item: 'key', col: 14, row: 3 },
    { kind: 'dungeon', id: 'D1', room: '2,5' },
    { kind: 'dungeon', id: 'D2', room: '1,1' },
    { kind: 'visit', room: '3,2', col: 7, row: 3 },
    { kind: 'dungeon', id: 'D3', room: '3,3' },
    { kind: 'dungeon', id: 'D4', room: '4,1' },
    { kind: 'dungeon', id: 'D5', room: '4,6' },
    { kind: 'visit', room: '5,5', col: 7, row: 3 },
    { kind: 'visit', room: '6,5', col: 7, row: 3 },
    { kind: 'dungeon', id: 'D6', room: '6,2' },
    { kind: 'dungeon', id: 'D7', room: '7,0' },
    { kind: 'dungeon', id: 'D8', room: '0,0' },
    { kind: 'ballad', room: '3,0' },
    { kind: 'dungeon', id: 'D9', room: '3,0' },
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
