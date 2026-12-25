#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
globalThis.require = require;

const root = path.resolve(__dirname, '..');
vm.runInThisContext(fs.readFileSync(path.join(root, 'vendor/gambatte_wasm_b64.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(root, 'vendor/gambatte_libretro.classic.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(root, 'gbc-emulator.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(root, 'gbc-bot.js'), 'utf8'));

// Load modular chapter scripts (bot/*.js) in deterministic order
const botDir = path.join(root, 'bot');
if (fs.existsSync(botDir)) {
  const files = fs
    .readdirSync(botDir)
    .filter((f) => f.endsWith('.js'))
    .sort();
  for (const file of files) {
    vm.runInThisContext(fs.readFileSync(path.join(botDir, file), 'utf8'));
  }
}

const ROM_NAME =
  "Legend_of_Zelda,_The_-_Link's_Awakening_DX_(USA,_Europe)_(Rev_1)_(SGB_Enhanced)_(GB_Compatible).gbc";
const CHECKPOINT_DIR = path.join(root, 'roms', '.checkpoints');

const args = process.argv.slice(2);
const positionalMax = args.find((a) => /^\d+$/.test(a));
const maxFrames = Number(positionalMax || 45000);
const dumpTransitions = args.includes('--verbose');
const dumpRooms = args.includes('--dump-rooms');
const dumpOw = args.includes('--dump-ow');
const getArgVal = (prefix) => {
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : null;
};
const targetMilestone =
  getArgVal('--target=') || (args.includes('--continue-d1') ? 'M7_D1_CLEAR' : 'M6_ENTER_D1');
const saveCheckpoint = getArgVal('--save-checkpoint=');
const fromCheckpoint = getArgVal('--from=');
const targetRoom = getArgVal('--room=');
const traceRoom = getArgVal('--trace-room=');
const expectedMilestones = getArgVal('--expect-milestones=');

function isRoom(gs, room) {
  const map = gs.isIndoor ? gs.mapId.toString(16) : 'ow';
  return room && gs.gameplayType === globalThis.AlwaysOnBot.GAMEPLAY.WORLD &&
    gs.roomTransition === 0 && `${map}:${gs.mapRoom.toString(16)}` === room;
}

function dumpRoom(gs) {
  const lines = [];
  for (let ty = 0; ty < 8; ty += 1) {
    const row = [];
    for (let tx = 0; tx < 10; tx += 1) {
      row.push(gs.tiles[ty * 10 + tx].toString(16).padStart(2, '0'));
    }
    lines.push('  ' + row.join(' '));
  }
  return lines.join('\n');
}

function dumpRoomWithPhysics(gs, bot) {
  const lines = [];
  for (let ty = 0; ty < 8; ty += 1) {
    const t = [];
    const p = [];
    for (let tx = 0; tx < 10; tx += 1) {
      const id = gs.tiles[ty * 10 + tx];
      t.push(id.toString(16).padStart(2, '0'));
      p.push(bot._getTilePhysics(gs, id).toString(16).padStart(2, '0'));
    }
    lines.push(`  y=${ty} T: ${t.join(' ')} | P: ${p.join(' ')}`);
  }
  return lines.join('\n');
}

(async () => {
  const romBytes = fs.readFileSync(path.join(root, 'roms', ROM_NAME));
  const runner = new globalThis.AlwaysOnGBC.GambatteRunner();
  await runner.loadRom(new Uint8Array(romBytes), ROM_NAME);
  const bot = globalThis.AlwaysOnBot.createBot(runner.romBytes);
  console.log('Physics table offset:', bot.physics ? '0x' + bot.physics.offset.toString(16) : 'MISSING');

  if (fromCheckpoint) {
    const statePath = path.join(CHECKPOINT_DIR, `${fromCheckpoint}.state`);
    const metaPath = path.join(CHECKPOINT_DIR, `${fromCheckpoint}.json`);
    const stateBytes = fs.readFileSync(statePath);
    if (!runner.unserializeState(new Uint8Array(stateBytes))) {
      throw new Error(`Failed to load checkpoint state: ${statePath}`);
    }
    if (fs.existsSync(metaPath)) {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      if (Array.isArray(meta.milestones)) {
        for (const m of meta.milestones) {
          bot.seenMilestones.add(m);
        }
        bot.milestonesDone = bot.seenMilestones.size;
      }
      console.log(`Loaded checkpoint "${fromCheckpoint}" (${meta.stage}, seeded ${bot.milestonesDone} milestones)`);
    } else {
      console.log(`Loaded checkpoint "${fromCheckpoint}"`);
    }
    bot.frame = 0;
  }

  let lastMilestoneCount = bot.milestonesDone;
  let lastStage = '';
  let lastRoomKey = '';
  let lastInvOpen = false;
  let stalledRoomFrames = 0;
  let roomFrames = 0;
  let deaths = 0;
  let reachedTarget = false;
  const dumpedIndoorRooms = new Set();
  const dumpedOwRooms = new Set();

  for (let f = 0; f < maxFrames; f += 1) {
    const gs = bot.tick(runner);
    if (gs.gameplayType === globalThis.AlwaysOnBot.GAMEPLAY.WORLD && gs.health === 0) {
      deaths += 1;
      console.error(`FAIL: Link perdió toda la vida en f=${bot.frame}.`);
      break;
    }

    if (isRoom(gs, traceRoom) && f % 6 === 0) {
      const entities = gs.entities.map((e) =>
        `${e.type.toString(16)}@(${e.x},${e.y})=${e.status}/${e.state}/${e.hp}:${e.role ?? "-"}`).join(' ');
      console.log(
        `TRACE f=${f} link=(${gs.linkX},${gs.linkY}) dir=${gs.linkDir} anim=${gs.linkAnim} blk=${gs.linkBlocked} carry=${gs.carrying} hp=${gs.health} input=${runner.joypadMask} ${entities}`
      );
    }

    reachedTarget = targetRoom ? isRoom(gs, targetRoom) : bot.seenMilestones.has(targetMilestone);
    if (targetRoom && reachedTarget) break;

    runner.runFrame();

    const roomKey = `${gs.gameplayType}:${gs.isIndoor}:${gs.mapId.toString(16)}:${gs.mapRoom.toString(16)}`;
    if (roomKey !== lastRoomKey) {
      if (dumpTransitions) {
        console.log(
          `[f=${f}] ${bot.stage} gp=${gs.gameplayType} in=${gs.isIndoor} map=0x${gs.mapId.toString(16)} rm=0x${gs.mapRoom.toString(16)} link=(${gs.linkX},${gs.linkY}) t=(${gs.linkTx},${gs.linkTy}) hp=${gs.health} sh=${gs.shieldLevel} sw=${gs.swordLevel} sk=${gs.smallKeys} bk=${gs.hasBossKey} bw=${gs.hasBowWow} br=${gs.braceletLevel} toad=${gs.hasToadstool} pow=${gs.powderCount} tarin=${gs.tarinFlag} tk=${gs.hasTailKey} inv=[${gs.slotB.toString(16)},${gs.slotA.toString(16)}|${gs.inv.map((x) => x.toString(16)).join(',')}] ent=${gs.entities.map((e) => `${e.type.toString(16)}@(${e.x},${e.y})`).join(',')}`
        );
      }
      lastRoomKey = roomKey;
      stalledRoomFrames = 0;
      roomFrames = 0;
    } else {
      if (gs.roomTransition === 0) roomFrames += 1;
      if (gs.dialogState === 0 && gs.linkBlocked < 2 && gs.roomTransition === 0) {
        stalledRoomFrames += 1;
      }
    }

    if (dumpRooms && gs.isIndoor === 1 && gs.roomTransition === 0 && roomFrames >= 20) {
      const irk = `${gs.mapId.toString(16)}:${gs.mapRoom.toString(16)}`;
      if (!dumpedIndoorRooms.has(irk)) {
        dumpedIndoorRooms.add(irk);
        const wlist = gs.warps
          .filter((w) => w.pos !== 0xff && (w.map !== 0 || w.room !== 0))
          .map((w) => ({ t: [w.tx, w.ty], c: w.cat, m: w.map, r: '0x' + w.room.toString(16), dst: [w.dstX, w.dstY] }));
        console.log(
          `=== ROOM INDOOR map=0x${gs.mapId.toString(16)} rm=0x${gs.mapRoom.toString(16)} ss=${gs.isSideScroll} rs=0x${gs.roomStatus.toString(16)} sk=${gs.smallKeys} bk=${gs.hasBossKey} bw=${gs.hasBowWow} br=${gs.braceletLevel} link=(${gs.linkX},${gs.linkY}) ===`
        );
        console.log(dumpRoomWithPhysics(gs, bot));
        console.log('  WARPS:', JSON.stringify(wlist));
        console.log('  ENTS:', gs.entities.map((e) => `0x${e.type.toString(16)}@(${e.x},${e.y}) st=${e.status}/${e.state} hp=${e.hp}`).join(', '));
      }
    }

    if (dumpOw && gs.isIndoor === 0 && (gs.hasInstrument1 & 0x02) !== 0 && gs.roomTransition === 0 && roomFrames >= 12) {
      const ork = `0:${gs.mapRoom.toString(16)}`;
      if (!dumpedOwRooms.has(ork)) {
        dumpedOwRooms.add(ork);
        const wlist = gs.warps
          .filter((w) => w.pos !== 0xff && (w.map !== 0 || w.room !== 0))
          .map((w) => ({ t: [w.tx, w.ty], c: w.cat, m: w.map, r: '0x' + w.room.toString(16), dst: [w.dstX, w.dstY] }));
        console.log(
          `=== ROOM OW rm=0x${gs.mapRoom.toString(16)} rs=0x${gs.roomStatus.toString(16)} bw=${gs.hasBowWow} link=(${gs.linkX},${gs.linkY}) ===`
        );
        console.log(dumpRoomWithPhysics(gs, bot));
        console.log('  WARPS:', JSON.stringify(wlist));
        console.log('  ENTS:', gs.entities.map((e) => `0x${e.type.toString(16)}@(${e.x},${e.y}) st=${e.status}/${e.state} hp=${e.hp}`).join(', '));
      }
    }

    if (bot.stage !== lastStage) {
      console.log(
        `STAGE [f=${f} ${(f / 59.7275).toFixed(1)}s]: ${bot.stage} (${bot.stageLabel}) rm=0x${gs.mapRoom.toString(16)} in=${gs.isIndoor}`
      );
      lastStage = bot.stage;
    }

    if (bot.milestonesDone > lastMilestoneCount) {
      for (const m of bot.milestoneLog) {
        if (m.frame === bot.frame) {
          console.log('MILESTONE:', JSON.stringify(m));
        }
      }
      lastMilestoneCount = bot.milestonesDone;
    }

    if (gs.gameplayType === 0x0c && !lastInvOpen && dumpTransitions) {
      console.log(
        `  INV OPEN [f=${f}] cur=${gs.invCursor} B=${gs.slotB} A=${gs.slotA} inv=[${gs.inv.join(',')}]`
      );
    }
    lastInvOpen = gs.gameplayType === 0x0c;

    if (stalledRoomFrames === 1800) {
      console.log(
        `WARNING: Same room for 30s [f=${f}] stage=${bot.stage} map=0x${gs.mapId.toString(16)} rm=0x${gs.mapRoom.toString(16)} in=${gs.isIndoor} ss=${gs.isSideScroll} rs=0x${gs.roomStatus.toString(16)} sk=${gs.smallKeys} bk=${gs.hasBossKey} hp=${gs.health} link=(${gs.linkX},${gs.linkY}) t=(${gs.linkTx},${gs.linkTy}) dlg=${gs.dialogState}/${gs.dialogWaiting} blk=${gs.linkBlocked} warps=${JSON.stringify(gs.warps.filter((w) => w.pos !== 0xff).map((w) => ({ t: [w.tx, w.ty], m: w.map, r: w.room.toString(16) })))}`
      );
      console.log('Entities:', gs.entities.map((e) => `0x${e.type.toString(16)}@(${e.x},${e.y}) st=${e.status}/${e.state} hp=${e.hp}`).join(', '));
      console.log('Tiles+Phys:\n' + dumpRoomWithPhysics(gs, bot));
    }

    if (reachedTarget) break;
  }

  if (expectedMilestones !== null && bot.milestonesDone !== Number(expectedMilestones)) {
    console.error(`FAIL: Se esperaban ${expectedMilestones} hitos y se registraron ${bot.milestonesDone}.`);
    reachedTarget = false;
  }

  if (reachedTarget && deaths === 0) {
    console.log(`SUCCESS: Target "${targetRoom || targetMilestone}" reached!`);
    if (saveCheckpoint) {
      fs.mkdirSync(CHECKPOINT_DIR, { recursive: true });
      const stateBytes = runner.serializeState();
      if (!stateBytes) throw new Error('serializeState returned null');
      const statePath = path.join(CHECKPOINT_DIR, `${saveCheckpoint}.state`);
      const metaPath = path.join(CHECKPOINT_DIR, `${saveCheckpoint}.json`);
      fs.writeFileSync(statePath, stateBytes);
      fs.writeFileSync(
        metaPath,
        JSON.stringify(
          {
            name: saveCheckpoint,
            target: targetRoom || targetMilestone,
            frame: bot.frame,
            stage: bot.stage,
            milestones: [...bot.seenMilestones],
            savedAt: new Date().toISOString(),
          },
          null,
          2
        )
      );
      console.log(`Saved checkpoint "${saveCheckpoint}" -> ${statePath} (${stateBytes.length} bytes)`);
    }
  }

  const finalGs = globalThis.AlwaysOnBot.readState(runner);
  console.log('FINAL:', {
    frame: bot.frame,
    stage: bot.stage,
    gp: finalGs.gameplayType,
    in: finalGs.isIndoor,
    mapId: '0x' + finalGs.mapId.toString(16),
    room: '0x' + finalGs.mapRoom.toString(16),
    link: [finalGs.linkX, finalGs.linkY],
    hp: finalGs.health,
    smallKeys: finalGs.smallKeys,
    bossKey: finalGs.hasBossKey,
    rupees: finalGs.rupees,
    pendingRupees: finalGs.pendingRupees,
    tradeItem: finalGs.tradeItem,
    goldenLeaves: finalGs.goldenLeaves,
    bombs: finalGs.bombCount,
    shopHeld: finalGs.shopHeldItem,
    deaths,
    milestoneCount: bot.milestonesDone,
    milestones: [...bot.seenMilestones],
  });

  if (!reachedTarget || deaths > 0) {
    process.exitCode = 1;
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
