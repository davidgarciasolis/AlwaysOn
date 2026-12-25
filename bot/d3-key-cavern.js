(function (global) {
  'use strict';

  const Bot = global.AlwaysOnBot;
  if (!Bot || typeof Bot.registerChapter !== 'function') return;
  const { ITEM, ENTITY } = Bot;
  const LINK_DIR_OPP = ['left', 'right', 'down', 'up']; // 0=right,1=left,2=up,3=down

  // The room status uses bit 4 for both an opened chest and a collected key drop.
  function d3RewardTaken(gs, room) {
    return ((gs.d3Status?.[room - 0x40] ?? 0) & 0x10) !== 0;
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

  function grabSafePickup(bot, gs) {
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
    if (gs.health < gs.maxHearts * 8) {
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
    const dx = best.x - gs.linkX;
    const dy = best.y - gs.linkY;
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'b';
    const bombite = gs.mapRoom === 0x43 && best.type === 0x56;
    const redBombite = gs.mapRoom === 0x41 && best.type === 0x55;
    if (best.type === 0x57 || bombite || redBombite) {
      if (bot._d3SpinRoom !== gs.mapRoom) {
        bot._d3SpinRoom = gs.mapRoom;
        bot._d3SpinHold = 0;
      }
      const reach = bombite ? 23 : 20;
      if ((best.type !== 0x57 || best.state !== 2) && bot._d3SpinHold >= 56 &&
        bestDist <= reach && (redBombite || gs.linkZ === 0)) {
        bot._d3SpinHold = 0;
        return [];
      }
      bot._d3SpinHold += 1;
      const tx = Math.floor(best.x / 16);
      const ty = Math.floor((best.y - 8) / 16);
      const move = bestDist <= reach - 3 ? [] :
        bot._navigateToTile(gs, tx, ty, { avoidEntities: bombite ? bestDist > 26 : false, noSlash: true });
      const projectile = gs.entities.find((e) => e.type === 0x58 && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 23);
      if ((projectile || (redBombite && bestDist <= 32)) && gs.linkZ === 0) move.push(featherBtn);
      return [...move, swordBtn];
    }
    bot._d3SpinHold = 0;
    if (bestDist <= 21) {
      const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const p = bot._pulse(swordBtn, 4, 12);
      const hold = p || (activePulse === swordBtn ? activePulse : null);
      return hold ? [face, hold] : [face];
    }
    const tx = Math.max(0, Math.min(9, Math.floor(best.x / 16)));
    const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, best.y - 8) / 16)));
    const btns = bot._navigateToTile(gs, tx, ty, { avoidEntities: false, allowGoalSolid: true, noSlash: true });
    if (activePulse === swordBtn && !btns.includes(swordBtn)) btns.push(swordBtn);
    return bot._handleStallRecovery(gs, btns);
  }

  function clearCrystals(bot, gs) {
    let target = bot._d3Crystal;
    if (!target || gs.tiles[target.index] !== 0x88) {
      target = null;
      let bestCost = Infinity;
      for (let ty = 1; ty <= 6; ty += 1) {
        for (let tx = 1; tx <= 8; tx += 1) {
          const index = ty * 10 + tx;
          if (gs.tiles[index] !== 0x88) continue;
          for (const [ox, oy, dir] of [[1, 0, 'left'], [-1, 0, 'right'], [0, 1, 'up'], [0, -1, 'down']]) {
            const x = tx + ox;
            const y = ty + oy;
            if (bot._getTilePhysics(gs, gs.tiles[y * 10 + x]) !== 0x00) continue;
            const path = bot._findPath(gs, x, y, { avoidEntities: false });
            if (!path || path.length >= bestCost) continue;
            bestCost = path.length;
            target = { index, tx: x, ty: y, dir };
          }
        }
      }
      bot._d3Crystal = target;
    }
    if (!target) return null;
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.PEGASUS_BOOTS);
    if (eq) return eq;
    const dx = target.tx * 16 + 8 - gs.linkX;
    const dy = target.ty * 16 + 16 - gs.linkY;
    const horizontal = target.dir === 'left' || target.dir === 'right';
    const boots = bot._itemButton(gs, ITEM.PEGASUS_BOOTS);
    if (target.startedAt != null) {
      const elapsed = bot.frame - target.startedAt;
      if (elapsed <= 65 && Math.abs(horizontal ? dy : dx) <= 5) {
        return elapsed < 28 ? [boots] : [target.dir, boots];
      }
      target.startedAt = null;
      return [];
    }
    if (Math.abs(dx) <= 7 && Math.abs(dy) <= 7) {
      if (horizontal && Math.abs(dy) > 2) return [dy > 0 ? 'down' : 'up'];
      if (!horizontal && Math.abs(dx) > 2) return [dx > 0 ? 'right' : 'left'];
      target.startedAt = bot.frame;
      return [target.dir];
    }
    return bot._navigateToTile(gs, target.tx, target.ty, { avoidEntities: false, noSlash: true });
  }

  function dashAtPairodd(bot, gs) {
    const enemies = gs.entities.filter((e) => e.type === 0x57 && e.status >= 4);
    if (!enemies.length) return null;
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.PEGASUS_BOOTS);
    if (eq) return eq;
    const boots = bot._itemButton(gs, ITEM.PEGASUS_BOOTS);
    const dodge = bot._d3PairoddDodge;
    if (dodge && bot.frame < dodge.until) return [dodge.dir];
    const shot = gs.entities.find((e) => e.type === 0x58 &&
      Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 23);
    if (shot) {
      const dir = gs.linkY <= 43 || (gs.linkY < 103 && gs.linkY >= shot.y) ? 'down' : 'up';
      bot._d3PairoddRun = null;
      bot._d3PairoddDodge = { dir, until: bot.frame + 16 };
      return [dir];
    }
    const dash = bot._d3PairoddRun;
    if (dash && bot.frame < dash.start + 65) {
      return bot.frame < dash.start + 26 ? [boots] : [dash.dir, boots];
    }
    bot._d3PairoddRun = null;
    let lane = null;
    let bestCost = Infinity;
    for (const enemy of enemies) {
      const enemyX = enemy.state === 1 ? 160 - enemy.x : enemy.x;
      const enemyY = enemy.state === 1 ? 144 - enemy.y : enemy.y;
      for (const [offset, dir] of [[-48, 'right'], [48, 'left']]) {
        const x = enemyX + offset;
        if (x < 22 || x > 138) continue;
        const y = Math.max(29, Math.min(114, enemyY));
        const cost = Math.hypot(gs.linkX - x, gs.linkY - y);
        if (cost < bestCost) {
          lane = { x, y, dir };
          bestCost = cost;
        }
      }
    }
    if (!lane) return [];
    if (Math.abs(gs.linkY - lane.y) <= 3 && Math.abs(gs.linkX - lane.x) <= 4) {
      bot._d3PairoddRun = { dir: lane.dir, start: bot.frame };
      return [lane.dir];
    }
    const move = [];
    bot._steerTowardPixel(gs, lane.x, lane.y, move);
    return move;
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

    // 0x52: Entrance — if hasBoots && !d3RewardTaken(0x53) go east to 0x53; else pot throw north -> 0x51
    if (room === 0x52) {
      if (hasBoots && !d3RewardTaken(gs, 0x53)) {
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
      if (!d3RewardTaken(gs, 0x53)) {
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
      if (hasBoots && !d3RewardTaken(gs, 0x53)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
      }
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      const chest = bot._findChestTile(gs);
      if (chest && !d3RewardTaken(gs, 0x51)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
      }
      if (!chest && !d3RewardTaken(gs, 0x51)) {
        const combat = combatClearExplicit(bot, gs, new Set([0x1c, 0x55, 0x14, 0x1b]), activePulse);
        if (combat) return combat;
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 6 }));
    }

    // 0x4f: Kill 4x 0x9b (skip fake Zol chest at (7,2)!) -> north to 0x4e (or south to 0x51 when fetching 0x53)
    if (room === 0x4f) {
      if (hasBoots && !d3RewardTaken(gs, 0x53)) {
        const pickup = grabSafePickup(bot, gs);
        if (pickup) return pickup;
        const combat = combatClearExplicit(bot, gs, new Set([0x9b]), activePulse);
        if (combat) return combat;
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
      if (hasBoots && !d3RewardTaken(gs, 0x53)) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 6 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 6 }));
    }

    // 0x4c: Stairs be@(6,3) -> 0x56 (or south to 0x4e when fetching 0x53)
    if (room === 0x4c) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (hasBoots && !d3RewardTaken(gs, 0x53)) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 6 }));
      }
      return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 6, ty: 3 }));
    }

    // 0x56: B1 hub — unlock ONLY East locked door ef@(9,3) -> 0x57 (or stairs cb@(6,3) -> 0x4c when fetching 0x53)
    if (room === 0x56) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (hasBoots && !d3RewardTaken(gs, 0x53)) {
        return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 6, ty: 3 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3, strictLane: true }));
    }

    // 0x57: Conveyors to stairs cb@(4,5) -> 0x4d (or back west to 0x56 when fetching 0x53)
    if (room === 0x57) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (hasBoots && !d3RewardTaken(gs, 0x53)) {
        if (gs.linkX < 32) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
        }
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
      if (hasBoots && !d3RewardTaken(gs, 0x53)) {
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
      if (hasBoots && gs.linkTy >= 3 && gs.health <= 32) {
        const healPot = gs.entities.find((e) => e.type === ENTITY.HEART && e.x === 120 && e.y === 112);
        if (gs.carrying || (healPot && gs.tiles[6 * 10 + 7] === 0x20)) {
          const lift = liftAndThrowPot(bot, gs, 7, 6, 104, 116, 'left', activePulse);
          if (lift) return lift;
        }
      }
      const pickup = grabSafePickup(bot, gs);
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
      // Visit 3: !d3RewardTaken(0x41) -> north via (7..8,0) into 0x46 bottom-right corridor for Key #4
      if (!d3RewardTaken(gs, 0x41)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 8, minLane: 7, maxLane: 8 }));
      }
      // Visit 4: !d3RewardTaken(0x53) -> south to 0x4d -> 0x57 -> 0x56 -> 0x4c -> 0x4e -> 0x4f -> 0x51 -> 0x52 -> 0x53 (Boots Key #5)
      if (!d3RewardTaken(gs, 0x53)) {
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
      if (hasBoots && hasBossKey && d3RewardTaken(gs, 0x48) && d3RewardTaken(gs, 0x41) && d3RewardTaken(gs, 0x53)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.tiles[2 * 10 + 8] === 0xde) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 8, 2, { allowKeyBlock: true, allowGoalSolid: true, avoidEntities: false }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 8, minLane: 8, maxLane: 8 }));
      }
      if (hasBoots && !d3RewardTaken(gs, 0x48)) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 4 }));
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
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 5 }));
    }

    // 0x48: Key #3 drop (2x 0x57 Pairodd + 2x 0x9b Zol)
    if (room === 0x48) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      if (!d3RewardTaken(gs, 0x48)) {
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
        if (!d3RewardTaken(gs, 0x41)) {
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
      if (hasBoots || d3RewardTaken(gs, 0x46)) {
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

    // 0x47: Nightmare Key east lane x=8 + West side transit (x<=6) to 0x43/0x42/0x41 for Key #4
    if (room === 0x47) {
      if (gs.linkTx <= 6) {
        const pickup = grabSafePickup(bot, gs);
        if (pickup) return pickup;
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (!d3RewardTaken(gs, 0x41)) {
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
      const explosives = gs.entities.filter((e) => e.status >= 4 &&
        (e.type === 0x02 || (e.type === 0x56 && e.state !== 0)));
      const passives = gs.entities.filter((e) => e.status >= 4 &&
        ((e.type === 0x56 && e.state === 0) || e.type === 0x9b));
      if (explosives.length) {
        const sword = bot._itemButton(gs, ITEM.SWORD);
        const threat = explosives.find((e) => {
          const dx = Math.abs(e.x - gs.linkX);
          const dy = Math.abs(e.y - gs.linkY);
          return e.type === 0x56 && Math.max(dx, dy) <= 21 && Math.min(dx, dy) <= 7;
        });
        if (sword && threat && gs.linkZ === 0 && gs.linkBlocked === 0) {
          const swing = bot._pulse(sword, 3, 10);
          if (swing) {
            const dx = threat.x - gs.linkX;
            const dy = threat.y - gs.linkY;
            const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            return [face, swing];
          }
        }

        const minDistTo = (list, x, y) => (list.length ? Math.min(...list.map((e) => Math.hypot(x - e.x, y - e.y))) : 999);
        const startTx = Math.max(1, Math.min(8, Math.floor(gs.linkX / 16)));
        const startTy = Math.max(1, Math.min(6, Math.floor(Math.max(0, gs.linkY - 8) / 16)));
        const startIdx = startTy * 10 + startTx;
        const dist = new Float32Array(80);
        const prev = new Int8Array(80);
        const settled = new Uint8Array(80);
        dist.fill(1e9);
        prev.fill(-1);
        dist[startIdx] = 0;
        const queue = [startIdx];
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        while (queue.length) {
          let bi = 0;
          for (let i = 1; i < queue.length; i += 1) {
            if (dist[queue[i]] < dist[queue[bi]]) bi = i;
          }
          const cur = queue.splice(bi, 1)[0];
          if (settled[cur]) continue;
          settled[cur] = 1;
          const cxTile = cur % 10;
          const cyTile = Math.floor(cur / 10);
          for (const [ox, oy] of dirs) {
            const nx = cxTile + ox;
            const ny = cyTile + oy;
            if (nx < 1 || nx > 8 || ny < 1 || ny > 6) continue;
            if (bot._getTilePhysics(gs, gs.tiles[ny * 10 + nx]) !== 0x00) continue;
            const nIdx = ny * 10 + nx;
            if (settled[nIdx]) continue;
            const cx = nx * 16 + 8;
            const cy = ny * 16 + 16;
            const minExp = minDistTo(explosives, cx, cy);
            const minPas = minDistTo(passives, cx, cy);
            const stepCost = 1 + (minPas < 24 ? 120 : minPas < 32 ? 25 : 0) + (minExp < 26 ? 90 : minExp < 42 ? 20 : 0);
            const cand = dist[cur] + stepCost;
            if (cand < dist[nIdx]) {
              dist[nIdx] = cand;
              prev[nIdx] = cur;
              queue.push(nIdx);
            }
          }
        }

        let bestIdx = startIdx;
        let bestScore = -Infinity;
        for (let ty = 1; ty <= 6; ty += 1) {
          for (let tx = 1; tx <= 8; tx += 1) {
            const idx = ty * 10 + tx;
            if (!settled[idx] || bot._getTilePhysics(gs, gs.tiles[idx]) !== 0x00) continue;
            const cx = tx * 16 + 8;
            const cy = ty * 16 + 16;
            const minExp = minDistTo(explosives, cx, cy);
            const minPas = minDistTo(passives, cx, cy);
            const score = Math.min(96, minExp) * 1.4 + Math.min(48, minPas) * 1.2
              + (tx >= 2 && tx <= 7 && ty >= 2 && ty <= 5 ? 10 : 0)
              - dist[idx] * 0.5 - (minPas < 26 ? 200 : 0) - (minExp < 40 ? 100 : 0);
            if (score > bestScore) {
              bestScore = score;
              bestIdx = idx;
            }
          }
        }
        const path = [];
        let cur = bestIdx;
        while (cur !== -1 && cur !== startIdx) {
          path.push(cur);
          cur = prev[cur];
        }
        path.push(startIdx);
        path.reverse();
        let targetIdx = bestIdx;
        for (const idx of path) {
          const sx = (idx % 10) * 16 + 8;
          const sy = Math.floor(idx / 10) * 16 + 16;
          if (Math.hypot(sx - gs.linkX, sy - gs.linkY) > 5) {
            targetIdx = idx;
            break;
          }
        }
        const sx = (targetIdx % 10) * 16 + 8;
        const sy = Math.floor(targetIdx / 10) * 16 + 16;
        const move = [];
        bot._steerTowardPixel(gs, sx, sy, move);
        const feather = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        const minExpHere = minDistTo(explosives, gs.linkX, gs.linkY);
        const minPasHere = minDistTo(passives, gs.linkX, gs.linkY);
        if (feather && gs.linkZ === 0 && (minExpHere <= 34 || minPasHere <= 22)) move.push(feather);
        return move;
      }
      const dir = d3RewardTaken(gs, 0x41) ? 'south' : 'west';
      const [tx, ty] = dir === 'south' ? [4, 7] : [0, 2];
      if (doorShut(bot, gs, tx, ty)) {
        const combat = combatClearExplicit(bot, gs, new Set([0x56, 0x9b]), activePulse);
        if (combat) return combat;
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, dir, { preferredLane: dir === 'south' ? 4 : 2 }));
    }

    // 0x42: Bomb west wall (0,3)=0x49 -> 0x41
    if (room === 0x42) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      if (!d3RewardTaken(gs, 0x41)) {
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

    // 0x41: Key #4 drop (3x 0x55 red Bombites)
    if (room === 0x41) {
      const fairy = gs.entities.find((e) => e.type === ENTITY.FAIRY);
      if (gs.carrying || (gs.health <= 24 && fairy && gs.tiles[4 * 10 + 4] === 0x20)) {
        // Approach from the east and remove the outer pot before lifting
        // the one covering the fairy. The remaining pots screen the approach.
        const potX = !gs.carrying && gs.tiles[4 * 10 + 5] === 0x20 ? 5 : 4;
        const standX = bot._d3FairyPotX ?? potX * 16 + 24;
        if (!gs.carrying) bot._d3FairyPotX = potX * 16 + 24;
        const lift = liftAndThrowPot(bot, gs, potX, 4, gs.carrying ? standX : potX * 16 + 24, 84, 'right', activePulse);
        if (lift) return lift;
      }
      bot._d3FairyPotX = null;
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      if (!d3RewardTaken(gs, 0x41)) {
        const combat = combatClearExplicit(bot, gs, new Set([0x55, 0x56, 0x9b]), activePulse);
        if (combat) return combat;
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
    }

    // 2D Side-scroll 0xaa -> 0xab -> 0x5c
    if (room === 0xaa || room === 0xab) {
      const eq = equipPair(bot, gs, ITEM.PEGASUS_BOOTS, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (room === 0xaa) {
        if (gs.linkX < 32 && gs.linkY < 32) return ['down'];
        return ['right', 'a'];
      }
      // Jump from the entry ledge to the first ladder. Climb above the
      // pipe and jump right to the ladder that exits into 0x5c.
      if (gs.linkX >= 128) {
        if (gs.linkX < 134) return ['right'];
        if (gs.linkX > 138) return ['left'];
        return ['down'];
      }
      if (gs.linkX >= 109) return ['right', 'b'];
      if (gs.linkX >= 100 && gs.linkY < 100) {
        const plant = bot._findEntity(gs, 0xa2);
        if (gs.linkY > 48 || (plant && plant.y < 56)) return ['up'];
        return ['right', 'b'];
      }
      if (gs.linkX >= 40) return ['right', 'a', 'b'];
      return ['right', 'a'];
    }

    // 0x5c: Smash 0x88 crystals with Pegasus Boots, kill 3x 0x57, exit west to 0x5b
    if (room === 0x5c) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      const crystals = clearCrystals(bot, gs);
      if (crystals) return crystals;
      if (doorShut(bot, gs, 0, 3)) {
        const dash = dashAtPairodd(bot, gs);
        if (dash) return dash;
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
    }

    // 0x5b: Conveyors UP along x=8, WEST along y=1 to Boss Door f8@(4,0) -> 0x5a
    if (room === 0x5b) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.linkX > 138) return ['left'];
      if (gs.linkX >= 128 && gs.linkY > 34) return ['up'];
      if (gs.linkY <= 34 && gs.linkX > 84) return ['left'];
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    // 0x5a: Boss — Slime Eyes (0x5b)
    if (room === 0x5a) {
      const pickup = grabSafePickup(bot, gs);
      if (pickup) return pickup;
      const eyes = gs.entities.filter((e) => e.type === 0x5b && e.status >= 4);
      if (eyes.length) {
        const split = eyes.length > 1 || eyes.some((e) => e.hp < 8);
        const eq = equipPair(bot, gs, ITEM.SWORD, split ? ITEM.ROCS_FEATHER : ITEM.PEGASUS_BOOTS);
        if (eq) return eq;
        const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
        const bootsBtn = bot._itemButton(gs, ITEM.PEGASUS_BOOTS);
        if (!split && eyes[0].state === 0) {
          const wallDir = gs.linkX > 80 ? 'right' : 'left';
          return [wallDir, bootsBtn];
        }
        const target = eyes.reduce((a, b) => (Math.hypot(a.x - gs.linkX, a.y - gs.linkY) <= Math.hypot(b.x - gs.linkX, b.y - gs.linkY) ? a : b));
        const dx = target.x - gs.linkX;
        const dy = target.y - gs.linkY;
        const dist = Math.hypot(dx, dy);
        if (!split && (target.state === 1 || target.state === 2)) return [];
        if (!split && target.state === 3 && target.role === 4) {
          const run = bot._d3EyeRun;
          if (run && bot.frame < run.start + 65) {
            return bot.frame < run.start + 28 ? [bootsBtn] : [run.dir, bootsBtn];
          }
          bot._d3EyeRun = null;
          if (Math.abs(dx) > 4) return [dx > 0 ? 'right' : 'left'];
          const dir = dy > 0 ? 'down' : 'up';
          if (Math.abs(dy) < 33) return [dy > 0 ? 'up' : 'down'];
          bot._d3EyeRun = { dir, start: bot.frame };
          return [dir];
        }
        bot._d3EyeRun = null;
        if (dist <= 23) {
          const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          const p = bot._pulse(swordBtn, 4, 10);
          const hold = p || (activePulse === swordBtn ? activePulse : null);
          const attack = hold ? [face, hold] : [face];
          if (split && target.state === 1 && gs.linkZ === 0) attack.push(bot._itemButton(gs, ITEM.ROCS_FEATHER));
          return attack;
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
