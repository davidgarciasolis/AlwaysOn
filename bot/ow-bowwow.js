(function (global) {
  'use strict';

  const Bot = global.AlwaysOnBot;
  if (!Bot || typeof Bot.registerChapter !== 'function') return;
  const { ITEM, ENTITY, MAP } = Bot;
  const GIANT_GOPONGA_FLOWER = 0x7c;

  const ROUTE_M8_MOBLIN_CAVE = [
    { room: 0xd3, dir: 'west', tx: 0, ty: 6, next: 0xd2 },
    { room: 0xd2, dir: 'north', tx: 7, ty: 0, next: 0xc2 },
    { room: 0xc2, dir: 'west', tx: 0, ty: 1, next: 0xc1, jump: true },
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
    { room: 0x44, dir: 'north', tx: 4, ty: 0, next: 0x34, jump: true },
    { room: 0x34, dir: 'east', tx: 9, ty: 4, next: 0x35, jump: true },
  ];

  const ROUTE_M9_BOTTLE_GROTTO = [
    { room: 0x35, dir: 'west', tx: 0, ty: 4, next: 0x34 },
    { room: 0x34, dir: 'south', tx: 4, ty: 7, next: 0x44 },
    { room: 0x44, dir: 'west', tx: 0, ty: 6, next: 0x43, jump: true },
    { room: 0x43, dir: 'west', tx: 0, ty: 3, next: 0x42 },
    { room: 0x42, dir: 'south', tx: 2, ty: 7, next: 0x52 },
    { room: 0x52, dir: 'south', tx: 2, ty: 7, next: 0x62 },
    { room: 0x62, dir: 'west', tx: 0, ty: 5, next: 0x61 },
    { room: 0x61, dir: 'north', tx: 5, ty: 0, next: 0x51 },
    { room: 0x51, dir: 'north', tx: 4, ty: 0, next: 0x41 },
    { room: 0x41, dir: 'west', tx: 0, ty: 2, next: 0x40 },
    { room: 0x40, dir: 'north', tx: 5, ty: 0, next: 0x30 },
    { room: 0x30, dir: 'east', tx: 9, ty: 5, next: 0x31, jump: true },
    { room: 0x31, dir: 'east', tx: 9, ty: 5, next: 0x32 },
    { room: 0x32, dir: 'north', tx: 4, ty: 0, next: 0x22 },
    { room: 0x22, dir: 'east', tx: 9, ty: 3, next: 0x23 },
    { room: 0x23, dir: 'east', tx: 9, ty: 2, next: 0x24 },
  ];

  function handleMoblinCave(bot, gs) {
    const r = gs.mapRoom;
    const hasBowWow = gs.hasBowWow === 1;
    const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);

    // 0xf0: Moblin Cave entrance (flank Sword Moblin 0x14 to bypass frontal shield clang)
    if (r === 0xf0) {
      if (!hasBowWow) {
        const moblin = bot._findEntity(gs, ENTITY.MOBLIN_SWORD);
        if (moblin) {
          const dx = moblin.x - gs.linkX;
          const dy = moblin.y - gs.linkY;
          const dist = Math.hypot(dx, dy);
          if (Math.abs(dx) < 10 && Math.abs(dy) >= 14 && dist < 44) {
            const side = gs.linkX > 64 ? 'left' : 'right';
            const slash = dist <= 26 ? bot._pulse(swordBtn, 3, 10) : null;
            return bot._handleStallRecovery(gs, slash ? [side, slash] : [side]);
          }
          if (dist <= 26) {
            const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            const slash = bot._pulse(swordBtn, 3, 10);
            return bot._handleStallRecovery(gs, slash ? [face, slash] : [face]);
          }
          const mtx = Math.max(1, Math.min(8, Math.floor(moblin.x / 16)));
          const mty = Math.max(1, Math.min(6, Math.floor(Math.max(0, moblin.y - 8) / 16)));
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, mtx, mty, { avoidEntities: false, noSlash: true }));
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'north', { preferredLane: 1, maxLane: 2 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
    }

    // 0xe0: Four Moblins -> open East door to King Moblin
    if (r === 0xe0) {
      if (!hasBowWow) {
        const ePhys = bot._getTilePhysics(gs, gs.tiles[3 * 10 + 9]);
        const eShut = ePhys !== 0x00 && ePhys !== 0x7e && ePhys !== 0x7f;
        if (eShut) {
          const fight = bot._combatClearRoom(gs, { targetTypes: new Set([ENTITY.MOBLIN]), attackRange: 24 });
          if (fight) return bot._handleStallRecovery(gs, fight);
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'south', { preferredLane: 1, maxLane: 2 }));
    }

    // 0xe1: King Moblin (0xe4) — st<=1 intro, st=2 bait & jump spears 0x0c, st=3/4 dodge charge, st>=5 slash stunned!
    if (r === 0xe1) {
      if (!hasBowWow) {
        const km = bot._findEntity(gs, ENTITY.KING_MOBLIN);
        if (km) {
          const dx = km.x - gs.linkX;
          const dy = km.y - gs.linkY;
          const dist = Math.hypot(dx, dy);
          const spear = gs.entities.find(
            (e) => e.type === 0x0c && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) < 32
          );
          if (km.state >= 5) {
            if (dist <= 26) {
              const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
              const slash = bot._pulse(swordBtn, 3, 9);
              return bot._handleStallRecovery(gs, slash ? [face, slash] : [face]);
            }
            const tx = Math.max(1, Math.min(8, Math.floor(km.x / 16)));
            const ty = Math.max(1, Math.min(6, Math.floor(Math.max(0, km.y - 8) / 16)));
            return bot._handleStallRecovery(gs, bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: true }));
          }
          if (km.state === 3 || km.state === 4) {
            if (Math.abs(dy) < 26) {
              const dodgeDir = km.y >= 72 ? 'up' : 'down';
              if (dist < 30 && featherBtn && gs.linkZ === 0) return [dodgeDir, featherBtn];
              return [dodgeDir];
            }
            if (Math.abs(gs.linkX - 80) > 8) return [gs.linkX < 80 ? 'right' : 'left'];
            return [];
          }
          if (km.state === 2) {
            const baitX = km.x >= 80 ? 44 : 116;
            const baitY = Math.max(40, Math.min(104, km.y));
            const out = [];
            if (Math.abs(baitX - gs.linkX) > 4) out.push(baitX > gs.linkX ? 'right' : 'left');
            if (Math.abs(baitY - gs.linkY) > 4) out.push(baitY > gs.linkY ? 'down' : 'up');
            if (spear && featherBtn && gs.linkZ === 0) out.push(featherBtn);
            return out;
          }
          // st<=1: intro/dialog standby near (48, 72)
          const out = [];
          if (Math.abs(48 - gs.linkX) > 4) out.push(48 > gs.linkX ? 'right' : 'left');
          if (Math.abs(72 - gs.linkY) > 4) out.push(72 > gs.linkY ? 'down' : 'up');
          return out;
        }
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 3 }));
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
    }

    // 0xe2: BowWow rescue room (0x6d @ (7,3))
    if (r === 0xe2) {
      if (!hasBowWow) {
        const bw = bot._findEntity(gs, ENTITY.BOWWOW);
        if (bw) {
          const btns = bot._faceAndInteract(gs, bw.x, bw.y, 'a', 28, ENTITY.BOWWOW);
          return bot._handleStallRecovery(gs, btns);
        }
        const p = bot._pulse('a', 3, 12);
        const nav = bot._navigateToTile(gs, 6, 3, { avoidEntities: false, noSlash: true });
        return bot._handleStallRecovery(gs, p ? [...nav, p] : nav);
      }
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'west', { preferredLane: 3 }));
    }

    return [];
  }

  function handleBowWowQuest(bot, gs, activePulse) {
    // Keep Sword on A and Roc's Feather on B
    if (!bot._itemButton(gs, ITEM.SWORD) && gs.swordLevel >= 1) {
      const eq = bot._ensureEquipped(gs, ITEM.SWORD, 'a');
      if (!eq.done) return eq.buttons;
    }
    if (bot._hasItem(gs, ITEM.ROCS_FEATHER) && !bot._itemButton(gs, ITEM.ROCS_FEATHER)) {
      const eq = bot._ensureEquipped(gs, ITEM.ROCS_FEATHER, 'b');
      if (!eq.done) return eq.buttons;
    }

    if (gs.isIndoor === 1 && gs.mapId === MAP.MOBLIN_CAVE) {
      return handleMoblinCave(bot, gs);
    }

    // If Link somehow entered an unintended indoor room (e.g. house/shop), exit south cleanly
    if (gs.isIndoor === 1) {
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }

    // Phase A: Walk to Moblin Cave (0x35) and rescue BowWow
    if (gs.hasBowWow !== 1) {
      if (gs.mapRoom === 0x35) {
        const door = bot._findDoorTile(gs, false) || { tx: 6, ty: 4 };
        return bot._handleStallRecovery(gs, bot._enterDoor(gs, door));
      }
      const step = bot._followStepRoute(gs, 'M8_MOBLIN_CAVE', ROUTE_M8_MOBLIN_CAVE);
      if (step) return bot._handleStallRecovery(gs, step);
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'north'));
    }

    // Phase B: Lead BowWow west around the rocks into Goponga Swamp (0x24) and enter Bottle Grotto
    if (gs.mapRoom === 0x22 || gs.mapRoom === 0x23) {
      const giantRoom = gs.mapRoom === 0x23;
      const flower = giantRoom
        ? bot._findEntity(gs, GIANT_GOPONGA_FLOWER)
        : gs.entities.find((e) => e.type === ENTITY.GOPONGA_FLOWER && e.y < 80);
      if (flower) {
        const tx = giantRoom ? 4 : 6;
        const ty = giantRoom ? 2 : 3;
        const x = tx * 16 + 8;
        const y = ty * 16 + 16;
        // Bring BowWow within lunge range while leaving room for its target.
        if (Math.abs(gs.linkX - x) <= 6 && Math.abs(gs.linkY - y) <= 4) {
          const left = gs.linkX >= x + 5 || (gs.linkX > x - 5 && bot.frame % 28 >= 14);
          return [left ? 'left' : 'right'];
        }
        return bot._navigateToTile(gs, tx, ty, { avoidEntities: true, noSlash: true });
      }
      const heart = gs.health < gs.maxHearts * 8 && bot._findEntity(gs, ENTITY.HEART);
      if (heart) {
        if (Math.abs(heart.x - gs.linkX) > 4) return [heart.x < gs.linkX ? 'left' : 'right'];
        return [heart.y < gs.linkY ? 'up' : 'down'];
      }
    }

    if (gs.mapRoom === 0x24) {
      const flowers = gs.entities.filter((e) => e.type === ENTITY.GOPONGA_FLOWER);
      const occupiedByFlower = (tx, ty) =>
        flowers.some((f) => Math.floor(f.x / 16) === tx && Math.floor(Math.max(0, f.y - 8) / 16) === ty);

      if (!occupiedByFlower(2, 2) && !occupiedByFlower(3, 2)) {
        return bot._handleStallRecovery(gs, bot._enterDoor(gs, { tx: 3, ty: 1 }));
      }

      // Hold safely on (1,2) (or (0,2) if (1,2) is occupied) so BowWow lunges and eats (2,2)
      const holdTx = occupiedByFlower(1, 2) ? 0 : 1;
      const holdX = holdTx * 16 + 8;
      const holdY = 2 * 16 + 16;
      if (Math.hypot(gs.linkX - holdX, gs.linkY - holdY) <= 6) {
        return bot.frame % 30 < 15 ? ['right'] : ['left'];
      }
      return bot._handleStallRecovery(
        gs,
        bot._navigateToTile(gs, holdTx, 2, { allowBush: true, avoidEntities: true })
      );
    }

    const stepB = bot._followStepRoute(gs, 'M9_BOTTLE_GROTTO', ROUTE_M9_BOTTLE_GROTTO);
    if (stepB) {
      if (gs.mapRoom === 0x22 || gs.mapRoom === 0x23) {
        const feather = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        const fireball = gs.entities.find((e) => e.type === ENTITY.FIREBALL &&
          Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 23);
        if (feather && fireball && gs.linkZ === 0 && !stepB.includes(feather)) stepB.push(feather);
      }
      return bot._handleStallRecovery(gs, stepB);
    }

    // Fallback: route north/west toward 0x24
    const targetDir = (gs.mapRoom & 0xf0) > 0x20 ? 'north' : 'west';
    return bot._handleStallRecovery(gs, bot._exitRoom(gs, targetDir));
  }

  Bot.registerChapter('OW_BOWWOW', handleBowWowQuest);
})(typeof window !== 'undefined' ? window : globalThis);
