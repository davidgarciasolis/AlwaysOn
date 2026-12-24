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

const ROM_NAME =
  "Legend_of_Zelda,_The_-_Link's_Awakening_DX_(USA,_Europe)_(Rev_1)_(SGB_Enhanced)_(GB_Compatible).gbc";
const maxFrames = Number(process.argv[2] || 45000);
const dumpTransitions = process.argv.includes('--verbose');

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

(async () => {
  const romBytes = fs.readFileSync(path.join(root, 'roms', ROM_NAME));
  const runner = new globalThis.AlwaysOnGBC.GambatteRunner();
  await runner.loadRom(new Uint8Array(romBytes), ROM_NAME);
  const bot = globalThis.AlwaysOnBot.createBot(runner.romBytes);
  console.log('Physics table offset:', bot.physics ? '0x' + bot.physics.offset.toString(16) : 'MISSING');

  let lastMilestoneCount = 0;
  let lastStage = '';
  let lastRoomKey = '';
  let lastInvOpen = false;
  let stalledRoomFrames = 0;
  let prevRoomKey = '';

  for (let f = 0; f < maxFrames; f += 1) {
    const gs = bot.tick(runner);
    runner.runFrame();

    const roomKey = `${gs.gameplayType}:${gs.isIndoor}:${gs.mapId.toString(16)}:${gs.mapRoom.toString(16)}`;
    if (roomKey !== lastRoomKey) {
      if (dumpTransitions) {
        console.log(
          `[f=${f}] ${bot.stage} gp=${gs.gameplayType} in=${gs.isIndoor} map=0x${gs.mapId.toString(16)} rm=0x${gs.mapRoom.toString(16)} link=(${gs.linkX},${gs.linkY}) t=(${gs.linkTx},${gs.linkTy}) sh=${gs.shieldLevel} sw=${gs.swordLevel} toad=${gs.hasToadstool} pow=${gs.powderCount} tarin=${gs.tarinFlag} tk=${gs.hasTailKey} inv=[${gs.slotB.toString(16)},${gs.slotA.toString(16)}|${gs.inv.map((x) => x.toString(16)).join(',')}] cur=${gs.invCursor} ent=${gs.entities.map((e) => `${e.type.toString(16)}@(${e.x},${e.y})`).join(',')}`
        );
      }
      lastRoomKey = roomKey;
      stalledRoomFrames = 0;
    } else if (gs.dialogState === 0 && gs.linkBlocked === 0 && gs.roomTransition === 0) {
      stalledRoomFrames += 1;
    }

    if (bot.stage !== lastStage) {
      console.log(
        `STAGE [f=${f} ${(f / 59.7275).toFixed(1)}s]: ${bot.stage} (${bot.stageLabel}) rm=0x${gs.mapRoom.toString(16)} in=${gs.isIndoor}`
      );
      lastStage = bot.stage;
    }

    if (bot.milestonesDone > lastMilestoneCount) {
      for (let i = lastMilestoneCount; i < bot.milestoneLog.length; i += 1) {
        console.log('MILESTONE:', JSON.stringify(bot.milestoneLog[i]));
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
        `WARNING: Same room for 30s [f=${f}] stage=${bot.stage} rm=0x${gs.mapRoom.toString(16)} in=${gs.isIndoor} link=(${gs.linkX},${gs.linkY}) t=(${gs.linkTx},${gs.linkTy}) dlg=${gs.dialogState}/${gs.dialogWaiting} blk=${gs.linkBlocked} warps=${JSON.stringify(gs.warps.filter((w) => w.pos !== 0xff).map((w) => ({ t: [w.tx, w.ty], m: w.map, r: w.room.toString(16) })))}`
      );
      console.log('Entities:', gs.entities.map((e) => `0x${e.type.toString(16)}@(${e.x},${e.y}) st=${e.status}/${e.state}`).join(', '));
      console.log('Tiles:\n' + dumpRoom(gs));
      break;
    }

    if (bot.seenMilestones.has('M6_ENTER_D1') && !process.argv.includes('--continue-d1')) {
      console.log('SUCCESS: Phase 1 (M0..M6 Enter Tail Cave) completed!');
      break;
    }

    if (bot.seenMilestones.has('M7_D1_CLEAR')) {
      console.log('SUCCESS: Phase 1 (M0..M7 D1 clear) completed!');
      break;
    }
    prevRoomKey = roomKey;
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
    milestones: [...bot.seenMilestones],
  });

  if (!bot.seenMilestones.has('M6_ENTER_D1')) {
    process.exitCode = 1;
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
