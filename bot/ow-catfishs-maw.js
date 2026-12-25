(function (global) {
  'use strict';

  const Bot = global.AlwaysOnBot;
  if (!Bot || typeof Bot.registerChapter !== 'function') return;
  const { ITEM, MAP } = Bot;
  const LINK_DIR_OPP = ['left', 'right', 'down', 'up'];
  const DIR_BTN = { north: 'up', south: 'down', east: 'right', west: 'left' };

  const BUZZ_BLOB_1 = 0xb9;
  const BUZZ_BLOB_2 = 0xba;
  const URCHIN = 0xc5;
  const CUCCO_ROOMS = new Set([0x92, 0x93, 0xa0, 0xa1, 0xa2, 0xa3, 0xb0, 0xb1, 0xb2, 0xb3]);

  const TO_GHOST_HOUSE = [
    { room: 0x2b, dir: 'east', tx: 9, ty: 3, next: 0x2c },
    { room: 0x2c, dir: 'east', tx: 9, ty: 2, next: 0x2d },
    { room: 0x2d, dir: 'east', tx: 9, ty: 2, next: 0x2e },
    { room: 0x2e, dir: 'south', tx: 4, ty: 7, next: 0x3e },
    { room: 0x3e, dir: 'west', tx: 0, ty: 1, next: 0x3d },
    { room: 0x3d, dir: 'west', tx: 0, ty: 2, next: 0x3c },
    { room: 0x3c, dir: 'west', tx: 0, ty: 2, next: 0x3b },
    { room: 0x3b, dir: 'south', tx: 7, ty: 7, next: 0x4b },
    { room: 0x4b, dir: 'south', tx: 8, ty: 7, next: 0x5b },
    { room: 0x5b, dir: 'south', tx: 8, ty: 7, next: 0x6b },
    { room: 0x6b, dir: 'south', tx: 8, ty: 7, next: 0x7b },
    { room: 0x7b, dir: 'south', tx: 8, ty: 7, next: 0x8b },
    { room: 0x8b, dir: 'south', tx: 8, ty: 7, next: 0x9b },
    { room: 0x9b, dir: 'north', tx: 6, ty: 0, next: 0x8b },
    { room: 0x8b, dir: 'north', tx: 3, ty: 0, next: 0x7b },
    { room: 0x7b, dir: 'west', tx: 0, ty: 6, next: 0x7a },
    { room: 0x7a, dir: 'west', tx: 0, ty: 6, next: 0x79 },
    { room: 0x79, dir: 'south', tx: 5, ty: 7, next: 0x89 },
    { room: 0x89, dir: 'west', tx: 0, ty: 6, next: 0x88 },
    { room: 0x88, dir: 'south', tx: 4, ty: 7, next: 0x98 },
    { room: 0x98, dir: 'south', tx: 4, ty: 7, next: 0xa8 },
    { room: 0xa8, dir: 'west', tx: 0, ty: 2, next: 0xa7 },
    { room: 0xa7, dir: 'south', tx: 8, ty: 7, next: 0xb7 },
    { room: 0xb7, dir: 'south', tx: 8, ty: 7, next: 0xc7 },
    { room: 0xc7, dir: 'south', tx: 8, ty: 7, next: 0xd7 },
    { room: 0xd7, dir: 'west', tx: 0, ty: 6, next: 0xd6 },
    { room: 0xd6, dir: 'north', tx: 1, ty: 0, next: 0xc6 },
    { room: 0xc6, dir: 'west', tx: 0, ty: 2, next: 0xc5 },
    { room: 0xc5, dir: 'north', tx: 6, ty: 0, next: 0xb5 },
    { room: 0xb5, dir: 'north', tx: 1, ty: 0, next: 0xa5 },
    { room: 0xa5, dir: 'west', tx: 0, ty: 0, next: 0xa4 },
    { room: 0xa4, dir: 'north', tx: 7, ty: 0, next: 0x94 },
    { room: 0x94, dir: 'west', tx: 0, ty: 2, next: 0x93 },
    { room: 0x93, dir: 'west', tx: 0, ty: 6, next: 0x92 },
    { room: 0x92, dir: 'south', tx: 1, ty: 7, next: 0xa2 },
    { room: 0xa2, dir: 'west', tx: 0, ty: 1, next: 0xa1 },
    { room: 0xa1, dir: 'west', tx: 0, ty: 5, next: 0xa0 },
    { room: 0xa0, dir: 'south', tx: 6, ty: 7, next: 0xb0 },
    { room: 0xb0, dir: 'south', tx: 6, ty: 7, next: 0xc0 },
    { room: 0xc0, dir: 'east', tx: 9, ty: 1, next: 0xc1 },
    { room: 0xc1, dir: 'west', tx: 0, ty: 7, next: 0xc0 },
    { room: 0xc0, dir: 'south', tx: 9, ty: 7, next: 0xd0 },
    { room: 0xd0, dir: 'south', tx: 3, ty: 7, next: 0xe0 },
    { room: 0xe0, dir: 'east', tx: 9, ty: 1, next: 0xe1 },
    { room: 0xe1, dir: 'east', tx: 9, ty: 3, next: 0xe2 },
    { room: 0xe2, dir: 'east', tx: 9, ty: 3, next: 0xe3 },
    { room: 0xe3, dir: 'east', tx: 9, ty: 4, next: 0xe4 },
    { room: 0xe4, dir: 'east', tx: 9, ty: 4, next: 0xe5 },
    { room: 0xe5, dir: 'east', tx: 9, ty: 4, next: 0xe6 },
    { room: 0xe6, dir: 'south', tx: 7, ty: 7, next: 0xf6 },
  ];

  const TO_GHOST_GRAVE = [
    { room: 0xf6, dir: 'north', tx: 4, ty: 0, next: 0xe6 },
    { room: 0xe6, dir: 'west', tx: 0, ty: 5, next: 0xe5 },
    { room: 0xe5, dir: 'west', tx: 0, ty: 4, next: 0xe4 },
    { room: 0xe4, dir: 'west', tx: 0, ty: 3, next: 0xe3 },
    { room: 0xe3, dir: 'west', tx: 0, ty: 3, next: 0xe2 },
    { room: 0xe2, dir: 'west', tx: 0, ty: 3, next: 0xe1 },
    { room: 0xe1, dir: 'west', tx: 0, ty: 2, next: 0xe0 },
    { room: 0xe0, dir: 'north', tx: 2, ty: 0, next: 0xd0 },
    { room: 0xd0, dir: 'east', tx: 9, ty: 2, next: 0xd1 },
    { room: 0xd1, dir: 'north', tx: 1, ty: 0, next: 0xc1 },
    { room: 0xc1, dir: 'west', tx: 0, ty: 1, next: 0xc0 },
    { room: 0xc0, dir: 'north', tx: 6, ty: 0, next: 0xb0 },
    { room: 0xb0, dir: 'north', tx: 8, ty: 0, next: 0xa0 },
    { room: 0xa0, dir: 'north', tx: 6, ty: 0, next: 0x90 },
    { room: 0x90, dir: 'north', tx: 6, ty: 0, next: 0x80 },
    { room: 0x80, dir: 'north', tx: 7, ty: 0, next: 0x70 },
    { room: 0x70, dir: 'east', tx: 9, ty: 2, next: 0x71 },
    { room: 0x71, dir: 'north', tx: 6, ty: 0, next: 0x61 },
    { room: 0x61, dir: 'east', tx: 9, ty: 5, next: 0x62 },
    { room: 0x62, dir: 'north', tx: 4, ty: 0, next: 0x52 },
    { room: 0x52, dir: 'north', tx: 5, ty: 0, next: 0x42 },
    { room: 0x42, dir: 'east', tx: 9, ty: 3, next: 0x43 },
    { room: 0x43, dir: 'east', tx: 9, ty: 4, next: 0x44 },
    { room: 0x44, dir: 'south', tx: 7, ty: 7, next: 0x54 },
    { room: 0x54, dir: 'south', tx: 7, ty: 7, next: 0x64 },
    { room: 0x64, dir: 'south', tx: 7, ty: 7, next: 0x74 },
    { room: 0x74, dir: 'north', tx: 1, ty: 0, next: 0x64 },
  ];

  const TO_D5_DIVE = [
    { room: 0x64, dir: 'south', tx: 3, ty: 7, next: 0x74 },
    { room: 0x74, dir: 'north', tx: 7, ty: 0, next: 0x64 },
    { room: 0x64, dir: 'north', tx: 6, ty: 0, next: 0x54 },
    { room: 0x54, dir: 'north', tx: 1, ty: 0, next: 0x44 },
    { room: 0x44, dir: 'west', tx: 0, ty: 6, next: 0x43 },
    { room: 0x43, dir: 'west', tx: 0, ty: 3, next: 0x42 },
    { room: 0x42, dir: 'south', tx: 2, ty: 7, next: 0x52 },
    { room: 0x52, dir: 'south', tx: 2, ty: 7, next: 0x62 },
    { room: 0x62, dir: 'west', tx: 0, ty: 5, next: 0x61 },
    { room: 0x61, dir: 'west', tx: 0, ty: 7, next: 0x60 },
    { room: 0x60, dir: 'south', tx: 6, ty: 7, next: 0x70 },
    { room: 0x70, dir: 'south', tx: 6, ty: 7, next: 0x80 },
    { room: 0x80, dir: 'south', tx: 6, ty: 7, next: 0x90 },
    { room: 0x90, dir: 'south', tx: 7, ty: 7, next: 0xa0 },
    { room: 0xa0, dir: 'east', tx: 9, ty: 1, next: 0xa1 },
    { room: 0xa1, dir: 'east', tx: 9, ty: 5, next: 0xa2 },
    { room: 0xa2, dir: 'east', tx: 9, ty: 0, next: 0xa3 },
    { room: 0xa3, dir: 'north', tx: 8, ty: 0, next: 0x93 },
    { room: 0x93, dir: 'east', tx: 9, ty: 2, next: 0x94 },
    { room: 0x94, dir: 'south', tx: 9, ty: 7, next: 0xa4 },
    { room: 0xa4, dir: 'east', tx: 9, ty: 3, next: 0xa5 },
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
    { room: 0x98, dir: 'north', tx: 6, ty: 0, next: 0x88 },
    { room: 0x88, dir: 'east', tx: 9, ty: 6, next: 0x89 },
    { room: 0x89, dir: 'south', tx: 4, ty: 7, next: 0x99 },
    { room: 0x99, dir: 'south', tx: 7, ty: 7, next: 0xa9 },
    { room: 0xa9, dir: 'south', tx: 4, ty: 7, next: 0xb9 },
    { room: 0xb9, dir: 'south', tx: 1, ty: 7, next: 0xc9 },
    { room: 0xc9, dir: 'south', tx: 0, ty: 7, next: 0xd9 },
  ];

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

  function liftRock(bot, gs, rockTx, rockTy, throwDir, customAdj) {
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
    const adj = customAdj || [
      { tx: rockTx, ty: rockTy + 1, face: 'up' },
      { tx: rockTx - 1, ty: rockTy, face: 'right' },
      { tx: rockTx + 1, ty: rockTy, face: 'left' },
      { tx: rockTx, ty: rockTy - 1, face: 'down' },
    ];
    for (const a of adj) {
      if (a.tx < 0 || a.tx > 9 || a.ty < 0 || a.ty > 7) continue;
      const phys = bot._getTilePhysics(gs, gs.tiles[a.ty * 10 + a.tx]);
      if (phys !== 0x00 && phys !== 0x02 && phys !== 0x06) continue;
      if (!bot._findPath(gs, a.tx, a.ty, { avoidEntities: false })) continue;
      const sx = a.tx * 16 + 8;
      const sy = a.ty * 16 + 16;
      const tolX = customAdj ? 3 : 6;
      const tolY = customAdj ? 3 : 5;
      const xOk = Math.abs(gs.linkX - sx) <= tolX;
      const yOk = a.face === 'up'
        ? (gs.linkY <= sy + tolY && gs.linkY >= sy - 8)
        : Math.abs(gs.linkY - sy) <= tolY;
      if (xOk && yOk) {
        return [a.face, braceletBtn];
      }
      return bot._handleStallRecovery(
        gs,
        bot._navigateToTile(gs, a.tx, a.ty, { avoidEntities: false, noSlash: true, avoidPitBush: true })
      );
    }
    return null;
  }

  function jumpPitWest(bot, gs, startTx, laneTy, pitTx) {
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    if (gs.linkZ > 0) return ['left'];
    const laneY = laneTy * 16 + 16;
    const edgeX = (pitTx + 1) * 16 + 6;
    if (Math.abs(gs.linkY - laneY) <= 4 && gs.linkX <= edgeX + 8 && gs.linkX > pitTx * 16) {
      if (gs.linkX > edgeX) return ['left'];
      const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'b';
      return ['left', featherBtn];
    }
    return bot._handleStallRecovery(
      gs,
      bot._navigateToTile(gs, startTx, laneTy, { avoidEntities: false, noSlash: true, avoidPitBush: true })
    );
  }

  function jumpPitEast(bot, gs, startTx, laneTy, pitTx) {
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    if (gs.linkZ > 0) return ['right'];
    const laneY = laneTy * 16 + 16;
    const edgeX = pitTx * 16 - 6;
    if (Math.abs(gs.linkY - laneY) <= 4 && gs.linkX >= edgeX - 8 && gs.linkX < (pitTx + 1) * 16) {
      if (gs.linkX < edgeX) return ['right'];
      const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'b';
      return ['right', featherBtn];
    }
    return bot._handleStallRecovery(
      gs,
      bot._navigateToTile(gs, startTx, laneTy, { avoidEntities: false, noSlash: true, avoidPitBush: true })
    );
  }

  function safePassRoom(bot, gs, tx, ty, dir, opts) {
    const o = opts || {};
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;

    const hasBuzz = gs.entities.some((e) => e.type === BUZZ_BLOB_1 || e.type === BUZZ_BLOB_2);
    const noSlash = Boolean(o.noSlash || hasBuzz || CUCCO_ROOMS.has(gs.mapRoom));
    const navOpts = {
      allowBush: gs.swordLevel >= 1 && !CUCCO_ROOMS.has(gs.mapRoom),
      avoidEntities: true,
      avoidPitBush: true,
      noSlash,
    };

    const btn = DIR_BTN[dir] || dir;
    const goalX = tx * 16 + 8;
    const goalY = ty * 16 + 16;
    let nav;
    if (Math.abs(gs.linkX - goalX) <= 6 && Math.abs(gs.linkY - goalY) <= 6) {
      nav = [btn];
    } else {
      nav = bot._navigateToTile(gs, tx, ty, navOpts);
      if (!nav.length) nav = [btn];
    }

    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
    if (featherBtn && gs.linkZ === 0) {
      const nearBuzz = gs.entities.some(
        (e) =>
          (e.type === BUZZ_BLOB_1 || e.type === BUZZ_BLOB_2) &&
          Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 24
      );
      const nearUrchin =
        (gs.mapRoom === 0xe1 || gs.mapRoom === 0xe2) &&
        gs.entities.some(
          (e) => e.type === URCHIN && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 20
        );
      if (nearBuzz || nearUrchin) {
        const p = bot._pulse(featherBtn, 3, 14);
        if (p) return bot._handleStallRecovery(gs, [...nav, p]);
      }
    }

    return bot._handleStallRecovery(gs, nav);
  }

  function followStepRouteCustom(bot, gs, routeKey, route) {
    const key = `${routeKey}:${route.length}`;
    if (bot._ow6RouteKey !== key) {
      bot._ow6RouteKey = key;
      bot._ow6RouteIdx = 0;
    }
    const idx = bot._ow6RouteIdx;
    const cur = route[idx];
    if (cur && gs.mapRoom === cur.next && idx + 1 < route.length) {
      bot._ow6RouteIdx = idx + 1;
    }
    let step = route[bot._ow6RouteIdx];
    if (!step || gs.mapRoom !== step.room) {
      const found = route.findIndex((s) => s.room === gs.mapRoom);
      if (found === -1) return null;
      bot._ow6RouteIdx = found;
      step = route[found];
    }
    return safePassRoom(bot, gs, step.tx, step.ty, step.dir);
  }

  function handleGhostHouseLeg(bot, gs, activePulse) {
    bot._setStage('M16_GHOST_HOUSE', 'FANTASMA · CASA BAHÍA');

    if (gs.isIndoor === 1) {
      if (gs.mapId === MAP.GHOST_HOUSE && gs.mapRoom === 0xe3) {
        return activePulse ? [activePulse] : [];
      }
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }

    if (gs.mapRoom === 0x2b) {
      // After draining D4 waterfall, (6,2) becomes stairs 0xc6 (phys=0x09 -> 0x1f:0xe9).
      // Move south to row 3 (y >= 64) before swimming east to 0x2c.
      if (gs.linkY < 64) return ['down'];
      return safePassRoom(bot, gs, 9, 3, 'east');
    }

    if (gs.mapRoom === 0x7b) {
      if (gs.linkTx >= 8) {
        return safePassRoom(bot, gs, 8, 7, 'south');
      }
      return safePassRoom(bot, gs, 0, 6, 'west');
    }

    if (gs.mapRoom === 0x8b) {
      if (gs.linkTx >= 7) {
        return safePassRoom(bot, gs, 8, 7, 'south');
      }
      return safePassRoom(bot, gs, 3, 0, 'north');
    }

    if (gs.mapRoom === 0x94) {
      if (gs.carrying > 0 || gs.tiles[2 * 10 + 5] === 0x20) {
        const res = liftRock(bot, gs, 5, 2, 'right', [{ tx: 6, ty: 2, face: 'left' }]);
        if (res) return res;
      }
      return safePassRoom(bot, gs, 0, 2, 'west');
    }

    if (gs.mapRoom === 0xc0) {
      if (gs.linkTy <= 3) {
        return safePassRoom(bot, gs, 9, 1, 'east');
      }
      return safePassRoom(bot, gs, 9, 7, 'south');
    }

    if (gs.mapRoom === 0xf6) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      const door = bot._findDoorTile(gs, false) || { tx: 5, ty: 3 };
      return bot._handleStallRecovery(gs, bot._enterDoor(gs, door));
    }

    if (gs.mapRoom === 0xe5 && gs.linkTx <= 6) {
      if (gs.carrying > 0 || gs.tiles[4 * 10 + 7] === 0x20) {
        const res = liftRock(bot, gs, 7, 4, 'left', [{ tx: 6, ty: 4, face: 'right' }]);
        if (res) return res;
      }
    }

    const step = followStepRouteCustom(bot, gs, 'TO_GHOST_HOUSE', TO_GHOST_HOUSE);
    if (step) return step;
    return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south'));
  }

  function handleGhostGraveLeg(bot, gs) {
    bot._recordMilestone('M16_GHOST_HOUSE', 'Casa del Fantasma visitada', gs);
    bot._setStage('M16_GHOST_GRAVE', 'FANTASMA · TUMBA');

    if (gs.isIndoor === 1) {
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }

    if (gs.mapRoom === 0xe5 && gs.linkTx >= 8) {
      if (gs.carrying > 0 || gs.tiles[4 * 10 + 7] === 0x20) {
        const res = liftRock(bot, gs, 7, 4, 'right', [{ tx: 8, ty: 4, face: 'left' }]);
        if (res) return res;
      }
    }

    if (gs.mapRoom === 0x85) {
      if (gs.carrying > 0 || gs.tiles[2 * 10 + 5] === 0x20) {
        const res = liftRock(bot, gs, 5, 2, 'up', [{ tx: 5, ty: 3, face: 'up' }]);
        if (res) return res;
      }
      return safePassRoom(bot, gs, 7, 0, 'north');
    }

    if (gs.mapRoom === 0x65) {
      if (gs.linkTx >= 7) return jumpPitWest(bot, gs, 7, 6, 6);
      return safePassRoom(bot, gs, 0, 6, 'west');
    }

    if (gs.mapRoom === 0x64) {
      if (gs.linkTx <= 4 && gs.linkTy >= 4) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const targetX = 40;
        const targetY = 80;
        if (Math.abs(gs.linkX - targetX) <= 4 && Math.abs(gs.linkY - targetY) <= 4) {
          return [];
        }
        return bot._handleStallRecovery(
          gs,
          bot._navigateToTile(gs, 2, 4, { avoidEntities: false, noSlash: true, avoidPitBush: true })
        );
      }
      if (gs.carrying > 0 || gs.tiles[6 * 10 + 7] === 0x20) {
        const res = liftRock(bot, gs, 7, 6, 'down', [{ tx: 7, ty: 5, face: 'down' }]);
        if (res) return res;
      }
      return safePassRoom(bot, gs, 7, 7, 'south');
    }

    if (gs.mapRoom === 0x74) {
      if (gs.linkTx > 3 && gs.linkTy < 3) {
        return safePassRoom(bot, gs, 3, 1, 'west');
      }
      return safePassRoom(bot, gs, 1, 0, 'north');
    }

    const step = followStepRouteCustom(bot, gs, 'TO_GHOST_GRAVE', TO_GHOST_GRAVE);
    if (step) return step;
    return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'north'));
  }

  function handleEnterD5Leg(bot, gs) {
    bot._recordMilestone('M16_GHOST_GRAVE', 'Fantasma devuelto a su tumba', gs);
    bot._setStage('M16_ENTER_D5', 'BAHÍA · FAUCES BAGRE');

    if (gs.isIndoor === 1) {
      if (gs.mapId === MAP.RICHARD_CAVE) {
        if (gs.mapRoom === 0xc0) {
          if (gs.linkY < 86) return ['down', 'right'];
          if (gs.linkY > 96) return ['up', 'right'];
          return ['right'];
        }
        if (gs.mapRoom === 0xc1) {
          if (gs.linkX >= 74) return ['up'];
          if (gs.linkY > 94) return ['up', 'right'];
          if (gs.linkY < 80) return ['down', 'right'];
          return ['right'];
        }
      }
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }

    if (gs.mapRoom === 0xd9) {
      // Inside rock ring around Catfish's Maw entrance (0xe3 at 5,3)
      if (gs.linkX >= 56 && gs.linkY <= 104) {
        const doorX = 88;
        if (Math.abs(gs.linkX - doorX) <= 4 && gs.linkY <= 72) {
          return ['up'];
        }
        return bot._handleStallRecovery(
          gs,
          bot._enterDoor(gs, { tx: 5, ty: 3 })
        );
      }
      // Outside rock ring: swim to dive spot at (2,5) = (40,96) and press B to dive
      const diveX = 40;
      const diveY = 96;
      if (Math.abs(gs.linkX - diveX) <= 6 && Math.abs(gs.linkY - diveY) <= 6) {
        const p = bot._pulse('b', 4, 12);
        return p ? [p] : [];
      }
      return bot._handleStallRecovery(
        gs,
        bot._navigateToTile(gs, 2, 5, { avoidEntities: false, noSlash: true, avoidPitBush: true })
      );
    }

    if (gs.mapRoom === 0x64) {
      if (gs.linkTx <= 4 && gs.linkTy >= 4) {
        return safePassRoom(bot, gs, 3, 7, 'south');
      }
      if (gs.carrying > 0 || gs.tiles[6 * 10 + 7] === 0x20) {
        const res = liftRock(bot, gs, 7, 6, 'up', [{ tx: 7, ty: 7, face: 'up' }]);
        if (res) return res;
      }
      return safePassRoom(bot, gs, 6, 0, 'north');
    }

    if (gs.mapRoom === 0x74) {
      return safePassRoom(bot, gs, 7, 0, 'north');
    }

    if (gs.mapRoom === 0x94) {
      if (gs.tiles[2 * 10 + 4] === 0x5c) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(
          gs,
          bot._navigateToTile(gs, 4, 2, { allowBush: true, avoidEntities: true, avoidPitBush: true })
        );
      }
      if (gs.carrying > 0 || gs.tiles[2 * 10 + 5] === 0x20) {
        const res = liftRock(bot, gs, 5, 2, 'left', [{ tx: 4, ty: 2, face: 'right' }]);
        if (res) return res;
      }
      return safePassRoom(bot, gs, 9, 7, 'south');
    }

    if (gs.mapRoom === 0x85) {
      if (gs.carrying > 0 || gs.tiles[2 * 10 + 5] === 0x20) {
        const res = liftRock(bot, gs, 5, 2, 'down', [{ tx: 5, ty: 1, face: 'down' }]);
        if (res) return res;
      }
      return safePassRoom(bot, gs, 7, 7, 'south');
    }

    const step = followStepRouteCustom(bot, gs, 'TO_D5_DIVE', TO_D5_DIVE);
    if (step) return step;
    return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south'));
  }

  function handleOwCatfishsMaw(bot, gs, activePulse) {
    if (gs.ghostFollowing !== 0 && gs.ghostVisitedHouse === 0) {
      return handleGhostHouseLeg(bot, gs, activePulse);
    }
    if (gs.ghostVisitedHouse === 1 && gs.ghostFollowing !== 0) {
      return handleGhostGraveLeg(bot, gs);
    }
    return handleEnterD5Leg(bot, gs);
  }

  Bot.registerChapter('OW_CATFISHS_MAW', handleOwCatfishsMaw);
})(typeof window !== 'undefined' ? window : globalThis);
