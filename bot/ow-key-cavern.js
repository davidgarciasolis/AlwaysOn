(function (global) {
  'use strict';

  const Bot = global.AlwaysOnBot;
  if (!Bot || typeof Bot.registerChapter !== 'function') return;
  const { ITEM, ENTITY, MAP } = Bot;
  const LINK_DIR_OPP = ['left', 'right', 'down', 'up']; // 0=right,1=left,2=up,3=down

  const MADAM_MEOWMEOW = 0x79;
  const MEOWMEOW_HOUSE = 0xa7;

  const RETURN_BOWWOW = [
    { room: 0x24, dir: 'west', tx: 0, ty: 2, next: 0x23 },
    { room: 0x23, dir: 'west', tx: 0, ty: 3, next: 0x22 },
    { room: 0x22, dir: 'south', tx: 4, ty: 7, next: 0x32 },
    { room: 0x32, dir: 'west', tx: 0, ty: 5, next: 0x31 },
    { room: 0x31, dir: 'west', tx: 0, ty: 5, next: 0x30, jump: true },
    { room: 0x30, dir: 'south', tx: 5, ty: 7, next: 0x40 },
    { room: 0x40, dir: 'east', tx: 9, ty: 2, next: 0x41 },
    { room: 0x41, dir: 'south', tx: 4, ty: 7, next: 0x51 },
    { room: 0x51, dir: 'south', tx: 5, ty: 7, next: 0x61 },
    { room: 0x61, dir: 'south', tx: 6, ty: 7, next: 0x71 },
    { room: 0x71, dir: 'west', tx: 0, ty: 2, next: 0x70 },
    { room: 0x70, dir: 'south', tx: 7, ty: 7, next: 0x80 },
    { room: 0x80, dir: 'south', tx: 6, ty: 7, next: 0x90 },
    { room: 0x90, dir: 'south', tx: 6, ty: 7, next: 0xa0 },
    { room: 0xa0, dir: 'east', tx: 9, ty: 6, next: 0xa1 },
  ];

  const TO_TRENDY_GAME = [
    { room: 0xa1, dir: 'east', tx: 9, ty: 6, next: 0xa2 },
    { room: 0xa2, dir: 'south', tx: 5, ty: 7, next: 0xb2 },
    { room: 0xb2, dir: 'east', tx: 9, ty: 5, next: 0xb3 },
  ];

  const TO_MAMASHA = [
    { room: 0xb3, dir: 'north', tx: 6, ty: 0, next: 0xa3 },
    { room: 0xa3, dir: 'north', tx: 6, ty: 0, next: 0x93 },
    { room: 0x93, dir: 'north', tx: 5, ty: 0, next: 0x83 },
    { room: 0x83, dir: 'west', tx: 0, ty: 5, next: 0x82 },
  ];

  const TO_CIAOCIAO = [
    { room: 0x82, dir: 'east', tx: 9, ty: 5, next: 0x83 },
    { room: 0x83, dir: 'south', tx: 5, ty: 7, next: 0x93 },
    { room: 0x93, dir: 'south', tx: 6, ty: 7, next: 0xa3 },
    { room: 0xa3, dir: 'west', tx: 0, ty: 5, next: 0xa2 },
    { room: 0xa2, dir: 'west', tx: 0, ty: 7, next: 0xa1 },
  ];

  const TO_SALE = [
    { room: 0xa1, dir: 'west', tx: 0, ty: 6, next: 0xa0 },
    { room: 0xa0, dir: 'south', tx: 6, ty: 7, next: 0xb0 },
    { room: 0xb0, dir: 'south', tx: 6, ty: 7, next: 0xc0 },
    { room: 0xc0, dir: 'east', tx: 9, ty: 1, next: 0xc1 },
    { room: 0xc1, dir: 'west', tx: 0, ty: 7, next: 0xc0 },
    { room: 0xc0, dir: 'south', tx: 9, ty: 7, next: 0xd0 },
    { room: 0xd0, dir: 'south', tx: 3, ty: 7, next: 0xe0 },
    { room: 0xe0, dir: 'east', tx: 9, ty: 1, next: 0xe1 },
    { room: 0xe1, dir: 'east', tx: 9, ty: 3, next: 0xe2 },
    { room: 0xe2, dir: 'east', tx: 9, ty: 3, next: 0xe3 },
  ];

  const TO_E5 = [
    { room: 0xe3, dir: 'east', tx: 9, ty: 3, next: 0xe4 },
    { room: 0xe4, dir: 'east', tx: 9, ty: 3, next: 0xe5 },
  ];

  const TO_84_FROM_SOUTH = [
    { room: 0xe5, dir: 'west', tx: 0, ty: 3, next: 0xe4 },
    { room: 0xe4, dir: 'west', tx: 0, ty: 3, next: 0xe3 },
    { room: 0xe3, dir: 'west', tx: 0, ty: 3, next: 0xe2 },
    { room: 0xe2, dir: 'west', tx: 0, ty: 3, next: 0xe1 },
    { room: 0xe1, dir: 'west', tx: 0, ty: 2, next: 0xe0 },
    { room: 0xe0, dir: 'north', tx: 2, ty: 0, next: 0xd0 },
    { room: 0xd0, dir: 'east', tx: 9, ty: 5, next: 0xd1 },
    { room: 0xd1, dir: 'north', tx: 8, ty: 0, next: 0xc1 },
    { room: 0xc1, dir: 'west', tx: 0, ty: 1, next: 0xc0 },
    { room: 0xc0, dir: 'north', tx: 6, ty: 0, next: 0xb0 },
    { room: 0xb0, dir: 'north', tx: 8, ty: 0, next: 0xa0 },
    { room: 0xa0, dir: 'east', tx: 9, ty: 6, next: 0xa1 },
    { room: 0xa1, dir: 'east', tx: 9, ty: 6, next: 0xa2 },
    { room: 0xa2, dir: 'north', tx: 1, ty: 0, next: 0x92 },
    { room: 0x92, dir: 'east', tx: 9, ty: 5, next: 0x93 },
    { room: 0x93, dir: 'east', tx: 9, ty: 2, next: 0x94 },
    { room: 0x94, dir: 'north', tx: 8, ty: 0, next: 0x84 },
  ];

  const TO_84_FROM_MABE = [
    ...TO_TRENDY_GAME,
    { room: 0xb3, dir: 'north', tx: 6, ty: 0, next: 0xa3 },
    { room: 0xa3, dir: 'north', tx: 6, ty: 0, next: 0x93 },
    { room: 0x93, dir: 'east', tx: 9, ty: 2, next: 0x94 },
    { room: 0x94, dir: 'north', tx: 8, ty: 0, next: 0x84 },
  ];

  const TO_TRENDY_FROM_84 = [
    { room: 0x84, dir: 'south', tx: 8, ty: 7, next: 0x94 },
    { room: 0x94, dir: 'west', tx: 0, ty: 2, next: 0x93 },
    { room: 0x93, dir: 'south', tx: 6, ty: 7, next: 0xa3 },
    { room: 0xa3, dir: 'south', tx: 6, ty: 7, next: 0xb3 },
  ];

  const TO_SHOP_FROM_TRENDY = [
    { room: 0xb3, dir: 'north', tx: 6, ty: 0, next: 0xa3 },
    { room: 0xa3, dir: 'north', tx: 6, ty: 0, next: 0x93 },
  ];

  const TO_SHOP_FROM_84 = [
    { room: 0x84, dir: 'south', tx: 8, ty: 7, next: 0x94 },
    { room: 0x94, dir: 'west', tx: 0, ty: 2, next: 0x93 },
  ];

  const TO_KIKI_FROM_SHOP = [
    { room: 0x93, dir: 'east', tx: 9, ty: 2, next: 0x94 },
    { room: 0x94, dir: 'east', tx: 9, ty: 2, next: 0x95 },
    { room: 0x95, dir: 'south', tx: 2, ty: 7, next: 0xa5 },
    { room: 0xa5, dir: 'south', tx: 2, ty: 7, next: 0xb5 },
    { room: 0xb5, dir: 'south', tx: 6, ty: 7, next: 0xc5 },
    { room: 0xc5, dir: 'east', tx: 9, ty: 1, next: 0xc6 },
    { room: 0xc6, dir: 'south', tx: 1, ty: 7, next: 0xd6 },
    { room: 0xd6, dir: 'east', tx: 9, ty: 6, next: 0xd7 },
    { room: 0xd7, dir: 'north', tx: 8, ty: 0, next: 0xc7 },
    { room: 0xc7, dir: 'north', tx: 8, ty: 0, next: 0xb7 },
    { room: 0xb7, dir: 'north', tx: 8, ty: 0, next: 0xa7 },
    { room: 0xa7, dir: 'east', tx: 9, ty: 2, next: 0xa8 },
    { room: 0xa8, dir: 'north', tx: 4, ty: 0, next: 0x98 },
    { room: 0x98, dir: 'north', tx: 4, ty: 0, next: 0x88 },
    { room: 0x88, dir: 'east', tx: 9, ty: 5, next: 0x89 },
    { room: 0x89, dir: 'north', tx: 5, ty: 0, next: 0x79 },
    { room: 0x79, dir: 'east', tx: 9, ty: 6, next: 0x7a },
    { room: 0x7a, dir: 'east', tx: 9, ty: 6, next: 0x7b },
  ];

  const TRADES = [
    { room: 0xb3, house: 0xa0, route: TO_TRENDY_GAME, label: 'JUEGO DE LA GRÚA' },
    { room: 0x82, house: 0xa6, npc: 0x74, route: TO_MAMASHA, label: 'TRUEQUE · LAZO' },
    { room: 0xa1, house: 0xb2, npc: 0x78, route: TO_CIAOCIAO, label: 'TRUEQUE · COMIDA PARA PERRO' },
    { room: 0xe3, house: 0xfe, npc: 0xcd, route: TO_SALE, label: 'TRUEQUE · PLÁTANOS' },
  ];

  function owOpened(gs, r) {
    return gs.owStatus ? (gs.owStatus[r] & 0x10) !== 0 : false;
  }

  function in2Opened(gs, r) {
    return gs.in2Status ? (gs.in2Status[r] & 0x10) !== 0 : false;
  }

  function equipPair(bot, gs, itemA, itemB) {
    if (itemA && bot._hasItem(gs, itemA) && bot._itemButton(gs, itemA) !== 'a') {
      const eq = bot._ensureEquipped(gs, itemA, 'a');
      if (!eq.done) return eq.buttons;
    }
    if (itemB && bot._hasItem(gs, itemB) && bot._itemButton(gs, itemB) !== 'b') {
      const eq = bot._ensureEquipped(gs, itemB, 'b');
      if (!eq.done) return eq.buttons;
    }
    return null;
  }

  function liftPot(bot, gs, potTx, potTy, throwDir) {
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BRACELET);
    if (eq) return eq;
    const braceletBtn = bot._itemButton(gs, ITEM.BRACELET) || 'b';
    if (gs.carrying > 1 || (gs.carrying === 1 && gs.linkBlocked !== 0)) {
      bot._owPull = null;
      return [];
    }
    if (gs.carrying === 1) {
      bot._owPull = null;
      const p = bot._pulse(braceletBtn, 4, 12);
      return p ? [throwDir, p] : [throwDir];
    }
    if (bot._owPull && bot._owPull.room === gs.mapRoom && bot.frame < bot._owPull.until && gs.linkBlocked === 1) {
      return [bot._owPull.dir, braceletBtn];
    }
    if (gs.linkBlocked === 1 && gs.linkAnim >= 54 && gs.linkAnim <= 61) {
      const pullDir = LINK_DIR_OPP[gs.linkDir] || 'left';
      bot._owPull = { room: gs.mapRoom, dir: pullDir, until: bot.frame + 16 };
      return [pullDir, braceletBtn];
    }
    bot._owPull = null;
    const adj = [
      { tx: potTx, ty: potTy + 1, face: 'up' },
      { tx: potTx - 1, ty: potTy, face: 'right' },
      { tx: potTx + 1, ty: potTy, face: 'left' },
      { tx: potTx, ty: potTy - 1, face: 'down' },
    ];
    for (const a of adj) {
      if (a.tx < 0 || a.tx > 9 || a.ty < 0 || a.ty > 7) continue;
      if (bot._getTilePhysics(gs, gs.tiles[a.ty * 10 + a.tx]) !== 0x00) continue;
      if (!bot._findPath(gs, a.tx, a.ty, { avoidEntities: false })) continue;
      const sx = a.tx * 16 + 8;
      const sy = a.ty * 16 + 16;
      if (Math.abs(gs.linkX - sx) <= 6 && Math.abs(gs.linkY - sy) <= 5) {
        return [a.face, braceletBtn];
      }
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, a.tx, a.ty, { avoidEntities: false, noSlash: true }));
    }
    return null;
  }

  function handleRoom94Rocks(bot, gs) {
    if (gs.carrying > 0) return liftPot(bot, gs, 5, 1, gs.linkTx <= 4 ? 'left' : 'right') || [];
    if (gs.tiles[1 * 10 + 5] === 0x20 && gs.tiles[2 * 10 + 5] === 0x20) {
      if (gs.linkTx <= 4) {
        if (gs.tiles[1 * 10 + 4] === 0x5c && gs.tiles[2 * 10 + 4] === 0x5c) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 2, { allowBush: true, avoidEntities: false }));
        }
        const rockTy = gs.tiles[2 * 10 + 4] !== 0x5c ? 2 : 1;
        return liftPot(bot, gs, 5, rockTy, 'left') || [];
      }
      return liftPot(bot, gs, 5, 2, 'right') || [];
    }
    return null;
  }

  function enterHouse(bot, gs, house) {
    const door = gs.warps.find((warp) => warp.pos !== 0xff && warp.room === house);
    return door ? bot._handleStallRecovery(gs, bot._enterDoor(gs, door)) : [];
  }

  function solveRupeeChestCD(bot, gs) {
    // Path without stepping on cracked 0xdf floor:
    // 1. Push (6,6) right -> 2. Push (6,3) up -> 3. Push (4,3) left -> 4. Open chest (4,2)
    if (gs.tiles[6 * 10 + 6] === 0xa7) {
      return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 5, 6, 'right'));
    }
    if (gs.tiles[3 * 10 + 6] === 0xa7) {
      return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 6, 4, 'up'));
    }
    if (gs.tiles[3 * 10 + 4] === 0xa7) {
      return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 5, 3, 'left'));
    }
    const chest = bot._findChestTile(gs) || { tx: 4, ty: 2 };
    return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
  }

  function playTrendy(bot, gs, targetVariant) {
    const owner = gs.entities.find((e) => e.type === 0x4f && e.role === 0);
    if (!owner || owner.status !== 5) return [];
    const allPrizes = gs.entities.filter((e) => e.type === 0x4f && e.role === 1);
    const dropped = allPrizes.find((p) => p.state >= 2 && p.y >= 90);
    if (dropped) {
      const dx = dropped.x - gs.linkX;
      const dy = dropped.y - gs.linkY;
      if (Math.abs(dx) <= 16 && Math.abs(dy) <= 16) {
        if (Math.abs(dx) > 2) return [dx < 0 ? 'left' : 'right'];
        if (Math.abs(dy) > 2) return [dy < 0 ? 'up' : 'down'];
        return [];
      }
      return bot._navigateToTile(gs, Math.floor(dropped.x / 16), Math.floor((dropped.y - 8) / 16),
        { avoidEntities: false, noSlash: true });
    }
    if (allPrizes.length === 0) return [];
    if (allPrizes.some((p) => p.state >= 1)) return [];
    const targets = allPrizes.filter((e) => e.variant === targetVariant && e.state === 0);
    if (targets.length === 0) {
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }
    if (owner.state <= 1) {
      if (gs.totalRupees < 10) {
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
      }
      return bot._handleStallRecovery(gs, bot._faceAndInteract(gs, owner.x, owner.y, 'a', 22, owner.type));
    }
    if (owner.state === 3) {
      if (gs.linkX > 42) return ['left'];
      return ['b'];
    }
    if (targetVariant === 0) {
      const prize = targets[0];
      if (owner.state === 4) return gs.craneX < prize.x ? ['b'] : [];
      if (owner.state === 5 || owner.state === 6) return gs.craneY < prize.y - 24 ? ['a'] : [];
      return [];
    }
    // Moving belt intercept (verified against ROM 0x13380): park at (88, 54) -> grabs (88, 78) dead-center
    if (owner.state === 4) return gs.craneX < 88 ? ['b'] : [];
    if (owner.state === 5) {
      if (targets.some((p) => p.y === 45 && p.x >= 107 && p.x <= 109)) return ['a'];
      return [];
    }
    if (owner.state === 6) return gs.craneY < 54 ? ['a'] : [];
    return [];
  }

  function tradeForBananas(bot, gs) {
    // Safety net: ensure enough rupees for Trendy Game before trying Yoshi
    if (gs.tradeItem === 0 && gs.totalRupees < 20 && !in2Opened(gs, 0xcd)) {
      bot._setStage('M11_RUPEES', 'COFRE 50R · GRÚA');
      if (gs.isIndoor) {
        if (gs.mapId === MAP.RICHARD_CAVE && gs.mapRoom === 0xcd) {
          return solveRupeeChestCD(bot, gs);
        }
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
      }
      if (gs.mapRoom === 0x94) {
        const rock = handleRoom94Rocks(bot, gs);
        if (rock) return rock;
      }
      if (gs.mapRoom === 0x84) return enterHouse(bot, gs, 0xcd);
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_PRE_CD', TO_84_FROM_MABE) || []);
    }

    const trade = TRADES[gs.tradeItem];
    bot._setStage('M11_TRADE', trade.label);
    if (gs.isIndoor) {
      if (gs.mapRoom !== trade.house) return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south'));
      if (gs.tradeItem === 0) return playTrendy(bot, gs, 0);
      const npc = bot._findEntity(gs, trade.npc);
      return npc
        ? bot._handleStallRecovery(gs, bot._faceAndInteract(gs, npc.x, npc.y, 'a', 22, trade.npc))
        : [];
    }
    if (gs.mapRoom === trade.room) return enterHouse(bot, gs, trade.house);
    if (gs.tradeItem === 3 && gs.mapRoom >= 0xe0 && gs.mapRoom <= 0xe2) {
      const shield = bot._ensureEquipped(gs, ITEM.SHIELD, 'b');
      if (!shield.done) return shield.buttons;
      const nav = bot._followStepRoute(gs, 'M11_TRADE_3', trade.route) || [];
      return bot._handleStallRecovery(gs, shield.button ? [...nav, shield.button] : nav);
    }
    if (gs.mapRoom === 0x94) {
      const rock = handleRoom94Rocks(bot, gs);
      if (rock) return rock;
    }
    if (gs.tradeItem === 0 && (gs.mapRoom === 0x84 || gs.mapRoom === 0x94 || gs.mapRoom === 0x93 || gs.mapRoom === 0xa3)) {
      const stepBack = bot._followStepRoute(gs, 'M11_TRADE_0_BACK', TO_TRENDY_FROM_84);
      return bot._handleStallRecovery(gs, stepBack || []);
    }
    const step = bot._followStepRoute(gs, 'M11_TRADE_' + gs.tradeItem, trade.route);
    return bot._handleStallRecovery(gs, step || []);
  }

  function handleRupeesAndShop(bot, gs, activePulse) {
    const hasShovel = bot._hasItem(gs, ITEM.SHOVEL);
    const hasBombs = bot._hasItem(gs, ITEM.BOMBS) && gs.bombCount > 0;
    const heartBudget = gs.health <= 32 ? 10 : 0;
    const needRupees =
      (!hasShovel && gs.totalRupees < 210 + heartBudget) ||
      (hasShovel && !hasBombs && gs.totalRupees < 10 + heartBudget);
    if (bot.seenMilestones.has('M11_SHOVEL_BOMBS') || (hasShovel && hasBombs && !gs.isIndoor && bot.stage === 'M11_KIKI')) {
      return handleKikiAndKanalet(bot, gs, activePulse);
    }

    if (gs.isIndoor) {
      if (gs.mapRoom === 0xfe) {
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
      }
      if (gs.mapId === MAP.RICHARD_CAVE && gs.mapRoom === 0xcd) {
        if (!in2Opened(gs, 0xcd)) return solveRupeeChestCD(bot, gs);
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
      }
      if (gs.mapId === MAP.TRENDY_GAME && gs.mapRoom === 0xa0) {
        if (needRupees) {
          bot._setStage('M11_RUPEES', 'GRÚA · +30R');
          return playTrendy(bot, gs, 2);
        }
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
      }
      if (gs.mapId === MAP.SHOP && gs.mapRoom === 0xa1) {
        bot._setStage('M11_SHOP', 'TIENDA · PALA Y BOMBAS');
        const needHearts = gs.health <= 32 && gs.totalRupees >= 10;
        if (gs.shopHeldItem === 0 && hasShovel && hasBombs && !needHearts) {
          bot._recordMilestone('M11_SHOVEL_BOMBS', 'Pala y Bombas compradas', gs);
          return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
        }
        const keeper = bot._findEntity(gs, 0x4d);
        if (gs.shopHeldItem !== 0 && keeper) {
          // Stay safely north of the door (y <= 98) and walk around the desk (x=104,y=96)
          if (gs.linkX > 94) {
            if (gs.linkY > 76) return ['up'];
            return ['left'];
          }
          if (gs.linkY < 92) return ['down'];
          if (gs.linkY > 98) return ['up'];
          if (gs.linkX < keeper.x - 32) return ['right'];
          const p = bot._pulse('a', 4, 14);
          return p ? ['right', p] : ['right'];
        }
        const targetX = !hasShovel ? 32 : (!hasBombs ? 128 : 64);
        if (gs.linkY > 74) return ['up'];
        if (gs.linkY < 66) return ['down'];
        if (Math.abs(gs.linkX - targetX) > 4) return [gs.linkX < targetX ? 'right' : 'left'];
        const p = bot._pulse('a', 4, 14);
        return p ? ['up', p] : ['up'];
      }
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }

    if (gs.mapRoom === 0x94) {
      const rock = handleRoom94Rocks(bot, gs);
      if (rock) return rock;
    }

    // Chest #1: OW 0xe5 (50 R)
    if (needRupees && !owOpened(gs, 0xe5)) {
      bot._setStage('M11_RUPEES', 'COFRE 50R · ESTE');
      if (gs.mapRoom === 0xe5) {
        if (gs.carrying > 0) return liftPot(bot, gs, 7, 3, 'left') || [];
        if (gs.tiles[3 * 10 + 7] === 0x20) {
          if (gs.tiles[4 * 10 + 7] === 0x20) {
            return liftPot(bot, gs, 7, 4, 'left') || [];
          }
          return liftPot(bot, gs, 7, 3, 'down') || [];
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._openChest(gs, { tx: 7, ty: 2 }));
      }
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_TO_E5', TO_E5) || []);
    }

    // Chest #2: OW 0x84 -> IN2 0xcd (50 R)
    if (needRupees && !in2Opened(gs, 0xcd)) {
      bot._setStage('M11_RUPEES', 'COFRE 50R · UKUKU');
      if (gs.mapRoom === 0x84) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return enterHouse(bot, gs, 0xcd);
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.SHIELD);
      if (eq) return eq;
      const route = (gs.mapRoom === 0xb3 || gs.mapRoom === 0xa3) ? TO_84_FROM_MABE : TO_84_FROM_SOUTH;
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_TO_84', route) || []);
    }

    // Farm 30R (+20R net) in Trendy Game until totalRupees >= 210
    if (needRupees) {
      bot._setStage('M11_RUPEES', 'CAMINO A LA GRÚA');
      if (gs.mapRoom === 0xb3) {
        return enterHouse(bot, gs, 0xa0);
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      const use84 = TO_TRENDY_FROM_84.some((s) => s.room === gs.mapRoom);
      const useMabe = !use84 && TO_TRENDY_GAME.some((s) => s.room === gs.mapRoom);
      const route = use84 ? TO_TRENDY_FROM_84 : useMabe ? TO_TRENDY_GAME : TO_84_FROM_SOUTH;
      const routeKey = use84 ? 'M11_TO_TRENDY_84' : useMabe ? 'M11_TO_TRENDY_MABE' : 'M11_TO_TRENDY_SOUTH';
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, routeKey, route) || []);
    }

    // Buy Shovel + Bombs at Mabe Shop (0x93 -> 0x0e:0xa1)
    if (!hasShovel || !hasBombs) {
      bot._setStage('M11_SHOP', 'CAMINO A LA TIENDA');
      if (gs.mapRoom === 0x93) {
        return enterHouse(bot, gs, 0xa1);
      }
      const route = (gs.mapRoom === 0xb3 || gs.mapRoom === 0xa3) ? TO_SHOP_FROM_TRENDY : TO_SHOP_FROM_84;
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_TO_SHOP', route) || []);
    }

    bot._recordMilestone('M11_SHOVEL_BOMBS', 'Pala y Bombas compradas', gs);
    bot._setStage('M11_KIKI', 'CAMINO A KIKI');
    return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_TO_KIKI', TO_KIKI_FROM_SHOP) || []);
  }

  const TO_KANALET_TUNNEL = [
    { room: 0x7b, dir: 'north', tx: 4, ty: 0, next: 0x6b },
    { room: 0x6b, dir: 'north', tx: 3, ty: 0, next: 0x5b },
    { room: 0x5b, dir: 'north', tx: 3, ty: 0, next: 0x4b },
    { room: 0x4b, dir: 'west', tx: 0, ty: 3, next: 0x4a },
  ];

  const KANALET_49_TO_58 = [
    { room: 0x49, dir: 'west', tx: 0, ty: 3, next: 0x48 },
    { room: 0x48, dir: 'south', tx: 6, ty: 7, next: 0x58 },
  ];
  const KANALET_58_TO_5A = [
    { room: 0x58, dir: 'south', tx: 5, ty: 7, next: 0x68 },
    { room: 0x68, dir: 'east', tx: 9, ty: 3, next: 0x69 },
    { room: 0x69, dir: 'east', tx: 9, ty: 5, next: 0x6a },
    { room: 0x6a, dir: 'north', tx: 4, ty: 0, next: 0x5a },
  ];
  const KANALET_5A_TO_69 = [
    { room: 0x5a, dir: 'south', tx: 4, ty: 7, next: 0x6a },
    { room: 0x6a, dir: 'west', tx: 0, ty: 3, next: 0x69 },
  ];
  const KANALET_HOSTILES = new Set([0x0b, 0x0f, 0x14, 0x15, 0x19, 0x1a, 0x1b, 0x51, 0x7a, 0x93, 0x94]);

  function getKanaletState(bot) {
    if (!bot._kanalet) {
      bot._kanalet = {
        lastLeaves: 0,
        crowDone: false,
        bomberDone: false,
        d2Done: false,
        c5Done: false,
        c6Done: false,
        bombedC5L: false,
        bombedC5R: false,
        bombAt: 0,
        sawCrowWake: false,
        sawD2Hostile: false,
        sawBomber: false,
      };
    }
    return bot._kanalet;
  }

  function findLeafPickup(gs) {
    // Verified live in 0x14:0xc5 (task-455): Golden Leaf entity type is 0x3c!
    return gs.entities.find((e) => e.type === 0x3c) || null;
  }

  function findHealPickup(bot, gs) {
    if (gs.health > 32) return null;
    for (const e of gs.entities) {
      if (e.type !== ENTITY.FAIRY && e.type !== ENTITY.HEART) continue;
      const tx = Math.max(0, Math.min(9, Math.floor(e.x / 16)));
      const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, e.y - 8) / 16)));
      if (bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]) !== 0x00) continue;
      if (!bot._findPath(gs, tx, ty, { avoidEntities: false })) continue;
      return e;
    }
    return null;
  }

  function walkToEntity(bot, gs, ent) {
    const dx = ent.x - gs.linkX;
    const dy = ent.y - gs.linkY;
    if (Math.abs(dx) <= 18 && Math.abs(dy) <= 18) {
      if (Math.abs(dx) >= Math.abs(dy)) return [dx > 0 ? 'right' : 'left'];
      return [dy > 0 ? 'down' : 'up'];
    }
    const tx = Math.max(0, Math.min(9, Math.floor(ent.x / 16)));
    const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, ent.y - 8) / 16)));
    return bot._handleStallRecovery(gs, bot._navigateToTile(gs, tx, ty, { avoidEntities: false, allowGoalSolid: true, noSlash: true }));
  }

  function handleKanaletLeaves(bot, gs) {
    const k = getKanaletState(bot);
    if (gs.goldenLeaves === 5) {
      bot._recordMilestone('M11_GOLDEN_LEAVES', '5 Hojas Doradas obtenidas', gs);
      return [];
    }
    if (gs.goldenLeaves !== k.lastLeaves) {
      if (!gs.isIndoor && gs.mapRoom === 0x58) k.crowDone = true;
      else if (!gs.isIndoor && gs.mapRoom === 0x5a) k.bomberDone = true;
      else if (gs.isIndoor && gs.mapId === MAP.KANALET_CASTLE) {
        if (gs.mapRoom === 0xd2) k.d2Done = true;
        else if (gs.mapRoom === 0xc5) k.c5Done = true;
        else if (gs.mapRoom === 0xc6) k.c6Done = true;
      }
      k.lastLeaves = gs.goldenLeaves;
    }

    // 1. Inside Kanalet Castle (mapId 0x14)
    if (gs.isIndoor && gs.mapId === MAP.KANALET_CASTLE) {
      bot._setStage('M11_KANALET', 'CASTILLO KANALET · HOJAS');
      const pickup = findLeafPickup(gs);
      if (pickup) return walkToEntity(bot, gs, pickup);

      if (gs.mapRoom === 0xd3) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (!k.d2Done || !k.c5Done || !k.c6Done) return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west'));
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south'));
      }
      if (gs.mapRoom === 0xd2) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const heal = findHealPickup(bot, gs);
        if (heal) return walkToEntity(bot, gs, heal);
        if (!k.d2Done) {
          const combat = bot._combatClearRoom(gs, { targetTypes: KANALET_HOSTILES, attackRange: 24 });
          if (combat) {
            k.sawD2Hostile = true;
            return bot._handleStallRecovery(gs, combat);
          }
          if (k.sawD2Hostile) return [];
        }
        if (!k.c5Done || !k.c6Done) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east'));
      }
      if (gs.mapRoom === 0xd4) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (!k.c5Done || !k.c6Done) {
          const stairs = bot._findStairsTile(gs) || { tx: 3, ty: 6 };
          return bot._handleStallRecovery(gs, bot._enterStairs(gs, stairs));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west'));
      }
      if (gs.mapRoom === 0xc3) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const heal = findHealPickup(bot, gs);
        if (heal) return walkToEntity(bot, gs, heal);
        // Archway (2,3)=0x98 (phys 0x02) leads directly up through (2,2) to upper ledge y=1 -> west to 0xc2 upper!
        if (gs.linkTy <= 1) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 1 }));
        }
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 2, 1, { avoidEntities: true, noSlash: false }));
      }
      if (gs.mapRoom === 0xc2) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const heal = findHealPickup(bot, gs);
        if (heal) return walkToEntity(bot, gs, heal);
        if (gs.linkTy <= 2) {
          // Upper ledge: doorway (6,0)=0xa3 warps to 0x14:0xc5!
          if (Math.abs(gs.linkX - 104) <= 6 && gs.linkY <= 26) {
            return ['up'];
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 6, 0, { avoidEntities: false, allowGoalSolid: true, noSlash: true }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 5 }));
      }
      if (gs.mapRoom === 0xc5) {
        if (!k.c5Done) {
          const heal = findHealPickup(bot, gs);
          if (heal) return walkToEntity(bot, gs, heal);
          const knight = gs.entities.find((e) => e.type === 0x14 || (e.type === 0x94 && e.state >= 1));
          if (knight) {
            const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
            if (eq) return eq;
            const c = bot._combatClearRoom(gs, { targetTypes: new Set([0x14, 0x94]), attackRange: 24 });
            if (c) return bot._handleStallRecovery(gs, c);
          }
          const spark = gs.entities.find((e) => e.type === 0x17 && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 26);
          if (spark && bot.frame >= k.bombAt + 20) {
            const dx = gs.linkX - spark.x;
            const dy = gs.linkY - spark.y;
            if (gs.linkTy <= 1) return ['up'];
            if (Math.abs(dy) >= Math.abs(dx)) return [dy >= 0 ? 'down' : 'up'];
            return [dx >= 0 ? 'right' : 'left'];
          }
          if (bot.frame < k.bombAt + 140) {
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 5, { avoidEntities: false, noSlash: true }));
          }
          if (gs.bombCount > 0 && (!k.bombedC5L || !k.bombedC5R)) {
            const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BOMBS);
            if (eq) return eq;
            const bx = !k.bombedC5L ? 2 : 7;
            const by = 4;
            const sx = bx * 16 + 8;
            const sy = by * 16 + 16;
            if (Math.abs(gs.linkX - sx) <= 6 && Math.abs(gs.linkY - sy) <= 6) {
              const p = bot._pulse(bot._itemButton(gs, ITEM.BOMBS) || 'b', 4, 20);
              if (p) {
                if (!k.bombedC5L) k.bombedC5L = true;
                else k.bombedC5R = true;
                k.bombAt = bot.frame;
                return ['up', p];
              }
              return ['up'];
            }
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, bx, by, { avoidEntities: false, noSlash: true }));
          }
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 1 }));
      }
      if (gs.mapRoom === 0xd5) {
        // From 0xd6 (0,0) balcony -> walk left along top wall y=0..1 to (4,1), drop south, exit south to OW 0x59
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkTy <= 1) {
          if (gs.linkX > 82) return ['left'];
          if (gs.linkX < 74) return ['right'];
          return ['down'];
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south'));
      }
      if (gs.mapRoom === 0xc6) {
        if (gs.linkTx <= 1) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south'));
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const heal = findHealPickup(bot, gs);
        if (heal) return walkToEntity(bot, gs, heal);
        const combat = bot._combatClearRoom(gs, { targetTypes: KANALET_HOSTILES, attackRange: 26 });
        if (combat) return bot._handleStallRecovery(gs, combat);
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south'));
      }
      if (gs.mapRoom === 0xd6) {
        // Top-left balcony (0,0)-(1,1) exits WEST to 0x14:0xd5!
        if (gs.linkTx <= 1 && gs.linkTy <= 1) {
          return ['left'];
        }
        const northTile = gs.tiles[0 * 10 + 4];
        const northOpen = bot._getTilePhysics(gs, northTile) === 0x00 || northTile === 0x43;
        if (!northOpen && !k.c6Done) {
          if (gs.carrying === 1) {
            if (gs.linkY <= 64) {
              if (Math.abs(gs.linkX - 80) > 4) return [gs.linkX < 80 ? 'right' : 'left'];
              const braceletBtn = bot._itemButton(gs, ITEM.BRACELET) || 'b';
              const p = bot._pulse(braceletBtn, 4, 12);
              return p ? ['up', p] : ['up'];
            }
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 2, { avoidEntities: false, noSlash: true }));
          }
          if (gs.carrying > 1) return [];
          for (const [ptx, pty] of [[3, 2], [6, 2], [1, 3], [7, 3]]) {
            if (gs.tiles[pty * 10 + ptx] === 0x20) {
              return liftPot(bot, gs, ptx, pty, 'up') || [];
            }
          }
          const sw = gs.entities.find((e) => e.type === 0x38);
          if (sw) return walkToEntity(bot, gs, sw);
        }
        if (!k.c6Done) return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north'));
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south'));
      }
      return [];
    }

    // 2. Overworld Kanalet leaves (0x58 Crow, 0x5a Mad Bomber, then enter 0x69 -> 0x14:0xd3)
    bot._setStage('M11_KANALET', 'KANALET · HOJAS DORADAS');
    if (gs.mapRoom === 0x58 && !k.crowDone) {
      const pickup = findLeafPickup(gs);
      if (pickup) return walkToEntity(bot, gs, pickup);
      if (gs.carrying === 0) {
        const heal = findHealPickup(bot, gs);
        if (heal) return walkToEntity(bot, gs, heal);
      }
      const guard = bot._findEntity(gs, 0x14);
      if (guard && gs.carrying === 0) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._combatClearRoom(gs, { targetTypes: new Set([0x14]), attackRange: 24 }) || []);
      }
      const crow = bot._findEntity(gs, 0x7a);
      if (crow) {
        if (gs.carrying === 1) {
          // Walk below the tree (4,1)-(4,2) and throw the rock UP into it to wake/hit Crow 0x7a!
          if (Math.abs(gs.linkX - 72) <= 6 && gs.linkY <= 72) {
            k.sawCrowWake = true;
            const braceletBtn = bot._itemButton(gs, ITEM.BRACELET) || 'b';
            const p = bot._pulse(braceletBtn, 4, 12);
            return p ? ['up', p] : ['up'];
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 3, { avoidEntities: false, noSlash: true }));
        }
        if (gs.carrying > 1) return [];
        if (crow.y <= 34) {
          for (const [rx, ry] of [[7, 5], [7, 6]]) {
            if (gs.tiles[ry * 10 + rx] === 0x20) {
              const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BRACELET);
              if (eq) return eq;
              const braceletBtn = bot._itemButton(gs, ITEM.BRACELET) || 'b';
              if (bot._owPull && bot._owPull.room === gs.mapRoom && bot.frame < bot._owPull.until && gs.linkBlocked === 1) {
                return [bot._owPull.dir, braceletBtn];
              }
              if (gs.linkBlocked === 1 && gs.linkAnim >= 54 && gs.linkAnim <= 61) {
                const pullDir = LINK_DIR_OPP[gs.linkDir] || 'left';
                bot._owPull = { room: gs.mapRoom, dir: pullDir, until: bot.frame + 16 };
                return [pullDir, braceletBtn];
              }
              bot._owPull = null;
              const sx = (rx - 1) * 16 + 8;
              const sy = ry * 16 + 16;
              if (Math.abs(gs.linkX - sx) <= 6 && Math.abs(gs.linkY - sy) <= 5) {
                return ['right', braceletBtn];
              }
              return bot._handleStallRecovery(gs, bot._navigateToTile(gs, rx - 1, ry, { avoidEntities: false, noSlash: true }));
            }
          }
          // If no rock left, walk below (4,2) and wait / jump-slash UP
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          if (Math.abs(gs.linkX - 72) <= 6 && Math.abs(gs.linkY - 64) <= 10) {
            const p = bot._pulse('a', 3, 14);
            return p ? ['up', p] : ['up'];
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 3, { avoidEntities: false, noSlash: true }));
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._combatClearRoom(gs, { targetTypes: new Set([0x7a]), attackRange: 24 }) || []);
      }
      if (k.sawCrowWake) return [];
    }

    if (gs.mapRoom === 0x5a && !k.bomberDone) {
      const pickup = findLeafPickup(gs);
      if (pickup) return walkToEntity(bot, gs, pickup);
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      const bomb = gs.entities.find((e) => e.type === 0x02 && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 44);
      if (bomb) {
        let bestTile = null;
        let bestScore = -1e9;
        for (let ty = 1; ty <= 6; ty += 1) {
          for (let tx = 2; tx <= 8; tx += 1) {
            if (bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]) !== 0x00) continue;
            const cx = tx * 16 + 8;
            const cy = ty * 16 + 16;
            const bd = Math.hypot(cx - bomb.x, cy - bomb.y);
            const ld = Math.hypot(cx - gs.linkX, cy - gs.linkY);
            const score = bd - ld * 0.4;
            if (score > bestScore) {
              bestScore = score;
              bestTile = { tx, ty };
            }
          }
        }
        if (bestTile) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, bestTile.tx, bestTile.ty, { avoidEntities: false, noSlash: true }));
        }
      }
      const heal = findHealPickup(bot, gs);
      if (heal) return walkToEntity(bot, gs, heal);
      const bomber = bot._findEntity(gs, 0x93);
      if (bomber) {
        k.sawBomber = true;
        if (bomber.state === 2 || bomber.state === 3 || bomber.state === 4) {
          const dx = bomber.x - gs.linkX;
          const dy = bomber.y - gs.linkY;
          const dist = Math.hypot(dx, dy);
          if (dist <= 30) {
            const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            const slash = bot._pulse('a', 3, 10);
            return slash ? [face, slash] : [face];
          }
          // Pick closest non-pit tile orthogonally adjacent to Mad Bomber
          const btx = Math.floor(bomber.x / 16);
          const bty = Math.floor(Math.max(0, bomber.y - 8) / 16);
          let adj = null;
          let adjDist = 1e9;
          for (const [ox, oy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
            const tx = btx + ox;
            const ty = bty + oy;
            if (tx < 2 || tx > 8 || ty < 0 || ty > 6) continue;
            if (bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]) !== 0x00) continue;
            const d = Math.hypot(tx * 16 + 8 - gs.linkX, ty * 16 + 16 - gs.linkY);
            if (d < adjDist) {
              adjDist = d;
              adj = { tx, ty };
            }
          }
          if (adj) {
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, adj.tx, adj.ty, { avoidEntities: false, noSlash: true }));
          }
        }
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 2, { avoidEntities: false, noSlash: true }));
      }
      if (k.sawBomber) return [];
    }

    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;

    if (!k.crowDone) {
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_K_49_58', KANALET_49_TO_58) || []);
    }
    if (!k.bomberDone) {
      if (gs.mapRoom === 0x69) {
        const nav = bot._followStepRoute(gs, 'M11_K_58_5A', KANALET_58_TO_5A) || [];
        return bot._handleStallRecovery(gs, nav);
      }
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_K_58_5A', KANALET_58_TO_5A) || []);
    }
    if (gs.mapRoom === 0x59) {
      // From 0x14:0xd5 exit -> enter 0x14:0xd6 door!
      const door = gs.warps.find((w) => w.pos !== 0xff && w.room === 0xd6);
      if (door) return bot._handleStallRecovery(gs, bot._enterDoor(gs, door));
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 3, { avoidEntities: false, noSlash: true }));
    }
    if (gs.mapRoom === 0x69) {
      return enterHouse(bot, gs, 0xd3);
    }
    return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_K_5A_69', KANALET_5A_TO_69) || []);
  }

  const KANALET_59_TO_4A_REVERSE = [
    { room: 0x59, dir: 'south', tx: 5, ty: 7, next: 0x69 },
    { room: 0x69, dir: 'west', tx: 0, ty: 5, next: 0x68 },
    { room: 0x68, dir: 'north', tx: 5, ty: 0, next: 0x58 },
    { room: 0x58, dir: 'north', tx: 6, ty: 0, next: 0x48 },
    { room: 0x48, dir: 'east', tx: 9, ty: 3, next: 0x49 },
  ];
  const KANALET_4A_TO_RICHARD = [
    { room: 0x4a, dir: 'east', tx: 9, ty: 3, next: 0x4b },
    { room: 0x4b, dir: 'south', tx: 3, ty: 7, next: 0x5b },
    { room: 0x5b, dir: 'south', tx: 3, ty: 7, next: 0x6b },
    { room: 0x6b, dir: 'south', tx: 4, ty: 7, next: 0x7b },
    { room: 0x7b, dir: 'west', tx: 0, ty: 6, next: 0x7a },
    { room: 0x7a, dir: 'west', tx: 0, ty: 6, next: 0x79 },
    { room: 0x79, dir: 'south', tx: 5, ty: 7, next: 0x89 },
    { room: 0x89, dir: 'west', tx: 0, ty: 5, next: 0x88 },
    { room: 0x88, dir: 'south', tx: 5, ty: 7, next: 0x98 },
    { room: 0x98, dir: 'south', tx: 4, ty: 7, next: 0xa8 },
    { room: 0xa8, dir: 'west', tx: 0, ty: 2, next: 0xa7 },
    { room: 0xa7, dir: 'south', tx: 8, ty: 7, next: 0xb7 },
    { room: 0xb7, dir: 'south', tx: 8, ty: 7, next: 0xc7 },
    { room: 0xc7, dir: 'south', tx: 8, ty: 7, next: 0xd7 },
    { room: 0xd7, dir: 'west', tx: 0, ty: 6, next: 0xd6 },
  ];
  const KANALET_69_TO_RICHARD_OPEN = [
    { room: 0x69, dir: 'south', tx: 5, ty: 7, next: 0x79 },
    { room: 0x79, dir: 'south', tx: 5, ty: 7, next: 0x89 },
    { room: 0x89, dir: 'west', tx: 0, ty: 5, next: 0x88 },
    { room: 0x88, dir: 'south', tx: 5, ty: 7, next: 0x98 },
    { room: 0x98, dir: 'south', tx: 4, ty: 7, next: 0xa8 },
    { room: 0xa8, dir: 'west', tx: 0, ty: 2, next: 0xa7 },
    { room: 0xa7, dir: 'south', tx: 8, ty: 7, next: 0xb7 },
    { room: 0xb7, dir: 'south', tx: 8, ty: 7, next: 0xc7 },
    { room: 0xc7, dir: 'south', tx: 8, ty: 7, next: 0xd7 },
    { room: 0xd7, dir: 'west', tx: 0, ty: 6, next: 0xd6 },
  ];
  const SLIME_KEY_TO_D3 = [
    { room: 0xd6, dir: 'north', tx: 1, ty: 0, next: 0xc6 },
    { room: 0xc6, dir: 'west', tx: 0, ty: 1, next: 0xc5 },
    { room: 0xc5, dir: 'north', tx: 6, ty: 0, next: 0xb5 },
  ];

  const POST_KEYHOLE_TO_B7 = [
    { room: 0xc5, dir: 'east', tx: 9, ty: 1, next: 0xc6 },
    { room: 0xc6, dir: 'south', tx: 1, ty: 7, next: 0xd6 },
    { room: 0xd6, dir: 'east', tx: 9, ty: 6, next: 0xd7 },
    { room: 0xd7, dir: 'north', tx: 8, ty: 0, next: 0xc7 },
    { room: 0xc7, dir: 'north', tx: 8, ty: 0, next: 0xb7 },
  ];

  function jumpLeftWater(bot, gs, startTx, laneTy, waterTx) {
    if (gs.linkZ > 0) return ['left'];
    const laneY = laneTy * 16 + 16;
    const edgeX = (waterTx + 1) * 16 + 6;
    if (Math.abs(gs.linkY - laneY) <= 4 && gs.linkX <= edgeX + 8 && gs.linkX > waterTx * 16) {
      if (gs.linkX > edgeX) return ['left'];
      const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'b';
      return ['left', featherBtn];
    }
    return bot._handleStallRecovery(gs, bot._navigateToTile(gs, startTx, laneTy, { avoidEntities: false }));
  }

  function navField(bot, gs, tx, ty, activePulse) {
    const btns = bot._navigateToTile(gs, tx, ty, { allowBush: true, avoidPitBush: true, avoidEntities: false });
    if (activePulse && (activePulse === 'a' || activePulse === 'b') && !btns.includes(activePulse)) {
      btns.push(activePulse);
    }
    return bot._handleStallRecovery(gs, btns);
  }

  function navFieldEdge(bot, gs, tx, ty, dirBtn, activePulse) {
    const cx = tx * 16 + 8;
    const cy = ty * 16 + 16;
    const tid = gs.tiles[ty * 10 + tx];
    if (Math.abs(gs.linkX - cx) <= 6 && Math.abs(gs.linkY - cy) <= 6 && tid !== 0x5c && tid !== 0xd3) {
      return [dirBtn];
    }
    const btns = bot._navigateToTile(gs, tx, ty, { allowBush: true, avoidPitBush: true, avoidEntities: false });
    if (activePulse && (activePulse === 'a' || activePulse === 'b') && !btns.includes(activePulse)) {
      btns.push(activePulse);
    }
    return bot._handleStallRecovery(gs, btns);
  }

  function handleReturnToRichard(bot, gs) {
    bot._setStage('M11_RICHARD', 'REGRESO A RICHARD');
    const gateOpen = gs.owStatus && (gs.owStatus[0x79] & 0x10) !== 0;
    if (gs.isIndoor) {
      if (gs.mapId === MAP.KANALET_CASTLE) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (gs.mapRoom === 0xc6) {
          if (gs.linkTx <= 1) {
            // West balcony: go UP to y<=30 then LEFT into 0x14:0xc5 (upper ledge)
            if (gs.linkY > 30) return ['up'];
            return ['left'];
          }
          if (eq) return eq;
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south'));
        }
        if (gs.mapRoom === 0xd6) {
          if (gs.linkTx <= 1 && gs.linkTy <= 1) {
            // Balcony (0,0) from 0xd5: go UP into 0xc6 (0,1)!
            return ['up'];
          }
          if (gs.carrying === 1) {
            const braceletBtn = bot._itemButton(gs, ITEM.BRACELET) || 'b';
            return (bot.frame % 12 < 5) ? ['left', braceletBtn] : [];
          }
          if (gs.health <= 12 && gs.tiles[4 * 10 + 8] === 0x20) {
            return liftPot(bot, gs, 8, 4, 'left') || [];
          }
          if (gs.health <= 12 && gs.tiles[4 * 10 + 8] !== 0x20) {
            const heart = gs.entities.find((e) => e.type === 0x2d);
            if (heart) return walkToEntity(bot, gs, heart);
          }
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south'));
        }
        if (gs.mapRoom === 0xd5) {
          // Two-way staircase (4..5, 2)=0x97: walk UP to y<=22, then RIGHT along top wall into 0xd6 (0,0)
          if (gs.linkY > 22) {
            if (gs.linkX < 74) return ['right'];
            if (gs.linkX > 86) return ['left'];
            return ['up'];
          }
          return ['right'];
        }
        if (gs.mapRoom === 0xc5) {
          // Upper ledge (y=1): walk straight to (4,0)=0xa2 (x=72, y=16) and press UP -> 0xc2 upper!
          if (gs.linkY > 28) {
            return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
          }
          if (gs.linkX > 76) return ['left'];
          if (gs.linkX < 68) return ['right'];
          return ['up'];
        }
        if (gs.mapRoom === 0xc2) {
          if (eq) return eq;
          if (gs.linkTy <= 2) {
            // Upper ledge: east to 0xc3 (upper) to flip gate switch (8,6)=0xaa!
            return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 1 }));
          }
          const heart = gs.health <= 28 ? gs.entities.find((e) => e.type === 0x2d) : null;
          if (heart) return walkToEntity(bot, gs, heart);
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
        }
        if (gs.mapRoom === 0xc3) {
          if (eq) return eq;
          if (gs.linkTy <= 2) {
            // Upper ledge: go south through archway (2,3)=0x98 to lower floor (2,5)
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 2, 5, { avoidEntities: false, noSlash: true }));
          }
          const heart = gs.health <= 28 ? gs.entities.find((e) => e.type === 0x2d) : null;
          if (heart) return walkToEntity(bot, gs, heart);
          if (!gateOpen) {
            const combat = bot._combatClearRoom(gs, { targetTypes: KANALET_HOSTILES, attackRange: 24 });
            if (combat) return bot._handleStallRecovery(gs, combat);
            // Stand centered on tile (8,6)=0xaa (x=136, y=112) for 24 frames -> sets 0xd879 |= 0x10!
            if (Math.abs(gs.linkX - 136) <= 4 && Math.abs(gs.linkY - 112) <= 4) {
              return [];
            }
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 8, 6, { avoidEntities: false, noSlash: true }));
          }
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 5 }));
        }
        if (gs.mapRoom === 0xd2) {
          if (eq) return eq;
          const heart = gs.health <= 28 ? gs.entities.find((e) => e.type === 0x2d) : null;
          if (heart) return walkToEntity(bot, gs, heart);
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
        }
        if (gs.mapRoom === 0xd3) {
          if (eq) return eq;
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south'));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south'));
      }
      if (gs.mapId === MAP.HOUSE && gs.mapRoom === 0xc7) {
        const richard = bot._findEntity(gs, 0x95);
        if (richard) {
          if (Math.abs(gs.linkX - 104) <= 6 && gs.linkY <= 52 && gs.linkY >= 40) {
            const p = bot._pulse('a', 4, 18);
            return p ? ['up', p] : ['up'];
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 6, 2, { avoidEntities: false, noSlash: true }));
        }
        return [];
      }
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }

    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;

    if (gs.mapRoom === 0x59) {
      // Re-enter left door (1,2) -> 0x14:0xd5 to climb out via interior and open OW 0x79 gate!
      const door = gs.warps.find((w) => w.pos !== 0xff && w.room === 0xd5);
      if (door) return bot._handleStallRecovery(gs, bot._enterDoor(gs, door));
      if (gs.linkY < 60) return ['down'];
      if (gs.linkX > 26) return ['left'];
      return ['up'];
    }
    if (gs.mapRoom === 0xd6) {
      return enterHouse(bot, gs, 0xc7);
    }
    if (gateOpen && (gs.mapRoom === 0x69 || gs.mapRoom === 0x79 || gs.mapRoom === 0x89 || gs.mapRoom === 0x88 || gs.mapRoom === 0x98 || gs.mapRoom === 0xa8 || gs.mapRoom === 0xa7 || gs.mapRoom === 0xb7 || gs.mapRoom === 0xc7 || gs.mapRoom === 0xd7)) {
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_69_RICH', KANALET_69_TO_RICHARD_OPEN) || []);
    }
    return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_4A_RICH', KANALET_4A_TO_RICHARD) || []);
  }

  function handleSlimeKeyAndD3(bot, gs, activePulse) {
    if (gs.goldenLeaves === 6) {
      bot._recordMilestone('M11_SLIME_KEY', 'Llave de Baba (Slime Key) obtenida', gs);
      bot._setStage('M12_TO_D3', 'CAMINO A D3');
      if (gs.isIndoor) {
        if (gs.mapId === MAP.RICHARD_CAVE) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          if (gs.mapRoom === 0xc9) {
            if (gs.linkTy >= 2) {
              return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 7, 1, { avoidEntities: false }));
            }
            return ['right'];
          }
          if (gs.mapRoom === 0xca) {
            if (gs.linkTx === 2 && gs.linkTy === 1 && Math.abs(gs.linkX - 40) > 2) {
              return [gs.linkX < 40 ? 'right' : 'left'];
            }
            return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 2, ty: 1 }));
          }
          if (gs.mapRoom === 0xc8) {
            return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 6 }));
          }
          if (gs.mapRoom === 0xd8) {
            return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 8, ty: 6 }));
          }
        }
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      const keyholeOpen = Boolean((gs.owStatus && (gs.owStatus[0xb5] & 0x10) !== 0) || bot._keyholeOpened);
      if (gs.mapRoom === 0xb5) {
        if (gs.tiles[1 * 10 + 6] !== 0xe3 && gs.tiles[5 * 10 + 6] === 0xc0) {
          // Push UP into keyhole (6,5) from (6,6)
          return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 6, 6, 'up'));
        }
        if (gs.tiles[1 * 10 + 6] !== 0xe3) {
          // Wait for Key Cavern rising cutscene to finish
          return [];
        }
        bot._keyholeOpened = true;
        if (gs.linkTy <= 3) {
          const door = gs.warps.find((w) => w.pos !== 0xff && w.map === MAP.KEY_CAVERN);
          if (door) return bot._handleStallRecovery(gs, bot._enterDoor(gs, door));
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 6, 1, { avoidEntities: false, noSlash: true }));
        }
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 6));
      }
      if (keyholeOpen) {
        if (gs.mapRoom === 0xa7) {
          if (gs.linkTx >= 6 && gs.linkTy >= 3) {
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 7, 1, { avoidEntities: false }));
          }
          return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
        }
        if (gs.mapRoom === 0xb7) {
          if (gs.linkTx >= 7) {
            return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'north', 8));
          }
          if (gs.linkTx >= 3) {
            return jumpLeftWater(bot, gs, 3, 1, 2);
          }
          if (gs.linkX <= 20) return ['left'];
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 0, 1, { avoidEntities: false }));
        }
        if (gs.mapRoom === 0xb6) {
          if (gs.linkTx >= 8) {
            return jumpLeftWater(bot, gs, 8, 1, 7);
          }
          if (gs.linkTx >= 5) {
            return jumpLeftWater(bot, gs, 5, 1, 4);
          }
          if (gs.linkTx <= 1 && gs.linkY >= 38) {
            return ['left'];
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 0, 2, { avoidEntities: false }));
        }
        return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M12_POST_KH', POST_KEYHOLE_TO_B7) || []);
      }
      if (gs.mapRoom === 0xc6) {
        if (gs.linkTx >= 6 && gs.linkTy <= 3) {
          return navFieldEdge(bot, gs, 9, 2, 'right', activePulse);
        }
        if (gs.linkTx >= 3 && gs.linkTy >= 4) {
          if (gs.linkX > 100 && gs.linkY > 116) return navField(bot, gs, 6, 6, activePulse);
          if (gs.linkX > 60) return navField(bot, gs, 3, 6, activePulse);
          if (Math.abs(gs.linkX - 56) > 3) return [gs.linkX < 56 ? 'right' : 'left'];
          return ['up'];
        }
        return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M12_SLIME_D3', SLIME_KEY_TO_D3) || []);
      }
      if (gs.mapRoom === 0xc7) {
        if (gs.linkTx <= 1 && gs.linkY < 60) return navField(bot, gs, 1, 3, activePulse);
        if (gs.linkTy <= 3 && gs.linkX < 100) return navField(bot, gs, 6, 3, activePulse);
        return navFieldEdge(bot, gs, 6, 7, 'down', activePulse);
      }
      if (gs.mapRoom === 0xd7) {
        if (gs.linkTx >= 6 && gs.linkY < 60) return navField(bot, gs, 6, 3, activePulse);
        if (gs.linkTx >= 5 && gs.linkY < 76) return navField(bot, gs, 5, 4, activePulse);
        if (gs.linkTx >= 2 && gs.linkTy >= 4) return navField(bot, gs, 1, 4, activePulse);
        return navFieldEdge(bot, gs, 0, 3, 'left', activePulse);
      }
      if (gs.mapRoom === 0xd6) {
        if (gs.linkTx >= 4 && gs.linkTy <= 3) {
          if (gs.linkX > 108) return navField(bot, gs, 6, 3, activePulse);
          return navFieldEdge(bot, gs, 6, 0, 'up', activePulse);
        }
        return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M12_SLIME_D3', SLIME_KEY_TO_D3) || []);
      }
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M12_SLIME_D3', SLIME_KEY_TO_D3) || []);
    }

    // gs.goldenLeaves === 0xff: Richard opened stairs -> tunnel -> OW 0xc6 (7,2) dig Slime Key
    bot._setStage('M11_SLIME_KEY', 'CAVA LA LLAVE DE BABA');
    if (gs.isIndoor) {
      if (gs.mapId === MAP.HOUSE && gs.mapRoom === 0xc7) {
        // Richard moved left to (5,1); push box (7,1)=0xa7 RIGHT from (6,1), then enter stairs 0xbe@(7,1)!
        if (gs.tiles[1 * 10 + 7] === 0xa7) {
          return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 6, 1, 'right'));
        }
        if (gs.linkTx === 7 && gs.linkTy === 1) {
          return [gs.linkX < 120 ? 'right' : (gs.linkX > 122 ? 'left' : 'up')];
        }
        return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 7, ty: 1 }));
      }
      if (gs.mapId === MAP.RICHARD_CAVE) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.mapRoom === 0xd8) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
        }
        if (gs.mapRoom === 0xc8) {
          // East side of 0xc8: enter stairs (8,1)=0xcb -> 0x11:0xca!
          return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 8, ty: 1 }));
        }
        if (gs.mapRoom === 0xca) {
          if (gs.linkY <= 48) {
            return ['left'];
          }
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 4 }));
        }
        if (gs.mapRoom === 0xc9) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 7 }));
        }
      }
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }

    if (gs.mapRoom === 0xc6) {
      if (gs.linkTy >= 4) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkTx <= 3 && gs.linkY < 109) {
          return navField(bot, gs, 3, 6, activePulse);
        }
        return navFieldEdge(bot, gs, 9, 6, 'right', activePulse);
      }
      // On north side of 0xc6: cut bush (7,2)=0x5c, dig (7,2) with SHOVEL, then pick up emerged Slime Key 0x3c!
      const slimeEnt = gs.entities.find((e) => e.type === 0x3c);
      if (slimeEnt && (gs.tiles[2 * 10 + 7] === 0xcc || Math.hypot(slimeEnt.x - 120, slimeEnt.y - 48) > 8)) {
        return walkToEntity(bot, gs, slimeEnt);
      }
      if (gs.tiles[2 * 10 + 7] === 0x5c) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const btns = bot._navigateToTile(gs, 7, 2, { allowBush: true, avoidPitBush: true, avoidEntities: false });
        if (activePulse && (activePulse === 'a' || activePulse === 'b') && !btns.includes(activePulse)) btns.push(activePulse);
        return bot._handleStallRecovery(gs, btns);
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.SHOVEL);
      if (eq) return eq;
      const sx = 7 * 16 + 8;
      const sy = 2 * 16 + 16;
      if (Math.abs(gs.linkX - sx) <= 4 && Math.abs(gs.linkY - sy) <= 4) {
        const shovelBtn = bot._itemButton(gs, ITEM.SHOVEL) || 'b';
        const p = bot._pulse(shovelBtn, 4, 18);
        const hold = p || (activePulse === shovelBtn ? activePulse : null);
        return hold ? ['up', hold] : ['up'];
      }
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 7, 2, { allowBush: true, avoidPitBush: true, avoidEntities: false, noSlash: true }));
    }
    if (gs.mapRoom === 0xc7) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.linkTx <= 2 && gs.linkTy >= 5) {
        return navFieldEdge(bot, gs, 1, 7, 'down', activePulse);
      }
      return navFieldEdge(bot, gs, 0, 2, 'left', activePulse);
    }
    if (gs.mapRoom === 0xd7) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.linkTy <= 2 && gs.linkTx <= 4) {
        return navFieldEdge(bot, gs, 0, 1, 'left', activePulse);
      }
      return navFieldEdge(bot, gs, 6, 0, 'up', activePulse);
    }
    if (gs.mapRoom === 0xd6) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.linkTx <= 6 && gs.linkY < 60) {
        const btns = bot._navigateToTile(gs, 6, 3, { allowBush: true, avoidPitBush: true, avoidEntities: false });
        if (activePulse && (activePulse === 'a' || activePulse === 'b') && !btns.includes(activePulse)) btns.push(activePulse);
        return bot._handleStallRecovery(gs, btns);
      }
      return navFieldEdge(bot, gs, 9, 3, 'right', activePulse);
    }
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M12_SLIME_D3', SLIME_KEY_TO_D3) || []);
  }

  function handleKikiAndKanalet(bot, gs, activePulse) {
    if (gs.goldenLeaves === 0xff || gs.goldenLeaves === 6) {
      return handleSlimeKeyAndD3(bot, gs, activePulse);
    }
    if (gs.goldenLeaves === 5) {
      bot._recordMilestone('M11_GOLDEN_LEAVES', '5 Hojas Doradas obtenidas', gs);
      return handleReturnToRichard(bot, gs);
    }

    // 1. Leave Shop if still inside
    if (gs.isIndoor && gs.mapId === MAP.SHOP) {
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }

    // 2. Keep rocks cleared in 0x94
    if (!gs.isIndoor && gs.mapRoom === 0x94) {
      const rock = handleRoom94Rocks(bot, gs);
      if (rock) return rock;
    }

    // 3. Kiki the Monkey bridge (OW 0x7b)
    if (gs.tradeItem === 4) {
      bot._setStage('M11_KIKI', 'PUENTE DE KIKI');
      if (!gs.isIndoor && gs.mapRoom === 0x7b) {
        const kiki = bot._findEntity(gs, 0xad);
        if (kiki) {
          return bot._handleStallRecovery(gs, bot._faceAndInteract(gs, kiki.x, kiki.y, 'a', 26, 0xad));
        }
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 4, { avoidEntities: false }));
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_TO_KIKI', TO_KIKI_FROM_SHOP) || []);
    }

    // 4. Cross Kiki's bridge into Kanalet secret tunnel (0x7b -> 0x4a -> 0x1f:0xec -> 0x1f:0xeb -> 0x49)
    if (!gs.isIndoor && (gs.mapRoom === 0x7b || gs.mapRoom === 0x6b || gs.mapRoom === 0x5b || gs.mapRoom === 0x4b)) {
      bot._setStage('M11_KANALET', 'ENTRADA SECRETA KANALET');
      if (gs.mapRoom === 0x7b) {
        // Wait while monkeys build the bridge or pick up the Stick (entity 0xaf?)
        if (gs.linkY > 16 && (gs.tiles[2 * 10 + 4] === 0xd9 || gs.tiles[2 * 10 + 4] === 0x0e)) {
          const stick = bot._findEntity(gs, 0xaf);
          if (stick) return bot._handleStallRecovery(gs, bot._navigateToTile(gs, Math.floor(stick.x / 16), Math.floor((stick.y - 8) / 16), { avoidEntities: false }));
          return [];
        }
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_TO_TUNNEL', TO_KANALET_TUNNEL) || []);
    }

    if (gs.isIndoor && gs.mapId === MAP.KANALET_CASTLE) {
      return handleKanaletLeaves(bot, gs);
    }

    if (!gs.isIndoor && [0, 1, 2, 3, 4].includes(gs.goldenLeaves) && (gs.mapRoom === 0x49 || gs.mapRoom === 0x48 || gs.mapRoom === 0x58 || gs.mapRoom === 0x59 || gs.mapRoom === 0x68 || gs.mapRoom === 0x69 || gs.mapRoom === 0x6a || gs.mapRoom === 0x5a)) {
      return handleKanaletLeaves(bot, gs);
    }

    if (!gs.isIndoor && gs.mapRoom === 0x4a && gs.linkTx >= 6) {
      bot._setStage('M11_KANALET', 'ESCALERAS KANALET');
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.tiles[2 * 10 + 8] === 0xd3) {
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 8, 2, { allowBush: true, avoidEntities: false }));
      }
      return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 8, ty: 2 }));
    }

    // Tunnel 2D rooms 0x1f:0xec -> 0x1f:0xeb -> OW 0x49
    if (gs.isIndoor && gs.mapId === 0x1f) {
      bot._setStage('M11_KANALET', 'TÚNEL KANALET');
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      const jp = bot._tunJump || { hold: 0, cool: 0, dir: 'left' };
      bot._tunJump = jp;
      if (jp.hold > 0) {
        jp.hold -= 1;
        return [jp.dir, 'b'];
      }
      if (jp.cool > 0) jp.cool -= 1;
      const triggerJump = (dir, hold, cool) => {
        if (jp.cool > 0) return [dir];
        jp.dir = dir;
        jp.hold = hold;
        jp.cool = cool;
        return [dir, 'b'];
      };
      if (gs.mapRoom === 0xec) {
        if (gs.linkY < 78 && gs.linkX >= 92) {
          if (gs.linkX < 102) return ['right'];
          if (gs.linkX > 106) return ['left'];
          return ['down'];
        }
        const enemyAhead = gs.entities.find((e) => e.x < gs.linkX && gs.linkX - e.x <= 34 && Math.abs(e.y - gs.linkY) <= 20);
        if (enemyAhead) return triggerJump('left', 14, 24);
        if (gs.linkY > 96 && gs.linkX <= 42 && gs.linkX >= 20) return triggerJump('left', 12, 24);
        return ['left'];
      }
      if (gs.mapRoom === 0xeb) {
        // Spikes 4c at tx=6..7 (x=96..128) and tx=3 (x=48..64); safe ledge tx=4..5 (x=64..96), ladder tx=1 (x=24)
        if (gs.linkX <= 30) {
          if (gs.linkX < 23) return ['right'];
          if (gs.linkX > 25) return ['left'];
          if (gs.linkY >= 88 && jp.cool === 0) {
            return triggerJump('up', 14, 24);
          }
          return ['up'];
        }
        if ((gs.linkX >= 126 && gs.linkX <= 140) || (gs.linkX >= 68 && gs.linkX <= 84)) {
          return triggerJump('left', 18, 28);
        }
        return ['left'];
      }
      return [];
    }

    return [];
  }

  function handleKeyCavernApproach(bot, gs, activePulse) {
    if (gs.hasBowWow === 0) {
      bot._recordMilestone('M11_BOWWOW_RETURNED', 'BowWow devuelto en Aldea Mabe', gs);
      if (gs.tradeItem > 0) bot._recordMilestone('M11_YOSHI_DOLL', 'Muñeco Yoshi obtenido', gs);
      if (gs.tradeItem < 4) return tradeForBananas(bot, gs);
      bot._recordMilestone('M11_BANANAS', 'Plátanos para Kiki obtenidos', gs);
      return handleRupeesAndShop(bot, gs, activePulse);
    }
    bot._setStage('M11_RETURN_BOWWOW', 'REGRESO A ALDEA MABE');
    if (gs.isIndoor) {
      const madam = bot._findEntity(gs, MADAM_MEOWMEOW);
      if (madam) {
        return bot._handleStallRecovery(gs, bot._faceAndInteract(gs, madam.x, madam.y, 'a', 22, MADAM_MEOWMEOW));
      }
      return [];
    }
    if (gs.mapRoom === 0xa1) {
      return enterHouse(bot, gs, MEOWMEOW_HOUSE);
    }
    if (gs.mapRoom === 0x24) {
      const westFlower = gs.entities.some(
        (e) => e.type === ENTITY.GOPONGA_FLOWER && e.x <= 60 && e.y <= 56
      );
      if (westFlower) {
        if (gs.linkX < 55) return ['right'];
        if (gs.linkX > 57) return ['left'];
        const targetY = bot.frame % 60 < 30 ? 42 : 54;
        if (gs.linkY < targetY - 1) return ['down'];
        if (gs.linkY > targetY + 1) return ['up'];
        return [];
      }
    }
    return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M11_RETURN_BOWWOW', RETURN_BOWWOW) || []);
  }

  Bot.registerChapter('OW_KEY_CAVERN', handleKeyCavernApproach);
})(typeof window !== 'undefined' ? window : globalThis);
