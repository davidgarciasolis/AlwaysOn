(function (global) {
  'use strict';

  const Bot = global.AlwaysOnBot;
  if (!Bot || typeof Bot.registerChapter !== 'function') return;
  const { ITEM, ENTITY } = Bot;
  const OPP_DIR = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const LINK_DIR_OPP = ['left', 'right', 'down', 'up']; // linkDir: 0=right, 1=left, 2=up, 3=down
  const GENIE_BOTTLE = 0;
  const GENIE_BODY = 1;
  const GENIE_FIREBALL = 4;

  function sidestepHinox(gs, hinox) {
    // The grab checks both axes, so prefer the route with the widest gap on either axis.
    const moves = [
      ['left'], ['right'], ['up'], ['down'],
      ['left', 'up'], ['left', 'down'], ['right', 'up'], ['right', 'down'],
    ];
    let best = [];
    let bestClearance = -Infinity;
    for (const buttons of moves) {
      const dx = +buttons.includes('right') - +buttons.includes('left');
      const dy = +buttons.includes('down') - +buttons.includes('up');
      let clearance = Infinity;
      for (let t = 4; t <= 28; t += 4) {
        const x = Math.max(30, Math.min(130, gs.linkX + dx * t));
        const y = Math.max(36, Math.min(96, gs.linkY + dy * t));
        const hx = Math.max(22, Math.min(138, hinox.x + hinox.vx * t));
        const hy = Math.max(26, Math.min(116, hinox.y + hinox.vy * t));
        clearance = Math.min(clearance, Math.max(Math.abs(x - hx), Math.abs(y - hy)));
      }
      if (clearance > bestClearance) {
        bestClearance = clearance;
        best = buttons;
      }
    }
    return best;
  }

  function dodgeGenieFireball(gs, margin = 17) {
    const fireballs = gs.entities.filter((e) => e.type === ENTITY.GENIE && e.role === GENIE_FIREBALL &&
      Math.hypot(e.x - gs.linkX, e.y - gs.linkY) < 44);
    if (!fireballs.length) return null;

    const clearance = (dx, dy) => {
      let closest = Infinity;
      for (const fireball of fireballs) {
        for (let t = 3; t <= 15; t += 3) {
          const x = Math.max(19, Math.min(140, gs.linkX + dx * t));
          const y = Math.max(28, Math.min(118, gs.linkY + dy * t));
          closest = Math.min(closest, Math.hypot(x - fireball.x - fireball.vx * t, y - fireball.y - fireball.vy * t));
        }
      }
      return closest;
    };
    if (clearance(0, 0) >= margin) return null;
    const moves = [['left', -1.25, 0], ['right', 1.25, 0], ['up', 0, -1.25], ['down', 0, 1.25]];
    let best = null;
    let bestClearance = 0;
    for (const [dir, dx, dy] of moves) {
      const score = clearance(dx, dy);
      if (score > bestClearance) {
        best = dir;
        bestClearance = score;
      }
    }
    return best;
  }

  function roomStatus(gs, room) {
    return gs.d2Status ? gs.d2Status[room - 0x20] : 0;
  }

  function roomCleared(gs, room) {
    return (roomStatus(gs, room) & 0x10) !== 0;
  }

  function doorShut(bot, gs, tx, ty) {
    const phys = bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]);
    return phys !== 0x00 && !(phys >= 0x70 && phys <= 0x7f);
  }

  function hopIfHazard(bot, gs, btns) {
    if (!btns || !btns.length || gs.linkZ !== 0) return btns;
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
    if (!featherBtn || btns.includes(featherBtn)) return btns;
    const hazard = gs.entities.some(
      (e) =>
        (e.type === 0x16 || e.type === 0x17 || e.type === 0x27 || e.type === 0x2c) &&
        Math.hypot(e.x - gs.linkX, e.y - gs.linkY) < 24
    );
    if (!hazard) return btns;
    const dx = btns.includes('right') ? 16 : btns.includes('left') ? -16 : 0;
    const dy = btns.includes('down') ? 16 : btns.includes('up') ? -16 : 0;
    const atx = Math.max(0, Math.min(9, Math.floor((gs.linkX + dx) / 16)));
    const aty = Math.max(0, Math.min(7, Math.floor(Math.max(0, gs.linkY + dy - 8) / 16)));
    const aheadPhys = bot._getTilePhysics(gs, gs.tiles[aty * 10 + atx]);
    if (aheadPhys === 0x50 || aheadPhys === 0x51) return btns;
    return [...btns, featherBtn];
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

  function grabSafePickup(bot, gs, hasFeather) {
    const nav = (tx, ty) =>
      hasFeather
        ? bot._navigateWithFeather(gs, tx, ty, { avoidEntities: false, noSlash: true })
        : bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: true });

    const inst = bot._findEntity(gs, ENTITY.INSTRUMENT);
    if (inst) {
      const dx = inst.x - gs.linkX;
      const dy = inst.y - gs.linkY;
      if (Math.abs(dx) <= 16 && Math.abs(dy) <= 16) {
        if (Math.abs(dx) > 2) return [dx < 0 ? 'left' : 'right'];
        if (Math.abs(dy) > 2) return [dy < 0 ? 'up' : 'down'];
        return [];
      }
      return nav(Math.max(0, Math.min(9, Math.floor(inst.x / 16))), Math.max(0, Math.min(7, Math.floor(Math.max(0, inst.y - 8) / 16))));
    }
    const hc = bot._findEntity(gs, ENTITY.HEART_CONTAINER);
    if (hc) {
      return nav(Math.max(0, Math.min(9, Math.floor(hc.x / 16))), Math.max(0, Math.min(7, Math.floor(Math.max(0, hc.y - 8) / 16))));
    }
    const keyDrop = bot._findEntity(gs, ENTITY.KEY_DROP);
    if (keyDrop) {
      return nav(
        Math.max(0, Math.min(9, Math.floor(keyDrop.x / 16))),
        Math.max(0, Math.min(7, Math.floor(Math.max(0, keyDrop.y - 8) / 16)))
      );
    }
    if (gs.health < gs.maxHearts * 8) {
      for (let i = 0; i < gs.entities.length; i += 1) {
        const e = gs.entities[i];
        if (e.type !== ENTITY.FAIRY && e.type !== ENTITY.HEART) continue;
        const tx = Math.max(0, Math.min(9, Math.floor(e.x / 16)));
        const ty = Math.max(0, Math.min(7, Math.floor(Math.max(0, e.y - 8) / 16)));
        const phys = bot._getTilePhysics(gs, gs.tiles[ty * 10 + tx]);
        if (phys !== 0x00) continue;
        if (bot._findPath(gs, tx, ty, { allowPitJump: hasFeather, avoidEntities: false })) {
          return nav(tx, ty);
        }
      }
    }
    return null;
  }

  function lightTorch(bot, gs, tx, ty) {
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.MAGIC_POWDER);
    if (eq) return eq;
    const powderBtn = bot._itemButton(gs, ITEM.MAGIC_POWDER) || 'b';

    const adj = [
      { tx, ty: ty + 1, face: 'up' },
      { tx, ty: ty - 1, face: 'down' },
      { tx: tx - 1, ty, face: 'right' },
      { tx: tx + 1, ty, face: 'left' },
    ];
    let stand = null;
    for (let i = 0; i < adj.length; i += 1) {
      const a = adj[i];
      if (a.tx < 0 || a.tx > 9 || a.ty < 0 || a.ty > 7) continue;
      if (bot._getTilePhysics(gs, gs.tiles[a.ty * 10 + a.tx]) !== 0x00) continue;
      const p = bot._findPath(gs, a.tx, a.ty, { avoidEntities: false });
      if (p) {
        stand = a;
        break;
      }
    }
    if (!stand) {
      stand = adj[0];
    }
    const sx = stand.tx * 16 + 8;
    const sy = stand.ty * 16 + 16;
    if (Math.hypot(gs.linkX - sx, gs.linkY - sy) <= 6) {
      const p = bot._pulse(powderBtn, 3, 14);
      return p ? [stand.face, p] : [stand.face];
    }
    return bot._handleStallRecovery(gs, bot._navigateToTile(gs, stand.tx, stand.ty, { avoidEntities: false, noSlash: true }));
  }

  function liftAndThrowPot(bot, gs, potTx, potTy, throwTargetX, throwTargetY, throwDir, throwStand) {
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BRACELET);
    if (eq) return eq;
    const braceletBtn = bot._itemButton(gs, ITEM.BRACELET) || 'b';

    // Mid-lift animation (gs.carrying === 55) or final frame of lift (linkBlocked !== 0): wait with B released
    if (gs.carrying > 1 || (gs.carrying === 1 && gs.linkBlocked !== 0)) {
      bot._d2Pull = null;
      return [];
    }

    // Carrying overhead and ready to walk / throw (gs.carrying === 1 && gs.linkBlocked === 0)
    if (gs.carrying === 1) {
      bot._d2Pull = null;
      if (throwStand) {
        const stx = throwStand.tx * 16 + 8;
        const sty = throwStand.ty * 16 + 16;
        if (Math.hypot(gs.linkX - stx, gs.linkY - sty) <= 7) {
          const dir = throwDir || 'down';
          const p = bot._pulse(braceletBtn, 4, 12);
          return p ? [dir, p] : [dir];
        }
        return bot._handleStallRecovery(
          gs,
          bot._navigateToTile(gs, throwStand.tx, throwStand.ty, { avoidEntities: false, noSlash: true })
        );
      }
      if (throwTargetX != null && throwTargetY != null) {
        const dx = throwTargetX - gs.linkX;
        const dy = throwTargetY - gs.linkY;
        const dist = Math.hypot(dx, dy);
        if (dist <= 52 && (Math.abs(dx) <= 12 || Math.abs(dy) <= 12)) {
          const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          const p = bot._pulse(braceletBtn, 4, 12);
          return p ? [face, p] : [face];
        }
        const tx = Math.max(1, Math.min(8, Math.floor(throwTargetX / 16)));
        const ty = Math.max(1, Math.min(6, Math.floor(Math.max(0, throwTargetY - 8) / 16)));
        return bot._handleStallRecovery(
          gs,
          bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: true, allowGoalSolid: true })
        );
      }
      const p = bot._pulse(braceletBtn, 4, 12);
      if (p) return throwDir ? [throwDir, p] : [p];
      return throwDir ? [throwDir] : [];
    }

    if (gs.tiles[potTy * 10 + potTx] !== 0x20) return null;

    const adj = [
      { tx: potTx, ty: potTy + 1, face: 'up' },
      { tx: potTx + 1, ty: potTy, face: 'left' },
      { tx: potTx - 1, ty: potTy, face: 'right' },
      { tx: potTx, ty: potTy - 1, face: 'down' },
    ];
    let stand = null;
    let bestLen = 1e9;
    for (let i = 0; i < adj.length; i += 1) {
      const a = adj[i];
      if (a.tx < 0 || a.tx > 9 || a.ty < 0 || a.ty > 7) continue;
      if (bot._getTilePhysics(gs, gs.tiles[a.ty * 10 + a.tx]) !== 0x00) continue;
      const p = bot._findPath(gs, a.tx, a.ty, { avoidEntities: false });
      if (p && p.length < bestLen) {
        bestLen = p.length;
        stand = a;
      }
    }
    if (!stand) return null;

    if (bot._d2Pull && bot._d2Pull.room === gs.mapRoom && bot.frame < bot._d2Pull.until && gs.linkBlocked === 1) {
      return [bot._d2Pull.dir, braceletBtn];
    }
    if (gs.linkBlocked === 1 && gs.linkAnim >= 54 && gs.linkAnim <= 61) {
      const pullDir = LINK_DIR_OPP[gs.linkDir] || OPP_DIR[stand.face];
      bot._d2Pull = { room: gs.mapRoom, dir: pullDir, until: bot.frame + 16 };
      return [pullDir, braceletBtn];
    }
    bot._d2Pull = null;

    const sx = stand.tx * 16 + 8;
    const sy = stand.ty * 16 + 16;
    if (Math.abs(gs.linkX - sx) <= 6 && Math.abs(gs.linkY - sy) <= 5) {
      return [stand.face, braceletBtn];
    }
    return bot._handleStallRecovery(gs, bot._navigateToTile(gs, stand.tx, stand.ty, { avoidEntities: false, noSlash: true }));
  }

  function findPotTile(gs, preferred, avoidTx, avoidTy) {
    if (preferred) {
      for (let i = 0; i < preferred.length; i += 1) {
        const pt = preferred[i];
        if (gs.tiles[pt.ty * 10 + pt.tx] === 0x20) return pt;
      }
    }
    let best = null;
    let bestDist = 1e9;
    for (let ty = 0; ty < 8; ty += 1) {
      for (let tx = 0; tx < 10; tx += 1) {
        if (gs.tiles[ty * 10 + tx] !== 0x20) continue;
        const d = avoidTx != null ? Math.hypot(tx - avoidTx, ty - avoidTy) : Math.hypot(tx - gs.linkTx, ty - gs.linkTy);
        if (d < bestDist) {
          bestDist = d;
          best = { tx, ty };
        }
      }
    }
    return best;
  }

  function fightShyGuys(bot, gs) {
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) {
      bot._spinHold = 0;
      return eq;
    }
    const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';

    if (bot._spinReleaseFrames > 0) {
      bot._spinReleaseFrames -= 1;
      bot._spinHold = 0;
      return [];
    }

    let best = null;
    let bestDist = 1e9;
    for (let i = 0; i < gs.entities.length; i += 1) {
      const e = gs.entities[i];
      if (e.type !== ENTITY.SHY_GUY) continue;
      const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    if (!best) {
      bot._spinHold = 0;
      return null;
    }

    if (bot._spinHold >= 45 && bestDist <= 26) {
      bot._spinReleaseFrames = 2;
      bot._spinHold = 0;
      return [];
    }

    const etx = Math.max(1, Math.min(8, Math.floor(best.x / 16)));
    const ety = Math.max(1, Math.min(6, Math.floor(Math.max(0, best.y - 8) / 16)));
    const nav = bot._navigateToTile(gs, etx, ety, { avoidEntities: false, noSlash: true });
    bot._spinHold = (bot._spinHold || 0) + 1;
    return nav.includes(swordBtn) ? nav : [...nav, swordBtn];
  }

  function handleSideScrollD2(bot, gs) {
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
    if ((bot._ssJumpHold || 0) > 0) {
      bot._ssJumpHold -= 1;
      if (bot._ssJumpHold === 0) bot._ssJumpCool = 6;
    } else if ((bot._ssJumpCool || 0) > 0) {
      bot._ssJumpCool -= 1;
    }
    const trigJump = (hold = 20) => {
      if ((bot._ssJumpHold || 0) === 0 && (bot._ssJumpCool || 0) === 0) {
        bot._ssJumpHold = hold;
      }
    };
    const withJump = (btns) => {
      if ((bot._ssJumpHold || 0) > 0 && featherBtn) {
        return btns.includes(featherBtn) ? btns : [...btns, featherBtn];
      }
      return btns;
    };
    const jumpThreat = (types, range) => {
      if (!featherBtn) return;
      const danger = gs.entities.some(
        (e) => types.has(e.type) && Math.abs(e.x - gs.linkX) < range && Math.abs(e.y - gs.linkY) < 28
      );
      if (danger) trigJump(18);
    };

    if (gs.mapRoom === 0x3f) {
      const plat = bot._findEntity(gs, 0xa3);
      if (gs.linkX >= 122 && gs.linkY < 86) return ['down'];
      if (gs.linkX >= 120) {
        if (plat && plat.x >= 96) {
          return featherBtn && gs.linkZ === 0 ? ['left', featherBtn] : ['left'];
        }
        return gs.linkX < 126 ? ['right'] : [];
      }
      if (gs.linkX <= 34) return ['left'];
      if (gs.linkX <= 54) {
        return featherBtn && gs.linkZ === 0 ? ['left', featherBtn] : ['left'];
      }
      if (plat) {
        if (gs.linkX < plat.x - 3) return ['right'];
        if (gs.linkX > plat.x + 3) return ['left'];
        return [];
      }
      return ['left'];
    }
    if (gs.mapRoom === 0x3e) {
      const thwomp = bot._findEntity(gs, 0xa4);
      if (gs.linkX <= 32 && gs.linkY <= 60) {
        if (gs.linkX < 21) return ['right'];
        if (gs.linkX > 27) return ['left'];
        return ['up'];
      }
      if (gs.linkX >= 122) {
        if (gs.linkX <= 134 && featherBtn && gs.linkZ === 0) {
          return ['left', featherBtn];
        }
        return ['left'];
      }
      if (gs.linkX >= 80 && gs.linkX < 122) {
        if (thwomp && thwomp.y >= 68) {
          return gs.linkX <= 90 && featherBtn && gs.linkZ === 0 ? ['left', featherBtn] : ['left'];
        }
        if (gs.linkX > 96) return ['left'];
        if (gs.linkX < 88) return ['right'];
        return [];
      }
      if (gs.linkY <= 56) {
        return featherBtn && gs.linkZ === 0 ? ['left', featherBtn] : ['left'];
      }
      if (thwomp) {
        if (gs.linkX < thwomp.x - 3) return ['right'];
        if (gs.linkX > thwomp.x + 3) return ['left'];
        return [];
      }
      return ['left'];
    }
    if (gs.mapRoom === 0x3b) {
      if (gs.linkX >= 124 && gs.linkY < 60) return ['down'];
      jumpThreat(new Set([0xd6, 0xa5]), 32);
      return withJump(['left']);
    }
    if (gs.mapRoom === 0x3a) {
      const platform = bot._findEntity(gs, 0xa5);
      const pot = bot._findEntity(gs, 0xd6);
      const bracelet = bot._itemButton(gs, ITEM.BRACELET);

      if (gs.linkX <= 30) {
        if (gs.linkX < 21) return ['right'];
        if (gs.linkX > 27) return ['left'];
        return ['up'];
      }

      if (gs.carrying > 1 || (gs.carrying === 1 && gs.linkBlocked !== 0)) return [];
      if (gs.carrying === 0 && pot) {
        if (gs.linkBlocked === 1 && gs.linkAnim >= 54 && gs.linkAnim <= 61) {
          return [LINK_DIR_OPP[gs.linkDir], bracelet];
        }
        if (gs.linkX < pot.x + 12) return ['right'];
        if (gs.linkX > pot.x + 16) return ['left'];
        return ['left', bracelet];
      }

      // Climb with the pot, then stay on the platform until it clears the wall below.
      if (gs.linkY > 64 && gs.linkX >= 100) {
        if (gs.linkX < 133) return ['right'];
        if (gs.linkX > 139) return ['left'];
        return ['up'];
      }
      if (gs.linkY >= 86 || !platform || gs.linkX > platform.x + 2) return ['left'];
      return [];
    }
    if (gs.mapRoom === 0x3c) {
      if (gs.linkX <= 30 && gs.linkY > 98) {
        if (gs.linkX < 21) return ['right'];
        if (gs.linkX > 27) return ['left'];
        return ['up'];
      }
      const p1 = gs.entities.find((e) => e.type === 0xa2 && Math.abs(e.x - 56) < 16);
      const p2 = gs.entities.find((e) => e.type === 0xa2 && Math.abs(e.x - 120) < 16);
      const g = gs.entities.find((e) => e.type === 0x9f);
      if (gs.linkY <= 68 && gs.linkX >= 138) {
        return ['right'];
      }
      // On top of pipe (7,5)
      if (gs.linkX >= 110 && gs.linkX <= 130 && gs.linkY >= 78 && gs.linkY <= 82) {
        if (gs.linkX < 124) return ['right'];
        trigJump(20);
        return withJump(['right']);
      }
      if (gs.linkX >= 110 && gs.linkX <= 145 && gs.linkY < 80) {
        return withJump(['right']);
      }
      if (gs.linkX >= 130 && gs.linkY >= 90) {
        if (p2 && p2.y < 90) return gs.linkX < 138 ? ['right'] : [];
        if (gs.linkX <= 136) {
          trigJump(20);
          return withJump(['left']);
        }
        return withJump(['left']);
      }
      if (gs.linkX >= 92 && gs.linkX < 112 && gs.linkY >= 94) {
        if (p2 && p2.y < 90) return gs.linkX > 100 ? ['left'] : [];
        if (gs.linkX >= 102) {
          trigJump(20);
          return withJump(['right']);
        }
        return withJump(['right']);
      }
      if (gs.linkX >= 34 && gs.linkX < 48 && gs.linkY >= 94) {
        if (p1 && p1.y < 90) return gs.linkX > 38 ? ['left'] : [];
        if (gs.linkX >= 40) {
          trigJump(20);
          return withJump(['right']);
        }
        return withJump(['right']);
      }
      // Match task-1667: only jump Goomba when grounded (y=96), never interrupt jump over pipe (3,5)
      if (gs.linkX >= 60 && gs.linkX <= 92 && gs.linkY === 96 && g && g.x > gs.linkX && g.x - gs.linkX < 24) {
        trigJump(20);
        return withJump(['right']);
      }
      return withJump(['right']);
    }
    if (gs.mapRoom === 0x3d) {
      const p = gs.entities.find((e) => e.type === 0xa2);
      if (p && p.y <= 72) bot._ssPiranhaSeenUp = true;
      if (gs.linkX <= 62 && gs.linkY >= 94) {
        if (gs.linkX <= 26 && gs.linkY >= 108) trigJump(20);
        return withJump(['left']);
      }
      if (gs.linkX >= 128 && gs.linkY >= 90) {
        if (gs.linkX < 134) return ['right'];
        if (gs.linkX > 138) return ['left'];
        return ['down'];
      }
      if (gs.linkX >= 94 && gs.linkX < 128 && gs.linkY < 94) {
        if (gs.linkX < 118) return ['right'];
        if (gs.linkX > 122) return ['left'];
        return ['down'];
      }
      if (gs.linkX >= 60 && gs.linkX <= 82 && gs.linkY >= 78 && gs.linkY <= 82) {
        if (gs.linkX < 74) return ['right'];
        trigJump(20);
        return withJump(['right']);
      }
      if (gs.linkX <= 36 && gs.linkY <= 68) {
        if (gs.linkX < 24) return ['right'];
        if (p && (!bot._ssPiranhaSeenUp || p.y < 90)) {
          return gs.linkX > 26 ? ['left'] : [];
        }
        trigJump(22);
        return withJump(['right']);
      }
      if (gs.linkX >= 80 && gs.linkX < 128 && gs.linkY >= 104) {
        if (gs.linkX >= 100 && gs.linkY >= 110) trigJump(20);
        return withJump(['right']);
      }
      return withJump(['right']);
    }
    return ['left'];
  }

  function handleBottleGrotto(bot, gs) {
    const r = gs.mapRoom;
    const hasFeather = bot._hasItem(gs, ITEM.ROCS_FEATHER);

    if (bot._d2LastRoom !== r) {
      bot._d2LastRoom = r;
      bot._spinHold = 0;
      bot._spinReleaseFrames = 0;
      bot._ssJumpHold = 0;
      bot._ssJumpCool = 0;
      bot._ssPiranhaSeenUp = false;
      bot._geniePatrol = 'right';
      bot._hinoxDodge = null;
      bot._hinoxLowHealth = r === 0x28 && bot._conserveD2Health && gs.health <= 16;
    }

    // Immediate safe pickups (never try to walk under unlifted 0x20 pots)
    const pickup = grabSafePickup(bot, gs, hasFeather);
    if (pickup) return bot._handleStallRecovery(gs, pickup);

    if (gs.isSideScroll) {
      const itemB = r === 0x3a ? ITEM.BRACELET : ITEM.ROCS_FEATHER;
      const eq = equipPair(bot, gs, ITEM.SWORD, itemB);
      if (eq) return eq;
      return handleSideScrollD2(bot, gs);
    }

    // 0x36: Entrance -> North to 0x31
    if (r === 0x36) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    // 0x31: Light two torches (4,3) and (5,3) with Magic Powder to open East door -> 0x32
    if (r === 0x31) {
      if (doorShut(bot, gs, 9, 3)) {
        if (gs.tiles[3 * 10 + 4] === 0xab) return lightTorch(bot, gs, 4, 3);
        if (gs.tiles[3 * 10 + 5] === 0xab) return lightTorch(bot, gs, 5, 3);
        return [];
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
    }

    // 0x32: Stalfos -> Small Key drop -> East to 0x33
    if (r === 0x32) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (!roomCleared(gs, 0x32)) {
        const fight = bot._combatClearRoom(gs, {
          targetTypes: new Set([ENTITY.STALFOS_EV, ENTITY.STALFOS_AGG]),
          attackRange: 26,
        });
        if (fight) return bot._handleStallRecovery(gs, fight);
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
    }

    // 0x33: Hit crystal switch 0x66 to lower 0xdc at y=6 -> South to 0x38
    if (r === 0x33) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.crystalSwitch === 0) {
        const sw = bot._findEntity(gs, 0x66);
        if (sw) {
          const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
          const dx = sw.x - gs.linkX;
          const dy = sw.y - gs.linkY;
          if (Math.hypot(dx, dy) <= 22) {
            const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            const slash = bot._pulse(swordBtn, 3, 10);
            return slash ? [face, slash] : [face];
          }
          const stx = gs.linkTx >= 5 ? 5 : 4;
          const sty = gs.linkTy <= 2 ? 2 : 3;
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, stx, sty, { avoidEntities: false, noSlash: true }));
        }
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
    }

    // 0x38: Diagonal spin-attack crystal switch 0x66@(5,4) from (6,3), open Small Key #2 chest (3,4) -> East to 0x39
    if (r === 0x38) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) {
        bot._spinHold = 0;
        return eq;
      }
      if (gs.crystalSwitch !== 0) {
        const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
        if (gs.linkTx !== 6 || gs.linkTy !== 3) {
          bot._spinHold = 0;
          bot._spinReleaseFrames = 0;
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 6, 3, { avoidEntities: false, noSlash: true }));
        }
        if (gs.linkX > 101 || gs.linkY < 63) {
          bot._spinHold = 0;
          bot._spinReleaseFrames = 0;
          const out = [];
          if (gs.linkX > 100) out.push('left');
          if (gs.linkY < 64) out.push('down');
          return out;
        }
        if (bot._spinReleaseFrames > 0) {
          bot._spinReleaseFrames -= 1;
          bot._spinHold = 0;
          return [];
        }
        if ((bot._spinHold || 0) >= 64) {
          bot._spinReleaseFrames = 4;
          bot._spinHold = 0;
          return [];
        }
        bot._spinHold = (bot._spinHold || 0) + 1;
        return bot._spinHold <= 2 ? ['down', swordBtn] : [swordBtn];
      }
      bot._spinHold = 0;
      if (!roomCleared(gs, 0x38)) {
        const chest = bot._findChestTile(gs) || { tx: 3, ty: 4 };
        return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
    }

    // 0x39: Keep crystalSwitch === 0 (avoid 0x66@(8,6)) -> North to 0x34
    if (r === 0x39) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4, allowPitJump: true }));
    }

    // 0x34: Entered from 0x39 south with Small Key #2 -> skip Shy Guys, straight East to 0x35
    if (r === 0x34) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.linkTx <= 2 && gs.tiles[3 * 10 + 3] === 0xa6) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
    }

    // 0x35: Unlock North door (7,0)/(8,0) centered at x=128 with Small Key #1 -> 0x2f
    if (r === 0x35) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.linkTy <= 1 && gs.linkX >= 104 && gs.linkX <= 152) {
        if (Math.abs(gs.linkX - 128) <= 3) return ['up'];
        return [gs.linkX < 128 ? 'right' : 'left'];
      }
      return bot._handleStallRecovery(gs, hopIfHazard(bot, gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 7 })));
    }

    // 0x2f: Push blocks (6,3)->left / (3,3)->right to reveal stairs 0xbf -> 2D 0x3f
    if (r === 0x2f) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      const stairs = bot._findStairsTile(gs);
      if (stairs) {
        return bot._handleStallRecovery(gs, hopIfHazard(bot, gs, bot._enterStairs(gs, stairs)));
      }
      if (gs.tiles[3 * 10 + 6] === 0xa7) {
        return bot._pushBlockFrom(gs, 7, 3, 'left');
      }
      if (gs.tiles[3 * 10 + 3] === 0xa7) {
        return bot._pushBlockFrom(gs, 2, 3, 'right');
      }
      return bot._handleStallRecovery(
        gs,
        hopIfHazard(bot, gs, bot._navigateToTile(gs, 8, 1, { avoidEntities: false, noSlash: true }))
      );
    }

    // 0x2c: Exit North (4,0) -> 0x28
    if (r === 0x2c) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4, allowPitJump: true }));
    }

    // 0x28: Hinox miniboss (0x89) -> East to 0x29
    if (r === 0x28) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      const hinox = bot._findEntity(gs, ENTITY.HINOX);
      if (hinox) {
        const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
        const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        const bombRange = bot._hinoxLowHealth ? 34 : 28;
        const bomb = gs.entities.find((e) => e.type === 0x02 && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) < bombRange);
        if (bomb) {
          const awayX = gs.linkX >= bomb.x ? 'right' : 'left';
          const awayY = gs.linkY >= bomb.y ? 'down' : 'up';
          if (bot._hinoxLowHealth) {
            const canMoveX = awayX === 'right' ? gs.linkX < 125 : gs.linkX > 35;
            const canMoveY = awayY === 'down' ? gs.linkY < 96 : gs.linkY > 36;
            if (canMoveX && canMoveY) return [awayX, awayY];
            if (canMoveX) return [awayX];
            if (canMoveY) return [awayY];
            return [gs.linkX > 80 ? 'left' : 'right'];
          }
          const out = Math.abs(gs.linkX - bomb.x) >= Math.abs(gs.linkY - bomb.y) ? [awayX] : [awayY];
          if (featherBtn && gs.linkZ === 0) out.push(featherBtn);
          return out;
        }
        const dx = hinox.x - gs.linkX;
        const dy = hinox.y - gs.linkY;
        const dist = Math.hypot(dx, dy);
        if (bot._hinoxLowHealth && hinox.state === 3) {
          bot._hinoxDodge ??= sidestepHinox(gs, hinox);
          return bot._hinoxDodge;
        }
        bot._hinoxDodge = null;
        if (bot._hinoxLowHealth && hinox.state === 2) {
          if (dist >= 70) return [];
          const awayX = dx > 0 ? 'left' : 'right';
          const awayY = dy > 0 ? 'up' : 'down';
          const canMoveX = dx > 0 ? gs.linkX > 30 : gs.linkX < 130;
          const canMoveY = dy > 0 ? gs.linkY > 36 : gs.linkY < 96;
          if (canMoveX && canMoveY) return [awayX, awayY];
          if (canMoveX) return [awayX];
          return canMoveY ? [awayY] : [];
        }
        if (dist < 18) {
          const perp = Math.abs(dx) >= Math.abs(dy) ? (gs.linkY >= 72 ? 'up' : 'down') : (gs.linkX >= 80 ? 'left' : 'right');
          const slash = bot._pulse(swordBtn, 3, 9);
          return slash ? [perp, slash] : [perp];
        }
        if (dist <= 28) {
          const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          const slash = bot._pulse(swordBtn, 3, 9);
          return slash ? [face, slash] : [face];
        }
        const htx = Math.max(1, Math.min(8, Math.floor(hinox.x / 16)));
        const hty = Math.max(1, Math.min(6, Math.floor(Math.max(0, hinox.y - 8) / 16)));
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, htx, hty, { avoidEntities: false, noSlash: true }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 5 }));
    }

    // 0x29: North (7,0) -> 0x26 before Key #3; after Bracelet + Key #3 lift pot (5,2) -> stairs (4,4)=0xcb -> 2D 0x3c
    if (r === 0x29) {
      if (gs.braceletLevel >= 1 && roomCleared(gs, 0x22)) {
        if (gs.carrying > 0) {
          return liftAndThrowPot(bot, gs, 5, 2, null, null, 'up');
        }
        if (gs.tiles[2 * 10 + 5] === 0x20) {
          if (gs.linkTx >= 6) {
            const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
            if (eq) return eq;
            return bot._handleStallRecovery(gs, bot._navigateWithFeather(gs, 5, 1, { avoidEntities: false, noSlash: true }));
          }
          return liftAndThrowPot(bot, gs, 5, 2, null, null, 'up');
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 4, ty: 4 }));
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 7, allowPitJump: true }));
    }

    // 0x26: North (4,0) -> 0x21 before Key #3; South (7,7) -> 0x29 after Bracelet + Key #3
    if (r === 0x26) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.braceletLevel >= 1 && roomCleared(gs, 0x22)) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 7, allowPitJump: true }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4, allowPitJump: true }));
    }

    // 0x21: West to 0x20 (if no Bracelet), South to 0x26 (after Key #3), else lift (6,1),(7,1),(8,1) pots -> East lane 1 to 0x22
    if (r === 0x21) {
      if (gs.braceletLevel === 0) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      if (roomCleared(gs, 0x22)) {
        if (gs.carrying > 0) {
          const t = liftAndThrowPot(bot, gs, 8, 1, null, null, 'left');
          if (t) return t;
        }
        if (!bot._findPath(gs, 4, 7, { avoidEntities: false })) {
          const returnBlockers = [{ tx: 8, ty: 1 }, { tx: 7, ty: 1 }, { tx: 6, ty: 1 }, { tx: 8, ty: 2 }];
          for (let i = 0; i < returnBlockers.length; i += 1) {
            const p = returnBlockers[i];
            if (gs.tiles[p.ty * 10 + p.tx] === 0x20) {
              const lift = liftAndThrowPot(bot, gs, p.tx, p.ty, null, null, p.ty === 2 ? 'down' : 'left');
              if (lift) return lift;
            }
          }
        }
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
      }
      if (gs.carrying > 0) {
        const t = liftAndThrowPot(bot, gs, 8, 1, null, null, 'left');
        if (t) return t;
      }
      const blockers = [{ tx: 6, ty: 1 }, { tx: 7, ty: 1 }, { tx: 8, ty: 1 }];
      for (let i = 0; i < blockers.length; i += 1) {
        const p = blockers[i];
        if (gs.tiles[p.ty * 10 + p.tx] === 0x20) {
          const lift = liftAndThrowPot(bot, gs, p.tx, p.ty, null, null, 'left');
          if (lift) return lift;
        }
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(
        gs,
        bot._exitDungeonDoor(gs, 'east', { preferredLane: 1, minLane: 1, maxLane: 2, strictLane: true })
      );
    }

    // 0x20: Light torches (2,2) & (5,6) and defeat Boo Buddies -> Power Bracelet chest (8,2) -> East to 0x21
    if (r === 0x20) {
      if (gs.braceletLevel >= 1) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
      }
      const chest = bot._findChestTile(gs);
      if (chest) {
        return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
      }
      if (gs.tiles[2 * 10 + 2] === 0xab) return lightTorch(bot, gs, 2, 2);
      if (gs.tiles[6 * 10 + 5] === 0xab) return lightTorch(bot, gs, 5, 6);
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      const fight = bot._combatClearRoom(gs, { targetTypes: new Set([ENTITY.BOO_BUDDY]), attackRange: 26 });
      if (fight) return bot._handleStallRecovery(gs, fight);
      return [];
    }

    // 0x22: Toggle crystal switch 0x66@(4,2) East to chest (7,2) (Small Key #3), then back West lane 1..2 to 0x21
    if (r === 0x22) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
      if (!roomCleared(gs, 0x22)) {
        if (gs.linkTx <= 3) {
          if (gs.crystalSwitch === 0) {
            if (gs.linkTx === 3 && gs.linkTy === 3) {
              if (gs.linkX >= 56 && gs.linkY <= 65) {
                const face = bot.frame % 28 < 14 ? 'up' : 'right';
                const slash = bot._pulse(swordBtn, 3, 10);
                return slash ? [face, slash] : [face];
              }
              return ['right', 'up'];
            }
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 3, 3, { avoidEntities: false, noSlash: true }));
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 3, { avoidEntities: false, noSlash: true }));
        }
        if (gs.linkTx === 4) {
          if (gs.crystalSwitch !== 0) {
            const slash = bot._pulse(swordBtn, 3, 10);
            return slash ? ['up', slash] : ['up'];
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 5, 3, { avoidEntities: false, noSlash: true }));
        }
        const chest = bot._findChestTile(gs) || { tx: 7, ty: 2 };
        return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
      }
      // Return West back to 0x21
      if (gs.linkTx >= 5) {
        if (gs.crystalSwitch === 0) {
          if (gs.linkTx === 5 && gs.linkTy === 3) {
            if (gs.linkX > 85 || gs.linkY > 62) {
              return ['left', 'up'];
            }
            const face = bot.frame % 28 < 14 ? 'up' : 'left';
            const slash = bot._pulse(swordBtn, 3, 10);
            return slash ? [face, slash] : [face];
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 5, 3, { avoidEntities: false, noSlash: true }));
        }
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 3, { avoidEntities: false, noSlash: true }));
      }
      if (gs.linkTx === 4) {
        if (gs.crystalSwitch !== 0) {
          const slash = bot._pulse(swordBtn, 3, 10);
          return slash ? ['up', slash] : ['up'];
        }
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 3, 3, { avoidEntities: false, noSlash: true }));
      }
      return bot._handleStallRecovery(
        gs,
        bot._exitDungeonDoor(gs, 'west', { preferredLane: 1, minLane: 1, maxLane: 2, strictLane: true })
      );
    }

    // 0x23: Exit East lane 6 -> 0x24
    if (r === 0x23) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 6, allowPitJump: true }));
    }

    // 0x24: South to 0x27 (for Nightmare Key), else East to 0x25
    if (r === 0x24) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.hasBossKey === 0) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 7 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
    }

    // 0x27: Kill order puzzle (Pols Voice 0x18 -> Keese 0x19 -> Moblin 0xb) -> Nightmare Key chest
    if (r === 0x27) {
      if (gs.hasBossKey > 0) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 7 }));
      }
      const chest = bot._findChestTile(gs);
      if (chest) {
        return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
      }
      const pols = bot._findEntity(gs, ENTITY.POLS_VOICE);
      const keese = bot._findEntity(gs, ENTITY.KEESE);
      const mob =
        bot._findEntity(gs, ENTITY.MOBLIN) ||
        bot._findEntity(gs, ENTITY.STALFOS_AGG) ||
        bot._findEntity(gs, ENTITY.STALFOS_EV);

      const isBlockedLine = (x1, y1, x2, y2, ex, ey) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lenSq = dx * dx + dy * dy;
        if (lenSq < 1) return false;
        const t = Math.max(0, Math.min(1, ((ex - x1) * dx + (ey - y1) * dy) / lenSq));
        const px = x1 + t * dx;
        const py = y1 + t * dy;
        return Math.hypot(ex - px, ey - py) < 14;
      };

      if (pols) {
        // Open cage first: push (4,4)=0xa7 down into (4,5), then push (5,4)=0xa7 right into (6,4)
        if (gs.carrying === 0) {
          if (gs.tiles[4 * 10 + 4] === 0xa7) {
            if (Math.abs(gs.linkX - 72) <= 5 && gs.linkY >= 56 && gs.linkY <= 74) {
              return ['down'];
            }
            return bot._handleStallRecovery(
              gs,
              bot._navigateToTile(gs, 4, 3, { avoidEntities: false, noSlash: true })
            );
          }
          if (gs.tiles[4 * 10 + 5] === 0xa7) {
            if (Math.abs(gs.linkY - 80) <= 5 && gs.linkX >= 68 && gs.linkX <= 86) {
              return ['right'];
            }
            return bot._handleStallRecovery(
              gs,
              bot._navigateToTile(gs, 4, 4, { avoidEntities: false, noSlash: true })
            );
          }
        }
        // Carrying pot: walk near Pols Voice and throw only with a clean line of sight
        if (gs.carrying > 0) {
          const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.BRACELET);
          if (eq) return eq;
          const braceletBtn = bot._itemButton(gs, ITEM.BRACELET) || 'b';
          if (gs.carrying > 1 || (gs.carrying === 1 && gs.linkBlocked !== 0)) {
            bot._d2Pull = null;
            return [];
          }
          bot._d2Pull = null;
          const dx = pols.x - gs.linkX;
          const dy = pols.y - gs.linkY;
          const dist = Math.hypot(dx, dy);
          if (dist <= 48 && (Math.abs(dx) <= 10 || Math.abs(dy) <= 10)) {
            const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            const stepX = face === 'right' ? 1 : face === 'left' ? -1 : 0;
            const stepY = face === 'down' ? 1 : face === 'up' ? -1 : 0;
            const ftx = Math.max(0, Math.min(9, gs.linkTx + stepX));
            const fty = Math.max(0, Math.min(7, gs.linkTy + stepY));
            const frontPhys = bot._getTilePhysics(gs, gs.tiles[fty * 10 + ftx]);
            const others = [mob, keese].filter(Boolean);
            const clearOfOthers = others.every((o) => !isBlockedLine(gs.linkX, gs.linkY, pols.x, pols.y, o.x, o.y));
            if (frontPhys === 0x00 && clearOfOthers) {
              const p = bot._pulse(braceletBtn, 4, 12);
              return p ? [face, p] : [face];
            }
          }
          const ptx = Math.max(1, Math.min(8, Math.floor(pols.x / 16)));
          const pty = Math.max(1, Math.min(6, Math.floor(Math.max(0, pols.y - 8) / 16)));
          return bot._handleStallRecovery(
            gs,
            bot._navigateToTile(gs, ptx, pty, { avoidEntities: false, noSlash: true, allowGoalSolid: true })
          );
        }
        // Check standability BEFORE calling liftAndThrowPot (which swaps to Bracelet!)
        const adj = [
          { tx: 0, ty: 1 },
          { tx: 1, ty: 0 },
          { tx: -1, ty: 0 },
          { tx: 0, ty: -1 },
        ];
        const candidates = [{ tx: 2, ty: 2 }, { tx: 3, ty: 1 }, { tx: 2, ty: 1 }];
        for (let i = 0; i < candidates.length; i += 1) {
          const c = candidates[i];
          if (gs.tiles[c.ty * 10 + c.tx] !== 0x20) continue;
          const reachable = adj.some((d) => {
            const ax = c.tx + d.tx;
            const ay = c.ty + d.ty;
            if (ax < 0 || ax > 9 || ay < 0 || ay > 7) return false;
            if (bot._getTilePhysics(gs, gs.tiles[ay * 10 + ax]) !== 0x00) return false;
            return !!bot._findPath(gs, ax, ay, { avoidEntities: false });
          });
          if (!reachable) continue;
          const res = liftAndThrowPot(bot, gs, c.tx, c.ty, pols.x, pols.y, null, null);
          if (res) return res;
        }
        // Respawn pots by stepping north to 0x24
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 7 }));
      }
      if (keese) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (mob && Math.hypot(mob.x - gs.linkX, mob.y - gs.linkY) < 26) {
          const awayTx = mob.x >= gs.linkX ? Math.max(1, gs.linkTx - 2) : Math.min(8, gs.linkTx + 2);
          const awayTy = mob.y >= gs.linkY ? Math.max(1, gs.linkTy - 2) : Math.min(6, gs.linkTy + 2);
          return bot._handleStallRecovery(
            gs,
            bot._navigateToTile(gs, awayTx, awayTy, { avoidEntities: false, noSlash: true })
          );
        }
        const fight = bot._combatClearRoom(gs, { targetTypes: new Set([ENTITY.KEESE]), attackRange: 26 });
        if (fight) return bot._handleStallRecovery(gs, fight);
      }
      if (mob) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const fight = bot._combatClearRoom(gs, {
          targetTypes: new Set([ENTITY.MOBLIN, ENTITY.STALFOS_AGG, ENTITY.STALFOS_EV]),
          attackRange: 26,
        });
        if (fight) return bot._handleStallRecovery(gs, fight);
      }
      // If chest didn't spawn because enemies died out of order, reset via 0x24
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 7 }));
    }

    // 0x25: 2 Pols Voices + Zol -> stairs (8,1)=0xbf -> 2D 0x3b
    if (r === 0x25) {
      const pols = bot._findEntity(gs, ENTITY.POLS_VOICE);
      if (gs.carrying > 0) {
        return pols
          ? liftAndThrowPot(bot, gs, 5, 2, pols.x, pols.y, null)
          : liftAndThrowPot(bot, gs, 5, 2, null, null, 'left');
      }
      const stairs = bot._findStairsTile(gs);
      if (stairs) {
        const path = bot._findPath(gs, stairs.tx, stairs.ty, { allowGoalSolid: true, avoidEntities: false });
        if (!path) {
          const pot = findPotTile(gs, [{ tx: 5, ty: 2 }, { tx: 5, ty: 3 }, { tx: 5, ty: 4 }, { tx: 5, ty: 5 }], 8, 1);
          if (pot) {
            return liftAndThrowPot(bot, gs, pot.tx, pot.ty, null, null, 'left');
          }
        }
        return bot._handleStallRecovery(gs, bot._enterStairs(gs, stairs));
      }
      if (pols) {
        const pot = findPotTile(gs);
        if (pot) {
          return liftAndThrowPot(bot, gs, pot.tx, pot.ty, pols.x, pols.y, null);
        }
        return [];
      }
      const zol = bot._findEntity(gs, ENTITY.ZOL);
      if (zol) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const fight = bot._combatClearRoom(gs, { targetTypes: new Set([ENTITY.ZOL]), attackRange: 26 });
        if (fight) return bot._handleStallRecovery(gs, fight);
      }
      return [];
    }

    // Cross the pit from the staircase to the two-tile boss doorway.
    if (r === 0x2d) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.linkX > 120) return ['left'];
      if (gs.linkX > 108 && gs.linkY < 112) return ['down'];
      if (gs.linkX > 82) return ['left'];
      const feather = bot._itemButton(gs, ITEM.ROCS_FEATHER);
      if (gs.linkZ === 0 && (gs.linkY >= 103 && gs.linkY <= 107 ||
        gs.linkY >= 55 && gs.linkY <= 59)) return ['up', feather];
      return ['up'];
    }

    // 0x2b: Genie boss (0x5c) -> West to 0x2a
    if (r === 0x2b) {
      const genie = gs.entities.find((e) => e.type === ENTITY.GENIE && e.role <= GENIE_BODY);
      if (genie) {
        const bottle = genie.role === GENIE_BOTTLE;
        const eq = equipPair(bot, gs, ITEM.SWORD, bottle ? ITEM.BRACELET : ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const swordBtn = bot._itemButton(gs, ITEM.SWORD);
        const braceletBtn = bot._itemButton(gs, ITEM.BRACELET);
        if (gs.carrying > 1 || (gs.carrying === 1 && gs.linkBlocked !== 0)) return [];
        if (gs.carrying === 1) {
          const wall = gs.linkX < 80 ? 'left' : 'right';
          const p = bot._pulse(braceletBtn, 4, 12);
          return p ? [wall, p] : [wall];
        }

        if (genie.status === 6) return [];
        const dodge = dodgeGenieFireball(gs, bottle ? 17 : 26);
        if (dodge) {
          if (!bottle && gs.linkZ === 0) return [dodge, bot._itemButton(gs, ITEM.ROCS_FEATHER)];
          return [dodge];
        }

        // Patrol against the first volley and leave room to sidestep the final form.
        if (!bottle && genie.state !== 4) {
          if (gs.linkY > 102) return ['up'];
          if (gs.linkY < 96) return ['down'];
          if (gs.linkX < 73) return ['right'];
          if (gs.linkX > 87) return ['left'];
          return [];
        }
        if (bottle && genie.state <= 1) {
          if (gs.linkY > 108) return ['up'];
          if (gs.linkY < 105) return ['down'];
          if (gs.linkX >= 134) bot._geniePatrol = 'left';
          if (gs.linkX <= 26) bot._geniePatrol = 'right';
          return [bot._geniePatrol];
        }

        const dx = genie.x - gs.linkX;
        const dy = genie.y - gs.linkY;
        const dist = Math.hypot(dx, dy);
        const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        if (dist <= 36) {
          if (bottle && genie.state === 2) {
            if (Math.abs(dx) > 15 || Math.abs(dy) > 15) return [face];
            const p = bot._pulse(braceletBtn, 1, 3);
            return p ? [face, p] : [face];
          }
          if (dist > 29) return [face];
          const slash = bot._pulse(swordBtn, 3, 10);
          return slash ? [face, slash] : [face];
        }
        const gtx = Math.max(1, Math.min(8, Math.floor(genie.x / 16)));
        const gty = Math.max(1, Math.min(6, Math.floor(Math.max(0, genie.y - 8) / 16)));
        return bot._navigateToTile(gs, gtx, gty, { avoidEntities: false, noSlash: true });
      }
      // The bottle disappears briefly before the final form enters.
      if (gs.entities.some((e) => e.type === ENTITY.GENIE)) return [];
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (gs.linkX > 30) return bot._navigateToTile(gs, 1, 4, { avoidEntities: false, noSlash: true });
      if (gs.linkY < 78) return ['down'];
      if (gs.linkY > 82) return ['up'];
      return ['left'];
    }

    // 0x2a: Conch Horn (handled by grabSafePickup)
    return [];
  }

  Bot.registerChapter('D2_BOTTLE_GROTTO', handleBottleGrotto);
})(typeof window !== 'undefined' ? window : globalThis);
