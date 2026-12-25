(function (global) {
  'use strict';

  const Bot = global.AlwaysOnBot;
  if (!Bot || typeof Bot.registerChapter !== 'function') return;
  const { ITEM, ENTITY } = Bot;

  function roomStatus(gs, room) {
    return gs.d1Status ? gs.d1Status[room] : 0;
  }

  function chestOpened(gs, room) {
    return (roomStatus(gs, room) & 0x10) !== 0;
  }

  function hopIfHazard(bot, gs, btns) {
    if (!btns || !btns.length || gs.linkZ !== 0) return btns;
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
    if (!featherBtn || btns.includes(featherBtn)) return btns;
    const hazard = gs.entities.some(
      (e) =>
        (e.type === 0x16 || e.type === 0x17 || e.type === 0x27 || e.type === 0x29) &&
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

  function handleSideScroll(bot, gs, hasFeather) {
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
    const swordBtn = bot._itemButton(gs, ITEM.SWORD);
    const jumpIfEnemy = () => {
      if (!featherBtn || gs.linkZ !== 0) return null;
      const danger = gs.entities.some(
        (e) => (e.type === 0x9f || e.type === 0x9e) && Math.abs(e.x - gs.linkX) < 32 && Math.abs(e.y - gs.linkY) < 24
      );
      return danger ? featherBtn : null;
    };
    const slashAhead = (dir) => {
      if (!swordBtn) return null;
      const threat = gs.entities.some((e) => {
        if (e.type !== 0x9f && e.type !== 0x9e) return false;
        const dx = e.x - gs.linkX;
        const dy = Math.abs(e.y - gs.linkY);
        if (dy >= 20) return false;
        return dir === 'right' ? dx > 0 && dx <= 28 : dx < 0 && dx >= -28;
      });
      return threat ? bot._pulse(swordBtn, 3, 10) : null;
    };

    // Moldorm pitfall recovery (0x1a -> 0x1b -> climb right ladder x=120 up to 0x0b)
    if (gs.mapRoom === 0x1a) {
      const j = jumpIfEnemy();
      return j ? ['right', j] : ['right'];
    }
    if (gs.mapRoom === 0x1b) {
      if (gs.linkX >= 114) {
        if (gs.linkX < 117) return ['right'];
        if (gs.linkX > 123) return ['left'];
        return ['up'];
      }
      const j = jumpIfEnemy();
      return j ? ['right', j] : ['right'];
    }

    // Main D1 2D passage (0x19 <-> 0x18)
    if (!hasFeather) {
      // Going from 0x03 stairs (0x19 right) -> left into 0x18 -> climb left ladder x=40 up to 0x01
      if (gs.mapRoom === 0x19) {
        if (gs.linkX >= 104 && gs.linkY < 104) return ['down'];
        if (gs.linkX <= 30 && gs.linkY > 68) {
          if (gs.linkX < 21) return ['right'];
          if (gs.linkX > 27) return ['left'];
          return ['up'];
        }
        const s = slashAhead('left');
        return s ? ['left', s] : ['left'];
      }
      if (gs.mapRoom === 0x18) {
        if (gs.linkX <= 46) {
          if (gs.linkX < 37) return ['right'];
          if (gs.linkX > 43) return ['left'];
          return ['up'];
        }
        const s = slashAhead('left');
        return s ? ['left', s] : ['left'];
      }
    } else {
      // Returning from 0x01 stairs (0x18 left) -> right into 0x19 -> climb right ladder x=120 up to 0x03
      if (gs.mapRoom === 0x18) {
        if (gs.linkX <= 46 && gs.linkY < 104) return ['down'];
        if (gs.linkX >= 130 && gs.linkY > 68) {
          if (gs.linkX < 133) return ['right'];
          if (gs.linkX > 139) return ['left'];
          return ['up'];
        }
        const act = jumpIfEnemy() || slashAhead('right');
        return act ? ['right', act] : ['right'];
      }
      if (gs.mapRoom === 0x19) {
        if (gs.linkX >= 114) {
          if (gs.linkX < 117) return ['right'];
          if (gs.linkX > 123) return ['left'];
          return ['up'];
        }
        const act = jumpIfEnemy() || slashAhead('right');
        return act ? ['right', act] : ['right'];
      }
    }
    return ['right'];
  }

  function handleTailCave(bot, gs, activePulse) {
    const hasFeather = bot._hasItem(gs, ITEM.ROCS_FEATHER);

    // Ensure Sword on A and (once owned) Roc's Feather on B
    if (!bot._itemButton(gs, ITEM.SWORD) && gs.swordLevel >= 1) {
      const eq = bot._ensureEquipped(gs, ITEM.SWORD, 'a');
      if (!eq.done) return eq.buttons;
    }
    if (hasFeather && !bot._itemButton(gs, ITEM.ROCS_FEATHER)) {
      const eq = bot._ensureEquipped(gs, ITEM.ROCS_FEATHER, 'b');
      if (!eq.done) return eq.buttons;
    }

    // Immediate pickups in any room
    const inst = bot._findEntity(gs, ENTITY.INSTRUMENT);
    if (inst) {
      const tx = Math.floor(inst.x / 16);
      const ty = Math.floor((inst.y - 8) / 16);
      return hasFeather
        ? bot._navigateWithFeather(gs, tx, ty, { avoidEntities: false, noSlash: true })
        : bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: true });
    }
    const hc = bot._findEntity(gs, ENTITY.HEART_CONTAINER);
    if (hc) {
      const tx = Math.floor(hc.x / 16);
      const ty = Math.floor((hc.y - 8) / 16);
      return hasFeather
        ? bot._navigateWithFeather(gs, tx, ty, { avoidEntities: false, noSlash: true })
        : bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: true });
    }
    const keyDrop = bot._findEntity(gs, ENTITY.KEY_DROP);
    if (keyDrop) {
      const tx = Math.floor(keyDrop.x / 16);
      const ty = Math.floor((keyDrop.y - 8) / 16);
      return hasFeather
        ? bot._navigateWithFeather(gs, tx, ty, { avoidEntities: false, noSlash: true })
        : bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: true });
    }

    if (gs.isSideScroll) {
      return handleSideScroll(bot, gs, hasFeather);
    }

    const r = gs.mapRoom;
    const hasBossKey = gs.hasBossKey > 0;
    const gotKey16 = chestOpened(gs, 0x16);
    const gotKey13 = chestOpened(gs, 0x13);
    const gotKey0E = chestOpened(gs, 0x0e);
    const door07Unlocked = (roomStatus(gs, 0x07) & 0x04) !== 0 || (roomStatus(gs, 0x04) & 0x08) !== 0 || hasFeather;
    const door0FUnlocked = (roomStatus(gs, 0x0f) & 0x01) !== 0 || (roomStatus(gs, 0x10) & 0x02) !== 0;

    const needFeather = !hasFeather;
    const needBossKey = hasFeather && !hasBossKey;
    const needKeyFor07 = needFeather && !door07Unlocked && gs.smallKeys === 0;

    // 0x17: Entrance
    if (r === 0x17) {
      if (!gotKey16 && needKeyFor07) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
    }

    // 0x16: Two Hardhat Beetles -> knock into pits for Small Key #1
    if (r === 0x16) {
      if (!gotKey16) {
        const beetles = bot._combatClearRoom(gs, { targetTypes: new Set([ENTITY.HARDHAT]), attackRange: 26 });
        if (beetles) return bot._handleStallRecovery(gs, beetles);
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
    }

    // 0x13: Central lobby -> step on floor switch (5,3) for Small Key #2 chest (8,2), then west to 0x12
    if (r === 0x13) {
      if (!gotKey13) {
        const chest = bot._findChestTile(gs);
        if (chest) {
          return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
        }
        const safePath = bot._findPath(gs, 5, 3, { avoidEntities: true });
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 5, 3, { avoidEntities: Boolean(safePath) }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3, allowPitJump: hasFeather }));
    }

    // 0x12: 4 Keese -> clear to open North door to 0x0d
    if (r === 0x12) {
      const nPhys = bot._getTilePhysics(gs, gs.tiles[4]);
      const nShut = nPhys !== 0x00 && nPhys !== 0x7e && nPhys !== 0x7f;
      if (nShut) {
        const fight = bot._combatClearRoom(gs);
        if (fight) return bot._handleStallRecovery(gs, fight);
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4, allowPitJump: hasFeather }));
    }

    // 0x0d: Mini-Moldorm hub (N->0x07, E->0x0e)
    if (r === 0x0d) {
      if (!gotKey0E) {
        const out = bot._exitDungeonDoor(gs, 'east', { preferredLane: 3, allowPitJump: hasFeather });
        return bot._handleStallRecovery(gs, hasFeather ? hopIfHazard(bot, gs, out) : out);
      }
      if (needFeather) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4, allowPitJump: hasFeather }));
      }
      return bot._handleStallRecovery(
        gs,
        hopIfHazard(bot, gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3, allowPitJump: true }))
      );
    }

    // 0x0e: Small Key chest @(4,2) (W->0x0d, E->0x0f upper y=2 / lower y=4..5)
    if (r === 0x0e) {
      if (!gotKey0E) {
        const chest = bot._findChestTile(gs) || { tx: 4, ty: 2 };
        return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
      }
      if (needFeather) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3, allowPitJump: hasFeather }));
      }
      if (needBossKey) {
        return bot._handleStallRecovery(
          gs,
          hopIfHazard(
            bot,
            gs,
            bot._exitDungeonDoor(gs, 'east', { preferredLane: 2, minLane: 2, maxLane: 2, strictLane: true, allowPitJump: true })
          )
        );
      }
      return bot._handleStallRecovery(
        gs,
        hopIfHazard(
          bot,
          gs,
          bot._exitDungeonDoor(gs, 'east', { preferredLane: 4, minLane: 4, maxLane: 5, strictLane: true, allowPitJump: true })
        )
      );
    }

    // 0x07: Locked North door (N_KEY -> 0x04), South -> 0x0d
    if (r === 0x07) {
      if (needFeather) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4, allowPitJump: hasFeather }));
      }
      return bot._handleStallRecovery(
        gs,
        hopIfHazard(bot, gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4, allowPitJump: true }))
      );
    }

    // 0x04: Split room — y=6 corridor (0x07 <-> 0x05), top half y=1..4 (0x05 <-> 0x03); with Feather jump south over (2,5)/(3,5)
    if (r === 0x04) {
      if (needFeather) {
        if (gs.linkTy >= 6) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 6 }));
        }
        if (gs.tiles[2 * 10 + 0] === 0x39 && gs.tiles[3 * 10 + 2] === 0xa7) {
          return bot._pushBlockFrom(gs, 3, 3, 'left');
        }
        // The block at (1,3) narrows the arch to its upper lane.
        if (gs.tiles[3 * 10 + 1] === 0xa6 && gs.tiles[2 * 10] === 0x09) {
          if (gs.linkX <= 32 && Math.abs(gs.linkY - 48) <= 2) return ['left'];
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 1, 2, { avoidEntities: false }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 2 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4, allowPitJump: true }));
    }

    // 0x05: U-turn room east of 0x04
    if (r === 0x05) {
      if (needFeather) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3, maxLane: 4, strictLane: true }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 6, minLane: 6, strictLane: true, allowPitJump: true }));
    }

    // 0x03: Defeat both Spiked Beetles (0x2c) with Shield flip + Sword -> hidden stairs 0xbf@(8,1) to 2D 0x19
    if (r === 0x03) {
      if (needFeather) {
        const stairs = bot._findStairsTile(gs);
        if (stairs) {
          if (gs.linkX < 129 || gs.linkY > 50) {
            return bot._handleStallRecovery(gs, bot._enterStairs(gs, stairs));
          }
          // Cross the stair trigger from both sides. A straight approach
          // can settle beside it while Link is still on the same tile.
          const sweep = bot._d1StairsSweep ??= { y: 28, dir: 'right' };
          if (gs.linkY < sweep.y - 1) return ['down'];
          if (gs.linkY > sweep.y + 1) return ['up'];
          if (sweep.dir === 'left' ? gs.linkX > 129 : gs.linkX < 140) return [sweep.dir];
          sweep.dir = sweep.dir === 'left' ? 'right' : 'left';
          sweep.y = sweep.y >= 43 ? 28 : sweep.y + 3;
          return [gs.linkY < sweep.y ? 'down' : 'up'];
        }
        const swordBtn = bot._itemButton(gs, ITEM.SWORD);
        const shieldBtn = bot._itemButton(gs, ITEM.SHIELD);
        if (!shieldBtn) {
          const eq = bot._ensureEquipped(gs, ITEM.SHIELD, 'b');
          if (!eq.done) return eq.buttons;
        }
        let spiny = null;
        let spinyDist = 1e9;
        for (let i = 0; i < gs.entities.length; i += 1) {
          const e = gs.entities[i];
          if (e.type !== 0x2c) continue;
          const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
          if (d < spinyDist) {
            spinyDist = d;
            spiny = e;
          }
        }
        if (!spiny) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 8, 1, { avoidEntities: false, noSlash: true }));
        }
        const etx = Math.max(0, Math.min(9, Math.floor(spiny.x / 16)));
        const ety = Math.max(0, Math.min(7, Math.floor(Math.max(0, spiny.y - 8) / 16)));
        const dx = spiny.x - gs.linkX;
        const dy = spiny.y - gs.linkY;
        if (spiny.state >= 3) {
          if (spinyDist <= 24) {
            const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            const slash = swordBtn ? bot._pulse(swordBtn, 3, 10) : null;
            return bot._handleStallRecovery(gs, slash ? [face, slash] : [face]);
          }
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, etx, ety, { avoidEntities: false, noSlash: true }));
        }
        const useShield = shieldBtn || 'b';
        if (spinyDist <= 34) {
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
          if (aheadPhys !== 0x50) {
            return bot._handleStallRecovery(gs, [dir, useShield]);
          }
        }
        const nav = bot._navigateToTile(gs, etx, ety, { avoidEntities: false, noSlash: true });
        return bot._handleStallRecovery(gs, nav.includes(useShield) ? nav : [...nav, useShield]);
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 2, allowPitJump: true }));
    }

    // 0x01: Stairs 0xbe@(4,5) to 2D 0x18, North -> 0x1c
    if (r === 0x01) {
      if (needFeather) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
      }
      const stairs = bot._findStairsTile(gs) || { tx: 4, ty: 5 };
      return bot._handleStallRecovery(gs, bot._enterStairs(gs, stairs));
    }

    // 0x1c: Corridor between 0x01 and 0x1d
    if (r === 0x1c) {
      if (needFeather) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4, allowPitJump: hasFeather }));
    }

    // 0x1d: Roc's Feather chest @(4,2) with Blade Trap (0x27) safety timing
    if (r === 0x1d) {
      const trapsClear = gs.entities.filter((e) => e.type === 0x27).every((e) => Math.abs(e.x - 72) > 42);
      if (!hasFeather) {
        if (gs.linkTy >= 6 && !trapsClear) {
          return Math.abs(gs.linkX - 72) > 3 ? [gs.linkX < 72 ? 'right' : 'left'] : [];
        }
        if (gs.linkTy >= 5) {
          if (Math.abs(gs.linkX - 72) > 3) return [gs.linkX < 72 ? 'right' : 'left'];
          return ['up'];
        }
        const chest = bot._findChestTile(gs) || { tx: 4, ty: 2 };
        return bot._handleStallRecovery(gs, bot._openChest(gs, chest));
      }
      if (gs.linkTy <= 4 && !trapsClear) {
        return Math.abs(gs.linkX - 72) > 3 ? [gs.linkX < 72 ? 'right' : 'left'] : [];
      }
      const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
      if (gs.linkY >= 78 && gs.linkY <= 104 && featherBtn && gs.linkZ === 0) {
        return ['down', featherBtn];
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4, allowPitJump: true }));
    }

    // 0x08: Boss Key chest @(4,1) on upper terrace y=1..3 (entered from 0x09 west; lower terrace is y>=5)
    if (r === 0x08) {
      if (needBossKey) {
        if (gs.linkTy <= 3) {
          if (Math.abs(gs.linkX - 72) <= 5 && gs.linkY <= 44) {
            const p = bot._pulse('a', 3, 18);
            return p ? ['up', p] : ['up'];
          }
          return bot._handleStallRecovery(gs, bot._navigateWithFeather(gs, 4, 2, { avoidEntities: false, allowGoalSolid: true }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4, allowPitJump: true }));
      }
      if (gs.linkTy <= 3) {
        const curPhys = bot._getTilePhysics(gs, gs.tiles[gs.linkTy * 10 + gs.linkTx]);
        if (curPhys === 0x83) {
          return ['right'];
        }
        const out = bot._exitDungeonDoor(gs, 'east', { preferredLane: 1, maxLane: 2, strictLane: true });
        return bot._handleStallRecovery(gs, out.length ? out : ['right']);
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4, allowPitJump: true }));
    }

    // 0x09: Connector east of 0x08 (jump x=5 pit, unlock Key Block (2,5), climb (2,4) to west exit y=1..2)
    if (r === 0x09) {
      if (needBossKey) {
        if (gs.linkTx <= 2 && gs.linkTy <= 3) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 1, maxLane: 2, strictLane: true }));
        }
        const safePath = bot._findPath(gs, 2, 3, { allowPitJump: true, allowKeyBlock: gs.smallKeys > 0, avoidEntities: true });
        return bot._handleStallRecovery(
          gs,
          bot._navigateWithFeather(gs, 2, 3, { allowKeyBlock: gs.smallKeys > 0, avoidEntities: Boolean(safePath) })
        );
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 7, allowPitJump: true }));
    }

    // 0x0f: Split by horizontal blocks — upper (y<=2) connects 0x0e(y=2) <-> 0x09(north), lower (y>=3) connects 0x0e(y=4..5) <-> 0x10(east)
    if (r === 0x0f) {
      if (needBossKey) {
        if (gs.linkTy <= 2) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 7, allowPitJump: true }));
        }
        return bot._handleStallRecovery(
          gs,
          bot._exitDungeonDoor(gs, 'west', { preferredLane: 4, minLane: 4, maxLane: 5, strictLane: true, allowPitJump: true })
        );
      }
      if (gs.linkTy <= 2) {
        return bot._handleStallRecovery(
          gs,
          bot._exitDungeonDoor(gs, 'west', { preferredLane: 2, minLane: 2, maxLane: 2, strictLane: true, allowPitJump: true })
        );
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3, allowPitJump: true }));
    }

    // 0x10: Corridor to Rolling Bones (0x11)
    if (r === 0x10) {
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3, allowPitJump: hasFeather }));
    }

    // 0x11: Rolling Bones miniboss (0x81) + Spiked Roller (0x82)
    if (r === 0x11) {
      const rb = bot._findEntity(gs, ENTITY.ROLLING_BONES);
      if (rb) {
        const roller = bot._findEntity(gs, 0x82);
        const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        const fight = bot._combatClearRoom(gs, { targetTypes: new Set([ENTITY.ROLLING_BONES]), attackRange: 28, allowPitJump: hasFeather });
        const btns = fight ? [...fight] : [];
        if (roller && featherBtn && gs.linkZ === 0 && Math.abs(roller.x - gs.linkX) < 24 && Math.abs(roller.y - gs.linkY) < 40) {
          btns.push(featherBtn);
        }
        return bot._handleStallRecovery(gs, btns);
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4, allowPitJump: hasFeather }));
    }

    if (r !== 0x06 && bot._moldormTrail && bot._moldormTrail.length) {
      bot._moldormTrail.length = 0;
    }

    // 0x0b: Boss Door (N_BOSS -> Moldorm 0x06), jump over corner Blade Traps (0x27)
    if (r === 0x0b) {
      if (gs.linkTx === 5 && gs.linkTy === 3) {
        return ['up'];
      }
      if (hasBossKey) {
        const out = bot._exitDungeonDoor(gs, 'north', { preferredLane: 4, allowBossDoor: true, allowPitJump: hasFeather });
        const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        const trapClose = gs.entities.some(
          (e) => e.type === 0x27 && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) < 30
        );
        if (trapClose && featherBtn && gs.linkZ === 0 && !out.includes(featherBtn)) {
          return bot._handleStallRecovery(gs, [...out, featherBtn]);
        }
        return bot._handleStallRecovery(gs, out);
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4, allowPitJump: hasFeather }));
    }

    // 0x06: Moldorm boss fight (0x59) — track head trail to estimate & strike vulnerable tail
    if (r === 0x06) {
      const moldorm = bot._findEntity(gs, ENTITY.MOLDORM);
      if (moldorm) {
        if (!bot._moldormTrail) bot._moldormTrail = [];
        const trail = bot._moldormTrail;
        const last = trail.length ? trail[trail.length - 1] : null;
        if (!last || Math.hypot(moldorm.x - last.x, moldorm.y - last.y) >= 2) {
          trail.push({ x: moldorm.x, y: moldorm.y });
          if (trail.length > 40) trail.shift();
        }
        let tail = trail[0] || { x: moldorm.x, y: moldorm.y };
        let arc = 0;
        for (let i = trail.length - 1; i > 0; i -= 1) {
          arc += Math.hypot(trail[i].x - trail[i - 1].x, trail[i].y - trail[i - 1].y);
          if (arc >= 38) {
            tail = trail[i - 1];
            break;
          }
        }
        const headDist = Math.hypot(moldorm.x - gs.linkX, moldorm.y - gs.linkY);
        const tailDist = Math.hypot(tail.x - gs.linkX, tail.y - gs.linkY);
        const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
        const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        if (tailDist <= 26) {
          const dx = tail.x - gs.linkX;
          const dy = tail.y - gs.linkY;
          const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          const slash = bot._pulse(swordBtn, 3, 9);
          const out = slash ? [face, slash] : [face];
          if (headDist < 26 && featherBtn && gs.linkZ === 0) out.push(featherBtn);
          return out;
        }
        if (headDist < 28) {
          const awayX = 80 - moldorm.x;
          const awayY = 72 - moldorm.y;
          const dir = Math.abs(awayX) >= Math.abs(awayY) ? (awayX >= 0 ? 'right' : 'left') : (awayY >= 0 ? 'down' : 'up');
          const aheadX = gs.linkX + (dir === 'right' ? 14 : dir === 'left' ? -14 : 0);
          const aheadY = gs.linkY + (dir === 'down' ? 14 : dir === 'up' ? -14 : 0) - 8;
          const atx = Math.max(0, Math.min(9, Math.floor(aheadX / 16)));
          const aty = Math.max(0, Math.min(7, Math.floor(Math.max(0, aheadY) / 16)));
          const aheadPhys = bot._getTilePhysics(gs, gs.tiles[aty * 10 + atx]);
          const out = aheadPhys !== 0x51 ? [dir] : bot._navigateToTile(gs, 4, 3, { avoidEntities: false, noSlash: true });
          if (headDist < 26 && featherBtn && gs.linkZ === 0 && !out.includes(featherBtn)) {
            out.push(featherBtn);
          }
          return out;
        }
        const ttx = Math.max(2, Math.min(7, Math.floor(tail.x / 16)));
        const tty = Math.max(2, Math.min(5, Math.floor(Math.max(0, tail.y - 8) / 16)));
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, ttx, tty, { avoidEntities: false, noSlash: true }));
      }
      if (bot._moldormTrail) bot._moldormTrail.length = 0;
      const nPhys = bot._getTilePhysics(gs, gs.tiles[4]);
      if (nPhys === 0x00 || (nPhys >= 0x70 && nPhys <= 0x7f)) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 4, allowPitJump: hasFeather }));
      }
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 2, { avoidEntities: false, noSlash: true }));
    }

    // 0x02: Full Moon Cello room
    if (r === 0x02) {
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 2, { avoidEntities: false, noSlash: true }));
    }

    return activePulse ? [activePulse] : [];
  }

  Bot.registerChapter('D1_TAIL_CAVE', handleTailCave);
})(typeof window !== 'undefined' ? window : globalThis);
