(function (global) {
  'use strict';

  const Bot = global.AlwaysOnBot;
  if (!Bot || typeof Bot.registerChapter !== 'function') return;
  const { ITEM, ENTITY } = Bot;
  const LINK_DIR_OPP = ['left', 'right', 'down', 'up']; // 0=right,1=left,2=up,3=down

  const D3_ALL_HOSTILES = new Set([
    0x0b, 0x0e, 0x0f, 0x10, 0x11, 0x14, 0x19, 0x1a, 0x1b, 0x1c, 0x1e,
    0x55, 0x56, 0x57, 0x5b, 0x60, 0x9b,
  ]);

  function d3Status(gs, room) {
    return gs.d3Status ? gs.d3Status[room - 0x40] : 0;
  }

  function d3Opened(gs, room) {
    return (d3Status(gs, room) & 0x10) !== 0;
  }

  function d3Event(gs, room) {
    return (d3Status(gs, room) & 0x20) !== 0;
  }

  function doorShut(bot, gs, tx, ty) {
    const phys = bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]);
    return phys !== 0x00 && !(phys >= 0x70 && phys <= 0x7f);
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

  function grabSafePickup(bot, gs, opts) {
    const o = opts || {};
    const inst = bot._findEntity(gs, ENTITY.INSTRUMENT);
    if (inst) {
      const dx = inst.x - gs.linkX;
      const dy = inst.y - gs.linkY;
      if (Math.abs(dx) <= 16 && Math.abs(dy) <= 16) {
        if (Math.abs(dx) > 2) return [dx < 0 ? 'left' : 'right'];
        if (Math.abs(dy) > 2) return [dy < 0 ? 'up' : 'down'];
        return [];
      }
      return bot._handleStallRecovery(
        gs,
        bot._navigateToTile(gs, Math.max(0, Math.min(9, Math.floor(inst.x / 16))), Math.max(0, Math.min(7, Math.floor(Math.max(0, inst.y - 8) / 16))), { avoidEntities: false, noSlash: true })
      );
    }
    const hc = bot._findEntity(gs, ENTITY.HEART_CONTAINER);
    if (hc) {
      return bot._handleStallRecovery(
        gs,
        bot._navigateToTile(gs, Math.max(0, Math.min(9, Math.floor(hc.x / 16))), Math.max(0, Math.min(7, Math.floor(Math.max(0, hc.y - 8) / 16))), { avoidEntities: false, noSlash: true })
      );
    }
    const keyDrop = bot._findEntity(gs, ENTITY.KEY_DROP);
    if (keyDrop) {
      const tx = Math.max(0, Math.min(9, Math.floor(keyDrop.x / 16)));
      const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, keyDrop.y - 8) / 16)));
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: true, allowGoalSolid: true }));
    }
    if (gs.health < (o.healThreshold !== undefined ? o.healThreshold : gs.maxHearts * 8)) {
      for (const e of gs.entities) {
        if (e.type !== ENTITY.FAIRY && e.type !== ENTITY.HEART) continue;
        const tx = Math.max(0, Math.min(9, Math.floor(e.x / 16)));
        const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, e.y - 8) / 16)));
        if (bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]) !== 0x00) continue;
        if (!bot._findPath(gs, tx, ty, { avoidEntities: false })) continue;
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: true }));
      }
    }
    return null;
  }

  function liftAndThrowPot(bot, gs, potTx, potTy, standX, standY, throwDir, activePulse) {
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BRACELET);
    if (eq) return eq;
    const braceletBtn = bot._itemButton(gs, ITEM.BRACELET) || 'b';
    if (gs.carrying > 1 || (gs.carrying === 1 && gs.linkBlocked !== 0)) {
      bot._d3Pull = null;
      return [];
    }
    if (gs.carrying === 1) {
      bot._d3Pull = null;
      if (Math.abs(gs.linkX - standX) > 4) return [gs.linkX < standX ? 'right' : 'left'];
      if (gs.linkY > standY) return ['up'];
      const p = bot._pulse(braceletBtn, 4, 12);
      const hold = p || (activePulse === braceletBtn ? activePulse : null);
      return hold ? [throwDir, hold] : [throwDir];
    }
    if (gs.tiles[potTy * 10 + potTx] !== 0x20) return null;
    if (bot._d3Pull && bot._d3Pull.room === gs.mapRoom && bot.frame < bot._d3Pull.until && gs.linkBlocked === 1) {
      return [bot._d3Pull.dir, braceletBtn];
    }
    if (gs.linkBlocked === 1 && gs.linkAnim >= 54 && gs.linkAnim <= 61) {
      const pullDir = LINK_DIR_OPP[gs.linkDir] || 'left';
      bot._d3Pull = { room: gs.mapRoom, dir: pullDir, until: bot.frame + 16 };
      return [pullDir, braceletBtn];
    }
    bot._d3Pull = null;
    const adj = [
      { tx: potTx, ty: potTy - 1, face: 'down' },
      { tx: potTx, ty: potTy + 1, face: 'up' },
      { tx: potTx + 1, ty: potTy, face: 'left' },
      { tx: potTx - 1, ty: potTy, face: 'right' },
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

  function combatClearExplicit(bot, gs, targetTypes, activePulse) {
    let best = null;
    let bestDist = 1e9;
    let bestPrio = 9;
    for (const e of gs.entities) {
      if (!targetTypes.has(e.type)) continue;
      if (e.status < 4) continue;
      // Fight non-Pairodd enemies first, and avoid chasing teleporting Pairodd (0x57 state=2)
      const prio = e.type === 0x57 ? (e.state === 2 ? 3 : 2) : 1;
      const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
      if (prio < bestPrio || (prio === bestPrio && d < bestDist)) {
        bestPrio = prio;
        bestDist = d;
        best = e;
      }
    }
    if (!best) return null;
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'b';
    // Jump over incoming Pairodd fireball (0x58)
    const proj = gs.entities.find((e) => e.type === 0x58 && e.status >= 4 && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 28);
    if (proj && gs.linkZ === 0) {
      const pdx = best.x - gs.linkX;
      const pdy = best.y - gs.linkY;
      const moveDir = Math.abs(pdx) >= Math.abs(pdy) ? (pdx >= 0 ? 'right' : 'left') : (pdy >= 0 ? 'down' : 'up');
      return [moveDir, featherBtn];
    }
    const dx = best.x - gs.linkX;
    const dy = best.y - gs.linkY;
    const inRange =
      best.type === 0x57
        ? (Math.abs(dx) <= 20 && Math.abs(dy) <= 7) || (Math.abs(dy) <= 20 && Math.abs(dx) <= 7)
        : bestDist <= 21;
    if (inRange) {
      const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const p = bot._pulse(swordBtn, 4, 12);
      const hold = p || (activePulse === swordBtn ? activePulse : null);
      return hold ? [face, hold] : [face];
    }
    if (best.type === 0x57) {
      // Camp on the NW mirror point of best's pair so we catch Pairodd immediately upon spawn
      // (instead of crossing the room and arriving right as it teleports).
      const campX = best.x < 80 ? best.x : 160 - best.x;
      const campY = best.y < 72 ? best.y : 144 - best.y;
      const standX = Math.min(136, campX + 16);
      const standY = Math.max(30, Math.min(112, campY));
      if (Math.hypot(gs.linkX - standX, gs.linkY - standY) <= 18) {
        if (Math.abs(gs.linkX - standX) > 3) return [gs.linkX < standX ? 'right' : 'left'];
        if (Math.abs(gs.linkY - standY) > 3) return [gs.linkY < standY ? 'down' : 'up'];
        return [];
      }
      const stx = Math.max(1, Math.min(8, Math.floor(standX / 16)));
      const sty = Math.max(1, Math.min(6, Math.floor(Math.max(0, standY - 8) / 16)));
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, stx, sty, { avoidEntities: false, noSlash: true }));
    }
    const tx = Math.max(0, Math.min(9, Math.floor(best.x / 16)));
    const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, best.y - 8) / 16)));
    const btns = bot._navigateToTile(gs, tx, ty, { avoidEntities: false, allowGoalSolid: true, noSlash: true });
    if (activePulse === swordBtn && !btns.includes(swordBtn)) btns.push(swordBtn);
    return bot._handleStallRecovery(gs, btns);
  }

  function dashBoots(bot, gs, dir, activePulse) {
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.PEGASUS_BOOTS);
    if (eq) return eq;
    const bootsBtn = bot._itemButton(gs, ITEM.PEGASUS_BOOTS) || 'b';
    return [dir, bootsBtn];
  }

  function dashJumpRunway(bot, gs, dir, laneCoord, startCheck, takeoffCheck, chargeInPlace) {
    const eq = equipPair(bot, gs, ITEM.PEGASUS_BOOTS, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    const bootsBtn = bot._itemButton(gs, ITEM.PEGASUS_BOOTS) || 'a';
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'b';
    if (
      bot._d3DashRun &&
      (bot._d3DashRun.room !== gs.mapRoom ||
        bot._d3DashRun.dir !== dir ||
        (gs.linkAnim >= 85 && gs.linkAnim <= 87) ||
        gs.linkAnim === 255 ||
        bot.frame - bot._d3DashRun.startedAt > 150)
    ) {
      bot._d3DashRun = null;
    }
    if (gs.linkZ > 0) {
      return [dir, bootsBtn];
    }
    const horiz = dir === 'left' || dir === 'right';
    const curLane = horiz ? gs.linkY : gs.linkX;
    if (!bot._d3DashRun) {
      if (Math.abs(curLane - laneCoord) > 3) {
        if (horiz) return [curLane < laneCoord ? 'down' : 'up'];
        return [curLane < laneCoord ? 'right' : 'left'];
      }
      if (!startCheck(gs)) {
        const backDir = dir === 'right' ? 'left' : dir === 'left' ? 'right' : dir === 'up' ? 'down' : 'up';
        return [backDir];
      }
      bot._d3DashRun = { room: gs.mapRoom, dir, startedAt: bot.frame };
      return chargeInPlace ? [dir] : [dir, bootsBtn];
    }
    const elapsed = bot.frame - bot._d3DashRun.startedAt;
    if (chargeInPlace && elapsed < 2) {
      return [dir];
    }
    if (chargeInPlace && elapsed < chargeInPlace + 2 && !takeoffCheck(gs)) {
      return [bootsBtn];
    }
    if (takeoffCheck(gs)) {
      return [dir, bootsBtn, featherBtn];
    }
    return [dir, bootsBtn];
  }

  function handleKeyCavern(bot, gs, activePulse) {
    const hasBoots = bot._hasItem(gs, ITEM.PEGASUS_BOOTS);
    const hasBossKey = gs.hasBossKey > 0;
    const room = gs.mapRoom;

    // 0x52: Entrance — if hasBoots && !d3Opened(0x53) go east to 0x53; else pot throw north -> 0x51
    if (room === 0x52) {
      if (hasBoots && !d3Opened(gs, 0x53)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.PEGASUS_BOOTS);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
      }
      if (doorShut(bot, gs, 4, 0)) {
        const pot = gs.tiles[5 * 10 + 2] === 0x20 ? [2, 5] : (gs.tiles[5 * 10 + 7] === 0x20 ? [7, 5] : (gs.tiles[5 * 10 + 1] === 0x20 ? [1, 5] : [8, 5]));
        const throwAct = liftAndThrowPot(bot, gs, pot[0], pot[1], 80, 68, 'up', activePulse);
        if (throwAct) return throwAct;
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    // 0x53: Key #5 chest (8,2) — dash right with Pegasus Boots past blower 0x53@(7,3)
    if (room === 0x53) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      if (!d3Opened(gs, 0x53)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.PEGASUS_BOOTS);
        if (eq) return eq;
        const bootsBtn = bot._itemButton(gs, ITEM.PEGASUS_BOOTS) || 'b';
        if (gs.linkX < 120) {
          if (Math.abs(gs.linkY - 64) > 5) return [gs.linkY < 64 ? 'down' : 'up'];
          return ['right', bootsBtn];
        }
        return bot._handleStallRecovery(gs, bot._openChest(gs, { tx: 8, ty: 2 }));
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
    }

    // 0x51: Kill all -> spawns Small Key #1 chest (8,2) -> open -> north to 0x4f (or south to 0x52 when fetching 0x53)
    if (room === 0x51) {
      if (hasBoots && !d3Opened(gs, 0x53)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
      }
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      const chest = bot._findChestTile(gs);
      if (chest && !d3Opened(gs, 0x51)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
      }
      if (!chest && !d3Opened(gs, 0x51)) {
        const combat = combatClearExplicit(bot, gs, new Set([0x1c, 0x55, 0x14, 0x1b]), activePulse);
        if (combat) return combat;
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 6 }));
    }

    // 0x4f: Kill 4x 0x9b (skip fake Zol chest at (7,2)!) -> north to 0x4e (or south to 0x51 when fetching 0x53)
    if (room === 0x4f) {
      if (hasBoots && !d3Opened(gs, 0x53)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 6 }));
      }
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      if (doorShut(bot, gs, 6, 0)) {
        const combat = combatClearExplicit(bot, gs, new Set([0x9b, 0x1b, 0x1c]), activePulse);
        if (combat) return combat;
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 6 }));
    }

    // 0x4e: Skip enemies/chest -> north to 0x4c (or south to 0x4f when fetching 0x53)
    if (room === 0x4e) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (hasBoots && !d3Opened(gs, 0x53)) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 6 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 6 }));
    }

    // 0x4c: Stairs be@(6,3) -> 0x56 (or south to 0x4e when fetching 0x53)
    if (room === 0x4c) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (hasBoots && !d3Opened(gs, 0x53)) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 6 }));
      }
      return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 6, ty: 3 }));
    }

    // 0x56: B1 hub — unlock ONLY East locked door ef@(9,3) -> 0x57 (or stairs cb@(6,3) -> 0x4c when fetching 0x53)
    if (room === 0x56) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (hasBoots && !d3Opened(gs, 0x53)) {
        return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 6, ty: 3 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3, strictLane: true }));
    }

    // 0x57: Conveyors to stairs cb@(4,5) -> 0x4d (or back west to 0x56 when fetching 0x53)
    if (room === 0x57) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (hasBoots && !d3Opened(gs, 0x53)) {
        if (gs.linkTx === 4 && gs.linkTy >= 5) return ['left'];
        if (gs.linkTx === 3 && gs.linkTy >= 5) return ['up'];
        if (gs.linkTy >= 4 && gs.linkTx < 8) return ['right'];
        if (gs.linkTx >= 8 && gs.linkTy > 2) return ['up'];
        if (gs.linkTy <= 2 && gs.linkTx > 1) return ['left'];
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      if (gs.linkTx <= 1 && gs.linkTy >= 3) {
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 2, 2, { avoidEntities: false }));
      }
      if (gs.linkTy <= 2 && gs.linkTx < 8) {
        return ['right'];
      }
      if (gs.linkTx >= 8 && gs.linkTy < 4) {
        return ['down'];
      }
      return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 4, ty: 5 }));
    }

    // 0x4d: Kill 5x 0x9b -> drops Small Key -> north to 0x4a (or stairs be@(4,4) -> 0x57 when fetching 0x53)
    if (room === 0x4d) {
      if (hasBoots && !d3Opened(gs, 0x53)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 4, ty: 4 }));
      }
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      const combat = combatClearExplicit(bot, gs, new Set([0x9b, 0x1b, 0x1c]), activePulse);
      if (combat) return combat;
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    // 0x4a: Hub #2 (4 visits + raised stairs platform (<=2, <=2))
    if (room === 0x4a) {
      const pickup = grabSafePickup(bot, gs, { healThreshold: 24 });
      if (pickup) return pickup;
      // Raised stairs platform (reached via 4-key-block gauntlet: 0x49 -> 0x45 -> 0x46 -> 0x4a)
      if (gs.linkTx <= 2 && gs.linkTy <= 2) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.tiles[2 * 10 + 2] === 0xde) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 2, 2, { allowKeyBlock: true, allowGoalSolid: true, avoidEntities: false }));
        }
        return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 1, ty: 2 }));
      }
      if (!hasBoots) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 4 }));
      }
      if (!hasBossKey) {
        const combat = combatClearExplicit(bot, gs, new Set([0x0b]), activePulse);
        if (combat) return combat;
        const eastTile = gs.tiles[3 * 10 + 9];
        const eastPhys = bot._getTilePhysics(gs, eastTile);
        if (eastTile === 0x4a || eastPhys === 0x9c) {
          const activeBomb = gs.entities.find((e) => e.type === 0x02);
          if (activeBomb) {
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 6, 3, { avoidEntities: false, noSlash: true }));
          }
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BOMBS);
          if (eq) return eq;
          if (Math.abs(gs.linkX - 136) <= 5 && Math.abs(gs.linkY - 64) <= 5) {
            const bombBtn = bot._itemButton(gs, ITEM.BOMBS) || 'b';
            const p = bot._pulse(bombBtn, 4, 24);
            const hold = p || (activePulse === bombBtn ? activePulse : null);
            return hold ? ['right', hold] : ['right'];
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 8, 3, { avoidEntities: false, noSlash: true }));
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
      }
      // Visit 3: !d3Event(0x41) -> north via (7..8,0) into 0x46 bottom-right corridor for Key #4
      if (!d3Event(gs, 0x41)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 8, minLane: 7, maxLane: 8 }));
      }
      // Visit 4: !d3Opened(0x53) -> south to 0x4d -> 0x57 -> 0x56 -> 0x4c -> 0x4e -> 0x4f -> 0x51 -> 0x52 -> 0x53 (Boots Key #5)
      if (!d3Opened(gs, 0x53)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
      }
      // Visit 5: have all keys (sk=4) -> west into 0x49 to start 4-key-block gauntlet
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 4 }));
    }

    // 0x49: Hub west of 0x4a
    if (room === 0x49) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      // Gauntlet mode: unlock key block (8,2)=0xde -> north along x=8 into 0x45 (8,7)
      if (hasBoots && hasBossKey && d3Event(gs, 0x41) && d3Opened(gs, 0x53)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.tiles[2 * 10 + 8] === 0xde) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 8, 2, { allowKeyBlock: true, allowGoalSolid: true, avoidEntities: false }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 8, minLane: 8, maxLane: 8 }));
      }
      if (hasBoots) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
      }
      if (doorShut(bot, gs, 5, 0)) {
        const combat = combatClearExplicit(bot, gs, new Set([0x1c, 0x1b, 0x9b]), activePulse);
        if (combat) return combat;
      }
      if (!d3Event(gs, 0x48)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 4 }));
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 5 }));
    }

    // 0x48: Key #4 drop (2x 0x57 Bombite + 2x 0x9b Zol)
    if (room === 0x48) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      if (!d3Event(gs, 0x48)) {
        const combat = combatClearExplicit(bot, gs, new Set([0x57, 0x9b]), activePulse);
        if (combat) return combat;
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
    }

    // 0x45: Dodongo Snakes (0x60 x 2) + Gauntlet corridor (tx>=8, ty>=5)
    if (room === 0x45) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      if (gs.linkTx >= 8 && gs.linkTy >= 5) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.tiles[5 * 10 + 8] === 0xde) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 8, 5, { allowKeyBlock: true, allowGoalSolid: true, avoidEntities: false }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 5, minLane: 5, maxLane: 5 }));
      }
      if (hasBoots) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 5 }));
      }
      const snakes = gs.entities.filter((e) => e.type === 0x60 && e.status >= 4);
      if (snakes.length) {
        const prev = bot._d3SnakePrev || {};
        const nextPrev = {};
        const snakeInfo = snakes.map((s) => {
          const p = prev[s.idx];
          if (s.state !== 0 || !p || p.lastState !== 0) {
            nextPrev[s.idx] = { x: s.x, y: s.y, vx: 0, vy: 0, moveFrames: 0, lastState: s.state };
            return { s, vx: 0, vy: 0, moveFrames: 0 };
          }
          const dx = s.x - p.x;
          const dy = s.y - p.y;
          const moving = dx !== 0 || dy !== 0;
          const vx = moving ? dx : p.vx;
          const vy = moving ? dy : p.vy;
          const moveFrames = (vx !== 0 || vy !== 0) ? p.moveFrames + 1 : 0;
          nextPrev[s.idx] = { x: s.x, y: s.y, vx, vy, moveFrames, lastState: s.state };
          return { s, vx, vy, moveFrames };
        });
        bot._d3SnakePrev = nextPrev;

        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BOMBS);
        if (eq) return eq;
        const activeBomb = gs.entities.find((e) => e.type === 0x02);
        const evadeSnakes = (bomb) => {
          let bestTile = null;
          let bestScore = -1e9;
          for (let ty = 1; ty <= 6; ty += 1) {
            for (let tx = 1; tx <= 8; tx += 1) {
              if (bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]) !== 0x00) continue;
              const cx = tx * 16 + 8;
              const cy = ty * 16 + 16;
              const sd = Math.min(...snakes.map((sn) => Math.hypot(cx - sn.x, cy - sn.y)));
              const bd = bomb ? Math.hypot(cx - bomb.x, cy - bomb.y) : 99;
              if (bomb && bd < 36) continue;
              if (sd < 28) continue;
              const score = Math.min(sd, 64) + Math.min(bd, 48) * 0.25 - Math.hypot(cx - gs.linkX, cy - gs.linkY) * 0.2;
              if (score > bestScore) {
                bestScore = score;
                bestTile = { tx, ty };
              }
            }
          }
          if (!bestTile) return null;
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, bestTile.tx, bestTile.ty, { avoidEntities: true, noSlash: true }));
        };
        if (activeBomb) {
          return evadeSnakes(activeBomb) || [];
        }
        // Always dodge snakes that are dangerously close right now
        const minSnakeDist = Math.min(...snakes.map((sn) => Math.hypot(sn.x - gs.linkX, sn.y - gs.linkY)));
        if (minSnakeDist < 24) {
          const ev = evadeSnakes(null);
          if (ev) return ev;
        }
        // Pick a moving snake early in its straight segment (moveFrames 4..35) and drop 1 bomb strictly 10..24px ahead!
        let bestTarget = null;
        let bestScore = 1e9;
        for (const { s, vx, vy, moveFrames } of snakeInfo) {
          if (s.state !== 0 || moveFrames < 4) continue;
          const dirX = Math.abs(vx) >= Math.abs(vy) ? Math.sign(vx) : 0;
          const dirY = dirX === 0 ? Math.sign(vy) : 0;
          if (dirX === 0 && dirY === 0) continue;
          const goalX = Math.max(24, Math.min(136, s.x + dirX * 20));
          const goalY = Math.max(30, Math.min(92, s.y + dirY * 20));
          const ahead = (gs.linkX - s.x) * dirX + (gs.linkY - s.y) * dirY;
          const perp = Math.abs((gs.linkX - s.x) * dirY - (gs.linkY - s.y) * dirX);
          if (moveFrames <= 35 && ahead >= 10 && ahead <= 24 && perp <= 5) {
            const bombBtn = bot._itemButton(gs, ITEM.BOMBS) || 'b';
            const face = dirX > 0 ? 'left' : (dirX < 0 ? 'right' : (dirY > 0 ? 'up' : 'down'));
            const p = bot._pulse(bombBtn, 4, 24);
            const hold = p || (activePulse === bombBtn ? activePulse : null);
            return hold ? [face, hold] : [face];
          }
          const score = Math.hypot(gs.linkX - goalX, gs.linkY - goalY);
          if (score < bestScore) {
            bestScore = score;
            bestTarget = { goalX, goalY };
          }
        }
        if (bestTarget) {
          const tx = Math.max(1, Math.min(8, Math.floor(bestTarget.goalX / 16)));
          const ty = Math.max(1, Math.min(6, Math.floor(Math.max(0, bestTarget.goalY - 8) / 16)));
          const dx = bestTarget.goalX - gs.linkX;
          const dy = bestTarget.goalY - gs.linkY;
          if (Math.hypot(dx, dy) <= 20) {
            const btns = [];
            if (Math.abs(dx) > 3) btns.push(dx > 0 ? 'right' : 'left');
            if (Math.abs(dy) > 3) btns.push(dy > 0 ? 'down' : 'up');
            return btns;
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, tx, ty, { avoidEntities: true, noSlash: true }));
        }
        return evadeSnakes(null) || [];
      }
      bot._d3SnakePrev = null;
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 2 }));
    }

    // 0x46: Pegasus Boots chest (4,2) + Gauntlet corridor (tx<=2, ty>=5) + Bottom-right corridor to 0x47 west
    if (room === 0x46) {
      // Gauntlet corridor: unlock key block (2,5)=0xde -> south along x=2 into 0x4a (2,0)
      if (gs.linkTx <= 2 && gs.linkTy >= 5) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.tiles[5 * 10 + 2] === 0xde) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 2, 5, { allowKeyBlock: true, allowGoalSolid: true, avoidEntities: false }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 2, minLane: 2, maxLane: 2 }));
      }
      // Bottom-right corridor (from 0x4a north (7..8,0) or returning from 0x47 west (9,2))
      if ((gs.linkTx >= 7 && gs.linkTy >= 6) || gs.linkTx === 9) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (!d3Event(gs, 0x41)) {
          if (gs.linkTx < 9) {
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 9, 6, { avoidEntities: false }));
          }
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 2, minLane: 2, maxLane: 2 }));
        }
        if (gs.linkTy < 6) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 9, 6, { avoidEntities: false }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 8, minLane: 7, maxLane: 8 }));
      }
      if (hasBoots || d3Opened(gs, 0x46)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 2 }));
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.tiles[4 * 10 + 6] === 0xa7) {
        return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 7, 4, 'left'));
      }
      if (gs.tiles[3 * 10 + 6] === 0xa7) {
        return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 6, 2, 'down'));
      }
      const chest = bot._findChestTile(gs) || { tx: 4, ty: 2 };
      return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
    }

    // 0x4b: 3-tile pit dash-jump room (east -> 0x47 Nightmare Key; west -> 0x4a)
    if (room === 0x4b) {
      if (!hasBossKey) {
        if (gs.linkX < 116 || gs.linkZ > 0) {
          return dashJumpRunway(bot, gs, 'right', 64, (g) => g.linkX <= 28, (g) => g.linkX >= 56 && g.linkX <= 76);
        }
        bot._d3DashRun = null;
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 8 }));
      }
      if (gs.linkX > 56 || gs.linkZ > 0) {
        if (gs.linkTy <= 2 && !bot._d3DashRun && gs.linkZ === 0) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 8, 3, { avoidEntities: false }));
        }
        return dashJumpRunway(bot, gs, 'left', 64, (g) => g.linkX >= 134, (g) => g.linkX <= 118 && g.linkX >= 98, 28);
      }
      bot._d3DashRun = null;
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
    }

    // 0x47: Nightmare Key east lane x=8 + West side transit (x<=6) to 0x43/0x42/0x41 for Key #5
    if (room === 0x47) {
      if (gs.linkTx <= 6) {
        const pickup = grabSafePickup(bot, gs);
        if (pickup) return pickup;
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (!d3Event(gs, 0x41)) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4, maxLane: 6 }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      if (!hasBossKey) {
        if (gs.linkY > 66 || gs.linkZ > 0) {
          return dashJumpRunway(bot, gs, 'up', 136, (g) => g.linkY >= 114, (g) => g.linkY <= 104 && g.linkY >= 86);
        }
        bot._d3DashRun = null;
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._openChest(gs, { tx: 8, ty: 1 }));
      }
      if (gs.linkY < 112 || gs.linkZ > 0) {
        return dashJumpRunway(bot, gs, 'down', 136, (g) => g.linkY <= 46, (g) => g.linkY >= 64 && g.linkY <= 82);
      }
      bot._d3DashRun = null;
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 8 }));
    }

    // 0x43: Kill 3x 0x56 + 2x 0x9b -> open west shutter (0,2) -> 0x42
    if (room === 0x43) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      if (!d3Event(gs, 0x41)) {
        if (doorShut(bot, gs, 0, 2)) {
          const combat = combatClearExplicit(bot, gs, new Set([0x56, 0x9b]), activePulse);
          if (combat) return combat;
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 2 }));
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
    }

    // 0x42: Bomb west wall (0,3)=0x49 -> 0x41
    if (room === 0x42) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      if (!d3Event(gs, 0x41)) {
        const combat = combatClearExplicit(bot, gs, new Set([0x9b, 0x0b]), activePulse);
        if (combat) return combat;
        const westTile = gs.tiles[3 * 10 + 0];
        if (westTile === 0x49 || doorShut(bot, gs, 0, 3)) {
          const activeBomb = gs.entities.find((e) => e.type === 0x02);
          if (activeBomb) {
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 3, 3, { avoidEntities: false, noSlash: true }));
          }
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BOMBS);
          if (eq) return eq;
          if (Math.abs(gs.linkX - 24) <= 5 && Math.abs(gs.linkY - 64) <= 5) {
            const bombBtn = bot._itemButton(gs, ITEM.BOMBS) || 'b';
            const p = bot._pulse(bombBtn, 4, 24);
            const hold = p || (activePulse === bombBtn ? activePulse : null);
            return hold ? ['left', hold] : ['left'];
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 1, 3, { avoidEntities: false, noSlash: true }));
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 2 }));
    }

    // 0x41: Key #5 drop (3x 0x55 Stalfos)
    if (room === 0x41) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      if (!d3Event(gs, 0x41)) {
        const combat = combatClearExplicit(bot, gs, new Set([0x55, 0x56, 0x9b]), activePulse);
        if (combat) return combat;
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
    }

    // 2D Side-scroll 0xaa -> 0xab -> 0x5c
    if (room === 0xaa || room === 0xab) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      const jp = bot._d3Jump || { hold: 0, cool: 0, dir: 'right' };
      bot._d3Jump = jp;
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
      if (room === 0xaa) {
        if (gs.linkX <= 30 && gs.linkY < 86) {
          if (gs.linkX < 23) return ['right'];
          if (gs.linkX > 25) return ['left'];
          return ['down'];
        }
        if (gs.linkX >= 128) {
          if (gs.linkY > 56) {
            if (gs.linkX < 134) return ['right'];
            if (gs.linkX > 138) return ['left'];
            return ['up'];
          }
          return ['right'];
        }
        const thwomp = gs.entities.find((e) => e.type === 0xd9);
        if (thwomp && thwomp.y > 40 && gs.linkX < 68) {
          return [];
        }
        if (gs.linkX >= 42 && gs.linkX <= 54) return triggerJump('right', 18, 26);
        if (gs.linkX >= 84 && gs.linkX <= 98) return triggerJump('right', 16, 26);
        return ['right'];
      }
      // 0xab: spikes (3..6, 6), ladder x=6 (x=104), hop over wall x=7 to ladder x=8 (x=136) -> down to 0x5c
      if (gs.linkX >= 128) {
        if (gs.linkX < 134) return ['right'];
        if (gs.linkX > 138) return ['left'];
        return ['down'];
      }
      if (gs.linkX >= 98 && gs.linkX <= 112) {
        if (gs.linkY > 54) return ['up'];
        return triggerJump('right', 16, 26);
      }
      if (gs.linkX >= 42 && gs.linkX <= 54) return triggerJump('right', 18, 26);
      return ['right'];
    }

    // 0x5c: Smash 0x88 crystals with Pegasus Boots, kill 3x 0x57, exit west to 0x5b
    if (room === 0x5c) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      if (doorShut(bot, gs, 0, 3)) {
        const combat = combatClearExplicit(bot, gs, new Set([0x57, 0x9b, 0x19]), activePulse);
        if (combat) {
          // If blocked by a crystal 0x88 adjacent to Link, dash through it!
          const adjCrys = [
            [1, 0, 'right'], [-1, 0, 'left'], [0, 1, 'down'], [0, -1, 'up'],
          ].find(([ox, oy]) => {
            const tx = gs.linkTx + ox;
            const ty = gs.linkTy + oy;
            return tx >= 0 && tx <= 9 && ty >= 0 && ty <= 7 && gs.tiles[ty * 10 + tx] === 0x88;
          });
          if (adjCrys && bot.stallFrames >= 20) {
            return dashBoots(bot, gs, adjCrys[2], activePulse);
          }
          return combat;
        }
      }
      // Clear path to west door (0,3)
      if (gs.tiles[3 * 10 + 3] === 0x88 || gs.tiles[3 * 10 + 4] === 0x88) {
        return dashBoots(bot, gs, 'left', activePulse);
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
    }

    // 0x5b: Conveyors UP along x=8, WEST along y=1 to Boss Door f8@(4,0) -> 0x5a
    if (room === 0x5b) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.linkTx >= 8 && gs.linkTy > 1) return ['up'];
      if (gs.linkTy <= 1 && gs.linkTx > 4) return ['left'];
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    // 0x5a: Boss — Slime Eyes (0x5b)
    if (room === 0x5a) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      const eyes = gs.entities.filter((e) => e.type === 0x5b && e.status >= 4);
      if (eyes.length) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.PEGASUS_BOOTS);
        if (eq) return eq;
        const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
        const bootsBtn = bot._itemButton(gs, ITEM.PEGASUS_BOOTS) || 'b';
        // If no eye near ground/visible or stuck on ceiling (state === 0 or y < 28), dash into wall!
        const allHigh = eyes.every((e) => e.y < 28 || e.state === 0);
        if (allHigh) {
          const wallDir = gs.linkX > 80 ? 'right' : 'left';
          return [wallDir, bootsBtn];
        }
        const target = eyes.reduce((a, b) => (Math.hypot(a.x - gs.linkX, a.y - gs.linkY) <= Math.hypot(b.x - gs.linkX, b.y - gs.linkY) ? a : b));
        const dx = target.x - gs.linkX;
        const dy = target.y - gs.linkY;
        const dist = Math.hypot(dx, dy);
        // When merged eye stretches (eyes.length === 1 && target.state === 2), Boots dash horizontally through center!
        if (eyes.length === 1 && (target.state === 2 || target.state === 3)) {
          const dashDir = dx >= 0 ? 'right' : 'left';
          if (Math.abs(dy) > 10) return [dy > 0 ? 'down' : 'up'];
          return [dashDir, bootsBtn];
        }
        if (dist <= 30) {
          const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          const p = bot._pulse(swordBtn, 4, 10);
          const hold = p || (activePulse === swordBtn ? activePulse : null);
          return hold ? [face, hold] : [face];
        }
        const tx = Math.max(1, Math.min(8, Math.floor(target.x / 16)));
        const ty = Math.max(1, Math.min(6, Math.floor(Math.max(0, target.y - 8) / 16)));
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: true }));
      }
      if (doorShut(bot, gs, 4, 0)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.PEGASUS_BOOTS);
        if (eq) return eq;
        const bootsBtn = bot._itemButton(gs, ITEM.PEGASUS_BOOTS) || 'b';
        const wallDir = gs.linkX > 80 ? 'right' : 'left';
        return [wallDir, bootsBtn];
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    // 0x59: Sea Bell (0x39@(4,2))
    if (room === 0x59) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 2, { avoidEntities: false }));
    }

    return [];
  }

  Bot.registerChapter('D3_KEY_CAVERN', handleKeyCavern);
})(typeof window !== 'undefined' ? window : globalThis);
