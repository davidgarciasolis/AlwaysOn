(function (global) {
  'use strict';

  const Bot = global.AlwaysOnBot;
  if (!Bot || typeof Bot.registerChapter !== 'function') return;
  const { ITEM, ENTITY } = Bot;

  const SPIKED_BEETLE = 0x2c;
  const CUE_BALL = 0x8e;
  const ANGLER_FISH = 0x65;
  const FIVE_TILE_CTRL = 0x8b;

  function d4Status(gs, room) {
    return gs.d4Status ? gs.d4Status[room - 0x60] || 0 : 0;
  }

  function d4Flag(gs, room, mask) {
    return (d4Status(gs, room) & mask) !== 0;
  }

  function d4Opened(gs, room) {
    return d4Flag(gs, room, 0x10);
  }

  function doorShut(bot, gs, tx, ty) {
    const t = gs.tiles[ty * 10 + tx];
    const p = bot._getTilePhysics(gs, t);
    return p !== 0x00 && p !== 0x05 && !(p >= 0x70 && p <= 0x7f);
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

  function findHealPickup(bot, gs) {
    if (gs.health > 36) return null;
    for (const e of gs.entities) {
      if (e.type !== ENTITY.FAIRY && e.type !== ENTITY.HEART) continue;
      const tx = Math.max(0, Math.min(9, Math.floor(e.x / 16)));
      const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, e.y - 8) / 16)));
      const ph = bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]);
      if (ph !== 0x00 && ph !== 0x05 && !(gs.hasFlippers && ph === 0x07)) continue;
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

  function dashJumpRunway(bot, gs, dir, laneCoord, startCheck, takeoffCheck, chargeInPlace) {
    const eq = equipPair(bot, gs, ITEM.PEGASUS_BOOTS, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    const bootsBtn = bot._itemButton(gs, ITEM.PEGASUS_BOOTS) || 'a';
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'b';
    if (
      bot._d4DashRun &&
      (bot._d4DashRun.room !== gs.mapRoom ||
        bot._d4DashRun.dir !== dir ||
        (gs.linkAnim >= 85 && gs.linkAnim <= 87) ||
        gs.linkAnim === 255 ||
        bot.frame - bot._d4DashRun.startedAt > 150)
    ) {
      bot._d4DashRun = null;
    }
    if (gs.linkZ > 0) {
      return [dir, bootsBtn];
    }
    const horiz = dir === 'left' || dir === 'right';
    const curLane = horiz ? gs.linkY : gs.linkX;
    if (!bot._d4DashRun) {
      if (Math.abs(curLane - laneCoord) > 3) {
        if (horiz) return [curLane < laneCoord ? 'down' : 'up'];
        return [curLane < laneCoord ? 'right' : 'left'];
      }
      if (!startCheck(gs)) {
        const backDir = dir === 'right' ? 'left' : dir === 'left' ? 'right' : dir === 'up' ? 'down' : 'up';
        return [backDir];
      }
      bot._d4DashRun = { room: gs.mapRoom, dir, startedAt: bot.frame };
      return chargeInPlace ? [dir] : [dir, bootsBtn];
    }
    const elapsed = bot.frame - bot._d4DashRun.startedAt;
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

  function safeNav(bot, gs, tx, ty, opts) {
    const o = Object.assign({ avoidEntities: true, noSlash: false }, opts || {});
    let btns = bot._navigateToTile(gs, tx, ty, o);
    if (!btns.length && o.avoidEntities) {
      btns = bot._navigateToTile(gs, tx, ty, Object.assign({}, o, { avoidEntities: false }));
    }
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
    if (featherBtn && gs.linkZ === 0 && btns.length && !btns.includes(featherBtn)) {
      const threat = gs.entities.some(
        (e) =>
          (e.type === 0x15 || e.type === 0x99 || e.type === 0x2c || e.type === 0x1b) &&
          Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 19
      );
      if (threat) btns = [...btns, featherBtn];
    }
    return bot._handleStallRecovery(gs, btns);
  }

  function bombCrackedBlock(bot, gs, standTx, standTy, safeTx, safeTy, faceDir, activePulse) {
    const activeBomb = gs.entities.find((e) => e.type === 0x02);
    if (activeBomb) {
      return safeNav(bot, gs, safeTx, safeTy, { noSlash: true });
    }
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BOMBS);
    if (eq) return eq;
    const sx = standTx * 16 + 8;
    const sy = standTy * 16 + 16;
    if (Math.abs(gs.linkX - sx) <= 5 && Math.abs(gs.linkY - sy) <= 5) {
      const bombBtn = bot._itemButton(gs, ITEM.BOMBS) || 'b';
      const p = bot._pulse(bombBtn, 4, 24);
      const hold = p || (activePulse === bombBtn ? activePulse : null);
      return hold ? [faceDir, hold] : [faceDir];
    }
    return safeNav(bot, gs, standTx, standTy, { noSlash: false });
  }

  function combatClearExplicit(bot, gs, targetTypes, activePulse) {
    let best = null;
    let bestDist = 1e9;
    for (const e of gs.entities) {
      if (!targetTypes.has(e.type)) continue;
      if (e.status !== 5 && e.status !== 4) continue;
      const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    if (!best) return null;
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
    const dx = best.x - gs.linkX;
    const dy = best.y - gs.linkY;
    if (bestDist <= 28) {
      const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const p = bot._pulse(swordBtn, 3, 8);
      const hold = p || (activePulse === swordBtn ? activePulse : null);
      return hold ? [face, hold] : [face];
    }
    const tx = Math.max(0, Math.min(9, Math.floor(best.x / 16)));
    const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, best.y - 8) / 16)));
    return bot._handleStallRecovery(gs, bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: false }));
  }

  function killSpikedBeetle(bot, gs, spiny) {
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.SHIELD);
    if (eq) return eq;
    const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
    const shieldBtn = bot._itemButton(gs, ITEM.SHIELD) || 'b';
    const etx = Math.max(0, Math.min(9, Math.floor(spiny.x / 16)));
    const ety = Math.max(0, Math.min(7, Math.floor(Math.max(0, spiny.y - 8) / 16)));
    const dx = spiny.x - gs.linkX;
    const dy = spiny.y - gs.linkY;
    const dist = Math.hypot(dx, dy);
    if (spiny.state >= 3) {
      if (dist <= 24) {
        const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        const slash = bot._pulse(swordBtn, 3, 10);
        return bot._handleStallRecovery(gs, slash ? [face, slash] : [face]);
      }
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, etx, ety, { avoidEntities: false, noSlash: true }));
    }
    if (dist <= 34) {
      let dir;
      if (Math.abs(dx) >= Math.abs(dy)) {
        dir = Math.abs(dy) > 8 ? (dy > 0 ? 'down' : 'up') : (dx > 0 ? 'right' : 'left');
      } else {
        dir = Math.abs(dx) > 8 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      }
      const aheadX = gs.linkX + (dir === 'right' ? 12 : dir === 'left' ? -12 : 0);
      const aheadY = gs.linkY + (dir === 'down' ? 12 : dir === 'up' ? -12 : 0) - 8;
      const atx = Math.max(0, Math.min(9, Math.floor(aheadX / 16)));
      const aty = Math.max(0, Math.min(7, Math.floor(Math.max(0, aheadY) / 16)));
      const aheadPhys = bot._getTilePhysics(gs, gs.tiles[aty * 10 + atx]);
      if (aheadPhys !== 0x50 && aheadPhys !== 0x07) {
        return bot._handleStallRecovery(gs, [dir, shieldBtn]);
      }
    }
    const nav = bot._navigateToTile(gs, etx, ety, { avoidEntities: false, noSlash: true });
    return bot._handleStallRecovery(gs, nav.includes(shieldBtn) ? nav : [...nav, shieldBtn]);
  }

  function handleKeyBlock(bot, gs, blockTx, blockTy, approachDir) {
    if (gs.smallKeys <= 0) return null;
    if (gs.tiles[blockTy * 10 + blockTx] !== 0xde) return null;
    let sx = blockTx;
    let sy = blockTy;
    if (approachDir === 'up') sy += 1;
    else if (approachDir === 'down') sy -= 1;
    else if (approachDir === 'left') sx += 1;
    else sx -= 1;
    return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, sx, sy, approachDir));
  }

  function solveFiveTilePuzzle0x67(bot, gs) {
    const ctrl = bot._findEntity(gs, FIVE_TILE_CTRL);
    if (!ctrl) return null;
    const targetTx = Math.max(0, Math.min(9, Math.floor(ctrl.x / 16)));
    const targetTy = Math.max(0, Math.min(7, Math.floor(Math.max(0, ctrl.y - 8) / 16)));
    const startTx = Math.max(0, Math.min(9, Math.floor(gs.linkX / 16)));
    const startTy = Math.max(0, Math.min(7, Math.floor(Math.max(0, gs.linkY - 8) / 16)));
    const txPx = targetTx * 16 + 8;
    const tyPx = targetTy * 16 + 16;
    if (startTx === targetTx && startTy === targetTy) {
      const out = [];
      if (Math.abs(gs.linkX - txPx) > 2) out.push(gs.linkX < txPx ? 'right' : 'left');
      if (Math.abs(gs.linkY - tyPx) > 2) out.push(gs.linkY < tyPx ? 'down' : 'up');
      return out;
    }
    const q = [{ tx: startTx, ty: startTy, first: null }];
    const vis = new Uint8Array(80);
    vis[startTy * 10 + startTx] = 1;
    const dirs = [
      [1, 0, 'right'],
      [-1, 0, 'left'],
      [0, 1, 'down'],
      [0, -1, 'up'],
    ];
    let stepDir = null;
    while (q.length) {
      const cur = q.shift();
      if (cur.tx === targetTx && cur.ty === targetTy) {
        stepDir = cur.first;
        break;
      }
      for (const [dx, dy, name] of dirs) {
        const nx = cur.tx + dx;
        const ny = cur.ty + dy;
        if (nx < 0 || nx > 9 || ny < 0 || ny > 7) continue;
        const idx = ny * 10 + nx;
        if (vis[idx]) continue;
        const t = gs.tiles[idx];
        const ph = bot._getTilePhysics(gs, t);
        if (ph !== 0x00 && ph !== 0x05 && ph !== 0x07) continue;
        // Never step on the other four 0x8d puzzle tiles!
        if (t === 0x8d && !(nx === targetTx && ny === targetTy)) continue;
        vis[idx] = 1;
        q.push({ tx: nx, ty: ny, first: cur.first || { tx: nx, ty: ny, name } });
      }
    }
    if (!stepDir) return null;
    const wx = stepDir.tx * 16 + 8;
    const wy = stepDir.ty * 16 + 16;
    const out = [];
    const dx = wx - gs.linkX;
    const dy = wy - gs.linkY;
    if (Math.abs(dx) >= Math.abs(dy)) out.push(dx > 0 ? 'right' : 'left');
    else out.push(dy > 0 ? 'down' : 'up');
    return out;
  }

  function handleSideScrollD4(bot, gs, hasBossKey) {
    const r = gs.mapRoom;
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;

    // 0x7c / 0x7d: side-scrolling passage for Key #4 (0x30@(3,2) in 0x7c)
    if (r === 0x7c) {
      const key = bot._findEntity(gs, ENTITY.KEY_DROP);
      if (key) {
        if (gs.linkX > key.x + 4) return ['left'];
        if (gs.linkY > key.y + 4) return ['up'];
        if (gs.linkY < key.y - 4) return ['down'];
        return ['left'];
      }
      // Return east to 0x7d
      if (gs.linkX < 140) return ['right'];
      return ['right'];
    }
    if (r === 0x7d) {
      const keyIn7c = !d4Flag(gs, 0x7c, 0x10) && gs.smallKeys === 0 && !gs.hasFlippers;
      if (keyIn7c) return ['left'];
      if (gs.linkX < 130) return ['right'];
      return ['up'];
    }

    // 0x1f / 0x1e: side-scrolling passage between 0x67 and 0x72 (Nightmare Key 0x76)
    if (r === 0x1f) {
      if (!hasBossKey) return ['left'];
      if (gs.linkX < 132) return ['right'];
      return ['up'];
    }
    if (r === 0x1e) {
      if (!hasBossKey) {
        if (gs.linkX > 28) return ['left'];
        return ['up'];
      }
      return ['right'];
    }

    // 0x5f / 0x5e: underwater side-scrolling passage between 0x6e and 0x6d (to Boss Door 0x6c)
    if (r === 0x5f) {
      if (gs.linkX > 20) return ['left', 'a'];
      return ['left'];
    }
    if (r === 0x5e) {
      if (gs.linkX > 28) return ['left', 'a'];
      return ['up'];
    }

    // 0xef: underwater vertical drop between 0x66 and boss 0xff
    if (r === 0xef) {
      const bossDead = d4Flag(gs, 0x66, 0x20) || d4Flag(gs, 0x66, 0x10);
      if (!bossDead) {
        if (gs.linkX < 64) return ['right'];
        if (gs.linkX > 92) return ['left'];
        return ['down'];
      }
      if (gs.linkX > 28) return ['left'];
      return ['up'];
    }

    // 0xff: Angler Fish underwater boss (0x65)
    if (r === 0xff) {
      const hc = bot._findEntity(gs, ENTITY.HEART_CONTAINER);
      if (hc) {
        const dx = hc.x - gs.linkX;
        const dy = hc.y - gs.linkY;
        const btns = [];
        if (Math.abs(dx) > 4) btns.push(dx > 0 ? 'right' : 'left');
        if (Math.abs(dy) > 4) btns.push(dy > 0 ? 'down' : 'up');
        return btns;
      }
      const boss = bot._findEntity(gs, ANGLER_FISH);
      if (boss) {
        const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
        // Angler Fish vulnerable lure/mouth is in front (left) of body
        const targetX = Math.max(24, boss.x - 24);
        const targetY = boss.y;
        const dx = targetX - gs.linkX;
        const dy = targetY - gs.linkY;
        const btns = [];
        if (Math.abs(dx) > 8) btns.push(dx > 0 ? 'right' : 'left');
        if (Math.abs(dy) > 8) btns.push(dy > 0 ? 'down' : 'up');
        if (Math.hypot(boss.x - 16 - gs.linkX, boss.y - gs.linkY) <= 34) {
          const slash = bot._pulse(swordBtn, 3, 8);
          if (slash) {
            if (!btns.length) btns.push('right');
            btns.push(slash);
          }
        }
        return btns.length ? btns : ['right'];
      }
      // Boss defeated -> swim up to 0xef
      if (gs.linkX < 56) return ['right'];
      if (gs.linkX > 100) return ['left'];
      return ['up'];
    }

    return [];
  }

  function handleAnglerTunnel(bot, gs, activePulse) {
    bot._d4DashRun = bot._d4DashRun && bot._d4DashRun.room === gs.mapRoom ? bot._d4DashRun : null;
    const r = gs.mapRoom;
    const hasFlippers = gs.hasFlippers !== 0;
    const hasBossKey = gs.hasBossKey !== 0;

    if (gs.isSideScroll) {
      return handleSideScrollD4(bot, gs, hasBossKey);
    }

    const keys12Done = d4Opened(gs, 0x71) && d4Opened(gs, 0x65);

    // -------------------------------------------------------------------------
    // Segment E: Has Flippers & Boss Key -> Boss Door (0x6c) -> Angler Fish -> Harp (0x62)
    // -------------------------------------------------------------------------
    if (hasFlippers && hasBossKey) {
      if (r === 0x62) {
        const inst = bot._findEntity(gs, ENTITY.INSTRUMENT);
        if (inst) return walkToEntity(bot, gs, inst);
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 2, { avoidEntities: false, noSlash: true }));
      }
      if (r === 0x66) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (!doorShut(bot, gs, 4, 0)) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
        }
        return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 4, ty: 4 }));
      }
      if (r === 0x6c) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.tiles[2 * 10 + 7] === 0xa7) {
          return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 8, 2, 'left'));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
      }
      if (r === 0x6d) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkTx <= 2 && gs.linkTy <= 2) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 2 }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 5 }));
      }
      if (r === 0x76) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 2 }));
      }
      if (r === 0x72) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkTx <= 4 && gs.linkTy >= 4) {
          return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 2, ty: 6 }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
      }
      if (r === 0x67) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 6 }));
      }
      if (r === 0x73) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (doorShut(bot, gs, 1, 0)) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 2, 1, { avoidEntities: false, noSlash: true }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 1 }));
      }
      if (r === 0x6e) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const unlock = handleKeyBlock(bot, gs, 2, 2, 'up');
        if (unlock) return unlock;
        return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 1, ty: 1 }));
      }
    }

    // -------------------------------------------------------------------------
    // Segment D: Has Flippers, no Boss Key -> Key #5 (0x68) -> 5-tile (0x67) -> Boss Key (0x76)
    // -------------------------------------------------------------------------
    if (hasFlippers && !hasBossKey) {
      const heal = findHealPickup(bot, gs);
      if (heal) return walkToEntity(bot, gs, heal);
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (r === 0x60) {
        if (doorShut(bot, gs, 4, 7)) {
          const fight = combatClearExplicit(bot, gs, new Set([0x1b, 0x1c]), activePulse);
          if (fight) return fight;
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
      }
      if (r === 0x63) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 1, maxLane: 2 }));
      }
      if (r === 0x68) {
        if (!d4Opened(gs, 0x68)) {
          const chest = bot._findChestTile(gs) || { tx: 2, ty: 2 };
          return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      if (r === 0x67) {
        if (gs.tiles[1 * 10 + 8] === 0xbf || d4Flag(gs, 0x67, 0x20)) {
          return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 8, ty: 1 }));
        }
        const pz = solveFiveTilePuzzle0x67(bot, gs);
        if (pz) return pz;
        const fight = combatClearExplicit(bot, gs, new Set([0x99]), activePulse);
        if (fight) return fight;
        return [];
      }
      if (r === 0x72) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 2, maxLane: 3 }));
      }
      if (r === 0x76) {
        const chest = bot._findChestTile(gs) || { tx: 2, ty: 1 };
        return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
      }
    }

    // -------------------------------------------------------------------------
    // Common pickup healing (outside 0x70 jump runway and 0x64 Cue Ball)
    // -------------------------------------------------------------------------
    if (r !== 0x70 && r !== 0x64 && r !== 0x67) {
      const heal = findHealPickup(bot, gs);
      if (heal) return walkToEntity(bot, gs, heal);
    }

    // -------------------------------------------------------------------------
    // Segment A: Entrance -> Elevated Walkway -> 0x70 Jump E -> Keys #1 (0x71) & #2 (0x65) -> Back to 0x77
    // -------------------------------------------------------------------------
    if (r === 0x7a) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    if (!hasFlippers && !keys12Done) {
      if (r === 0x77) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkY > 30) {
          return safeNav(bot, gs, 5, 1, { noSlash: false });
        }
        return ['right'];
      }
      if (r === 0x78) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return ['up'];
      }
      if (r === 0x74) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkX < 140) return ['right'];
        return ['up'];
      }
      if (r === 0x6f) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkY > 24) return ['up'];
        return ['right'];
      }
      if (r === 0x70) {
        if (gs.linkTy <= 2 && gs.linkTx <= 2) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          if (gs.linkX < 22) return ['right'];
          if (gs.linkX > 26) return ['left'];
          return ['down'];
        }
        if (gs.linkTx >= 7) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
        }
        // Jump EAST across 3-tile pit (4..6, 3) with Pegasus Boots + Roc's Feather!
        return dashJumpRunway(
          bot,
          gs,
          'right',
          64,
          (s) => s.linkX <= 26,
          (s) => s.linkX >= 52,
          28
        );
      }
      if (r === 0x71) {
        if (!d4Opened(gs, 0x71)) {
          if (gs.tiles[4 * 10 + 6] === 0xa9) {
            return bombCrackedBlock(bot, gs, 5, 4, 3, 4, 'right', activePulse);
          }
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          if (gs.tiles[4 * 10 + 7] === 0xa7) {
            return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 6, 4, 'right'));
          }
          const chest = bot._findChestTile(gs) || { tx: 7, ty: 3 };
          return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
      }
      if (r === 0x6b) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkTy === 0 && gs.linkTx === 5) return ['up'];
        return safeNav(bot, gs, 5, 0, { noSlash: false });
      }
      if (r === 0x65) {
        if (gs.tiles[4 * 10 + 5] === 0xa9) {
          return bombCrackedBlock(bot, gs, 5, 5, 5, 6, 'up', activePulse);
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const fight = combatClearExplicit(bot, gs, new Set([0x99]), activePulse);
        if (fight) return fight;
        const chest = bot._findChestTile(gs) || { tx: 5, ty: 2 };
        return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
      }
    }

    // -------------------------------------------------------------------------
    // Segment B & C: Return from 0x65 -> 0x77 -> 0x78 -> 0x7b -> 0x79 -> 0x75 -> 0x70 Jump N -> 0x6a -> 0x69 -> 0x64 -> 0x61 -> 0x60
    // -------------------------------------------------------------------------
    if (!hasFlippers && keys12Done) {
      // Returning west from 0x65/0x6b/0x71 back to 0x70
      if (r === 0x65) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkTy === 7 && gs.linkTx === 5) return ['down'];
        return safeNav(bot, gs, 5, 7, { noSlash: false });
      }
      if (r === 0x6b) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkTy === 7 && gs.linkTx === 5) return ['down'];
        return safeNav(bot, gs, 5, 7, { noSlash: false });
      }
      if (r === 0x71) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkTx === 0 && gs.linkTy === 3) return ['left'];
        return safeNav(bot, gs, 0, 3, { noSlash: false });
      }
      // 0x70 has 3 sub-zones: east (x>=7, y=3), north-west walkway (y<=2, x<=2), south (y>=5) -> north (y<=1, x>=4)
      if (r === 0x70) {
        if (gs.linkTy === 3 && gs.linkTx >= 7) {
          return dashJumpRunway(
            bot,
            gs,
            'left',
            64,
            (s) => s.linkX >= 134,
            (s) => s.linkX <= 122,
            28
          );
        }
        if (gs.linkTy >= 2 && gs.linkTy <= 3 && gs.linkTx <= 3) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          if (gs.linkX > 28) return ['left'];
          if (gs.linkX < 20) return ['right'];
          return ['up'];
        }
        if (gs.linkTy <= 1 && gs.linkTx <= 2) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          if (gs.linkY > 20) return ['up'];
          return ['left'];
        }
        if (gs.linkTy >= 5) {
          return dashJumpRunway(
            bot,
            gs,
            'up',
            88,
            (s) => s.linkY >= 118,
            (s) => s.linkY <= 96,
            28
          );
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 5 }));
      }
      if (r === 0x6f) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return ['down'];
      }
      if (r === 0x74) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkY < 110) return ['down'];
        if (gs.linkX > 20) return ['left'];
        return ['down'];
      }
      if (r === 0x77) {
        if (gs.linkTy <= 1) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          if (gs.linkX > 92) return ['left'];
          if (gs.linkX < 84) return ['right'];
          return ['down'];
        }
        if (doorShut(bot, gs, 9, 4)) {
          let best = null;
          let bestD = 1e9;
          for (const e of gs.entities) {
            if (e.type !== SPIKED_BEETLE && e.type !== 0x1b && e.type !== 0x1c) continue;
            if (e.status !== 5 && e.status !== 4) continue;
            const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
            if (d < bestD) { bestD = d; best = e; }
          }
          if (best) {
            if (best.type === SPIKED_BEETLE) return killSpikedBeetle(bot, gs, best);
            const fight = combatClearExplicit(bot, gs, new Set([0x1b, 0x1c]), activePulse);
            if (fight) return fight;
          }
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
      }
      if (r === 0x78) {
        if (gs.linkTy <= 1) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          return ['left'];
        }
        if (!d4Opened(gs, 0x7b)) {
          if (doorShut(bot, gs, 4, 7)) {
            let best = null;
            let bestD = 1e9;
            for (const e of gs.entities) {
              if (e.type !== SPIKED_BEETLE && e.type !== 0x1b && e.type !== 0x1c) continue;
              if (e.status !== 5 && e.status !== 4) continue;
              const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
              if (d < bestD) { bestD = d; best = e; }
            }
            if (best) {
              if (best.type === SPIKED_BEETLE) return killSpikedBeetle(bot, gs, best);
              const fight = combatClearExplicit(bot, gs, new Set([0x1b, 0x1c]), activePulse);
              if (fight) return fight;
            }
          }
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 5 }));
      }
      if (r === 0x7b) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (!d4Opened(gs, 0x7b)) {
          const fight = combatClearExplicit(bot, gs, new Set([0x99]), activePulse);
          if (fight) return fight;
          if (gs.tiles[5 * 10 + 4] === 0xdd) {
            const sx = 4 * 16 + 8;
            const sy = 6 * 16 + 16;
            if (Math.abs(gs.linkX - sx) <= 6 && Math.abs(gs.linkY - sy) <= 6) {
              const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
              const slash = bot._pulse(swordBtn, 4, 12);
              return slash ? ['up', slash] : ['up'];
            }
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 6, { avoidEntities: false, noSlash: true }));
          }
          const chest = bot._findChestTile(gs) || { tx: 4, ty: 4 };
          return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
      }
      if (r === 0x79) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkTx <= 3 && gs.linkTy >= 5) {
          if (gs.linkY < 108) return ['down'];
          if (gs.linkX < 58) return ['right'];
          const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'b';
          return ['right', featherBtn];
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 6 }));
      }
      if (r === 0x75) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 5 }));
      }
      if (r === 0x6a) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const unlock = handleKeyBlock(bot, gs, 5, 5, 'up');
        if (unlock) return unlock;
        if (gs.tiles[4 * 10 + 5] === 0xa7) {
          return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 5, 5, 'up'));
        }
        const needKey4 = d4Flag(gs, 0x69, 0x20) && !d4Flag(gs, 0x7c, 0x10) && gs.smallKeys === 0;
        if (needKey4) {
          return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 7, ty: 2 }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 2 }));
      }
      if (r === 0x69) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (!d4Flag(gs, 0x69, 0x20)) {
          const fight = combatClearExplicit(bot, gs, new Set([0x1b, 0x1c]), activePulse);
          if (fight) return fight;
        }
        if (gs.smallKeys > 0 || !doorShut(bot, gs, 4, 0)) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 2 }));
      }
      // Segment C: Cue Ball (0x64) -> 0x61 -> Flippers (0x60)
      if (r === 0x64) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const boss = bot._findEntity(gs, CUE_BALL);
        if (boss) {
          const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
          const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'b';
          const dx = boss.x - gs.linkX;
          const dy = boss.y - gs.linkY;
          const dist = Math.hypot(dx, dy);
          // Stay on outer corridor ring (x in [24..136], y in [28..112]) and hit from the side/behind
          if (dist <= 28) {
            const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            const slash = bot._pulse(swordBtn, 3, 10);
            const jump = dist <= 18 ? featherBtn : null;
            return [face, slash, jump].filter(Boolean);
          }
          // Approach opposite lane perpendicular to avoid head-on bump
          const tx = boss.y < 64 ? 8 : 1;
          const ty = boss.x < 80 ? 6 : 1;
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: true }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
      }
      if (r === 0x61) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      if (r === 0x60) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const chest = bot._findChestTile(gs) || { tx: 4, ty: 2 };
        return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
      }
    }

    return [];
  }

  Bot.registerChapter('D4_ANGLERS_TUNNEL', handleAnglerTunnel);
})(typeof window !== 'undefined' ? window : globalThis);
