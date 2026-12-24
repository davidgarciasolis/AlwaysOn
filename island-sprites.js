(function () {
  'use strict';

  const CACHE = new Map();

  function getSprite(key, rows, palette, flipX) {
    const ck = flipX ? `${key}_fx` : key;
    if (CACHE.has(ck)) return CACHE.get(ck);
    const h = rows.length;
    const w = rows[0].length;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const cx = c.getContext('2d');
    if (cx && typeof cx.fillRect === 'function') {
      for (let r = 0; r < h; r += 1) {
        const line = rows[r];
        for (let col = 0; col < w; col += 1) {
          const ch = line[flipX ? w - 1 - col : col];
          const color = palette[ch];
          if (color) {
            cx.fillStyle = color;
            cx.fillRect(col, r, 1, 1);
          }
        }
      }
    }
    CACHE.set(ck, c);
    return c;
  }

  // Palettes
  const P_HERO = {
    '.': null, K: '#181e24', G: '#31c94c', D: '#167a32', L: '#86f27e',
    S: '#f7c89c', T: '#d9986c', H: '#e6a825', Y: '#ffdf6b',
    B: '#703d1c', W: '#f7c631', C: '#e0ecf5', E: '#6e869e',
  };

  const P_NPC = {
    '.': null, K: '#181e24', R: '#d94c26', O: '#f78548', F: '#ff96ba',
    S: '#f7c89c', T: '#d9986c', P: '#e8587a', Q: '#ffb0c4', U: '#3489c7', W: '#fff',
  };

  const P_CUCCO = {
    '.': null, K: '#181e24', W: '#fffdf7', G: '#d8dde6', R: '#e63946', Y: '#f7a528',
  };

  const P_SLIME = {
    '.': null, K: '#181e24', C: '#26bfd4', L: '#8ef7ff', D: '#157c8f', W: '#ffffff',
  };

  const P_CRAB = {
    '.': null, K: '#181e24', R: '#e04f3e', L: '#ff9482', D: '#a32c20', W: '#ffffff',
  };

  const P_BEETLE = {
    '.': null, K: '#181e24', P: '#804ee6', L: '#bfa1ff', D: '#4d2899', Y: '#fff078', R: '#ff5277',
  };

  const P_GUARD = {
    '.': null, K: '#181e24', R: '#cc3544', L: '#ff808d', D: '#821c27',
    S: '#f0b889', B: '#6e3d1e', C: '#dce8f5', W: '#ffffff', G: '#f7c631',
  };

  const P_WHALE = {
    '.': null, K: '#181e24', B: '#2f9ed6', L: '#7ae0ff', D: '#186499',
    W: '#f5fcff', C: '#c8f0ff', G: '#f7c631', Y: '#fff59c',
  };

  const P_EGG = {
    '.': null, K: '#181e24', W: '#fffdf5', C: '#f2ecda', D: '#d1c8ae', S: '#afa68c',
    P: '#f280b5', B: '#62e0ff', Y: '#f7c631', G: '#5df5a8',
  };

  // Hero 16x14 pixel matrices
  const HERO = {
    down0: [
      '......KKKK......',
      '.....KLLLLK.....',
      '....KGGGGGGK....',
      '...KKGGGGGGKK...',
      '..KGGYYYYYYGGK..',
      '..KHHSSSSSSHHK..',
      '..KHSKSSSSKSHK..',
      '..KSSSKSSKSSSK..',
      '...KTTSSSSSTKK..',
      '..KGGKWWWWKCEK..',
      '..KGGGGGGGKCEK..',
      '..KDBBBBBBKCEK..',
      '...KBBK..KBBK...',
      '...KKKK..KKKK...',
    ],
    down1: [
      '......KKKK......',
      '.....KLLLLK.....',
      '....KGGGGGGK....',
      '...KKGGGGGGKK...',
      '..KGGYYYYYYGGK..',
      '..KHHSSSSSSHHK..',
      '..KHSKSSSSKSHK..',
      '..KSSSKSSKSSSK..',
      '...KTTSSSSSTKK..',
      '..KGGKWWWWKCEK..',
      '..KGGGGGGGKCEK..',
      '...KBBKKKKBDK...',
      '..KBBK....KKKK..',
      '..KKKK..........',
    ],
    up0: [
      '......KKKK......',
      '.....KLLLLK.....',
      '....KGGGGGGK....',
      '...KGGGGGGGGK...',
      '..KGGDDDDDDGGK..',
      '..KGGDDDDDDGGK..',
      '..KDDGDDDDGDDK..',
      '...KHHGGGGHHK...',
      '...KGGGGGGGGK...',
      '..KGGWWWWWWGGK..',
      '..KGGGGGGGGGGK..',
      '..KDBBBBBBBBDK..',
      '...KBBK..KBBK...',
      '...KKKK..KKKK...',
    ],
    up1: [
      '......KKKK......',
      '.....KLLLLK.....',
      '....KGGGGGGK....',
      '...KGGGGGGGGK...',
      '..KGGDDDDDDGGK..',
      '..KGGDDDDDDGGK..',
      '..KDDGDDDDGDDK..',
      '...KHHGGGGHHK...',
      '...KGGGGGGGGK...',
      '..KGGWWWWWWGGK..',
      '..KGGGGGGGGGGK..',
      '...KBBBBBBBBK...',
      '...KKKK..KBBK...',
      '.........KKKK...',
    ],
    right0: [
      '....KKKK........',
      '...KLLLLK.......',
      '..KGGGGGGKK.....',
      '.KDDGGGGGGGKK...',
      '.KDKGYYYYYYHK...',
      '..KKHHSSSSSHK...',
      '...KHSSSKSSHK...',
      '...KSSSSSSSTK...',
      '..KCEKGGGGGGK...',
      '..KCEKGGGGGGK...',
      '..KCEKWWWWGGK...',
      '..KKKKBBBBBBDK..',
      '...KBBK..KBBK...',
      '...KKKK..KKKK...',
    ],
    right1: [
      '....KKKK........',
      '...KLLLLK.......',
      '..KGGGGGGKK.....',
      '.KDDGGGGGGGKK...',
      '.KDKGYYYYYYHK...',
      '..KKHHSSSSSHK...',
      '...KHSSSKSSHK...',
      '...KSSSSSSSTK...',
      '..KCEKGGGGGGK...',
      '..KCEKGGGGGGK...',
      '..KCEKWWWWGGK...',
      '..KKKKBBBBBBK...',
      '....KBBK..KKKK..',
      '....KKKK........',
    ],
    itemGet: [
      '..KK..KKKK..KK..',
      '.KSSKKLLLLKKSSK.',
      '.KGGKGGGGGGKGGK.',
      '..KKGGYYYYGGKK..',
      '..KHHSSSSSSHHK..',
      '..KHSKSSSSKSHK..',
      '..KSSSKSSKSSSK..',
      '...KTTSSSSSTK...',
      '...KGGGGGGGGK...',
      '...KGGWWWWGGK...',
      '...KGGGGGGGGK...',
      '...KBBBBBBBBK...',
      '...KBBK..KBBK...',
      '...KKKK..KKKK...',
    ],
  };

  // Marin-inspired villager NPC (16x15)
  const NPC = [
    '.....KKKKKK.....',
    '...KKOORRRRKF...',
    '..KROOORRRRKKK..',
    '..KRROOORRRROK..',
    '..KRRSSSSSSRRK..',
    '..KRSKSSSSKSRK..',
    '..KRSSSSSSSSRK..',
    '...KTTSSSSSTK...',
    '...KWWQQQQWWK...',
    '..KPPPQQQQPPPK..',
    '..KPPPPPPPPPPK..',
    '..KUUUPPPPUUUK..',
    '..KPPPPPPPPPPK..',
    '...KKKK..KKKK...',
  ];

  const CUCCO = {
    f0: [
      '.....KKK....',
      '....KRRRK...',
      '...KKRWWK...',
      '..KWWWWWWK..',
      '.KYYWWKWWGK.',
      '.KWWWWWGWWK.',
      '..KWGWWWGGK.',
      '..KWWGGGGK..',
      '...KKK..KK..',
      '...KY...KY..',
    ],
    f1: [
      '.....KKK....',
      '....KRRRK...',
      '...KKRWWK...',
      '..KWWWWWWK..',
      '.KYYWWKWWGK.',
      'KWWGGGGWWWK.',
      '.KWWWWWWWWK.',
      '..KWWGGGGK..',
      '..KKK..KKK..',
      '..KY....KY..',
    ],
  };

  const SLIME = {
    f0: [
      '....KKKKKK....',
      '..KKLLCCCCKK..',
      '.KLLCCCCCCCCK.',
      '.KLCCKCCCKCCK.',
      'KCCCCKCCCKCCDK',
      'KCCCCCCCCCCDDK',
      'KCDDDDDDDDDDDK',
      '.KKKKKKKKKKKK.',
    ],
    f1: [
      '...KKKKKKKK...',
      '.KKLLCCCCCCKK.',
      'KLLCCCCCCCCCCK',
      'KLCCCKCCCKCCDK',
      'KCCCCCCCCCCDDK',
      'KCCDDDDDDDDDDK',
      '.KKKKKKKKKKKK.',
    ],
  };

  const CRAB = {
    f0: [
      '..KK......KK..',
      '.KRLK.KK.KLRK.',
      '.KRRKRRRRKRRK.',
      '..KKRLLRRRRK..',
      '.KRRKRRKRRRRK.',
      'KRRDRRRRRRDDRK',
      'K.KKRRRRRRKK.K',
      '..K.K.KK.K.K..',
    ],
    f1: [
      '.KK........KK.',
      'KRLK.KKKK.KLRK',
      '.KKKRRRRRRKKK.',
      '..KRRLLRRRRK..',
      '.KRRKRRKRRRRK.',
      'KRRDRRRRRRDDRK',
      '.KK.KKKKKK.KK.',
      '.K..K....K..K.',
    ],
  };

  const BEETLE = {
    f0: [
      '...KKKKKKKK...',
      '..KLLPPPPPPK..',
      '.KLPPLPPPPPPK.',
      '.KPPYPPPPYPPK.',
      'KPPPPPPPPPPDDK',
      'KPPDRRRRRRDPPK',
      '.KKPDDDDDDPKK.',
      '..KK..KK..KK..',
    ],
    f1: [
      '...KKKKKKKK...',
      '..KLLPPPPPPK..',
      '.KLPPLPPPPPPK.',
      '.KPPYPPPPYPPK.',
      'KPPPPPPPPPPDDK',
      'KPPDRRRRRRDPPK',
      'KK.PDDDDDDP.KK',
      'K...KK..KK...K',
    ],
  };

  const GUARD = {
    f0: [
      '....KKKKKK...K',
      '...KLLRRRRK.KC',
      '..KRRSSSSRRKKC',
      '..KRSKSSKSRK.B',
      '..KRRRRRRRRK.B',
      '..KGGDDDDGGK.B',
      '.KCCKRRRRKKK.B',
      '.KCCKRRRRK...B',
      '..KKKDDDDK...B',
      '..KBBK..KBBK..',
      '..KKKK..KKKK..',
    ],
    f1: [
      '....KKKKKK...K',
      '...KLLRRRRK.KC',
      '..KRRSSSSRRKKC',
      '..KRSKSSKSRK.B',
      '..KRRRRRRRRK.B',
      '..KGGDDDDGGK.B',
      '.KCCKRRRRKKK.B',
      '.KCCKRRRRK...B',
      '..KKKDDDDK...B',
      '...KBBKKBBK...',
      '...KKKK.KKK...',
    ],
  };

  // Sculpted giant Wind Fish Egg (40x32)
  const EGG = [
    '...............KKKKKKKKKK...............',
    '.............KKWWWWWWWWWWKK.............',
    '...........KKWWWWWPPPWWWWWWKK...........',
    '..........KWWWWWWPPPPPWWWWWWWK..........',
    '.........KWWWWWWWPPPPPWWWWWWWWK.........',
    '........KWWWWWWWWWPPPWWCCWWWWWWK........',
    '.......KWWWWWWCCWWWWWWWCCCCWWWWCK.......',
    '......KWWWWCCWWWWWWBBBBWWCCCCWWWCK......',
    '......KWWCCCCWWWWWBBBBBBWWCCCWWWCK......',
    '.....KWWCCCWWWWWWWBBBBBBWWWWWWWWWDK.....',
    '.....KWWCCCWWWWWWWWBBBBWWWWWWGGWWDK.....',
    '....KWWWCCCWWYYYYWWWWWWWWWWWGGGGWWDK....',
    '....KWWCCCCWYYYYYYWWWWWWWWWWGGGGWWDK....',
    '....KWWCCCCWYYYYYYWWCCCCWWWWGGWWWDK.....',
    '....KWWWCCCCWYYYYWWCCCCCCWWWWWWWWDK.....',
    '....KWWWCCCCCWWWWWWCCCCCCCCWWWDDDK......',
    '.....KWWCCCCCCCCCCCWWPPPPWWCCDDDDK......',
    '.....KWWWCCCCCCCCCCWPPPPPPWCCDDDK.......',
    '......KWWWCCCCCCDDDDWPPPPWWCDDDDK.......',
    '.......KWWWCDDDDDDDDDDDDDDDDDSSK........',
    '........KWWWDDDDDDDDDDDDDDDDSSK.........',
    '.........KKWWDDDDDDDDDDDDDDSSK..........',
    '...........KKSSDDDDDDDDDDSSKK...........',
    '.............KKKKKKKKKKKKKK.............',
  ];

  // Majestic Winged Wind Fish (56x28, 2 wing frames)
  const WHALE_UP = [
    '........................KKKKKKK.........................',
    '.......................KLLLLLLLK........................',
    '......................KBBBBLLLLLK.......................',
    '.....................KWWWWBBBBLLK.......................',
    '....................KWWWWWCBBBBBK.......................',
    '...................KWWWWWWWCCBBBK.......................',
    '..................KWWCCCCCCWWCBBK.......................',
    '.................KWWWWWWWWWWCBBK..KKKK..................',
    '................KWWWWWWWWWCBBK...KGGGGK.................',
    'KKKKK..........KKBBBBBBBBBBKK...KGYYYYGK................',
    'KLLLLK.......KKLLBBBBBBBBBBBBKKKKBBBBBBKKK..............',
    'KBBBBBK....KKLLBBBBBBBBBBBBBBBBBBBBBBBBBBBK.............',
    '.KBBBBKK.KKLLBBDDLLBBDDLLBBBBBBBBBBBBBBLLLBK............',
    '..KBBBBBKKLBBDDLLBBDDLLBBBBBBBBBBBBBBBKWLBBK............',
    '...KBBBBKKBWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWBBK............',
    '...KBBBBKKWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWBK............',
    '..KBBBBBKKCWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWCK.............',
    '.KBBBBKK..KCCCWWWWWWWWWWWWWWWWWWWWWWCCCCKK..............',
    'KLLLLK.....KKKCCCCCCCCCCCCCCCCCCCCCCKKKK................',
    'KKKKK.........KKKKKKKKKKKKKKKKKKKKKK....................',
  ];

  const WHALE_DN = [
    '..................................KKKK..................',
    '.................................KGGGGK.................',
    '................................KGYYYYGK................',
    'KKKKK..........KKKKKKKKKKKKKK...KBBBBBBKKK..............',
    'KLLLLK.......KKLLBBBBBBBBBBBBKKKKBBBBBBBBBKK............',
    'KBBBBBK....KKLLBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK...........',
    '.KBBBBKK.KKLLBBDDLLBBDDLLBBBBBBBBBBBBBBBBLLLBK..........',
    '..KBBBBBKKLBBDDLLBBDDLLBBBBBBBBBBBBBBBBBKWLBBK..........',
    '...KBBBBKKBWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWBBK..........',
    '...KBBBBKKWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWBK..........',
    '..KBBBBBKKCWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWCK...........',
    '.KBBBBKK..KWWKKKKWWWWWWWWWWWWWWWWWWWWWCCCCKK............',
    'KLLLLK.....KWWWWWCBBBBBBBBKKKKKKKKKKKKKKKK..............',
    'KKKKK......KWWWWWCCBBBBBBK..............................',
    '............KWWWWWWCBBBBK...............................',
    '.............KWWWWWCCBBK................................',
    '..............KLLLLLLKK.................................',
    '...............KKKKKK...................................',
  ];

  window.AlwaysOnSprites = {
    getSprite,
    drawHeroSprite(ctx, key, x, y, flipX) {
      const spr = getSprite(`hero_${key}`, HERO[key] || HERO.down0, P_HERO, flipX);
      if (spr && typeof ctx.drawImage === 'function') ctx.drawImage(spr, Math.round(x), Math.round(y));
    },
    drawNpcSprite(ctx, x, y) {
      const spr = getSprite('npc', NPC, P_NPC, false);
      if (spr && typeof ctx.drawImage === 'function') ctx.drawImage(spr, Math.round(x), Math.round(y));
    },
    drawCuccoSprite(ctx, x, y, frame, flipX) {
      const k = frame ? 'f1' : 'f0';
      const spr = getSprite(`cucco_${k}`, CUCCO[k], P_CUCCO, flipX);
      if (spr && typeof ctx.drawImage === 'function') ctx.drawImage(spr, Math.round(x), Math.round(y));
    },
    drawEnemySprite(ctx, type, x, y, frame) {
      const k = frame ? 'f1' : 'f0';
      let spr = null;
      if (type === 'slime') spr = getSprite(`slime_${k}`, SLIME[k], P_SLIME, false);
      else if (type === 'crab') spr = getSprite(`crab_${k}`, CRAB[k], P_CRAB, false);
      else if (type === 'beetle') spr = getSprite(`beetle_${k}`, BEETLE[k], P_BEETLE, false);
      else spr = getSprite(`guard_${k}`, GUARD[k], P_GUARD, false);
      if (spr && typeof ctx.drawImage === 'function') ctx.drawImage(spr, Math.round(x), Math.round(y));
    },
    drawEggSprite(ctx, x, y) {
      const spr = getSprite('egg', EGG, P_EGG, false);
      if (spr && typeof ctx.drawImage === 'function') ctx.drawImage(spr, Math.round(x), Math.round(y));
    },
    drawWhaleSprite(ctx, x, y, flapUp) {
      const spr = getSprite(flapUp ? 'whale_up' : 'whale_dn', flapUp ? WHALE_UP : WHALE_DN, P_WHALE, false);
      if (spr && typeof ctx.drawImage === 'function') ctx.drawImage(spr, Math.round(x), Math.round(y));
    },
  };
})();
