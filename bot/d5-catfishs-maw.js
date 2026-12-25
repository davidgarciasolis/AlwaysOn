(function (global) {
  'use strict';

  const Bot = global.AlwaysOnBot;
  if (!Bot || typeof Bot.registerChapter !== 'function') return;
  const { ITEM, ENTITY } = Bot;

  const IRON_MASK = 0x24;
  const SLIME_EEL = 0x5d;
  const GOHMA = 0x5e;
  const MASTER_STALFOS = 0x5f;
  const HOOKSHOT_PROJ = 0x03;
  const HOOKSHOT_BRIDGE = 0x68;
  const BOMB_ENTITY = 0x02;
  const BOMB_PICKUP = 0x38;
  const SPARK = 0x16;
  const SPARK_2 = 0x17;
  const FIREBALL = 0x7d;

  const ROOM_81_CRYSTALS = [
    [5, 2, 6, 2, 'left'],
    [4, 2, 5, 2, 'left'],
    [5, 3, 5, 2, 'down'],
    [4, 3, 4, 2, 'down'],
    [7, 3, 7, 2, 'down'],
    [2, 3, 2, 2, 'down'],
  ];

  function d5Status(gs, room) {
    return gs.d5Status ? gs.d5Status[room - 0x80] || 0 : 0;
  }

  function d5Flag(gs, room, mask) {
    return (d5Status(gs, room) & mask) !== 0;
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
    if (gs.health > 44) return null;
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
    return bot._handleStallRecovery(
      gs,
      bot._navigateToTile(gs, tx, ty, { avoidEntities: false, allowGoalSolid: true, noSlash: true })
    );
  }

  function safeNav(bot, gs, tx, ty, opts) {
    const o = Object.assign({ avoidEntities: true, noSlash: false }, opts || {});
    let btns = bot._navigateToTile(gs, tx, ty, o);
    if (!btns.length && o.avoidEntities) {
      btns = bot._navigateToTile(gs, tx, ty, Object.assign({}, o, { avoidEntities: false }));
    }
    return bot._handleStallRecovery(gs, btns);
  }

  function evadeHazard(bot, gs, types, radius) {
    let threat = null;
    let threatDist = radius || 24;
    for (const e of gs.entities) {
      if (!types.has(e.type)) continue;
      const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
      if (d <= threatDist) {
        threatDist = d;
        threat = e;
      }
    }
    if (!threat) return null;
    const dirs = [
      ['up', 0, -14],
      ['down', 0, 14],
      ['left', -14, 0],
      ['right', 14, 0],
    ];
    let bestDir = null;
    let bestDist = threatDist;
    for (const [name, dx, dy] of dirs) {
      const aheadX = gs.linkX + dx;
      const aheadY = gs.linkY + dy - 8;
      if (aheadX < 8 || aheadX > 152 || aheadY < 0 || aheadY > 119) continue;
      const atx = Math.max(0, Math.min(9, Math.floor(aheadX / 16)));
      const aty = Math.max(0, Math.min(7, Math.floor(Math.max(0, aheadY) / 16)));
      const ph = bot._getTilePhysics(gs, gs.tiles[aty * 10 + atx]);
      if (ph !== 0x00 && ph !== 0x05 && !(gs.hasFlippers && ph === 0x07)) continue;
      const d = Math.hypot(threat.x - (gs.linkX + dx), threat.y - (gs.linkY + dy));
      if (d > bestDist) {
        bestDist = d;
        bestDir = name;
      }
    }
    return bestDir ? [bestDir] : null;
  }

  function jumpPastEnemies(bot, gs, move) {
    const feather = bot._itemButton(gs, ITEM.ROCS_FEATHER);
    if (!feather || gs.linkZ !== 0 || gs.linkX < 16 || gs.linkX > 145 || gs.linkY < 22 || gs.linkY > 115) return move;
    const nearby = gs.entities.some((e) => (e.type === IRON_MASK || e.type === ENTITY.STALFOS_EV ||
      e.type === ENTITY.STALFOS_AGG || e.type === ENTITY.KEESE) && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 23);
    return nearby ? [...move, feather] : move;
  }

  function openChestNow(bot, gs, cx, cy, activePulse) {
    const targetX = cx * 16 + 8;
    const chestY = (cy + 1) * 16;
    if (Math.abs(gs.linkX - targetX) <= 5 && gs.linkY >= chestY && gs.linkY <= chestY + 21) {
      const p = bot._pulse('a', 3, 18);
      const hold = p || (activePulse === 'a' ? activePulse : null);
      return hold ? ['up', hold] : ['up'];
    }
    return safeNav(bot, gs, cx, cy + 1, { avoidEntities: false, noSlash: true });
  }

  function hookshotFrom(bot, gs, standTx, standTy, faceDir, activePulse, opts) {
    const o = opts || {};
    const eq = equipPair(bot, gs, o.otherItem || ITEM.SWORD, ITEM.HOOKSHOT);
    if (eq) return eq;
    if (gs.entities.some((e) => e.type === HOOKSHOT_PROJ || e.type === HOOKSHOT_BRIDGE)) {
      return [];
    }
    const sx = o.px !== undefined ? o.px : standTx * 16 + 8;
    const sy = o.py !== undefined ? o.py : standTy * 16 + 16;
    const horiz = faceDir === 'left' || faceDir === 'right';
    const perpOk = horiz ? Math.abs(gs.linkY - sy) <= 3 : Math.abs(gs.linkX - sx) <= 3;
    const alongOk = horiz ? Math.abs(gs.linkX - sx) <= 4 : Math.abs(gs.linkY - sy) <= 4;

    if (perpOk && alongOk) {
      const hookBtn = bot._itemButton(gs, ITEM.HOOKSHOT) || 'b';
      const p = bot._pulse(hookBtn, 4, 24);
      const hold = p || (activePulse === hookBtn ? activePulse : null);
      return hold ? [faceDir, hold] : [faceDir];
    }

    if (Math.abs(gs.linkX - sx) <= 18 && Math.abs(gs.linkY - sy) <= 18) {
      const btns = [];
      if (Math.abs(gs.linkX - sx) > 2) {
        const d = gs.linkX < sx ? 'right' : 'left';
        if (d !== o.noExitDir) btns.push(d);
      }
      if (Math.abs(gs.linkY - sy) > 2) {
        const d = gs.linkY < sy ? 'down' : 'up';
        if (d !== o.noExitDir) btns.push(d);
      }
      if (btns.length) return btns;
    }

    return safeNav(bot, gs, standTx, standTy, { avoidEntities: false, noSlash: true });
  }

  function liftPot(bot, gs, approachTx, approachTy, face = 'up') {
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BRACELET);
    if (eq) return eq;
    const brBtn = bot._itemButton(gs, ITEM.BRACELET) || 'b';
    if (gs.carrying > 1 || (gs.carrying === 1 && gs.linkBlocked !== 0)) {
      bot._d5PotPullUntil = 0;
      return [];
    }
    if (gs.carrying === 1) return ['down', brBtn];
    const pull = face === 'right' ? 'left' : face === 'left' ? 'right' : 'down';
    if (gs.linkBlocked === 1 && bot.frame < bot._d5PotPullUntil) return [pull, brBtn];
    if (gs.linkBlocked === 1 && gs.linkAnim >= 54 && gs.linkAnim <= 61) {
      bot._d5PotPullUntil = bot.frame + 16;
      return [pull, brBtn];
    }
    bot._d5PotPullUntil = 0;
    const sx = approachTx * 16 + 8;
    const sy = approachTy * 16 + 16;
    if (face !== 'up' && Math.abs(gs.linkX - sx) <= 5 && Math.abs(gs.linkY - sy) <= 8 && Math.abs(gs.linkY - sy) > 2) {
      return [gs.linkY < sy ? 'down' : 'up'];
    }
    if (Math.abs(gs.linkX - sx) <= 4 && Math.abs(gs.linkY - sy) <= 5) {
      return [face, brBtn];
    }
    return safeNav(bot, gs, approachTx, approachTy, { avoidEntities: false, noSlash: true });
  }

  function farmBombsIn96(bot, gs, targetBombs, activePulse) {
    if (gs.carrying > 0) {
      return liftPot(bot, gs, 6, 4);
    }
    const fight = combatClearD5(bot, gs, new Set([0x9b]), false, activePulse);
    if (fight) return fight;
    const supplies = gs.entities.filter((e) => e.type === BOMB_PICKUP || (e.type === ENTITY.HEART && gs.health < 48));
    const pickup = supplies.find((e) => {
      const tx = e.x >> 4;
      const ty = (e.y - 8) >> 4;
      return gs.tiles[ty * 10 + tx] !== 0x20;
    });
    if (pickup) {
      if (gs.linkX < pickup.x - 6 && gs.linkY > pickup.y + 2 && gs.linkY <= pickup.y + 10) return ['up'];
      return walkToEntity(bot, gs, pickup);
    }
    if (supplies.some((e) => e.type === ENTITY.HEART)) return liftPot(bot, gs, 6, 4);
    if (gs.bombCount < targetBombs && supplies.some((e) => e.type === BOMB_PICKUP && e.x === 88)) {
      return liftPot(bot, gs, 4, 2, 'right');
    }
    if (gs.bombCount < targetBombs && supplies.some((e) => e.type === BOMB_PICKUP && e.x === 104)) {
      if (gs.tiles[3 * 10 + 6] === 0x20) return liftPot(bot, gs, 6, 4);
      return liftPot(bot, gs, 6, 3);
    }
    return null;
  }

  function killIronMask(bot, gs, target, hasHookshot, activePulse) {
    if (hasHookshot) {
      const weapon = gs.mapRoom === 0x9c ? ITEM.ROCS_FEATHER : ITEM.SWORD;
      const eq = equipPair(bot, gs, weapon, ITEM.HOOKSHOT);
      if (eq) return eq;
      if (gs.entities.some((e) => e.type === HOOKSHOT_PROJ)) return [];
      const dx = target.x - gs.linkX;
      const dy = target.y - gs.linkY;
      if (target.unmasked && gs.mapRoom !== 0x9c) {
        const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
        if (Math.hypot(dx, dy) <= 24) {
          const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          const p = bot._pulse(swordBtn, 3, 10);
          return p ? [face, p] : [face];
        }
        return safeNav(
          bot,
          gs,
          Math.max(0, Math.min(9, Math.floor(target.x / 16))),
          Math.max(0, Math.min(7, Math.floor(Math.max(0, target.y - 8) / 16))),
          { avoidEntities: false, noSlash: true }
        );
      }
      const dist = Math.hypot(dx, dy);
      if (dist <= 76 && (Math.abs(dx) <= 8 || Math.abs(dy) <= 8)) {
        const hookBtn = bot._itemButton(gs, ITEM.HOOKSHOT) || 'b';
        const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        const p = bot._pulse(hookBtn, 4, 20);
        const hold = p || (activePulse === hookBtn ? activePulse : null);
        return hold ? [face, hold] : [face];
      }
      const ttx = Math.max(1, Math.min(8, Math.floor(target.x / 16)));
      const tty = Math.max(1, Math.min(6, Math.floor(Math.max(0, target.y - 8) / 16)));
      if (Math.abs(dx) < Math.abs(dy)) {
        if (gs.linkTx === ttx) return [dx > 0 ? 'right' : 'left'];
        return safeNav(bot, gs, ttx, gs.linkTy, { avoidEntities: false, noSlash: true });
      }
      if (gs.linkTy === tty) return [dy > 0 ? 'down' : 'up'];
      return safeNav(bot, gs, gs.linkTx, tty, { avoidEntities: false, noSlash: true });
    }

    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.SHIELD);
    if (eq) return eq;
    const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
    const dx = target.x - gs.linkX;
    const dy = target.y - gs.linkY;
    const dist = Math.hypot(dx, dy);

    if (target.unmasked) {
      if (dist <= 24) {
        const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        const p = bot._pulse(swordBtn, 3, 10);
        return p ? [face, p] : [face];
      }
      return safeNav(
        bot,
        gs,
        Math.max(0, Math.min(9, Math.floor(target.x / 16))),
        Math.max(0, Math.min(7, Math.floor(Math.max(0, target.y - 8) / 16))),
        { avoidEntities: false, noSlash: true }
      );
    }

    // b03:$710c: table [0, 1, 2, 3] — Link must face the same direction as target.facing (attack from behind!)
    const f = target.facing;
    let backOffX = 0;
    let backOffY = 0;
    let attackDir = 'right';
    if (f === 0) {
      backOffX = -18;
      attackDir = 'right';
    } else if (f === 1) {
      backOffX = 18;
      attackDir = 'left';
    } else if (f === 2) {
      backOffY = 18;
      attackDir = 'up';
    } else {
      backOffY = -18;
      attackDir = 'down';
    }
    const bx = Math.max(20, Math.min(140, target.x + backOffX));
    const by = Math.max(24, Math.min(116, target.y + backOffY));
    const behindOk =
      (f === 0 && dx > 4 && dx <= 28 && Math.abs(dy) <= 10) ||
      (f === 1 && dx < -4 && dx >= -28 && Math.abs(dy) <= 10) ||
      (f === 2 && dy < -4 && dy >= -28 && Math.abs(dx) <= 10) ||
      (f === 3 && dy > 4 && dy <= 28 && Math.abs(dx) <= 10);

    if (behindOk) {
      const p = bot._pulse(swordBtn, 3, 10);
      const hold = p || (activePulse === swordBtn ? activePulse : null);
      return hold ? [attackDir, hold] : [attackDir];
    }

    const ev = evadeHazard(bot, gs, new Set([SPARK, SPARK_2]), 20);
    if (ev) return ev;

    const candidates = [
      [Math.max(1, Math.min(8, Math.floor(bx / 16))), Math.max(1, Math.min(6, Math.floor(Math.max(0, by - 8) / 16)))],
      [Math.max(1, Math.min(8, Math.floor((target.x + backOffX) / 16))), Math.max(1, Math.min(6, Math.floor(Math.max(0, target.y - 8) / 16)))],
      [Math.max(1, Math.min(8, Math.floor(target.x / 16))), Math.max(1, Math.min(6, Math.floor(Math.max(0, target.y + backOffY - 8) / 16)))],
      [4, 4],
    ];
    for (const [cx, cy] of candidates) {
      const phys = bot._getTilePhysics(gs, gs.tiles[cy * 10 + cx]);
      if (phys !== 0x00 && phys !== 0x05) continue;
      if (bot._findPath(gs, cx, cy, { avoidEntities: true, noSlash: true })) {
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, cx, cy, { avoidEntities: true, noSlash: true }));
      }
      if (bot._findPath(gs, cx, cy, { avoidEntities: false, noSlash: true })) {
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, cx, cy, { avoidEntities: false, noSlash: true }));
      }
    }
    return safeNav(bot, gs, 4, 4, { avoidEntities: false, noSlash: true });
  }

  function combatClearD5(bot, gs, targetTypes, hasHookshot, activePulse) {
    const heal = findHealPickup(bot, gs);
    if (heal) return walkToEntity(bot, gs, heal);
    const ev = evadeHazard(bot, gs, new Set([SPARK, SPARK_2]), 22);
    if (ev) return ev;
    let best = null;
    let bestScore = Infinity;
    for (const e of gs.entities) {
      if (!targetTypes.has(e.type)) continue;
      if (e.status !== 5 && e.status !== 4) continue;
      const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
      // Clear weaker enemies (e.g. Keese) before flanking shielded Iron Masks
      const maskPenalty = e.type === IRON_MASK ? (!hasHookshot ? 1000 : (e.unmasked ? -200 : 0)) : 0;
      const score = d + maskPenalty;
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }
    if (!best) return null;
    const bestDist = Math.hypot(best.x - gs.linkX, best.y - gs.linkY);
    if (best.type === IRON_MASK) {
      return killIronMask(bot, gs, best, hasHookshot, activePulse);
    }
    const eq = equipPair(bot, gs, ITEM.SWORD, hasHookshot ? ITEM.HOOKSHOT : ITEM.SHIELD);
    if (eq) return eq;
    const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
    const dx = best.x - gs.linkX;
    const dy = best.y - gs.linkY;
    if (bestDist <= 26) {
      const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const p = bot._pulse(swordBtn, 3, 9);
      const hold = p || (activePulse === swordBtn ? activePulse : null);
      return hold ? [face, hold] : [face];
    }
    const ttx = Math.max(0, Math.min(9, Math.floor(best.x / 16)));
    const tty = Math.max(0, Math.min(7, Math.floor(Math.max(0, best.y - 8) / 16)));
    return safeNav(bot, gs, ttx, tty, { avoidEntities: false, noSlash: true, allowGoalSolid: true });
  }

  function fleeFromPoint(bot, gs, px, py, minDist) {
    const corners = [
      [1, 1],
      [8, 1],
      [1, 6],
      [8, 6],
    ];
    let best = null;
    let bestScore = -1e9;
    for (const [cx, cy] of corners) {
      const x = cx * 16 + 8;
      const y = cy * 16 + 16;
      const distFromHazard = Math.hypot(x - px, y - py);
      if (minDist && distFromHazard < minDist) continue;
      const path = bot._findPath(gs, cx, cy, { avoidEntities: false, noSlash: true });
      if (!path) continue;
      const score = distFromHazard - path.length * 4;
      if (score > bestScore) {
        bestScore = score;
        best = [cx, cy];
      }
    }
    if (!best) {
      const dx = gs.linkX - px;
      const dy = gs.linkY - py;
      const btns = [];
      if (Math.abs(dx) >= Math.abs(dy)) btns.push(dx >= 0 ? 'right' : 'left');
      else btns.push(dy >= 0 ? 'down' : 'up');
      return btns;
    }
    return safeNav(bot, gs, best[0], best[1], { avoidEntities: false, noSlash: true });
  }

  function fightMasterStalfos(bot, gs, activePulse) {
    const drop = gs.entities.find((e) => e.type === ENTITY.KEY_DROP);
    if (drop) return walkToEntity(bot, gs, drop);
    const heal = findHealPickup(bot, gs);
    if (heal && !gs.entities.some((e) => e.type === BOMB_ENTITY)) return walkToEntity(bot, gs, heal);

    const ms = gs.entities.find((e) => e.type === MASTER_STALFOS);
    if (!ms) return null;

    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BOMBS);
    if (eq) return eq;

    const bomb = gs.entities.find((e) => e.type === BOMB_ENTITY);
    if (bomb) {
      return fleeFromPoint(bot, gs, bomb.x, bomb.y, 56);
    }

    const dx = ms.x - gs.linkX;
    const dy = ms.y - gs.linkY;
    const dist = Math.hypot(dx, dy);
    const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
    const spinning = ms.state < 9 && bot._d5SpinRoom === gs.mapRoom && bot._d5SpinHold >= 56;
    if (bot._d5SpinRoom !== gs.mapRoom || ms.state >= 9) {
      bot._d5SpinRoom = gs.mapRoom;
      bot._d5SpinHold = 0;
    }
    const charge = (move) => {
      bot._d5SpinHold += 1;
      return [...move, swordBtn];
    };
    if (spinning && dist <= 22 && (ms.state === 4 || ms.state === 5 || (ms.state === 8 && ms.z <= 8))) {
      bot._d5SpinHold = 0;
      return [];
    }

    const isWalkablePx = (px, py) => {
      if (px < 12 || px > 148 || py < 12 || py > 116) return false;
      const tx = Math.max(0, Math.min(9, Math.floor(px / 16)));
      const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, py - 8) / 16)));
      const ph = bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]);
      return ph === 0x00 || ph === 0x05;
    };

    const moveDirectToward = (txX, txY) => {
      const tdx = txX - gs.linkX;
      const tdy = txY - gs.linkY;
      const btns = [];
      if (Math.abs(tdx) > 4) {
        const stepX = tdx > 0 ? 10 : -10;
        if (isWalkablePx(gs.linkX + stepX, gs.linkY)) btns.push(tdx > 0 ? 'right' : 'left');
      }
      if (Math.abs(tdy) > 4) {
        const stepY = tdy > 0 ? 10 : -10;
        if (isWalkablePx(gs.linkX, gs.linkY + stepY)) btns.push(tdy > 0 ? 'down' : 'up');
      }
      if (btns.length) return btns;
      const mtx = Math.max(1, Math.min(8, Math.floor(txX / 16)));
      const mty = Math.max(1, Math.min(6, Math.floor(Math.max(0, txY - 8) / 16)));
      return safeNav(bot, gs, mtx, mty, { avoidEntities: false, noSlash: true });
    };

    const flank = () => {
      const side = ms.x >= 60 && (gs.linkX <= ms.x || ms.x > 100) ? -1 : 1;
      if (gs.linkY > ms.y + 7) {
        const flankX = ms.x + side * 40;
        if (Math.abs(gs.linkX - flankX) > 4) return [gs.linkX < flankX ? 'right' : 'left'];
        return ['up'];
      }
      return moveDirectToward(ms.x + side * 12, ms.y);
    };

    const holdMidRange = (biasCenter) => {
      let bestTile = null;
      let bestScore = Infinity;
      for (let ty = 2; ty <= 5; ty++) {
        for (let tx = 2; tx <= 7; tx++) {
          const ph = bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]);
          if (ph !== 0x00 && ph !== 0x05) continue;
          const x = tx * 16 + 8;
          const y = ty * 16 + 16;
          const d = Math.hypot(x - ms.x, y - ms.y);
          if (biasCenter) {
            if (d < 32 || d > 42) continue;
          } else {
            if (d < 32 || Math.abs(x - ms.x) >= 44 || Math.abs(y - ms.y) >= 44) continue;
          }
          const path = bot._findPath(gs, tx, ty, { avoidEntities: false, noSlash: true });
          if (!path) continue;
          const centerPenalty = biasCenter ? Math.hypot(tx - 4.5, ty - 3.5) * 4 : 0;
          const score = Math.abs(d - 38) + path.length * 2 + centerPenalty;
          if (score < bestScore) {
            bestScore = score;
            bestTile = [tx, ty];
          }
        }
      }
      if (bestTile) {
        if (gs.linkTx === bestTile[0] && gs.linkTy === bestTile[1]) return [];
        return safeNav(bot, gs, bestTile[0], bestTile[1], { avoidEntities: false, noSlash: true });
      }
      return fleeFromPoint(bot, gs, ms.x, ms.y, 34);
    };

    // Collapsed (states 9..11)
    if (ms.state >= 9 && ms.state <= 11) {
      if (ms.state === 9) {
        return moveDirectToward(ms.x, ms.y);
      }
      if (ms.state === 10 || (ms.state === 11 && (ms.timer === 0 || ms.timer >= 100))) {
        const bombBtn = bot._itemButton(gs, ITEM.BOMBS) || 'b';
        if (dist <= (gs.mapRoom === 0x80 ? 9 : 13)) {
          const p = bot._pulse(bombBtn, 4, 24);
          const hold = p || (activePulse === bombBtn ? activePulse : null);
          return hold ? [hold] : [];
        }
        return moveDirectToward(ms.x, ms.y);
      }
      // Late state 11 (timer too low for bomb explosion before state 12): hold mid spacing
      return holdMidRange(false);
    }

    // Rule A (07:70f3): giant sword swing (state 6) only hits Link.y in [ms.y+4, ms.y+28] and |Link.x-(ms.x+sx)|<26
    if (ms.state === 6) {
      const sx = ms.facing === 0 ? 8 : -8;
      const swordDx = gs.linkX - (ms.x + sx);
      if (spinning && dist <= 22 && (gs.linkY < ms.y + 4 || Math.abs(swordDx) >= 26)) {
        bot._d5SpinHold = 0;
        return [];
      }
      const inDangerY = gs.linkY >= ms.y - 2 && gs.linkY <= ms.y + 34;
      const inDangerX = Math.abs(swordDx) <= 32;
      if (inDangerX && inDangerY) {
        if (gs.mapRoom === 0x80 && gs.linkY > ms.y + 8) {
          const escapeX = gs.linkX >= ms.x ? 'right' : 'left';
          if (isWalkablePx(gs.linkX + (escapeX === 'right' ? 10 : -10), gs.linkY)) return charge([escapeX]);
        }
        if (Math.abs(swordDx) >= 19 && isWalkablePx(gs.linkX + Math.sign(swordDx) * 10, gs.linkY)) {
          return charge([swordDx > 0 ? 'right' : 'left']);
        }
        if (gs.linkY <= ms.y + 14 && ms.y >= 36) return charge(['up']);
        if (ms.y <= 82) return charge(['down']);
        const horiz = gs.linkX >= ms.x + sx ? 'right' : 'left';
        return charge(gs.linkY > ms.y + 20 ? [horiz, 'up'] : [horiz]);
      }
      if (dist < 22) {
        return charge([gs.linkY <= ms.y ? 'up' : 'down']);
      }
      if (gs.linkY > ms.y + 7) return charge(flank());
      return charge([]);
    }

    // Intro / fleeing (states 0..3, >= 12)
    if (ms.state <= 3 || ms.state >= 12) {
      const move = fleeFromPoint(bot, gs, ms.x, ms.y, 44);
      return ms.state <= 3 ? charge(move) : move;
    }

    // Crouch (state 7): position 32..42px away biased toward room center for escape room
    if (ms.state === 7) {
      return charge(holdMidRange(true));
    }

    // Rule B (03:6c9c): mid-leap (state 8) airborne hitbox is Z-shifted to (ms.x, ms.y - ms.z)
    if (ms.state === 8) {
      const z = ms.z || 0;
      const vx = ms.vx || 0;
      const vy = ms.vy || 0;
      const hitX = ms.x;
      const hitY = ms.y - z;
      const p0x = hitX;
      const p0y = hitY;
      const p1x = ms.x + vx * 10;
      const p1y = ms.y + vy * 10 - Math.max(0, z - 8);
      const p2x = ms.x + vx * 20;
      const p2y = ms.y + vy * 20;
      const p3x = ms.x + vx * 32;
      const p3y = ms.y + vy * 32;

      const d0 = Math.hypot(gs.linkX - p0x, gs.linkY - p0y);
      const d1 = Math.hypot(gs.linkX - p1x, gs.linkY - p1y);

      const bestReflexStep = () => {
        const moves = [
          [-12, 0], [12, 0], [0, -12], [0, 12],
          [-12, -12], [12, -12], [-12, 12], [12, 12],
        ];
        let bestBtns = null;
        let bestMin = -1;
        for (const [mx, my] of moves) {
          const nx = gs.linkX + mx;
          const ny = gs.linkY + my;
          if (!isWalkablePx(nx, ny)) continue;
          const tx = Math.max(0, Math.min(9, Math.floor(nx / 16)));
          const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, ny - 8) / 16)));
          if (tx < 1 || tx > 8 || ty < 1 || ty > 6) continue;
          const md = Math.min(
            Math.hypot(nx - p0x, ny - p0y),
            Math.hypot(nx - p1x, ny - p1y),
            Math.hypot(nx - p2x, ny - p2y)
          );
          if (md > bestMin) {
            bestMin = md;
            const btns = [];
            if (mx < 0) btns.push('left');
            if (mx > 0) btns.push('right');
            if (my < 0) btns.push('up');
            if (my > 0) btns.push('down');
            bestBtns = btns;
          }
        }
        return bestBtns || fleeFromPoint(bot, gs, hitX, hitY, 36);
      };

      if (d0 < 30 || d1 < 26 || (gs.mapRoom === 0x80 && Math.hypot(gs.linkX - p2x, gs.linkY - p2y) < 30)) {
        return charge(bestReflexStep());
      }

      let bestTile = null;
      let bestScore = Infinity;
      for (let ty = 1; ty <= 6; ty++) {
        for (let tx = 1; tx <= 8; tx++) {
          const ph = bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]);
          if (ph !== 0x00 && ph !== 0x05) continue;
          const x = tx * 16 + 8;
          const y = ty * 16 + 16;
          if (Math.hypot(x - p0x, y - p0y) < 32) continue;
          if (Math.hypot(x - p1x, y - p1y) < 30) continue;
          if (Math.hypot(x - p2x, y - p2y) < 28) continue;
          const dp3 = Math.hypot(x - p3x, y - p3y);
          if (dp3 < 28) continue;
          const path = bot._findPath(gs, tx, ty, { avoidEntities: false, noSlash: true });
          if (!path) continue;
          const inNoLeap = Math.abs(x - p3x) < 44 && Math.abs(y - p3y) < 44 ? 0 : 25;
          const score = Math.abs(dp3 - 36) + inNoLeap + path.length * 1.5;
          if (score < bestScore) {
            bestScore = score;
            bestTile = [tx, ty];
          }
        }
      }
      if (bestTile) {
        if (gs.linkTx === bestTile[0] && gs.linkTy === bestTile[1]) return charge([]);
        const nav = safeNav(bot, gs, bestTile[0], bestTile[1], { avoidEntities: false, noSlash: true });
        if (d0 < 36 && nav.length) {
          const stepX = gs.linkX + (nav.includes('right') ? 8 : nav.includes('left') ? -8 : 0);
          const stepY = gs.linkY + (nav.includes('down') ? 8 : nav.includes('up') ? -8 : 0);
          if (Math.hypot(stepX - hitX, stepY - hitY) < d0) {
            return charge(bestReflexStep());
          }
        }
        return charge(nav);
      }
      return charge(bestReflexStep());
    }

    // Standing chase: close from the side when the north wall limits the approach.
    if (dist <= 21) return charge([]);
    if (ms.y < 44 || gs.linkY > ms.y + 7) return charge(flank());
    return charge(moveDirectToward(ms.x, ms.y - 10));
  }

  function fightGohma(bot, gs, activePulse) {
    const heal = findHealPickup(bot, gs);
    if (heal) return walkToEntity(bot, gs, heal);

    const gohmas = gs.entities.filter((e) => e.type === GOHMA && e.status === 5);
    if (!gohmas.length) return null;

    const eq = equipPair(bot, gs, ITEM.ROCS_FEATHER, ITEM.HOOKSHOT);
    if (eq) return eq;
    if (gs.entities.some((e) => e.type === HOOKSHOT_PROJ)) return [];

    // Dodge nearby fireballs first
    const fb = gs.entities.find((e) => e.type === FIREBALL && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 28);
    if (fb) {
      const dodgeDir = gs.linkX >= fb.x ? (gs.linkTx < 8 ? 'right' : 'left') : (gs.linkTx > 1 ? 'left' : 'right');
      const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
      if (featherBtn && gs.linkZ === 0 && Math.hypot(fb.x - gs.linkX, fb.y - gs.linkY) <= 18) {
        return [dodgeDir, featherBtn];
      }
      return [dodgeDir];
    }

    // Dodge charging Gohma (state 2, role 0)
    const charging = gohmas.find((g) => g.state === 2 && g.role === 0 && Math.abs(gs.linkX - g.x) < 28 && gs.linkY > g.y);
    if (charging) {
      return [gs.linkX >= charging.x ? (gs.linkTx < 8 ? 'right' : 'left') : (gs.linkTx > 1 ? 'left' : 'right')];
    }

    // Prefer Gohma with eye open (state 3)
    gohmas.sort((a, b) => {
      const aOpen = a.state === 3 ? 0 : 1;
      const bOpen = b.state === 3 ? 0 : 1;
      if (aOpen !== bOpen) return aOpen - bOpen;
      return Math.hypot(a.x - gs.linkX, a.y - gs.linkY) - Math.hypot(b.x - gs.linkX, b.y - gs.linkY);
    });
    const target = gohmas[0];
    const desiredY = Math.min(112, target.y + (target.state === 3 ? 34 : 30));
    const dx = target.x - gs.linkX;
    const dy = desiredY - gs.linkY;

    if (target.state === 3 && Math.abs(dx) <= 6 && gs.linkY >= target.y + 18 && gs.linkY <= target.y + 76) {
      if (target.immune === 0) {
        const hookBtn = bot._itemButton(gs, ITEM.HOOKSHOT) || 'b';
        const p = bot._pulse(hookBtn, 4, 18);
        const hold = p || (activePulse === hookBtn ? activePulse : null);
        return hold ? ['up', hold] : ['up'];
      }
      return ['up'];
    }

    const btns = [];
    if (Math.abs(dx) > 4) btns.push(dx > 0 ? 'right' : 'left');
    if (Math.abs(dy) > 4) btns.push(dy > 0 ? 'down' : 'up');
    if (btns.length) return btns;
    return ['up'];
  }

  function fightSlimeEel(bot, gs, activePulse) {
    const hc = gs.entities.find((e) => e.type === ENTITY.HEART_CONTAINER);
    if (hc) return walkToEntity(bot, gs, hc);
    const heal = findHealPickup(bot, gs);
    if (heal) return walkToEntity(bot, gs, heal);

    const eels = gs.entities.filter((e) => e.type === SLIME_EEL && e.status === 5);
    if (!eels.length) return null;

    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.HOOKSHOT);
    if (eq) return eq;
    if (gs.entities.some((e) => e.type === HOOKSHOT_PROJ)) return [];

    const head = eels.find((e) => e.role === 1);
    if (head) {
      if (head.state === 2) {
        // Being pulled by hookshot — do not interrupt
        return [];
      }
      if (head.state === 3) {
        // Retracting with exposed heart segment at (head.x, head.y + (facing === 0 ? -14 : 14))
        const heartX = head.x;
        const heartY = head.y + (head.facing === 0 ? -14 : 14);
        const standX = heartX <= 80 ? Math.max(24, heartX - 16) : Math.min(136, heartX + 16);
        const standY = Math.max(24, Math.min(112, heartY));
        const dx = heartX - gs.linkX;
        const dy = heartY - gs.linkY;
        const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
        if (Math.hypot(dx, dy) <= 22) {
          const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          const p = bot._pulse(swordBtn, 3, 6);
          const hold = p || (activePulse === swordBtn ? activePulse : null);
          return hold ? [face, hold] : [face];
        }
        const stx = Math.max(1, Math.min(8, Math.floor(standX / 16)));
        const sty = Math.max(1, Math.min(6, Math.floor(Math.max(0, standY - 8) / 16)));
        return safeNav(bot, gs, stx, sty, { avoidEntities: false, noSlash: true });
      }
      if (head.state === 1 && head.x < 80) {
        const desiredX = head.x;
        const desiredY = head.facing === 0 ? 49 : 89;
        const faceDir = head.facing === 0 ? 'up' : 'down';
        if (Math.abs(gs.linkX - desiredX) <= 1 && Math.abs(gs.linkY - desiredY) <= 4) {
          if (gs.linkDir !== (head.facing === 0 ? 2 : 3)) return [faceDir];
          const hookBtn = bot._itemButton(gs, ITEM.HOOKSHOT) || 'b';
          const p = bot._pulse(hookBtn, 4, 22);
          const hold = p || (activePulse === hookBtn ? activePulse : null);
          return hold ? [hold] : [];
        }
        const btns = [];
        if (Math.abs(gs.linkX - desiredX) > 1) btns.push(gs.linkX < desiredX ? 'right' : 'left');
        if (Math.abs(gs.linkY - desiredY) > 3) btns.push(gs.linkY < desiredY ? 'down' : 'up');
        return btns;
      }
    }

    // The tail circles the middle of the room. Keep to the left wall between attacks.
    if (gs.linkX > 22) return ['left'];
    if (gs.linkY < 65) return ['down'];
    if (gs.linkY > 77) return ['up'];
    return [];
  }

  function handle2DTunnel(bot, gs, activePulse) {
    const r = gs.mapRoom;
    if (r === 0xa9 || r === 0xa8) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
    }
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'b';
    const jumpWith = (dir, holdFrames, cooldownFrames) => {
      const p = bot._pulse(featherBtn, holdFrames || 10, cooldownFrames || 14);
      const hold = p || (activePulse === featherBtn ? activePulse : null);
      return hold ? [dir, hold] : [dir];
    };
    const hasHookshot = bot._hasItem(gs, ITEM.HOOKSHOT);
    const hasBossKey = gs.hasBossKey > 0;
    const stalfos3Done = d5Flag(gs, 0x84, 0x30);
    const want81 = !d5Flag(gs, 0x81, 0x10) && !d5Flag(gs, 0x9f, 0x04) && !hasHookshot ? true : (stalfos3Done && !hasHookshot);

    // 0xa9 <-> 0xa8 <-> 0x81 (to/from Key #1 and Master Stalfos #4 / Hookshot)
    // 0xa9: (2,3..6) is a solid wall (6d/6c) and 0xa6 are coupled weight platforms at x=72 (pL) & x=104 (pR).
    // Stepping off freezes their vertical position (velocity decays to 0 in b07:$6263).
    if (r === 0xa9) {
      const plats = gs.entities.filter((e) => e.type === 0xa6);
      const pL = plats.find((e) => e.x < 88);

      if (want81) {
        // Upper-left corridor (0,1..2) leads directly into 0xa8 (9,2) at y=48
        if (gs.linkX <= 46 && gs.linkY <= 48) {
          return ['left'];
        }
        // Recovery from 0xa8 floor (entered at (0,6)): climb ladder x=1 (24px) to y<=48, then go left to 0xa8 (9,2)
        if (gs.linkX <= 30 && gs.linkY > 48) {
          if (gs.linkX < 24) return ['right'];
          if (gs.linkX > 24) return ['left'];
          return ['up'];
        }

        // Phase 1: Lower pR until coupled pL reaches y <= 90 (momentum carries it ~25px further to y ~64, top ~48)
        if (pL && pL.y > 90) {
          if (gs.linkX >= 96 && gs.linkX <= 111 && gs.linkY >= 50 && gs.linkY <= 104) {
            return [];
          }
          if (gs.linkY > 56 && gs.linkX < 136) return ['right'];
          if (gs.linkX >= 136 && gs.linkY > 46) {
            if (gs.linkY >= 104) return jumpWith('up', 12, 14);
            return ['up'];
          }
          if (gs.linkX >= 124 && gs.linkY < 40) return ['down'];
          return ['left'];
        }

        // Phase 2: pL is up — climb right ladder x=8 (136px) to y <= 48, jump west onto pL, then west to (2,3)
        if (gs.linkY > 48 && gs.linkX >= 120) {
          if (gs.linkX < 136) return ['right'];
          if (gs.linkY >= 104) return jumpWith('up', 12, 14);
          return ['up'];
        }
        if (gs.linkY > 64) {
          if (gs.linkX < 136) return ['right'];
          if (gs.linkY >= 104) return jumpWith('up', 12, 14);
          return ['up'];
        }
        if (gs.linkX >= 124 && gs.linkY < 40) return ['down'];
        if (gs.linkX > 113) return ['left'];
        if (gs.linkX >= 106 && gs.linkX <= 113) {
          const p = bot._pulse(featherBtn, 4, 14);
          return p ? ['left', p] : ['left'];
        }
        if (gs.linkX >= 58 && gs.linkX <= 86 && gs.linkY <= 66) {
          const p = bot._pulse(featherBtn, 4, 14);
          return p ? ['left', p] : ['left'];
        }
        return ['left'];
      }

      // Return from 0xa8 (0,6): climb ladder x=1 (24px) to y<=48, drop east past x=2 wall, jump to ladder x=8 (136px) -> 0x9e
      if (gs.linkX <= 30 && gs.linkY > 48) {
        if (gs.linkX < 24) return ['right'];
        if (gs.linkX > 24) return ['left'];
        return ['up'];
      }
      if (gs.linkX < 136) return ['right'];
      if (gs.linkY >= 104) return jumpWith('up', 12, 14);
      return ['up'];
    }
    if (r === 0xa8) {
      if (want81) {
        // Reached left ledge/ladder (x<=30, y<=58) -> align x=24 and climb up to 0x81
        if (gs.linkX <= 30 && gs.linkY <= 58) {
          if (gs.linkY > 42 && gs.linkX < 24) return ['right'];
          if (gs.linkY > 42 && gs.linkX > 24) return ['left'];
          return ['up'];
        }
        // Fell to bottom floor (y>=104) -> exit east to 0xa9 (0,6) to climb back to (9,2) and retry
        if (gs.linkY >= 104) {
          return ['right'];
        }
        const plats = gs.entities.filter((e) => e.type === 0xa6).sort((a, b) => a.x - b.x);
        const p3 = plats.find((e) => e.x >= 120);
        const p1 = plats.find((e) => e.x >= 88 && e.x < 120);
        // Step 1: Drop onto p3 (x=136), ride to p3.y >= 72 (inertia lifts p2 to ~68, top ~52), then jump from left edge (<=135) to p1
        if (gs.linkX >= 126 && gs.linkX <= 146) {
          if (p3 && p3.y < 72) {
            if (gs.linkX > 134) return ['left'];
            return [];
          }
          if (gs.linkX > 135) return ['left'];
          const p = bot._pulse(featherBtn, 4, 14);
          return p ? ['left', p] : ['left'];
        }
        // Step 2: Ride p1 (x=104) to p1.y >= 78 (inertia puts p0 at ~72, top ~56: halfway between p2 top=66 and ledge y=48)
        if (gs.linkX >= 96 && gs.linkX <= 112) {
          if (p1 && p1.y < 78) {
            if (gs.linkX > 102) return ['left'];
            return [];
          }
          if (gs.linkX > 103) return ['left'];
          const p = bot._pulse(featherBtn, 4, 14);
          return p ? ['left', p] : ['left'];
        }
        // Step 3: Bounce left off p2 (x=72) toward p0 (x=40)
        if (gs.linkX >= 62 && gs.linkX <= 82) {
          const p = bot._pulse(featherBtn, 4, 14);
          return p ? ['left', p] : ['left'];
        }
        // Step 4: Bounce left off p0 (x=40) onto ledge (1,3)
        if (gs.linkX >= 30 && gs.linkX <= 50) {
          const p = bot._pulse(featherBtn, 4, 14);
          return p ? ['left', p] : ['left'];
        }
        return ['left'];
      }
      // Return from 0x81: climb down ladder (1,0)->(1,2), then walk right to floor and out to 0xa9 (0,6)
      if (gs.linkX <= 30 && gs.linkY < 42) return ['down'];
      return ['right'];
    }

    const swimHorizontal = (dir) => {
      const sword = bot._itemButton(gs, ITEM.SWORD);
      const blooper = gs.entities.find((e) => e.type === 0xa9 &&
        Math.abs(e.x - gs.linkX) <= 27 && Math.abs(e.y - gs.linkY) <= 19);
      if (sword && blooper && (activePulse === sword || bot._pulse(sword, 3, 10))) {
        const dx = blooper.x - gs.linkX;
        const dy = blooper.y - gs.linkY;
        const face = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        return [face, sword];
      }
      return [dir];
    };

    // 0xa3 <-> 0xa2 <-> 0x86 (underwater Nightmare Key)
    if (r === 0xa3) {
      if (!hasBossKey) {
        if (gs.linkY < 92) return [gs.linkX < 104 ? 'right' : 'down'];
        return swimHorizontal('left');
      }
      if (gs.linkX < 104 && gs.linkY > 26) return swimHorizontal('right');
      if (gs.linkY > 26) return ['up'];
      if (gs.linkX > 72) return ['left'];
      return ['up'];
    }
    if (r === 0xa2) {
      if (!hasBossKey) {
        if (gs.linkX > 24) return swimHorizontal('left');
        return ['up'];
      }
      if (gs.linkX < 30 && gs.linkY < 92) return ['down'];
      return swimHorizontal('right');
    }

    // 0xa5 -> 0xa4 -> 0x8c (Boss path 2D tunnel)
    if (r === 0xa5) {
      if (gs.linkX >= 124 && gs.linkY < 92) return ['down'];
      if (gs.linkY < 88) return ['down'];
      if (gs.linkX <= 34) {
        const eq = equipPair(bot, gs, ITEM.ROCS_FEATHER, ITEM.HOOKSHOT);
        if (eq) return eq;
        const feather = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        if (gs.linkY >= 110 && (activePulse === feather || bot._pulse(feather, 4, 20))) return ['left', feather];
      }
      return ['left'];
    }
    if (r === 0xa4) {
      // Lower half (y >= 64): hookshot straight up at 0x8f@(6,1) (x=104) above platform (6,3)=0x64
      if (gs.linkY >= 64) {
        const eqHk = equipPair(bot, gs, ITEM.ROCS_FEATHER, ITEM.HOOKSHOT);
        if (eqHk) return eqHk;
        if (gs.entities.some((e) => e.type === HOOKSHOT_PROJ)) return [];
        const hkBtn = bot._itemButton(gs, ITEM.HOOKSHOT) || 'b';
        const fBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'a';
        if (Math.abs(gs.linkX - 104) <= 6) {
          const p = bot._pulse(hkBtn, 4, 24);
          if (gs.linkY > 96) {
            return p ? ['up', fBtn, p] : ['up', fBtn];
          }
          return p ? ['up', p] : ['up'];
        }
        return [gs.linkX < 104 ? 'right' : 'left'];
      }
      // Upper half (y < 64): walk west to col 1 ladder (x=24) and climb to 0x8c (7,5)
      if (gs.linkX > 24) return ['left'];
      if (gs.linkX < 24) return ['right'];
      return ['up'];
    }

    return [];
  }

  function crossHub91(bot, gs, phase) {
    const movable = gs.tiles[4 * 10 + 4] === 0xa7;
    const moving = gs.entities.some((e) => e.type === 0x06);
    if (moving) return [];
    if (phase === 'STALFOS2') {
      if (bot._d5HubEntry === 0x96) {
        if (gs.linkY >= 105) return [gs.linkX < 70 ? 'right' : 'up'];
        if (movable) return bot._pushBlockFrom(gs, 4, 5, 'up');
        return bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 });
      }
      if (bot._d5HubEntry === 0x90) {
        if (movable) return bot._pushBlockFrom(gs, 3, 4, 'right');
        if (doorShut(bot, gs, 9, 4)) return safeNav(bot, gs, 5, 2);
        return bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 });
      }
      if (gs.linkY < 48) return ['down'];
      if (doorShut(bot, gs, 9, 4)) return safeNav(bot, gs, 5, 2);
      if (movable) return bot._pushBlockFrom(gs, 4, 3, 'down');
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
    }
    if (phase === 'STALFOS3') {
      if (bot._d5HubEntry === 0x92) {
        if (movable) return bot._pushBlockFrom(gs, 5, 4, 'left');
        return bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 });
      }
      if (movable) return bot._pushBlockFrom(gs, 4, 3, 'down');
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
    }
    if (phase === 'KEY2') {
      if (bot._d5HubEntry === 0x96) {
        if (gs.linkY >= 105) return [gs.linkX < 70 ? 'right' : 'up'];
        if (movable) return bot._pushBlockFrom(gs, 4, 5, 'up');
        return bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 });
      }
      if (movable) return bot._pushBlockFrom(gs, 3, 4, 'right');
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }
    if (movable && bot._d5HubEntry === 0x90) return bot._pushBlockFrom(gs, 3, 4, 'right');
    return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 3 }));
  }

  function d5Handler(bot, gs, activePulse) {
    const r = gs.mapRoom;
    if (r !== 0x9c) bot._d5MaskRoomEntered = false;
    if (r !== 0x90) bot._d5TrapStep = 0;
    if (r === 0x96 || r === 0x90 || r === 0x8e || r === 0x92) {
      bot._d5HubEntry = r;
    }
    const hasHookshot = bot._hasItem(gs, ITEM.HOOKSHOT);
    if (hasHookshot) {
      bot._recordMilestone('M17_HOOKSHOT', 'Gancho obtenido (D5)', gs);
    }

    if (gs.isSideScroll !== 0) {
      return handle2DTunnel(bot, gs, activePulse);
    }

    const gotKey1 =
      d5Flag(gs, 0x81, 0x10) ||
      d5Flag(gs, 0x9f, 0x04) ||
      (r === 0x9f && bot._getTilePhysics(gs, gs.tiles[4]) !== 0x90) ||
      (gs.smallKeys > 0 && !d5Flag(gs, 0x8f, 0x10) && !d5Flag(gs, 0x97, 0x10));
    const stalfos1Done = d5Flag(gs, 0x95, 0x30);
    const stalfos2Done = d5Flag(gs, 0x92, 0x30);
    const stalfos3Done = d5Flag(gs, 0x84, 0x30);
    const gotKey3 = d5Flag(gs, 0x97, 0x10);
    const gotKey2 = d5Flag(gs, 0x8f, 0x10);
    const hasBossKey = gs.hasBossKey > 0;
    const gohmaDone = d5Flag(gs, 0x93, 0x30);

    // Phase selector inside D5
    let phase = 'BOSS';
    if (!gotKey1 && !hasHookshot) phase = 'KEY1';
    else if (!stalfos1Done) phase = 'STALFOS1';
    else if (!stalfos2Done) phase = 'STALFOS2';
    else if (!stalfos3Done) phase = 'STALFOS3';
    else if (!hasHookshot) phase = 'HOOKSHOT';
    else if (!gotKey3) phase = 'KEY3';
    else if (!gotKey2) phase = 'KEY2';
    else if (!hasBossKey) phase = 'BOSS_KEY';
    else if (!gohmaDone) phase = 'GOHMA';

    // Always grab instrument immediately inside 0x82
    if (r === 0x82) {
      const inst = gs.entities.find((e) => e.type === ENTITY.INSTRUMENT);
      if (inst) return walkToEntity(bot, gs, inst);
      return safeNav(bot, gs, 4, 2, { avoidEntities: false, noSlash: true });
    }

    // Always fight Slime Eel in 0x85
    if (r === 0x85) {
      const boss = fightSlimeEel(bot, gs, activePulse);
      if (boss) return boss;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    // Entrance 0xa1 -> 0xa0
    if (r === 0xa1) {
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 5 }));
    }
    if (r === 0xa0) {
      const heal = findHealPickup(bot, gs);
      if (heal) return walkToEntity(bot, gs, heal);
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 4 }));
    }

    // 0x9f: central junction
    if (r === 0x9f) {
      if (phase === 'KEY1' || phase === 'HOOKSHOT') {
        if (doorShut(bot, gs, 0, 3)) {
          const fight = combatClearD5(bot, gs, new Set([ENTITY.KEESE, IRON_MASK]), hasHookshot, activePulse);
          if (fight) return fight;
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      if (hasHookshot) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const move = bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 });
        return jumpPastEnemies(bot, gs, move);
      }
      // Go north through locked/unlocked door 0xec@(4,0) to 0x9d
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    // 0x9e: stairs to 0xa9/0xa8/0x81 on west, event door to 0x9f on east
    if (r === 0x9e) {
      if (phase === 'KEY1' || phase === 'HOOKSHOT') {
        return safeNav(bot, gs, 2, 2, { avoidEntities: true, noSlash: false, allowGoalSolid: true });
      }
      if (doorShut(bot, gs, 9, 3)) {
        const fight = combatClearD5(bot, gs, new Set([IRON_MASK]), hasHookshot, activePulse);
        if (fight) return fight;
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
    }

    // 0x81: Key #1 crystal/pushblock puzzle AND west passage to 0x80 (Master Stalfos #4)
    if (r === 0x81) {
      if (phase === 'HOOKSHOT') {
        if (gs.linkTy >= 5 && gs.linkTx >= 6) {
          return safeNav(bot, gs, 8, 1, { avoidEntities: true, noSlash: false });
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      if (phase === 'KEY1') {
        const keyDrop = gs.entities.find((e) => e.type === ENTITY.KEY_DROP);
        if (keyDrop) return walkToEntity(bot, gs, keyDrop);
        const heal = findHealPickup(bot, gs);
        if (heal) return walkToEntity(bot, gs, heal);
        const nearStalfos = gs.entities.some(
          (e) =>
            (e.type === ENTITY.STALFOS_EV || e.type === ENTITY.STALFOS_AGG) &&
            Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 28
        );
        if (nearStalfos) {
          const fight = combatClearD5(bot, gs, new Set([ENTITY.STALFOS_EV, ENTITY.STALFOS_AGG]), hasHookshot, activePulse);
          if (fight) return fight;
        }
        // Clear crystal barriers blocking pushblocks (6,3) and (3,3)
        const crys = ROOM_81_CRYSTALS.find(([tx, ty]) => gs.tiles[ty * 10 + tx] === 0xdd);
        if (crys) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.SHIELD);
          if (eq) return eq;
          const [, , sx, sy, face] = crys;
          if (Math.abs(gs.linkX - (sx * 16 + 8)) <= 5 && Math.abs(gs.linkY - (sy * 16 + 16)) <= 5) {
            const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
            const p = bot._pulse(swordBtn, 3, 12);
            return p ? [face, p] : [face];
          }
          return safeNav(bot, gs, sx, sy, { avoidEntities: false, noSlash: false });
        }
        // Push (6,3) left and (3,3) right
        if (gs.tiles[3 * 10 + 6] === 0xa7) {
          return bot._pushBlockFrom(gs, 7, 3, 'left');
        }
        if (gs.tiles[3 * 10 + 3] === 0xa7) {
          return bot._pushBlockFrom(gs, 2, 3, 'right');
        }
        // Wait briefly / clear remaining Stalfos so drop triggers if needed
        const fight = combatClearD5(bot, gs, new Set([ENTITY.STALFOS_EV, ENTITY.STALFOS_AGG]), hasHookshot, activePulse);
        if (fight) return fight;
        return safeNav(bot, gs, 8, 6, { avoidEntities: false, allowGoalSolid: true });
      }
      // Return to stairs (8,6) -> 0xa8 -> 0xa9 -> 0x9e
      if (hasHookshot) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
      }
      const move = safeNav(bot, gs, 8, 6, { avoidEntities: true, noSlash: false, allowGoalSolid: true });
      return hasHookshot && gs.linkX < 125 ? jumpPastEnemies(bot, gs, move) : move;
    }

    // 0x80: Master Stalfos #4 -> Hookshot
    if (r === 0x80) {
      if (!hasHookshot) {
        const fight = fightMasterStalfos(bot, gs, activePulse);
        if (fight) return fight;
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
    }

    // 0x9d: north to 0x9a, west to 0x9c, south to 0x9f
    if (r === 0x9d) {
      if (phase === 'HOOKSHOT') {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
      }
      if (phase === 'KEY3' || phase === 'GOHMA' || phase === 'BOSS') {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const move = bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 });
        return jumpPastEnemies(bot, gs, bot._handleStallRecovery(gs, move));
      }
      // North to 0x9a (via col 5 clear of crystals)
      if (hasHookshot) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const move = gs.linkTy >= 3 && gs.linkTx < 5
          ? safeNav(bot, gs, 5, 2, { avoidEntities: true, noSlash: false })
          : bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 });
        return jumpPastEnemies(bot, gs, move);
      }
      if (gs.linkTy >= 3 && gs.linkTx < 5) {
        return safeNav(bot, gs, 5, 2, { avoidEntities: true, noSlash: false });
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    // 0x9a: combat room -> north to 0x95 or south to 0x9d
    if (r === 0x9a) {
      if (phase === 'HOOKSHOT' || phase === 'KEY3' || phase === 'GOHMA' || phase === 'BOSS') {
        const move = bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 });
        if (hasHookshot) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          return jumpPastEnemies(bot, gs, move);
        }
        return bot._handleStallRecovery(gs, move);
      }
      if (doorShut(bot, gs, 4, 0)) {
        const fight = combatClearD5(bot, gs, new Set([ENTITY.STALFOS_AGG, ENTITY.STALFOS_EV]), hasHookshot, activePulse);
        if (fight) return fight;
      }
      if (hasHookshot) return jumpPastEnemies(bot, gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    // 0x95: Master Stalfos #1
    if (r === 0x95) {
      if (!stalfos1Done) {
        const fight = fightMasterStalfos(bot, gs, activePulse);
        if (fight) return fight;
      }
      if (phase === 'HOOKSHOT' || phase === 'KEY3' || phase === 'GOHMA' || phase === 'BOSS') {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
    }

    // 0x96: bomb/heart pot refill room + hub between 0x95 (west) and 0x91 (north)
    if (r === 0x96) {
      if ((phase === 'KEY2' || phase === 'GOHMA') && gs.health <= 40) {
        const farm = farmBombsIn96(bot, gs, 0, activePulse);
        if (farm) return farm;
      }
      if (phase === 'STALFOS2' && (gs.bombCount < 11 || gs.health < 48 || gs.carrying > 0)) {
        const farm = farmBombsIn96(bot, gs, 11, activePulse);
        if (farm) return farm;
      }
      if (phase === 'HOOKSHOT' && !hasHookshot && gs.bombCount < 6) {
        const farm = farmBombsIn96(bot, gs, 6, activePulse);
        if (farm) return farm;
      }
      const heal = findHealPickup(bot, gs);
      if (heal) return walkToEntity(bot, gs, heal);
      if (phase === 'HOOKSHOT' || phase === 'KEY3' || phase === 'GOHMA' || phase === 'BOSS') {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 4 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 3 }));
    }

    if (r === 0x91) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      const move = crossHub91(bot, gs, phase);
      const nearSpark = gs.entities.some((e) =>
        (e.type === SPARK || e.type === SPARK_2) && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 23
      );
      const atDoor = gs.linkX < 20 || gs.linkX > 140 || gs.linkY < 27 || gs.linkY > 115;
      if (gs.linkZ === 0 && nearSpark && !atDoor) {
        return [...move, bot._itemButton(gs, ITEM.ROCS_FEATHER)];
      }
      return move;
    }

    // 0x92: Master Stalfos #2
    if (r === 0x92) {
      if (!stalfos2Done) {
        const fight = fightMasterStalfos(bot, gs, activePulse);
        if (fight) return fight;
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 4 }));
    }

    // 0x90: west-east/north corridor
    if (r === 0x90) {
      if (phase === 'STALFOS3') {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkX > 132) return ['left'];
        if (gs.linkY >= 107 && !bot._d5TrapStep) bot._d5TrapStep = 1;
        if (gs.linkX <= 28 && bot._d5TrapStep === 1) bot._d5TrapStep = 2;
        if (bot._d5TrapStep === 2 && gs.linkY <= 36 && Math.abs(gs.linkX - 40) > 2) {
          return [gs.linkX < 40 ? 'right' : 'left'];
        }
        const move = bot._d5TrapStep === 2 ? ['up'] : bot._d5TrapStep === 1 ? ['left'] : ['down'];
        const close = gs.entities.some((e) => Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 26);
        if (close && gs.linkZ === 0 && gs.linkY > 26) return [...move, bot._itemButton(gs, ITEM.ROCS_FEATHER)];
        return move;
      }
      if (phase === 'GOHMA') {
        const eq = equipPair(bot, gs, ITEM.ROCS_FEATHER, ITEM.HOOKSHOT);
        if (eq) return eq;
        const feather = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        if (gs.linkY < 24 && gs.linkX < 100) return ['down'];
        if (gs.linkX < 100) {
          if (gs.linkY > 26 && gs.linkZ === 0) return ['up'];
          return gs.linkZ === 0 ? ['right', feather] : ['right'];
        }
        if (gs.linkY < 73 && gs.linkX < 121) {
          if (gs.linkY <= 38 && gs.linkZ === 0) return ['down', feather];
          return ['down'];
        }
        if (gs.linkY > 79 && gs.linkX < 142) return ['up'];
        if (gs.linkX >= 117 && gs.linkX < 125 && gs.linkZ === 0) return ['right', feather];
        return ['right'];
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
    }

    // 0x8d: water room hub (north=0x87, south=0x90, center dive=0xa3)
    if (r === 0x8d) {
      if (phase === 'STALFOS3') {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 1 }));
      }
      if (phase === 'BOSS_KEY' && !hasBossKey) {
        // b02:$50a0..50b2: diving inside 0x8d at x=0x58 (88), y=0x50 (80) (+/-8px) warps to 0xa3
        if (Math.abs(gs.linkX - 88) <= 6 && Math.abs(gs.linkY - 80) <= 6) {
          const p = bot._pulse('b', 4, 16);
          return p ? [p] : [];
        }
        return safeNav(bot, gs, 5, 4, { avoidEntities: false, noSlash: true, allowDeepWater: true });
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 1 }));
    }

    // 0x87: 3× 0x9b (door north to 0x84, east to 0x88, south to 0x8d)
    if (r === 0x87) {
      if (gs.carrying > 0) return liftPot(bot, gs, 5, 3, 'left');
      if (phase === 'BOSS_KEY' && gs.health <= 44) {
        const heal = findHealPickup(bot, gs);
        if (heal) return walkToEntity(bot, gs, heal);
        if (gs.linkX >= 99 && gs.entities.some((e) => e.type === ENTITY.HEART && e.x === 136)) {
          return liftPot(bot, gs, 8, 2);
        }
        if (gs.linkX <= 65 && gs.entities.some((e) => e.type === ENTITY.HEART && e.x === 24)) {
          return liftPot(bot, gs, 2, 6, 'left');
        }
      }
      if (gs.tiles[3 * 10 + 3] === 0xa7 && gs.linkX >= 65 && gs.linkY < 83) {
        if (gs.tiles[3 * 10 + 4] === 0x20) return liftPot(bot, gs, 5, 3, 'left');
        return bot._pushBlockFrom(gs, 4, 3, 'left');
      }
      if (phase === 'STALFOS3') {
        const heal = findHealPickup(bot, gs);
        if (heal) return walkToEntity(bot, gs, heal);
        if (gs.health <= 40 && gs.entities.some((e) => e.type === ENTITY.HEART && e.x === 24)) {
          return liftPot(bot, gs, 2, 6, 'left');
        }
        if (doorShut(bot, gs, 4, 0)) {
          const ev = evadeHazard(bot, gs, new Set([SPARK, SPARK_2]), 24);
          if (ev) return ev;
          const t9b = gs.entities.find((e) => e.type === 0x9b);
          if (t9b) {
            const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.SHIELD);
            if (eq) return eq;
            const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
            const dx = t9b.x - gs.linkX;
            const dy = t9b.y - gs.linkY;
            if (Math.hypot(dx, dy) <= 28) {
              const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
              const p = bot._pulse(swordBtn, 3, 10);
              return p ? [face, p] : [face];
            }
            return safeNav(
              bot,
              gs,
              Math.max(1, Math.min(8, Math.floor(t9b.x / 16))),
              Math.max(1, Math.min(6, Math.floor(Math.max(0, t9b.y - 8) / 16))),
              { avoidEntities: false, noSlash: true }
            );
          }
        }
        if (gs.health <= 40 && gs.entities.some((e) => e.type === ENTITY.HEART && e.x === 136)) {
          return liftPot(bot, gs, 8, 2);
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 1 }));
    }

    // 0x84: Master Stalfos #3
    if (r === 0x84) {
      if (!stalfos3Done) {
        const fight = fightMasterStalfos(bot, gs, activePulse);
        if (fight) return fight;
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
    }

    // 0x9c: 2× Iron Mask (west to 0x9d -> east door, north to 0x99)
    if (r === 0x9c) {
      if (phase === 'KEY3' || phase === 'GOHMA' || phase === 'BOSS') {
        const eq = equipPair(bot, gs, ITEM.ROCS_FEATHER, ITEM.HOOKSHOT);
        if (eq) return eq;
        const feather = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        if (!bot._d5MaskRoomEntered && gs.linkX >= 112) {
          const dir = gs.linkX <= 131 && gs.linkY > 66 ? 'up' : 'left';
          const nearTrap = gs.entities.some((e) => e.type === 0x27 && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 25);
          if (nearTrap && gs.linkZ === 0) return [dir, feather];
          return [dir];
        }
        bot._d5MaskRoomEntered = true;
        if (doorShut(bot, gs, 4, 0)) {
          const fight = combatClearD5(bot, gs, new Set([IRON_MASK]), hasHookshot, activePulse);
          if (fight) {
            const dodge = evadeHazard(bot, gs, new Set([0x27]), 24);
            if (dodge && gs.linkZ === 0 && gs.linkBlocked === 0) {
              return [...dodge, feather];
            }
            return fight;
          }
        }
        if (gs.linkY > 52) return safeNav(bot, gs, 4, 2, { avoidEntities: false, noSlash: true });
        if (Math.abs(gs.linkX - 80) > 2) return [gs.linkX < 80 ? 'right' : 'left'];
        if (gs.linkY >= 33 && gs.linkY <= 47 && gs.linkZ === 0) return ['up', feather];
        return ['up'];
      }
      const eq = equipPair(bot, gs, ITEM.ROCS_FEATHER, ITEM.HOOKSHOT);
      if (eq) return eq;
      const feather = bot._itemButton(gs, ITEM.ROCS_FEATHER);
      let move = ['right'];
      if (gs.linkX < 119 && gs.linkY < 48) move = ['down'];
      if (gs.linkX >= 119 && gs.linkY < 66) move = ['down'];
      const trap = gs.entities.some((e) => e.type === 0x27 && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 23);
      if (trap && gs.linkZ === 0 && gs.linkX < 144) return [...move, feather];
      return move;
    }

    // 0x99: junction (west to 0x98, south to 0x9c, north to 0x94 via Hookshot bridge at x=8)
    if (r === 0x99) {
      const fairy = gs.entities.find((e) => e.type === ENTITY.FAIRY);
      const needFairy = gs.carrying > 0 || (fairy && gs.health <= 40);
      if (phase === 'KEY3' && !needFairy) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      if (phase === 'GOHMA' || phase === 'BOSS' || phase === 'KEY3') {
        const bridgeDone = gs.tiles[2 * 10 + 8] === 0x9d || gs.tiles[3 * 10 + 8] === 0x9d || gs.tiles[4 * 10 + 8] === 0x9d;
        if (!bridgeDone) {
          const eq = equipPair(bot, gs, ITEM.ROCS_FEATHER, ITEM.HOOKSHOT);
          if (eq) return eq;
          let move = hookshotFrom(bot, gs, 8, 6, 'up', activePulse, { otherItem: ITEM.ROCS_FEATHER });
          if (gs.linkX < 55 && gs.linkY < 106) move = ['right'];
          else if (gs.linkX < 125 && gs.linkY < 104) move = ['down'];
          const hazard = gs.entities.some((e) => (e.type === FIREBALL || e.type === ENTITY.ZOL) &&
            Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 23);
          if (hazard && gs.linkZ === 0 && !move.includes('b')) return [...move, bot._itemButton(gs, ITEM.ROCS_FEATHER)];
          return move;
        }
        if (gs.carrying > 0 || (fairy && gs.health <= 40 && gs.tiles[3 * 10 + 7] === 0x20)) {
          return liftPot(bot, gs, 8, 3, 'left');
        }
        if (fairy && gs.health <= 40 && gs.linkTy <= 4) {
          if (gs.linkX < 134) return ['right'];
          if (gs.linkY < fairy.y - 2) return ['down'];
          if (gs.linkY > fairy.y + 2) return ['up'];
          return [];
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 8, minLane: 6 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
    }

    // 0x98: the two blocks at the ends of the pit corridor are Hookshot anchors.
    if (r === 0x98) {
      const west = phase === 'KEY3';
      if ((west && gs.linkX <= 42) || (!west && gs.linkX >= 135)) {
        if (west && gs.linkY > 50) return ['up'];
        if (!west && gs.linkY < 76) return ['down'];
        return [west ? 'left' : 'right'];
      }
      return west ? hookshotFrom(bot, gs, 8, 4, 'left', activePulse)
        : hookshotFrom(bot, gs, 2, 3, 'right', activePulse);
    }

    // 0x97: Key #3 chest across pit -> Hookshot west from (9,2) to chest (3,2)
    if (r === 0x97) {
      if (!gotKey3) {
        if (gs.linkTx >= 6) {
          return hookshotFrom(bot, gs, 9, 2, 'left', activePulse, { px: 146, py: 48, noExitDir: 'right' });
        }
        return openChestNow(bot, gs, 3, 2, activePulse);
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 5 }));
    }

    // 0x8e: Hookshot across pits to 0x8f (Key #2), then north to 0x88
    if (r === 0x8e) {
      if (phase === 'STALFOS2') {
        return bot._exitDungeonDoor(gs, 'south', { preferredLane: 3 });
      }
      if (phase === 'STALFOS3') {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.linkY >= 123 && gs.linkZ === 0) return ['up', bot._itemButton(gs, ITEM.ROCS_FEATHER)];
        if (gs.linkY >= 90) return ['up'];
        return bot._exitDungeonDoor(gs, 'north', { preferredLane: 4, minLane: 4, maxLane: 5 });
      }
      if (!gotKey2) {
        if (gs.linkTy >= 6 && gs.linkX >= 54 && gs.linkX <= 94) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          if (gs.linkY >= 123 && gs.linkZ === 0) return ['up', bot._itemButton(gs, ITEM.ROCS_FEATHER)];
          return ['up'];
        }
        if (gs.linkTx <= 5) {
          return hookshotFrom(bot, gs, 2, 6, 'right', activePulse);
        }
        if (gs.linkTy >= 5) {
          return hookshotFrom(bot, gs, 7, 6, 'up', activePulse);
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 1, maxLane: 2 }));
      }
      if (gs.linkTx >= 6 && gs.linkTy <= 2) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 8, minLane: 6 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 3 }));
    }

    // 0x8f: Key #2 chest
    if (r === 0x8f) {
      if (!gotKey2) {
        if (gs.linkTx <= 2) {
          return hookshotFrom(bot, gs, 1, 1, 'right', activePulse);
        }
        return openChestNow(bot, gs, 8, 3, activePulse);
      }
      if (gs.linkTx >= 6) {
        return hookshotFrom(bot, gs, 6, 2, 'left', activePulse);
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 1, maxLane: 2 }));
    }

    // 0x88: return shortcut from 0x8e north to 0x87 west (Hookshot bridge north to 0x9e@(8,2), then west to H@(1,1))
    if (r === 0x88) {
      if (gs.linkTx >= 7) {
        const bridgeDone = gs.tiles[3 * 10 + 8] === 0x9d || gs.tiles[4 * 10 + 8] === 0x9d || gs.tiles[5 * 10 + 8] === 0x9d;
        if (!bridgeDone && gs.linkTy >= 6) {
          return hookshotFrom(bot, gs, 8, 7, 'up', activePulse, { px: 136, py: 122, noExitDir: 'down' });
        }
        if (gs.linkTy <= 2) {
          return hookshotFrom(bot, gs, 7, 1, 'left', activePulse);
        }
        return safeNav(bot, gs, 7, 1, { avoidEntities: false, noSlash: true });
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 2 }));
    }

    // 0x86: Nightmare Key (chest 0x19@(2,2)) via Hookshot bridge south from (7,1)
    if (r === 0x86) {
      const bridgeDone = gs.tiles[2 * 10 + 7] === 0x9d || gs.tiles[3 * 10 + 7] === 0x9d || gs.tiles[4 * 10 + 7] === 0x9d || gs.tiles[5 * 10 + 7] === 0x9d;
      if (!hasBossKey) {
        if (gs.linkTy <= 1 && gs.linkTx >= 6) {
          if (!bridgeDone) return hookshotFrom(bot, gs, 7, 1, 'down', activePulse);
          return safeNav(bot, gs, 7, 6, { avoidEntities: false, noSlash: true });
        }
        if (gs.linkTx >= 4 && gs.linkTy >= 5) {
          return safeNav(bot, gs, 2, 6, { avoidEntities: false, noSlash: true });
        }
        return openChestNow(bot, gs, 2, 2, activePulse);
      }
      if (gs.linkTx <= 3) {
        return safeNav(bot, gs, 7, 6, { avoidEntities: false, noSlash: true });
      }
      if (!bridgeDone && gs.linkTy >= 5) {
        return hookshotFrom(bot, gs, 7, 6, 'up', activePulse);
      }
      return safeNav(bot, gs, 8, 1, { avoidEntities: false, allowGoalSolid: true });
    }

    // 0x94: south half unlocks keyblock 0xde@(1,6) to reach Gohma (0x93); north half reaches stairs (7,1) -> 0xa5 -> 0xa4 -> 0x8c
    if (r === 0x94) {
      if (gs.linkTy >= 4) {
        if (gs.tiles[6 * 10 + 1] === 0xde) {
          return bot._pushBlockFrom(gs, 2, 6, 'left');
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 6, minLane: 5 }));
      }
      return safeNav(bot, gs, 7, 1, { avoidEntities: true, noSlash: false, allowGoalSolid: true });
    }

    // 0x93: Gohma x2
    if (r === 0x93) {
      if (!gohmaDone) {
        const fight = fightGohma(bot, gs, activePulse);
        if (fight) return fight;
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 1, maxLane: 2 }));
    }

    // 0x8c: unlock keyblock 0xde@(8,4) -> Hookshot west across 4-tile pit from (6,2) to H@(0,2) -> 0x8b
    if (r === 0x8c) {
      if (gs.linkTx >= 6) {
        if (gs.tiles[4 * 10 + 8] === 0xde) {
          return bot._pushBlockFrom(gs, 8, 5, 'up');
        }
        return hookshotFrom(bot, gs, 6, 2, 'left', activePulse);
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 1, maxLane: 2 }));
    }

    // 0x8b: north lane -> Boss Door 0xf8@(4,0) -> 0x85
    if (r === 0x8b) {
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    return activePulse ? [activePulse] : [];
  }

  Bot.registerChapter('D5_CATFISHS_MAW', d5Handler);
})(typeof window !== 'undefined' ? window : globalThis);
