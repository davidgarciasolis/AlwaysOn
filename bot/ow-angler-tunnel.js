(function (global) {
  'use strict';

  const Bot = global.AlwaysOnBot;
  if (!Bot || typeof Bot.registerChapter !== 'function') return;
  const { ITEM, MAP } = Bot;
  const LINK_DIR_OPP = ['left', 'right', 'down', 'up'];

  const TARIN_BEEHIVE = 0xb4;
  const HONEYCOMB_ENT = 0xb3;
  const CHEF_BEAR = 0xb5;
  const MARIN_BEACH = 0xc1;
  const WALRUS_ENT = 0xc4;
  const LANMOLA = 0x87;

  const TO_TARIN = [
    { room: 0xb5, dir: 'east', tx: 9, ty: 3, next: 0xb6 },
    { room: 0xb6, dir: 'north', tx: 1, ty: 0, next: 0xa6 },
    { room: 0xa6, dir: 'west', tx: 0, ty: 6, next: 0xa5 },
    { room: 0xa5, dir: 'north', tx: 2, ty: 0, next: 0x95 },
    { room: 0x95, dir: 'east', tx: 9, ty: 6, next: 0x96 },
    { room: 0x96, dir: 'north', tx: 6, ty: 0, next: 0x86 },
    { room: 0x86, dir: 'east', tx: 9, ty: 4, next: 0x87 },
  ];

  const TO_AA_FROM_87 = [
    { room: 0x87, dir: 'west', tx: 0, ty: 4, next: 0x86 },
    { room: 0x86, dir: 'south', tx: 3, ty: 7, next: 0x96 },
    { room: 0x96, dir: 'west', tx: 0, ty: 5, next: 0x95 },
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
    { room: 0x89, dir: 'south', tx: 4, ty: 7, next: 0x99 },
    { room: 0x99, dir: 'south', tx: 7, ty: 7, next: 0xa9 },
    { room: 0xa9, dir: 'east', tx: 9, ty: 3, next: 0xaa },
  ];

  const TO_CHEF_BEAR = [
    { room: 0xab, dir: 'south', tx: 7, ty: 7, next: 0xbb },
    { room: 0xbb, dir: 'south', tx: 6, ty: 7, next: 0xcb },
    { room: 0xcb, dir: 'east', tx: 9, ty: 5, next: 0xcc },
    { room: 0xcc, dir: 'east', tx: 9, ty: 5, next: 0xcd },
    { room: 0xcd, dir: 'south', tx: 2, ty: 7, next: 0xdd },
  ];

  const TO_TUNNEL_FROM_DD = [
    { room: 0xdd, dir: 'west', tx: 0, ty: 5, next: 0xdc },
    { room: 0xdc, dir: 'north', tx: 1, ty: 0, next: 0xcc },
    { room: 0xcc, dir: 'west', tx: 0, ty: 5, next: 0xcb },
    { room: 0xcb, dir: 'north', tx: 7, ty: 0, next: 0xbb },
    { room: 0xbb, dir: 'north', tx: 7, ty: 0, next: 0xab },
  ];

  const TO_MARIN_FROM_AA = [
    { room: 0xaa, dir: 'west', tx: 0, ty: 3, next: 0xa9 },
    { room: 0xa9, dir: 'north', tx: 3, ty: 0, next: 0x99 },
    { room: 0x99, dir: 'north', tx: 3, ty: 0, next: 0x89 },
    { room: 0x89, dir: 'west', tx: 0, ty: 6, next: 0x88 },
    { room: 0x88, dir: 'south', tx: 4, ty: 7, next: 0x98 },
    { room: 0x98, dir: 'south', tx: 4, ty: 7, next: 0xa8 },
    { room: 0xa8, dir: 'west', tx: 0, ty: 2, next: 0xa7 },
    { room: 0xa7, dir: 'south', tx: 3, ty: 7, next: 0xb7 },
    { room: 0xb7, dir: 'west', tx: 0, ty: 1, next: 0xb6 },
    { room: 0xb6, dir: 'north', tx: 1, ty: 0, next: 0xa6 },
    { room: 0xa6, dir: 'west', tx: 0, ty: 6, next: 0xa5 },
    { room: 0xa5, dir: 'west', tx: 0, ty: 3, next: 0xa4 },
    { room: 0xa4, dir: 'north', tx: 6, ty: 0, next: 0x94 },
    { room: 0x94, dir: 'west', tx: 0, ty: 2, next: 0x93 },
    { room: 0x93, dir: 'west', tx: 0, ty: 2, next: 0x92 },
    { room: 0x92, dir: 'south', tx: 1, ty: 7, next: 0xa2 },
    { room: 0xa2, dir: 'west', tx: 0, ty: 1, next: 0xa1 },
    { room: 0xa1, dir: 'west', tx: 0, ty: 2, next: 0xa0 },
    { room: 0xa0, dir: 'south', tx: 6, ty: 7, next: 0xb0 },
    { room: 0xb0, dir: 'south', tx: 6, ty: 7, next: 0xc0 },
    { room: 0xc0, dir: 'east', tx: 9, ty: 1, next: 0xc1 },
    { room: 0xc1, dir: 'west', tx: 0, ty: 7, next: 0xc0 },
    { room: 0xc0, dir: 'south', tx: 9, ty: 7, next: 0xd0 },
    { room: 0xd0, dir: 'south', tx: 3, ty: 7, next: 0xe0 },
    { room: 0xe0, dir: 'east', tx: 9, ty: 1, next: 0xe1 },
    { room: 0xe1, dir: 'east', tx: 9, ty: 3, next: 0xe2 },
    { room: 0xe2, dir: 'east', tx: 9, ty: 3, next: 0xe3 },
    { room: 0xe3, dir: 'east', tx: 9, ty: 3, next: 0xe4 },
    { room: 0xe4, dir: 'east', tx: 9, ty: 3, next: 0xe5 },
    { room: 0xe5, dir: 'south', tx: 5, ty: 7, next: 0xf5 },
  ];

  const TO_AA_FROM_F5 = [
    { room: 0xf5, dir: 'north', tx: 5, ty: 0, next: 0xe5 },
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
    { room: 0x89, dir: 'south', tx: 4, ty: 7, next: 0x99 },
    { room: 0x99, dir: 'south', tx: 7, ty: 7, next: 0xa9 },
    { room: 0xa9, dir: 'east', tx: 9, ty: 3, next: 0xaa },
  ];

  const TO_WALRUS_FROM_AB = [
    { room: 0xab, dir: 'south', tx: 7, ty: 7, next: 0xbb },
    { room: 0xbb, dir: 'south', tx: 6, ty: 7, next: 0xcb },
    { room: 0xcb, dir: 'east', tx: 9, ty: 5, next: 0xcc },
    { room: 0xcc, dir: 'south', tx: 3, ty: 7, next: 0xdc },
    { room: 0xdc, dir: 'south', tx: 3, ty: 7, next: 0xec },
    { room: 0xec, dir: 'south', tx: 3, ty: 7, next: 0xfc },
    { room: 0xfc, dir: 'east', tx: 9, ty: 5, next: 0xfd },
  ];

  const TO_LANMOLA = [
    { room: 0xfd, dir: 'east', tx: 9, ty: 3, next: 0xfe },
    { room: 0xfe, dir: 'north', tx: 5, ty: 0, next: 0xee },
    { room: 0xee, dir: 'north', tx: 5, ty: 0, next: 0xde },
    { room: 0xdf, dir: 'west', tx: 0, ty: 2, next: 0xde },
    { room: 0xde, dir: 'north', tx: 4, ty: 0, next: 0xce },
  ];

  const TO_TUNNEL_FROM_CE = [
    { room: 0xcf, dir: 'south', tx: 1, ty: 7, next: 0xdf },
    { room: 0xdf, dir: 'west', tx: 0, ty: 2, next: 0xde },
    { room: 0xce, dir: 'south', tx: 4, ty: 7, next: 0xde },
    { room: 0xde, dir: 'south', tx: 5, ty: 7, next: 0xee },
    { room: 0xee, dir: 'south', tx: 5, ty: 7, next: 0xfe },
    { room: 0xfe, dir: 'west', tx: 0, ty: 3, next: 0xfd },
    { room: 0xfd, dir: 'west', tx: 0, ty: 3, next: 0xfc },
    { room: 0xfc, dir: 'north', tx: 3, ty: 0, next: 0xec },
    { room: 0xec, dir: 'north', tx: 3, ty: 0, next: 0xdc },
    { room: 0xdc, dir: 'north', tx: 1, ty: 0, next: 0xcc },
    { room: 0xcc, dir: 'west', tx: 0, ty: 5, next: 0xcb },
    { room: 0xcb, dir: 'north', tx: 7, ty: 0, next: 0xbb },
    { room: 0xbb, dir: 'north', tx: 7, ty: 0, next: 0xab },
  ];

  const TO_ANGLER_KEYHOLE = [
    { room: 0xaa, dir: 'west', tx: 0, ty: 3, next: 0xa9 },
    { room: 0xa9, dir: 'north', tx: 3, ty: 0, next: 0x99 },
    { room: 0x99, dir: 'north', tx: 3, ty: 0, next: 0x89 },
    { room: 0x89, dir: 'west', tx: 0, ty: 6, next: 0x88 },
    { room: 0x88, dir: 'south', tx: 4, ty: 7, next: 0x98 },
    { room: 0x98, dir: 'south', tx: 4, ty: 7, next: 0xa8 },
    { room: 0xa8, dir: 'west', tx: 0, ty: 2, next: 0xa7 },
    { room: 0xa7, dir: 'south', tx: 3, ty: 7, next: 0xb7 },
    { room: 0xb7, dir: 'west', tx: 0, ty: 1, next: 0xb6 },
    { room: 0xb6, dir: 'north', tx: 1, ty: 0, next: 0xa6 },
    { room: 0xa6, dir: 'west', tx: 0, ty: 6, next: 0xa5 },
    { room: 0xa5, dir: 'west', tx: 0, ty: 3, next: 0xa4 },
    { room: 0xa4, dir: 'north', tx: 6, ty: 0, next: 0x94 },
    { room: 0x94, dir: 'west', tx: 0, ty: 2, next: 0x93 },
    { room: 0x93, dir: 'west', tx: 0, ty: 2, next: 0x92 },
    { room: 0x92, dir: 'south', tx: 1, ty: 7, next: 0xa2 },
    { room: 0xa2, dir: 'west', tx: 0, ty: 1, next: 0xa1 },
    { room: 0xa1, dir: 'west', tx: 0, ty: 2, next: 0xa0 },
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
    { room: 0x35, dir: 'north', tx: 1, ty: 0, next: 0x25 },
    { room: 0x25, dir: 'east', tx: 9, ty: 2, next: 0x26 },
    { room: 0x26, dir: 'east', tx: 9, ty: 2, next: 0x27 },
    { room: 0x27, dir: 'east', tx: 9, ty: 1, next: 0x28 },
    { room: 0x28, dir: 'east', tx: 9, ty: 5, next: 0x29 },
    { room: 0x29, dir: 'south', tx: 1, ty: 7, next: 0x39 },
    { room: 0x39, dir: 'north', tx: 3, ty: 0, next: 0x29 },
    { room: 0x29, dir: 'east', tx: 9, ty: 6, next: 0x2a },
    { room: 0x2a, dir: 'east', tx: 9, ty: 6, next: 0x2b },
  ];

  const TO_CAVE_17 = [
    { room: 0x2b, dir: 'west', tx: 0, ty: 6, next: 0x2a },
    { room: 0x2a, dir: 'west', tx: 0, ty: 6, next: 0x29 },
    { room: 0x29, dir: 'south', tx: 3, ty: 7, next: 0x39 },
    { room: 0x39, dir: 'north', tx: 1, ty: 0, next: 0x29 },
    { room: 0x29, dir: 'west', tx: 0, ty: 5, next: 0x28 },
    { room: 0x28, dir: 'west', tx: 0, ty: 1, next: 0x27 },
    { room: 0x27, dir: 'north', tx: 5, ty: 0, next: 0x17 },
  ];

  const TO_WATERFALL_1B = [
    { room: 0x18, dir: 'east', tx: 9, ty: 1, next: 0x19 },
    { room: 0x19, dir: 'east', tx: 9, ty: 5, next: 0x1a },
    { room: 0x1a, dir: 'east', tx: 9, ty: 5, next: 0x1b },
  ];

  const TAL_TAL_CAVE_MAP = 0x0a;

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

  function liftPot(bot, gs, potTx, potTy, throwDir, customAdj) {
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
      const tolX = customAdj ? 3 : 6;
      const tolY = customAdj ? 3 : 5;
      if (Math.abs(gs.linkX - sx) <= tolX && Math.abs(gs.linkY - sy) <= tolY) {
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

  function jumpRightWater(bot, gs, startTx, laneTy, waterTx) {
    if (gs.linkZ > 0) return ['right'];
    const laneY = laneTy * 16 + 16;
    const edgeX = waterTx * 16 - 6;
    if (Math.abs(gs.linkY - laneY) <= 4 && gs.linkX >= edgeX - 8 && gs.linkX < (waterTx + 1) * 16) {
      if (gs.linkX < edgeX) return ['right'];
      const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER) || 'b';
      return ['right', featherBtn];
    }
    return bot._handleStallRecovery(gs, bot._navigateToTile(gs, startTx, laneTy, { avoidEntities: false }));
  }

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

  function handleB6B7Cross(bot, gs, goEast) {
    if (goEast) {
      if (gs.mapRoom === 0xb6) {
        if (gs.linkTx <= 3) return jumpRightWater(bot, gs, 3, 1, 4);
        if (gs.linkTx <= 6) return jumpRightWater(bot, gs, 6, 1, 7);
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'east', 1));
      }
      if (gs.mapRoom === 0xb7) {
        if (gs.linkTx <= 1) return jumpRightWater(bot, gs, 1, 1, 2);
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'north', 4));
      }
    } else {
      if (gs.mapRoom === 0xb7) {
        if (gs.linkTx >= 3) return jumpLeftWater(bot, gs, 3, 1, 2);
        if (gs.linkX <= 20) return ['left'];
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 0, 1, { avoidEntities: false }));
      }
      if (gs.mapRoom === 0xb6) {
        if (gs.linkTx >= 8) return jumpLeftWater(bot, gs, 8, 1, 7);
        if (gs.linkTx >= 5) return jumpLeftWater(bot, gs, 5, 1, 4);
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'north', 1));
      }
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

  function enterHouse(bot, gs, mapId, room) {
    const door = gs.warps.find((w) => w.pos !== 0xff && (mapId === undefined || w.map === mapId) && w.room === room);
    return door ? bot._handleStallRecovery(gs, bot._enterDoor(gs, door)) : [];
  }

  function handleAnimalTunnel(bot, gs, goEast) {
    const dashActive = bot._owDash && bot._owDash.room === gs.mapRoom && bot.frame < bot._owDash.start + 65;
    if (!dashActive && gs.mapId === MAP.RICHARD_CAVE && (gs.mapRoom === 0xd0 || gs.mapRoom === 0xd1)) {
      const crystalBlocked = gs.mapRoom === 0xd1 && goEast && gs.tiles[3 * 10 + 5] === 0x4e;
      let crab = null;
      let bestDist = Infinity;
      for (const e of gs.entities) {
        if (e.type !== 0xcc || (e.status !== 5 && e.status !== 4)) continue;
        const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
        const hit = d <= 28 || (crystalBlocked && e.x <= 84 && e.y <= 80 && d <= 32);
        if (hit && d < bestDist) {
          bestDist = d;
          crab = e;
        }
      }
      if (crab) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.PEGASUS_BOOTS);
        if (eq) return eq;
        const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
        const dx = crab.x - gs.linkX;
        const dy = crab.y - gs.linkY;
        const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        const slash = bot._pulse(swordBtn, 3, 10);
        return slash ? [face, slash] : [face];
      }
    }
    if (gs.mapId === MAP.RICHARD_CAVE && gs.mapRoom === 0xd0) {
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (goEast) return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
      return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 2, ty: 3 }));
    }
    if (gs.mapId === MAP.RICHARD_CAVE && gs.mapRoom === 0xd1) {
      if (gs.tiles[3 * 10 + 5] === 0x4e) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.PEGASUS_BOOTS);
        if (eq) return eq;
        const bootsBtn = bot._itemButton(gs, ITEM.PEGASUS_BOOTS) || 'b';
        const dash = bot._owDash;
        if (dash && dash.room === 0xd1 && bot.frame < dash.start + 65) {
          return bot.frame < dash.start + 28 ? [bootsBtn] : [dash.dir, bootsBtn];
        }
        bot._owDash = null;
        const tx = goEast ? 4 : 6;
        const ty = 3;
        const dir = goEast ? 'right' : 'left';
        const sx = tx * 16 + 8;
        const sy = ty * 16 + 16;
        const crabNear = gs.entities.some(
          (e) => e.type === 0xcc && (e.status === 5 || e.status === 4) && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 30
        );
        if (!crabNear && Math.abs(gs.linkX - sx) <= 4 && Math.abs(gs.linkY - sy) <= 3) {
          bot._owDash = { room: 0xd1, dir, start: bot.frame };
          return [dir];
        }
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, tx, ty, { avoidEntities: false, noSlash: true }));
      }
      bot._owDash = null;
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      if (!goEast) {
        if (gs.linkY > 65) return ['up'];
        if (gs.linkY < 58) return ['down'];
        return ['left'];
      }
      return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 7, ty: 3 }));
    }
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
  }

  function handleCrossA5West(bot, gs) {
    if (gs.mapRoom === 0xa5 && gs.linkTx >= 3) {
      if (gs.linkTx <= 4 && Math.abs(gs.linkY - 80) <= 6) return ['left'];
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 4, { avoidEntities: false }));
    }
    return null;
  }

  function findHealPickup(bot, gs) {
    if (gs.health > 36) return null;
    const { ENTITY } = Bot;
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

  function dashBreakCrystal(bot, gs, room, standTx, standTy, dir) {
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.PEGASUS_BOOTS);
    if (eq) return eq;
    const bootsBtn = bot._itemButton(gs, ITEM.PEGASUS_BOOTS) || 'b';
    const dash = bot._owDash;
    if (dash && dash.room === room && bot.frame < dash.start + 65) {
      return bot.frame < dash.start + 28 ? [bootsBtn] : [dash.dir, bootsBtn];
    }
    bot._owDash = null;
    const sx = standTx * 16 + 8;
    const sy = standTy * 16 + 16;
    if (Math.abs(gs.linkX - sx) <= 4 && Math.abs(gs.linkY - sy) <= 3) {
      bot._owDash = { room, dir, start: bot.frame };
      return [dir];
    }
    return bot._handleStallRecovery(gs, bot._navigateToTile(gs, standTx, standTy, { avoidEntities: false, noSlash: true }));
  }

  function handleTalTalCave(bot, gs) {
    const r = gs.mapRoom;
    if (r === 0xbb) {
      if (gs.tiles[6 * 10 + 6] === 0x4e || gs.tiles[6 * 10 + 7] === 0x4e) {
        return dashBreakCrystal(bot, gs, 0xbb, 5, 6, 'right');
      }
      bot._owDash = null;
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 6 }));
    }
    if (r === 0xbc) {
      if (gs.tiles[6 * 10 + 1] === 0x4e) {
        return dashBreakCrystal(bot, gs, 0xbc, 0, 6, 'right');
      }
      bot._owDash = null;
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 2));
    }
    bot._owDash = null;
    if (r === 0xb7) {
      // Exact verified 4-step solution: DROP(2,3)U -> LIFT(5,2) -> PUSH(6,2)R -> PUSH(6,3)D -> stairs(7,3)
      if (gs.tiles[3 * 10 + 2] === 0xa7) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 2, 4, 'up'));
      }
      if (gs.tiles[2 * 10 + 5] === 0xdd) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        const topZol = gs.entities.find((e) => e.type === 0x9b && e.y <= 76 && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 56);
        if (topZol) {
          const dx = topZol.x - gs.linkX;
          const dy = topZol.y - gs.linkY;
          if (Math.hypot(dx, dy) <= 24) {
            const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
            const slash = bot._pulse(swordBtn, 3, 10);
            return slash ? [face, slash] : [face];
          }
          const ztx = Math.max(0, Math.min(9, Math.floor(topZol.x / 16)));
          const zty = Math.max(0, Math.min(7, Math.floor(Math.max(0, topZol.y - 8) / 16)));
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, ztx, zty, { avoidEntities: false }));
        }
        // (5,2)=0xdd in Tal Tal Cave 0x0a:0xb7 breaks with a single Sword slash (verified in live RAM!)
        const sx = 5 * 16 + 8;
        const sy = 1 * 16 + 16;
        if (Math.abs(gs.linkX - sx) <= 4 && Math.abs(gs.linkY - sy) <= 5) {
          const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
          const slash = bot._pulse(swordBtn, 4, 12);
          return slash ? ['down', slash] : ['down'];
        }
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 5, 1, { avoidEntities: false, noSlash: true }));
      }
      if (gs.tiles[2 * 10 + 6] === 0xa7) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 5, 2, 'right'));
      }
      if (gs.tiles[3 * 10 + 6] === 0xa7) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 6, 2, 'down'));
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 7, ty: 3 }));
    }
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    if (r === 0xb6 || r === 0xb8 || r === 0xba) {
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
    }
    if (r === 0xb9) {
      const stairs = bot._findStairsTile(gs);
      if (stairs) return bot._handleStallRecovery(gs, bot._enterStairs(gs, stairs));
      return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
    }
    return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
  }

  function handleD3ToTarin(bot, gs) {
    bot._setStage('M14_HONEYCOMB', 'CAMINO A TARIN · PANAL');
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    if (gs.mapRoom === 0xb5 && gs.linkTx >= 9 && gs.linkTy <= 3) return ['right'];
    const crossA5 = handleCrossA5West(bot, gs);
    if (crossA5) return crossA5;
    if (gs.mapRoom === 0x87) {
      const comb = bot._findEntity(gs, HONEYCOMB_ENT);
      if (comb && comb.y >= 64) {
        return walkToEntity(bot, gs, comb);
      }
      const tarin = bot._findEntity(gs, TARIN_BEEHIVE);
      if (tarin) {
        if (tarin.state === 0) {
          return bot._handleStallRecovery(gs, bot._faceAndInteract(gs, tarin.x, tarin.y, 'a', 26, TARIN_BEEHIVE));
        }
        return [];
      }
      if (comb) return walkToEntity(bot, gs, comb);
      return [];
    }
    return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M14_TO_TARIN', TO_TARIN) || []);
  }

  function enterAnimalTunnelFromAA(bot, gs) {
    if (gs.tiles[4 * 10 + 8] === 0xd3) {
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 8, 4, { allowBush: true, avoidEntities: false }));
    }
    return bot._handleStallRecovery(gs, bot._enterStairs(gs, { tx: 8, ty: 4 }));
  }

  function safePassBuzzRoom(bot, gs, tx, ty, exitDir) {
    let btns = bot._navigateToTile(gs, tx, ty, { allowBush: false, noSlash: true, avoidEntities: true });
    if (!btns.length) {
      btns = bot._navigateToTile(gs, tx, ty, { allowBush: false, noSlash: true, avoidEntities: false });
    }
    if (exitDir === 'south' && gs.linkTy === 7) btns = ['down'];
    else if (exitDir === 'north' && gs.linkTy === 0) btns = ['up'];
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
    if (featherBtn && gs.linkZ === 0 && !btns.includes(featherBtn)) {
      const buzzNear = gs.entities.some(
        (e) => (e.type === 0xb9 || e.type === 0xba) && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 22
      );
      if (buzzNear) btns = [...btns, featherBtn];
    }
    return btns;
  }

  function handleHoneycombToPineapple(bot, gs) {
    bot._setStage('M14_PINEAPPLE', 'ALDEA ANIMAL · PIÑA');
    if (gs.isIndoor) {
      if (gs.mapId === MAP.HOUSE && gs.mapRoom === 0xd7) {
        const bear = bot._findEntity(gs, CHEF_BEAR);
        if (bear) {
          return bot._handleStallRecovery(gs, bot._faceAndInteract(gs, bear.x, bear.y, 'a', 26, CHEF_BEAR));
        }
        return [];
      }
      return handleAnimalTunnel(bot, gs, true);
    }
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    if (gs.mapRoom === 0xaa) return enterAnimalTunnelFromAA(bot, gs);
    if (gs.mapRoom === 0xab) return bot._handleStallRecovery(gs, safePassBuzzRoom(bot, gs, 7, 7, 'south'));
    if (gs.mapRoom === 0xbb) return bot._handleStallRecovery(gs, safePassBuzzRoom(bot, gs, 6, 7, 'south'));
    if (gs.mapRoom === 0xdd) {
      // Go below the animal villager 0xd3@(40,80) along y=5 before turning north to (5,3)=0xe2
      if (gs.linkX < 52 && gs.linkY < 90) {
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, Math.max(0, Math.min(2, gs.linkTx)), 5, { avoidEntities: false, noSlash: true }));
      }
      if (gs.linkX < 56 && gs.linkY >= 90) {
        return ['right'];
      }
      return enterHouse(bot, gs, MAP.HOUSE, 0xd7);
    }
    if (TO_AA_FROM_87.some((s) => s.room === gs.mapRoom)) {
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M14_87_AA', TO_AA_FROM_87) || []);
    }
    return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M14_TO_CHEF', TO_CHEF_BEAR) || []);
  }

  function passDesertCF(bot, gs) {
    const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
    const nearLeever = gs.entities.some(
      (e) => e.type === 0x0e && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) <= 22
    );
    let move;
    if (gs.linkX < 118 && gs.linkY < 96) {
      if (gs.linkY < 28) move = ['down'];
      else if (gs.linkX < 102 && gs.linkY <= 36) move = ['right'];
      else if (gs.linkY < 46) move = ['down'];
      else if (gs.linkY > 52) move = ['up'];
      else move = ['right'];
    } else if (gs.linkX >= 114 && gs.linkY < 108) {
      if (gs.linkX < 118) move = ['right'];
      else if (gs.linkX > 122) move = ['left'];
      else move = ['down'];
    } else if (gs.linkY < 108) {
      move = ['down'];
    } else if (gs.linkX > 28) {
      move = ['left'];
    } else if (gs.linkX < 20) {
      move = ['right'];
    } else {
      move = ['down'];
    }
    if (nearLeever && gs.linkZ === 0 && featherBtn) return [...move, featherBtn];
    return move;
  }

  function handleMabeShopHeal(bot, gs, buyBombs) {
    bot._setStage('M14_SHOP', 'TIENDA · CORAZONES');
    if (bot._m14ShopPrevHp && gs.health > bot._m14ShopPrevHp) {
      bot._m14ShopBoughtHearts = true;
    }
    bot._m14ShopPrevHp = gs.health;
    const needBombs = buyBombs && gs.bombCount < 5 && gs.totalRupees >= 10;
    const needHearts = !bot._m14ShopBoughtHearts && gs.health <= (buyBombs ? 24 : 32) && gs.totalRupees >= (needBombs ? 20 : 10);
    if (gs.shopHeldItem === 0 && !needHearts && !needBombs) {
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }
    const keeper = bot._findEntity(gs, 0x4d);
    if (gs.shopHeldItem !== 0 && keeper) {
      bot._m14ShopTryFrames = 0;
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
    const targetX = needBombs ? 128 : 64;
    if (gs.linkY > 74) {
      bot._m14ShopTryFrames = 0;
      return ['up'];
    }
    if (gs.linkY < 66) {
      bot._m14ShopTryFrames = 0;
      return ['down'];
    }
    if (Math.abs(gs.linkX - targetX) > 4) {
      bot._m14ShopTryFrames = 0;
      return [gs.linkX < targetX ? 'right' : 'left'];
    }
    if (gs.shopHeldItem === 0 && !needBombs && needHearts) {
      bot._m14ShopTryFrames = (bot._m14ShopTryFrames || 0) + 1;
      if (bot._m14ShopTryFrames > 60) {
        bot._m14ShopBoughtHearts = true;
        bot._m14ShopTryFrames = 0;
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
      }
    } else {
      bot._m14ShopTryFrames = 0;
    }
    const p = bot._pulse('a', 4, 14);
    return p ? ['up', p] : ['up'];
  }

  function handlePineappleToMarin(bot, gs) {
    bot._setStage('M14_MARIN', 'COSTA TORONBO · MARIN');
    if (gs.isIndoor) {
      if (gs.mapId === MAP.SHOP && gs.mapRoom === 0xa1) return handleMabeShopHeal(bot, gs, false);
      if (gs.mapId === MAP.RICHARD_CAVE) return handleAnimalTunnel(bot, gs, false);
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }
    if (gs.mapRoom === 0x93 && gs.health <= 32 && gs.totalRupees >= 10) {
      return enterHouse(bot, gs, MAP.SHOP, 0xa1);
    }
    if (gs.mapRoom === 0x94) {
      const rock = handleRoom94Rocks(bot, gs);
      if (rock) return rock;
    }
    const inBeach = gs.mapRoom === 0xe0 || gs.mapRoom === 0xe1 || gs.mapRoom === 0xe2;
    const eq = equipPair(bot, gs, ITEM.SWORD, inBeach ? ITEM.SHIELD : ITEM.ROCS_FEATHER);
    if (eq) return eq;
    const heal = findHealPickup(bot, gs);
    if (heal) return walkToEntity(bot, gs, heal);
    if (gs.mapRoom === 0xf5) {
      const marin = bot._findEntity(gs, MARIN_BEACH);
      if (marin) {
        const dx = marin.x - gs.linkX;
        const dy = marin.y - gs.linkY;
        if (Math.hypot(dx, dy) <= 18) {
          const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          const p = bot._pulse('a', 3, 18);
          return p ? [face, p] : [face];
        }
        return bot._handleStallRecovery(gs, walkToEntity(bot, gs, marin));
      }
      return [];
    }
    if (gs.mapRoom === 0xbb) return bot._handleStallRecovery(gs, safePassBuzzRoom(bot, gs, 7, 0, 'north'));
    if (gs.mapRoom === 0xab) return bot._handleStallRecovery(gs, safePassBuzzRoom(bot, gs, 7, 4, null));
    if (gs.mapRoom === 0xdd && gs.linkX > 32 && gs.linkY < 90) {
      return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 3, 5, { avoidEntities: false, noSlash: true }));
    }
    if (TO_TUNNEL_FROM_DD.some((s) => s.room === gs.mapRoom)) {
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M14_DD_AB', TO_TUNNEL_FROM_DD) || []);
    }
    const crossA5 = handleCrossA5West(bot, gs);
    if (crossA5) return crossA5;
    const crossB6 = handleB6B7Cross(bot, gs, false);
    if (crossB6) return crossB6;
    return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M14_AA_F5', TO_MARIN_FROM_AA) || []);
  }

  function handleMarinToWalrus(bot, gs) {
    bot._setStage('M14_WALRUS', 'MORSA · DESIERTO YARNA');
    if (gs.isIndoor) {
      if (gs.mapId === MAP.RICHARD_CAVE) return handleAnimalTunnel(bot, gs, true);
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }
    if (gs.mapRoom === 0x94) {
      const rock = handleRoom94Rocks(bot, gs);
      if (rock) return rock;
    }
    const inBeach = gs.mapRoom === 0xe0 || gs.mapRoom === 0xe1 || gs.mapRoom === 0xe2;
    const eq = equipPair(bot, gs, ITEM.SWORD, inBeach ? ITEM.SHIELD : ITEM.ROCS_FEATHER);
    if (eq) return eq;
    const heal = findHealPickup(bot, gs);
    if (heal) return walkToEntity(bot, gs, heal);
    if (gs.mapRoom === 0xfd) {
      const walrus = bot._findEntity(gs, WALRUS_ENT);
      if (walrus) {
        if (Math.hypot(walrus.x - gs.linkX, walrus.y - gs.linkY) <= 28) {
          const p = bot._pulse('a', 4, 18);
          return p ? ['right', p] : [];
        }
        return bot._handleStallRecovery(gs, bot._faceAndInteract(gs, walrus.x, walrus.y, 'a', 28, WALRUS_ENT));
      }
      return [];
    }
    if (gs.mapRoom === 0xaa) return enterAnimalTunnelFromAA(bot, gs);
    if (gs.mapRoom === 0xab) return bot._handleStallRecovery(gs, safePassBuzzRoom(bot, gs, 7, 7, 'south'));
    if (gs.mapRoom === 0xbb) return bot._handleStallRecovery(gs, safePassBuzzRoom(bot, gs, 6, 7, 'south'));
    if (TO_AA_FROM_F5.some((s) => s.room === gs.mapRoom)) {
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M14_F5_AA', TO_AA_FROM_F5) || []);
    }
    return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M14_AB_FD', TO_WALRUS_FROM_AB) || []);
  }

  function handleLanmola(bot, gs) {
    bot._setStage('M14_LANMOLA', 'DESIERTO YARNA · LANMOLA');
    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    if (gs.isIndoor && gs.mapId === 0x1f) {
      const key = bot._findEntity(gs, 0x30) || bot._findEntity(gs, 0x3c);
      if (key) return walkToEntity(bot, gs, key);
      if (gs.mapRoom === 0xf8) {
        return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
      }
      const stairs = bot._findStairsTile(gs);
      if (stairs) return bot._handleStallRecovery(gs, bot._enterStairs(gs, stairs));
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }
    if (gs.mapRoom === 0xce) {
      const key = bot._findEntity(gs, 0x3c) || bot._findEntity(gs, 0x30);
      if (key) return walkToEntity(bot, gs, key);
      const lanmola = bot._findEntity(gs, LANMOLA);
      if (lanmola) {
        const dx = lanmola.x - gs.linkX;
        const dy = lanmola.y - gs.linkY;
        const dist = Math.hypot(dx, dy);
        const featherBtn = bot._itemButton(gs, ITEM.ROCS_FEATHER);
        if (dist <= 24) {
          const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          const swordBtn = bot._itemButton(gs, ITEM.SWORD) || 'a';
          const slash = bot._pulse(swordBtn, 4, 10);
          const btns = [face];
          if (slash) btns.push(slash);
          if (dist <= 18 && gs.linkZ === 0 && featherBtn) btns.push(featherBtn);
          return btns;
        }
        const safeTx = lanmola.x < 72 ? 2 : 7;
        const safeTy = lanmola.y < 64 ? 2 : 5;
        const btns = bot._handleStallRecovery(gs, bot._navigateToTile(gs, safeTx, safeTy, { avoidEntities: false, noSlash: true }));
        if (dist <= 18 && gs.linkZ === 0 && featherBtn && !btns.includes(featherBtn)) btns.push(featherBtn);
        return btns;
      }
      return [];
    }
    if (gs.mapRoom === 0xcf) return passDesertCF(bot, gs);
    const heal = findHealPickup(bot, gs);
    if (heal) return walkToEntity(bot, gs, heal);
    return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M14_TO_LANMOLA', TO_LANMOLA) || []);
  }

  function handleAnglerKeyToD4(bot, gs) {
    bot._recordMilestone('M14_ANGLER_KEY', 'Llave del Pescador obtenida', gs);
    bot._setStage('M15_ENTER_D4', 'CAMINO AL TÚNEL DEL PESCADOR');
    const waterfallOpen = Boolean(gs.owStatus && (gs.owStatus[0x2b] & 0x10) !== 0);

    if (gs.isIndoor) {
      if (gs.mapId === MAP.SHOP && gs.mapRoom === 0xa1) return handleMabeShopHeal(bot, gs, true);
      if (gs.mapId === MAP.RICHARD_CAVE) return handleAnimalTunnel(bot, gs, false);
      if (gs.mapId === TAL_TAL_CAVE_MAP) return handleTalTalCave(bot, gs);
      if (gs.mapId === 0x1f) {
        const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
        if (eq) return eq;
        if (gs.mapRoom === 0xf8) {
          return bot._handleStallRecovery(gs, bot._exitDungeonDoor(gs, 'east', { preferredLane: 4 }));
        }
        const stairs = bot._findStairsTile(gs);
        if (stairs) return bot._handleStallRecovery(gs, bot._enterStairs(gs, stairs));
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
      }
      const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
      if (eq) return eq;
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 4));
    }

    if (!waterfallOpen && gs.mapRoom === 0x93 && ((gs.health <= 24 && gs.totalRupees >= 10) || (gs.bombCount < 5 && gs.totalRupees >= 10))) {
      return enterHouse(bot, gs, MAP.SHOP, 0xa1);
    }
    if (!waterfallOpen && gs.mapRoom === 0x52 && gs.health < gs.maxHearts * 8) {
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'east', 6));
    }
    if (!waterfallOpen && gs.mapRoom === 0x53) {
      if (gs.health < gs.maxHearts * 8) {
        if (gs.linkX < 76 || gs.linkX > 84 || gs.linkY > 86) {
          const out = [];
          if (gs.linkX < 76) out.push('right');
          else if (gs.linkX > 84) out.push('left');
          if (gs.linkY > 86) out.push('up');
          return out.length ? [out[0]] : [];
        }
        const p = bot._pulse('a', 3, 24);
        return p ? ['up', p] : [];
      }
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'west', 6));
    }

    if (gs.mapRoom === 0x94) {
      const rock = handleRoom94Rocks(bot, gs);
      if (rock) return rock;
    }
    if (gs.mapRoom === 0x25 && !waterfallOpen) {
      const r33 = gs.tiles[3 * 10 + 3] === 0x20;
      const r32 = gs.tiles[2 * 10 + 3] === 0x20;
      if (((r33 || r32) && gs.linkTx <= 5 && gs.linkTy >= 2) || gs.carrying > 0) {
        const rockTy = r33 ? 3 : 2;
        const lifted = liftPot(bot, gs, 3, rockTy, 'down');
        if (lifted) return lifted;
      }
    }
    if (gs.mapRoom === 0x28 && (gs.tiles[5 * 10 + 5] === 0x20 || gs.carrying > 0)) {
      if (!waterfallOpen && (gs.linkTx <= 4 || gs.carrying > 0)) {
        const lifted = liftPot(bot, gs, 5, 5, 'left');
        if (lifted) return lifted;
      }
      if (waterfallOpen && (gs.linkTx >= 6 || gs.carrying > 0)) {
        const lifted = liftPot(bot, gs, 5, 5, 'right');
        if (lifted) return lifted;
      }
    }
    if (gs.mapRoom === 0x17 && waterfallOpen && (gs.tiles[3 * 10 + 4] === 0x20 || gs.carrying > 0)) {
      const lifted = liftPot(bot, gs, 4, 3, 'right');
      if (lifted) return lifted;
    }

    const eq = equipPair(bot, gs, ITEM.SWORD, ITEM.ROCS_FEATHER);
    if (eq) return eq;
    const heal = findHealPickup(bot, gs);
    if (heal) return walkToEntity(bot, gs, heal);

    if (gs.mapRoom === 0x29) {
      if (!waterfallOpen) {
        if (gs.linkTx <= 1) return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 1));
        return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'east', 6));
      }
      if (gs.linkTx >= 3) return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'south', 3));
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'west', 5));
    }
    if (gs.mapRoom === 0x39) {
      if (!waterfallOpen) return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'north', 3));
      return bot._handleStallRecovery(gs, bot._exitRoom(gs, 'north', 1));
    }

    if (gs.mapRoom === 0xbb) return bot._handleStallRecovery(gs, safePassBuzzRoom(bot, gs, 7, 0, 'north'));
    if (gs.mapRoom === 0xab) return bot._handleStallRecovery(gs, safePassBuzzRoom(bot, gs, 7, 4, null));
    if (waterfallOpen) {
      if (gs.mapRoom === 0x2b) {
        const d4Door = gs.warps.find((w) => w.pos !== 0xff && w.map === MAP.ANGLERS_TUNNEL);
        if (d4Door && gs.linkTy <= 3) {
          return bot._handleStallRecovery(gs, bot._enterDoor(gs, d4Door));
        }
        return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M15_TO_CAVE17', TO_CAVE_17) || []);
      }
      if (gs.mapRoom === 0x17) {
        return enterHouse(bot, gs, TAL_TAL_CAVE_MAP, 0xb6);
      }
      if (gs.mapRoom === 0x19 && gs.linkTy <= 4) {
        return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 2, 5, { avoidEntities: false }));
      }
      if (gs.mapRoom === 0x1b) {
        if (gs.linkTy >= 6 && gs.linkTx <= 1) return ['up'];
        if (gs.linkX < 68 || gs.linkX > 84) {
          return bot._handleStallRecovery(gs, bot._navigateToTile(gs, 4, 5, { avoidEntities: false, noSlash: true }));
        }
        return ['down'];
      }
      if (TO_WATERFALL_1B.some((s) => s.room === gs.mapRoom)) {
        return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M15_TO_1B', TO_WATERFALL_1B) || []);
      }
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M15_TO_CAVE17', TO_CAVE_17) || []);
    }
    if (gs.mapRoom === 0x2b) {
      if (gs.tiles[5 * 10 + 4] === 0x54) {
        return bot._handleStallRecovery(gs, bot._pushBlockFrom(gs, 4, 6, 'up'));
      }
      return [];
    }
    if (gs.mapRoom === 0xcf) return passDesertCF(bot, gs);
    if (TO_TUNNEL_FROM_CE.some((s) => s.room === gs.mapRoom)) {
      return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M15_CE_AB', TO_TUNNEL_FROM_CE) || []);
    }
    const crossA5 = handleCrossA5West(bot, gs);
    if (crossA5) return crossA5;
    const crossB6 = handleB6B7Cross(bot, gs, false);
    if (crossB6) return crossB6;
    return bot._handleStallRecovery(gs, bot._followStepRoute(gs, 'M15_TO_KH', TO_ANGLER_KEYHOLE) || []);
  }

  function handleAnglerTunnelApproach(bot, gs) {
    if (!gs.isIndoor || gs.mapId !== MAP.SHOP) {
      bot._m14ShopBoughtHearts = false;
      bot._m14ShopPrevHp = 0;
      bot._m14ShopTryFrames = 0;
    }
    if (gs.hasAnglerKey !== 0) {
      return handleAnglerKeyToD4(bot, gs);
    }
    const walrusAwake = Boolean(gs.owStatus && (gs.owStatus[0xfd] & 0x20) !== 0);
    if (walrusAwake) {
      return handleLanmola(bot, gs);
    }
    if (gs.marinFollowing !== 0) {
      return handleMarinToWalrus(bot, gs);
    }
    if (gs.tradeItem >= 7) {
      return handlePineappleToMarin(bot, gs);
    }
    if (gs.tradeItem === 6) {
      return handleHoneycombToPineapple(bot, gs);
    }
    return handleD3ToTarin(bot, gs);
  }

  Bot.registerChapter('OW_ANGLER_TUNNEL', handleAnglerTunnelApproach);
})(typeof window !== 'undefined' ? window : globalThis);
