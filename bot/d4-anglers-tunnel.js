(function (global) {
  'use strict';

  const Bot = global.AlwaysOnBot;
  if (!Bot || typeof Bot.registerChapter !== 'function') return;
  const { ITEM, ENTITY } = Bot;

  const SPIKED_BEETLE = 0x2c;
  const CUE_BALL = 0x8e;
  const ANGLER_FISH = 0x65;
  const FIVE_TILE_CTRL = 0x8b;
  const KEY3_CORRIDOR = [
    [7, 3, 7, 2, 'down'],
    [7, 4, 7, 3, 'down'],
    [7, 5, 7, 4, 'down'],
    [6, 5, 7, 5, 'left'],
    [5, 5, 6, 5, 'left'],
    [4, 5, 5, 5, 'left'],
    [3, 5, 4, 5, 'left'],
  ];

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
          (e.type === 0x15 || e.type === 0x99 || e.type === 0x2c || e.type === 0x1b || e.type === 0x9b) &&
          Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 22
      );
      if (threat) {
        const mx = btns.includes('right') ? 14 : btns.includes('left') ? -14 : 0;
        const my = btns.includes('down') ? 14 : btns.includes('up') ? -14 : 0;
        const aheadX = Math.max(0, Math.min(159, gs.linkX + mx));
        const aheadY = Math.max(0, Math.min(127, gs.linkY + my - 4));
        const aheadPhys = bot._getTilePhysics(gs, gs.tiles[(aheadY >> 4) * 10 + (aheadX >> 4)]);
        if (aheadPhys !== 0x50 && (gs.hasFlippers || aheadPhys !== 0x07)) {
          btns = [...btns, featherBtn];
        }
      }
    }
    return bot._handleStallRecovery(gs, btns);
  }

  function evadeSpark(bot, gs) {
    let threat = null;
    let threatDist = 22;
    for (const e of gs.entities) {
      if (e.type !== 0x16 && e.type !== 0x17) continue;
      const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
      if (d <= threatDist) {
        threatDist = d;
        threat = e;
      }
    }
    if (!threat) return null;
    const dirs = [
      ['up', 0, -12],
      ['down', 0, 12],
      ['left', -12, 0],
      ['right', 12, 0],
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
      if (ph !== 0x00 && ph !== 0x05) continue;
      const d = Math.hypot(threat.x - (gs.linkX + dx), threat.y - (gs.linkY + dy));
      if (d > bestDist) {
        bestDist = d;
        bestDir = name;
      }
    }
    return bestDir ? [bestDir] : null;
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

  function combatClearExplicit(bot, gs, targetTypes, activePulse, maxDistance = Infinity) {
    let best = null;
    let bestDist = maxDistance;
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
    const defensiveItem = gs.mapRoom === 0x77 || gs.mapRoom === 0x78 ? ITEM.SHIELD : ITEM.ROCS_FEATHER;
    const eq = equipPair(bot, gs, ITEM.SWORD, defensiveItem);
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
    if (gs.mapRoom === 0x78) {
      const ev = evadeSpark(bot, gs);
      if (ev) return ev;
    }
    const tx = Math.max(0, Math.min(9, Math.floor(best.x / 16)));
    const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, best.y - 8) / 16)));
    if (best.type === 0x99 && !gs.hasFlippers && gs.tiles[ty * 10 + tx] === 0x0e) {
      const navOpts = { avoidEntities: false, noSlash: true };
      let shore = null;
      for (let y = 1; y < 7; y += 1) {
        for (let x = 1; x < 9; x += 1) {
          const phys = bot._getTilePhysics(gs, gs.tiles[y * 10 + x]);
          if (phys !== 0x00 && phys !== 0x05) continue;
          const distance = Math.hypot(x * 16 + 8 - best.x, y * 16 + 16 - best.y);
          if (shore && distance >= shore.distance) continue;
          if (bot._findPath(gs, x, y, navOpts)) shore = { x, y, distance };
        }
      }
      if (shore) return bot._navigateToTile(gs, shore.x, shore.y, navOpts);
      return [];
    }
    let nav = bot._navigateToTile(gs, tx, ty, { avoidEntities: true, noSlash: false });
    if (!nav.length) {
      nav = bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: false });
    }
    return bot._handleStallRecovery(gs, nav);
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
    if (spiny.state < 3 || dist > 16) {
      const ev = evadeSpark(bot, gs);
      if (ev) return ev;
    }
    if (spiny.state >= 3) {
      if (dist <= 24) {
        const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        const slash = bot._pulse(swordBtn, 3, 10);
        return bot._handleStallRecovery(gs, slash ? [face, slash] : [face]);
      }
      let nav = bot._navigateToTile(gs, etx, ety, { avoidEntities: true, noSlash: true });
      if (!nav.length) {
        nav = bot._navigateToTile(gs, etx, ety, { avoidEntities: false, noSlash: true });
      }
      return bot._handleStallRecovery(gs, nav);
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
    let nav = bot._navigateToTile(gs, etx, ety, { avoidEntities: true, noSlash: true });
    if (!nav.length) {
      nav = bot._navigateToTile(gs, etx, ety, { avoidEntities: false, noSlash: true });
    }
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
    const targetTx = Math.max(0, Math.min(9, ctrl.x >> 4));
    const targetTy = Math.max(0, Math.min(7, Math.max(0, ctrl.y - 4) >> 4));
    const startTx = Math.max(0, Math.min(9, gs.linkX >> 4));
    const startTy = Math.max(0, Math.min(7, Math.max(0, gs.linkY - 4) >> 4));
    const targetKey = `${targetTx},${targetTy},${ctrl.x},${ctrl.y}`;
    if (startTx === targetTx && startTy === targetTy && bot._d4LastTargetKey === targetKey) {
      bot._d4OnTargetFrames = (bot._d4OnTargetFrames || 0) + 1;
    } else {
      bot._d4OnTargetFrames = 0;
      bot._d4LastTargetKey = targetKey;
    }

    const steerTo = (px, py) => {
      const dx = px - gs.linkX;
      const dy = py - gs.linkY;
      if (dx === 0 && dy === 0) return [];
      if (Math.abs(dx) >= Math.abs(dy)) return [dx > 0 ? 'right' : 'left'];
      return [dy > 0 ? 'down' : 'up'];
    };

    const tektites = gs.entities.filter((e) => e.type === 0x99 && (e.status === 5 || e.status === 4));
    const dirs = [
      [1, 0, 'right'],
      [-1, 0, 'left'],
      [0, 1, 'down'],
      [0, -1, 'up'],
    ];

    if (bot._d4StepOff) {
      const { tx: ax, ty: ay, startedAt } = bot._d4StepOff;
      const axPx = ax * 16 + 8;
      const ayPx = ay * 16 + 12;
      if (
        (gs.tileUnderLink !== 0x8d && ctrl.role !== 0x8d && Math.abs(gs.linkX - axPx) <= 4 && Math.abs(gs.linkY - ayPx) <= 4) ||
        bot.frame - startedAt > 45
      ) {
        bot._d4StepOff = null;
      } else {
        return steerTo(axPx, ayPx);
      }
    }

    if (
      (gs.tileUnderLink === 0x8d && ctrl.role === 0x8d) ||
      (startTx === targetTx && startTy === targetTy && bot._d4OnTargetFrames > 10)
    ) {
      let bestAdj = null;
      let bestMinDist = -1;
      for (const [dx, dy] of dirs) {
        const ax = startTx + dx;
        const ay = startTy + dy;
        if (ax < 0 || ax > 9 || ay < 0 || ay > 7) continue;
        const t = gs.tiles[ay * 10 + ax];
        const ph = bot._getTilePhysics(gs, t);
        if ((ph !== 0x00 && ph !== 0x05 && ph !== 0x07) || t === 0x8d) continue;
        let minDist = Infinity;
        for (const e of tektites) {
          const d = Math.hypot(e.x - (ax * 16 + 8), e.y - (ay * 16 + 12));
          if (d < minDist) minDist = d;
        }
        if (minDist > bestMinDist) {
          bestMinDist = minDist;
          bestAdj = { tx: ax, ty: ay };
        }
      }
      if (bestAdj) {
        bot._d4StepOff = { tx: bestAdj.tx, ty: bestAdj.ty, startedAt: bot.frame };
        bot._d4OnTargetFrames = 0;
        return steerTo(bestAdj.tx * 16 + 8, bestAdj.ty * 16 + 12);
      }
    }

    if (startTx === targetTx && startTy === targetTy) {
      return steerTo(targetTx * 16 + 8, targetTy * 16 + 15);
    }

    const startIdx = startTy * 10 + startTx;
    const goalIdx = targetTy * 10 + targetTx;
    const dist = new Float32Array(80);
    const prev = new Int8Array(80);
    const closed = new Uint8Array(80);
    dist.fill(1e9);
    prev.fill(-1);
    dist[startIdx] = 0;
    while (true) {
      let cur = -1;
      let best = 1e9;
      for (let i = 0; i < 80; i += 1) {
        if (!closed[i] && dist[i] < best) {
          best = dist[i];
          cur = i;
        }
      }
      if (cur === -1 || cur === goalIdx) break;
      closed[cur] = 1;
      const cx = cur % 10;
      const cy = Math.floor(cur / 10);
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx > 9 || ny < 0 || ny > 7) continue;
        const ni = ny * 10 + nx;
        if (closed[ni]) continue;
        const t = gs.tiles[ni];
        const ph = bot._getTilePhysics(gs, t);
        if (ph !== 0x00 && ph !== 0x05 && ph !== 0x07) continue;
        // Never step on the other four 0x8d puzzle tiles!
        if (t === 0x8d && !(nx === targetTx && ny === targetTy)) continue;
        let penalty = 0;
        const nPx = nx * 16 + 8;
        const nPy = ny * 16 + 12;
        for (const e of tektites) {
          if (Math.hypot(e.x - nPx, e.y - nPy) <= 24) {
            penalty = 6;
            break;
          }
        }
        const nd = best + 1 + penalty;
        if (nd < dist[ni]) {
          dist[ni] = nd;
          prev[ni] = cur;
        }
      }
    }
    if (prev[goalIdx] === -1) return null;
    let firstIdx = goalIdx;
    while (prev[firstIdx] !== startIdx && prev[firstIdx] !== -1) {
      firstIdx = prev[firstIdx];
    }
    const stepTx = firstIdx % 10;
    const stepTy = Math.floor(firstIdx / 10);
    const laneX = startTx * 16 + 8;
    const laneY = stepTx === targetTx && stepTy === targetTy ? targetTy * 16 + 14 : startTy * 16 + 12;
    if (stepTx !== startTx) {
      if (Math.abs(gs.linkY - laneY) > 2) return [gs.linkY < laneY ? 'down' : 'up'];
      return [stepTx > startTx ? 'right' : 'left'];
    }
    if (stepTy !== startTy) {
      if (Math.abs(gs.linkX - laneX) > 2) return [gs.linkX < laneX ? 'right' : 'left'];
      return [stepTy > startTy ? 'down' : 'up'];
    }
    return null;
  }

  function swimWestPastFish(bot, gs, activePulse) {
    if (!gs.entities.some((e) => (e.type === 0xaa || e.type === 0xab) &&
      e.x < gs.linkX + 4 && gs.linkX - e.x < 30 && Math.abs(e.y - gs.linkY) < 20)) return ['left'];
    const swordBtn = bot._itemButton(gs, ITEM.SWORD);
    const slash = bot._pulse(swordBtn, 3, 10) || (activePulse === swordBtn ? swordBtn : null);
    return slash ? ['left', slash] : ['left'];
  }

  function handleSideScrollD4(bot, gs, hasBossKey, activePulse) {
    const r = gs.mapRoom;
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;

    // 0x7c / 0x7d: side-scrolling passage for the submerged fifth key.
    if (r === 0x7c) {
      const key = bot._findEntity(gs, ENTITY.KEY_DROP);
      if (key) {
        if (gs.linkX > key.x + 5) return ['left'];
        if (gs.linkX < key.x - 5) return ['right'];
        return ['down'];
      }
      if (gs.linkY > 48) return gs.linkX < 119 ? ['right'] : ['up'];
      return ['right'];
    }
    if (r === 0x7d) {
      const platform = bot._findEntity(gs, 0xa3);
      const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
      const onPlatform = platform && gs.linkY === platform.y - 16 && Math.abs(gs.linkX - platform.x) <= 16;
      if (gs.smallKeys === 0) {
        if (gs.linkX >= 128 && gs.linkY <= 16) {
          if (gs.linkX > 130) return ['left'];
          return platform && platform.x >= 65 && platform.x <= 75 ? ['left', featherBtn] : [];
        }
        if (gs.linkX <= 32) return ['left'];
        if (onPlatform) {
          return platform.x <= 48 ? ['left', featherBtn] : [];
        }
        return ['left'];
      }
      if (gs.linkX <= 30) {
        if (gs.linkX < 28) return ['right'];
        return platform && platform.x <= 47 ? ['right', featherBtn] : [];
      }
      if (gs.linkX >= 130) return ['up'];
      if (onPlatform) {
        if (gs.linkX < platform.x + 12) return ['right'];
        return platform.x >= 86 ? ['right', 'up', featherBtn] : [];
      }
      if (gs.linkX > 90 && gs.linkY <= 48) return ['right', 'up', featherBtn];
      return ['right'];
    }

    const thwomp = bot._findEntity(gs, 0xd8);
    const waitingForThwomp = thwomp && gs.linkX >= thwomp.x + 14 &&
      (thwomp.state === 2 || (thwomp.state === 3 && thwomp.y > 75));

    // 0x1f / 0x1e: side-scrolling passage between 0x67 and 0x72 (Nightmare Key 0x76)
    if (r === 0x1f) {
      if (!hasBossKey) {
        if (gs.linkX >= 129 && gs.linkY < 96) return ['down'];
        return waitingForThwomp ? [] : ['left'];
      }
      if (gs.linkX < 132) return ['right'];
      return ['up'];
    }
    if (r === 0x1e) {
      if (!hasBossKey) {
        const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        if (!bot._d4ThwompClimb) {
          if (gs.linkX > 76) return waitingForThwomp ? [] : ['left'];
          if (thwomp?.state !== 2) return [];
          bot._d4ThwompClimb = true;
        }
        if (gs.linkY <= 50 && gs.linkX <= 48) return gs.linkX > 24 ? ['left'] : ['up'];
        if (gs.linkY <= 38) {
          bot._d4ThwompBoarding = false;
          return ['left', featherBtn];
        }
        if (thwomp && gs.linkX >= 74 && gs.linkX <= 100 && Math.abs(gs.linkY - (thwomp.y - 16)) <= 2) {
          bot._d4ThwompBoarding = false;
          return [];
        }
        if (bot._d4ThwompBoarding && gs.linkY < 101) {
          return gs.linkX < 80 ? ['right', featherBtn] : [featherBtn];
        }
        bot._d4ThwompBoarding = false;
        if (gs.linkY <= 66 && gs.linkX >= 54 && gs.linkX <= 62) {
          if (thwomp && thwomp.y >= 76) {
            bot._d4ThwompBoarding = true;
            return ['right', featherBtn];
          }
          return ['up'];
        }
        if (gs.linkX < 54) return ['right'];
        if (gs.linkX > 56) return waitingForThwomp ? [] : ['left'];
        return ['up', featherBtn];
      }
      return ['right'];
    }

    // 0x5f / 0x5e: underwater side-scrolling passage between 0x6e and 0x6d (to Boss Door 0x6c)
    if (r === 0x5f) {
      if (gs.linkX >= 127 && gs.linkY < 67) return ['down'];
      if (gs.linkX > 90) return ['left'];
      if (gs.linkY < 105) return ['down'];
      return swimWestPastFish(bot, gs, activePulse);
    }
    if (r === 0x5e) {
      if (gs.linkX >= 98 && gs.linkX <= 116) {
        if (gs.linkY > 97) return ['up'];
        if (gs.linkY < 89) return ['down'];
      }
      if (gs.linkX > 26) return swimWestPastFish(bot, gs, activePulse);
      return ['up'];
    }

    // 0xef: underwater vertical drop between 0x66 and boss 0xff
    if (r === 0xef) {
      const bossDead = d4Flag(gs, 0x66, 0x20) || d4Flag(gs, 0x66, 0x10);
      if (!bossDead) {
        if (gs.linkX < 31 && gs.linkY < 48) return ['down'];
        if (gs.linkX < 82) return ['right'];
        if (gs.linkX > 94) return ['left'];
        return ['down'];
      }
      if (gs.linkY > 64) {
        if (gs.linkX > 58) return ['left'];
        if (gs.linkX < 53) return ['right'];
        return ['up'];
      }
      if (gs.linkX > 26) return ['left', bot._itemButton(gs, ITEM.ROCS_FEATHER)];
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
    if (r !== 0x61) bot._d4LeverCrossing = false;
    if (r !== 0x67) {
      bot._d4StepOff = null;
      bot._d4OnTargetFrames = 0;
      bot._d4LastTargetKey = '';
    }

    if (gs.isSideScroll) {
      return handleSideScrollD4(bot, gs, hasBossKey, activePulse);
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
          if (gs.linkX < 54) return ['right'];
          if (gs.linkX > 58) return ['left'];
          return ['up'];
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 6, minLane: 6 }));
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
    // Segment D: Flippers -> submerged key (0x7c) -> tile puzzle (0x67) -> Boss Key (0x76)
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
        if (gs.linkY < 30) return ['down'];
        if (gs.linkX < 119) return ['right'];
        return ['down'];
      }
      if (r === 0x68) {
        if (gs.smallKeys === 0) return bot._exitDungeonDoor(gs, 'east', { preferredLane: 5, minLane: 5 });
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      if (r === 0x69) {
        return gs.smallKeys === 0
          ? bot._exitDungeonDoor(gs, 'east', { preferredLane: 2 })
          : bot._exitDungeonDoor(gs, 'west', { preferredLane: 5, minLane: 5 });
      }
      if (r === 0x6a) {
        return gs.smallKeys === 0
          ? bot._enterStairs(gs, { tx: 7, ty: 2 })
          : bot._exitDungeonDoor(gs, 'west', { preferredLane: 2 });
      }
      if (r === 0x67) {
        if (gs.tiles[1 * 10 + 8] === 0xbe) {
          return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 8, ty: 1 }));
        }
        const curTx = Math.max(0, Math.min(9, gs.linkX >> 4));
        const curTy = Math.max(0, Math.min(7, Math.max(0, gs.linkY - 4) >> 4));
        const curTile = gs.tiles[curTy * 10 + curTx];
        const curPh = bot._getTilePhysics(gs, curTile);
        if (curTile !== 0x8d && (curPh === 0x00 || curPh === 0x05)) {
          let nearTek = null;
          let nearDist = 22;
          for (const e of gs.entities) {
            if (e.type !== 0x99 || (e.status !== 5 && e.status !== 4)) continue;
            const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
            if (d <= nearDist) {
              nearDist = d;
              nearTek = e;
            }
          }
          if (nearTek) {
            const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
            const dx = nearTek.x - gs.linkX;
            const dy = nearTek.y - gs.linkY;
            const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            const slash = bot._pulse(swordBtn, 3, 10) || (activePulse === swordBtn ? activePulse : null);
            return slash ? [face, slash] : [face];
          }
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
        if (gs.linkY < 43) {
          if (gs.linkX > 27) return ['left'];
          return ['down'];
        }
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
    // Segments B and C: third key (0x7b), fourth key (0x68), then Cue Ball and Flippers.
    // -------------------------------------------------------------------------
    if (!hasFlippers && keys12Done) {
      if (d4Flag(gs, 0x69, 0x10)) {
        const returning = d4Opened(gs, 0x68);
        const heal = findHealPickup(bot, gs);
        if (heal) return walkToEntity(bot, gs, heal);
        if (r === 0x6d || r === 0x67 || r === 0x73) {
          const targetTypes = r === 0x6d ? new Set([0x0b, 0x1b, 0x1c]) : new Set([0x99, 0xa0]);
          const fight = combatClearExplicit(bot, gs, targetTypes, activePulse, r === 0x6d ? 36 : 26);
          if (fight) return fight;
        }
        if (r === 0x74) {
          const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
          if (!returning) {
            if (gs.linkY < 70 && gs.linkX >= 54) {
              if (gs.linkZ > 0) {
                const enemyAhead = gs.entities.some((e) => e.type === 0xa0 &&
                  Math.abs(e.x - gs.linkX) < 14 && e.y >= gs.linkY && e.y - gs.linkY <= 10);
                return enemyAhead ? ['down', bot._itemButton(gs, ITEM.SWORD)] : ['down'];
              }
              if (gs.linkY < 30) return ['down'];
              if (gs.linkX < 86) return ['right'];
              return ['down', featherBtn];
            }
            if (gs.linkX >= 54 && gs.linkY < 79) return ['down'];
            if (gs.linkX >= 52 && gs.linkX <= 60 && gs.linkZ === 0) {
              const fight = combatClearExplicit(bot, gs, new Set([0x99]), activePulse, 26);
              if (fight) return fight;
            }
            if (gs.linkX >= 26 && gs.linkX <= 55) {
              return gs.linkZ > 0 ? ['left'] : ['left', featherBtn];
            }
            return ['left'];
          }
          if (gs.linkY >= 67 && gs.linkX < 86) {
            if ((gs.linkX < 26 || gs.linkX > 55) && gs.linkZ === 0) {
              if (gs.linkY < 78) return ['down'];
              if (gs.linkY > 82) return ['up'];
            }
            if (gs.linkX >= 22 && gs.linkX < 30 && gs.linkZ === 0) {
              const landingBusy = gs.entities.some(
                (e) => e.type === 0x99 && (e.status === 5 || e.status === 4) &&
                  e.x >= 46 && e.x <= 82 && e.y >= 66 && e.y <= 94
              );
              if (landingBusy) return gs.linkX > 22 ? ['left'] : [];
            }
            if (gs.linkX >= 26 && gs.linkX <= 55 && gs.linkZ === 0) return ['right', featherBtn];
            if (gs.linkX >= 56 && gs.linkZ === 0) {
              if (gs.linkX <= 66) {
                const eastTek = gs.entities.find(
                  (e) => e.type === 0x99 && (e.status === 5 || e.status === 4) &&
                    e.x >= gs.linkX - 2 && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 28
                );
                if (eastTek) {
                  const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
                  const slash = bot._pulse(swordBtn, 3, 8) || (activePulse === swordBtn ? activePulse : null);
                  return slash ? ['right', slash] : ['right'];
                }
              }
              const fight = combatClearExplicit(bot, gs, new Set([0x99, 0xa0]), activePulse, 28);
              if (fight) return fight;
            }
            return ['right'];
          }
          if (gs.linkY >= 67 && gs.linkZ === 0) {
            const fight = combatClearExplicit(bot, gs, new Set([0x99, 0xa0]), activePulse, 28);
            if (fight) return fight;
          }
          if (gs.linkY <= 66 && gs.linkY >= 56 && gs.linkZ === 0) {
            const pathThreat = gs.entities.some(
              (e) => (e.type === 0x99 || e.type === 0xa0) && (e.status === 5 || e.status === 4) &&
                e.x >= 72 && e.x <= 102 && e.y >= 24 && e.y <= 64
            );
            if (pathThreat) {
              const fight = combatClearExplicit(bot, gs, new Set([0x99, 0xa0]), activePulse, 36);
              return fight || [];
            }
          }
          if (gs.linkY <= 33 && gs.linkZ === 0 && gs.linkX > 75) return ['left'];
          return gs.linkZ > 0 || gs.linkY > 62 || gs.linkY < 38 ? ['up'] : ['up', featherBtn];
        }
        if (r === 0x6f) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          if (returning && gs.linkTy === 0 && gs.linkTx >= 1 && gs.linkTx <= 6) return ['up'];
          if (!returning && gs.linkTy === 7 && gs.linkTx >= 2 && gs.linkTx <= 4) return ['down'];
          return safeNav(bot, gs, returning ? 4 : 3, returning ? 0 : 7, { noSlash: true, avoidEntities: true });
        }
        if (r === 0x68) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
          if (eq) return eq;
          const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
          const nearFb = gs.entities.some(
            (e) => e.type === ENTITY.FIREBALL && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 22
          );
          if (nearFb && gs.linkZ === 0 && featherBtn) {
            return [returning ? 'left' : 'up', featherBtn];
          }
          if (!returning) {
            const chest = bot._findChestTile(gs);
            if (chest) return bot._openChest(gs, chest);
          }
          if (gs.linkTx === 0 && gs.linkTy >= 3 && gs.linkTy <= 4) return ['left'];
          if (gs.linkY > 84) return ['up'];
          return safeNav(bot, gs, 0, 3, { noSlash: true, avoidEntities: true });
        }
        if (r === 0x72) {
          if (gs.linkY >= 109 && returning) return ['right'];
          if (gs.linkX < 103) return ['right'];
          if (gs.linkX > 105) return ['left'];
          const dir = returning ? 'down' : 'up';
          const threat = gs.entities.some((e) => {
            if (e.type !== 0xa0 || Math.abs(e.x - gs.linkX) > 12) return false;
            const ahead = (e.y - gs.linkY) * (returning ? 1 : -1);
            return ahead >= 10 && ahead <= 24;
          });
          if (gs.linkZ === 0 && threat) {
            const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
            const jump = bot._pulse(featherBtn, 1, 25);
            if (jump) return [dir, jump];
          }
          return [dir];
        }
        const exits = {
          0x73: returning ? ['east', 4] : ['west', 6],
          0x6d: returning ? ['south', 5] : ['north', 5],
          0x67: returning ? ['south', 6] : ['east', 3],
        };
        const exit = exits[r];
        if (exit) {
          const [dir, preferredLane] = exit;
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, dir, { preferredLane }));
        }
      }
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
        const crossingWest = bot._d4DashRun?.dir === 'left' && (gs.linkX > 61 || gs.linkZ > 0);
        if (gs.linkTy === 3 && (gs.linkTx >= 7 || crossingWest)) {
          return dashJumpRunway(
            bot,
            gs,
            'left',
            64,
            (s) => s.linkX >= 134,
            (s) => s.linkX <= 116,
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
        if (gs.linkTy >= 5 || (bot._d4DashRun?.dir === 'up' && gs.linkY > 38)) {
          if (!bot._d4DashRun) {
            const fight = combatClearExplicit(bot, gs, new Set([0x1b, 0x1c]), activePulse);
            if (fight) return fight;
          }
          return dashJumpRunway(
            bot,
            gs,
            'up',
            88,
            (s) => s.linkY >= 118,
            (s) => s.linkY <= 92,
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
          const block = KEY3_CORRIDOR.find(([tx, ty]) => gs.tiles[ty * 10 + tx] === 0xdd);
          if (block) {
            const [, , standX, standY, face] = block;
            if (Math.abs(gs.linkX - (standX * 16 + 8)) > 4 || Math.abs(gs.linkY - (standY * 16 + 16)) > 4) {
              return bot._navigateToTile(gs, standX, standY, { avoidEntities: false, noSlash: true });
            }
            const swordBtn = bot._itemButton(gs, ITEM.SWORD);
            const slash = bot._pulse(swordBtn, 4, 12) || (activePulse === swordBtn ? swordBtn : null);
            return slash ? [face, slash] : [face];
          }
          return bot._openChest(gs, { tx: 4, ty: 4 });
        }
        if (doorShut(bot, gs, 4, 0)) {
          const fight = combatClearExplicit(bot, gs, new Set([0x99]), activePulse);
          if (fight) return fight;
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
      }
      if (r === 0x79) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        const curTx = Math.max(0, Math.min(9, gs.linkX >> 4));
        const curTy = Math.max(0, Math.min(7, Math.max(0, gs.linkY - 4) >> 4));
        const curPh = bot._getTilePhysics(gs, gs.tiles[curTy * 10 + curTx]);
        if (gs.linkZ === 0 && (curPh === 0x00 || curPh === 0x05)) {
          const fight = combatClearExplicit(bot, gs, new Set([0x99]), activePulse, 26);
          if (fight) return fight;
        }
        if (gs.linkX < 84 && gs.linkY >= 88) {
          if (gs.linkZ > 0) return ['right'];
          if (gs.linkX < 24) return ['right'];
          if (gs.linkY < 111) return ['down'];
          if (gs.linkX < 58) {
            if (gs.linkX >= 50) {
              const landingBusy = gs.entities.some(
                (e) => e.type === 0x99 && (e.status === 5 || e.status === 4) &&
                  e.x >= 60 && e.x <= 104 && e.y >= 94
              );
              if (landingBusy) return gs.linkX > 50 ? ['left'] : [];
            }
            return ['right'];
          }
          const landingBusy = gs.entities.some(
            (e) => e.type === 0x99 && (e.status === 5 || e.status === 4) &&
              e.x >= 60 && e.x <= 104 && e.y >= 94
          );
          if (landingBusy) return ['left'];
          return ['right', featherBtn];
        }
        if (gs.linkY > 50) {
          if (gs.linkZ > 0) return gs.linkY >= 104 ? ['right'] : ['up'];
          if (gs.linkY >= 96 && gs.linkX < 134) return ['right'];
          if (gs.linkY > 77) return ['up'];
          return ['up', featherBtn];
        }
        if (gs.linkY > 34) return ['up'];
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
        if (gs.linkTy >= 5 && gs.tiles[4 * 10 + 5] === 0xa7) {
          return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 5, 5, 'up'));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 2 }));
      }
      if (r === 0x69) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (!d4Flag(gs, 0x69, 0x10)) {
          const fight = combatClearExplicit(bot, gs, new Set([0x1b, 0x1c]), activePulse);
          if (fight) return fight;
        }
        if (gs.smallKeys > 0 || !doorShut(bot, gs, 4, 0)) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
      }
      // Segment C: Cue Ball (0x64) -> 0x61 -> Flippers (0x60)
      if (r === 0x64) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const boss = bot._findEntity(gs, CUE_BALL);
        if (boss) {
          // Jump across the southern lane and slash after the charge passes.
          const swordBtn = bot._itemButton(gs, ITEM.SWORD);
          const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
          const dx = boss.x - gs.linkX;
          const previousX = bot._d4CueBallX;
          bot._d4CueBallX = boss.x;
          if (boss.state === 1) {
            if (Math.abs(dx) >= 44) return [];
            const retreat = [dx > 0 ? 'left' : 'right'];
            if (gs.linkZ === 0 && Math.abs(dx) < 24) retreat.push(featherBtn);
            return retreat;
          }
          if (boss.y >= 99 && Math.abs(boss.y - gs.linkY) <= 8 && Math.abs(dx) <= 25) {
            const approaching = dx * (boss.x - previousX) < 0;
            if (approaching && gs.linkZ === 0 && Math.abs(dx) <= 20) return [featherBtn];
            if (!approaching && Math.abs(dx) >= 5 && Math.abs(dx) <= 21) {
              const slash = bot._pulse(swordBtn, 2, 10) || (activePulse === swordBtn ? swordBtn : null);
              const facing = gs.linkDir === (dx > 0 ? 0 : 1);
              return [facing ? null : dx > 0 ? 'right' : 'left', slash].filter(Boolean);
            }
            return [];
          }
          const move = [];
          bot._steerTowardPixel(gs, 80, 104, move);
          return move;
        }
        const heal = findHealPickup(bot, gs);
        if (heal) return walkToEntity(bot, gs, heal);
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
      }
      if (r === 0x61) {
        const eq = equipPair(bot, gs, ITEM.BRACELET, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const lever = bot._findEntity(gs, 0x69);
        if (!lever) return ['left'];
        const braceletBtn = bot._itemButton(gs, ITEM.BRACELET);
        if (!bot._d4LeverCrossing) {
          if (lever.y >= 51) {
            bot._d4LeverCrossing = true;
            return [];
          }
          if (gs.linkBlocked && gs.linkAnim >= 54 && gs.linkAnim <= 61) return ['down', braceletBtn];
          if (gs.linkY > 98 && gs.linkX < 114) return ['up'];
          if (gs.linkX < 118) return ['right'];
          if (gs.linkX > 122) return ['left'];
          return ['up', braceletBtn];
        }
        const upperBlock = bot._findEntity(gs, 0x46);
        if (upperBlock && upperBlock.y >= 61 && gs.linkX > 34) {
          bot._d4LeverCrossing = false;
          return [];
        }
        if (gs.linkY < 55 && gs.linkX > 31 && gs.linkX < 51) return ['right'];
        if (gs.linkX > 49 && gs.linkY < 63) return ['down'];
        if (gs.linkX < 43 && gs.linkX > 31 && gs.linkY < 70) return ['down'];
        const spark = bot._findEntity(gs, 0x16);
        if (spark && gs.linkZ === 0 && spark.x < gs.linkX && gs.linkX - spark.x < 23 && Math.abs(gs.linkY - spark.y) < 15) {
          return ['left', bot._itemButton(gs, ITEM.ROCS_FEATHER)];
        }
        return ['left'];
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
