(function (global) {
  'use strict';

  // Exact LADX memory addresses (read-only via runner.readByte — ZERO writes)
  const ADDR = {
    GAMEPLAY_TYPE: 0xdb95,
    GAMEPLAY_SUBTYPE: 0xdb96,
    IS_INDOOR: 0xdba5,
    SAVE_SLOT: 0xdba6,
    NAME_CHAR_IDX: 0xdbaa,
    INV_CURSOR: 0xdba3,
    INDOOR_ROOM: 0xdbae,

    ROOM_TRANSITION: 0xc124,
    ROOM_TRANS_DIR: 0xc125,
    INV_APPEARING: 0xc14f,
    GRABBING: 0xc15a,
    CARRYING: 0xc15c,
    DIALOG_STATE: 0xc19f,
    DIALOG_WAITING: 0xc1cc,

    ENT_X: 0xc200,
    ENT_Y: 0xc210,
    ENT_STATUS: 0xc280,
    ENT_SPEED_X: 0xc240,
    ENT_SPEED_Y: 0xc250,
    ENT_PRIVATE_STATE: 0xc2b0,
    ENT_MASK: 0xc2c0,
    ENT_TIMER: 0xc2e0,
    ENT_STATE: 0xc290,
    ENT_Z: 0xc310,
    ENT_IMMUNE: 0xc350,
    ENT_HP: 0xc360,
    ENT_FACING: 0xc380,
    ENT_TYPE: 0xc3a0,
    ENT_VARIANT: 0xc3b0,
    ENT_COUNTER: 0xc3d0,
    ENT_INVULN: 0xc420,

    CRANE_X: 0xd204,
    CRANE_Y: 0xd205,
    SLIME_EEL_HITS: 0xd204,
    SHOP_HELD_ITEM: 0xc509,

    WARPS_BASE: 0xd401,
    WARP_POS_BASE: 0xd416,
    ROOM_OBJECTS: 0xd711,
    CRYSTAL_SWITCH: 0xd6fb,
    OW_ROOM_STATUS: 0xd800,
    INDOOR1_ROOM_STATUS: 0xd900,
    D2_ROOM_STATUS: 0xd920,
    D3_ROOM_STATUS: 0xd940,
    D4_ROOM_STATUS: 0xd960,
    D5_ROOM_STATUS: 0xd980,
    INDOOR2_ROOM_STATUS: 0xda00,

    SLOT_B: 0xdb00,
    SLOT_A: 0xdb01,
    INV_START: 0xdb02,
    HAS_FLIPPERS: 0xdb0c,
    TRADE_ITEM: 0xdb0e,
    HAS_TAIL_KEY: 0xdb11,
    HAS_ANGLER_KEY: 0xdb12,
    HAS_FACE_KEY: 0xdb13,
    HAS_BIRD_KEY: 0xdb14,
    GOLDEN_LEAVES: 0xdb15,
    BRACELET_LEVEL: 0xdb43,
    SHIELD_LEVEL: 0xdb44,
    TARIN_FLAG: 0xdb48,
    HAS_TOADSTOOL: 0xdb4b,
    POWDER_COUNT: 0xdb4c,
    BOMB_COUNT: 0xdb4d,
    SWORD_LEVEL: 0xdb4e,
    HAS_BOWWOW: 0xdb56,
    HEALTH: 0xdb5a,
    MAX_HEARTS: 0xdb5b,
    RUPEES_HI: 0xdb5d,
    RUPEES_LO: 0xdb5e,
    RUPEES_ADD_HI: 0xdb8f,
    RUPEES_ADD_LO: 0xdb90,
    HAS_INSTRUMENT1: 0xdb65,
    HAS_INSTRUMENT2: 0xdb66,
    HAS_INSTRUMENT3: 0xdb67,
    HAS_INSTRUMENT4: 0xdb68,
    HAS_INSTRUMENT5: 0xdb69,
    MARIN_FOLLOWING: 0xdb73,
    MARIN_AT_VILLAGE: 0xdb74,
    GHOST_FOLLOWING: 0xdb79,
    GHOST_VISITED_HOUSE: 0xdb7a,
    HAS_DUNGEON_MAP: 0xdbcc,
    HAS_COMPASS: 0xdbcd,
    HAS_STONE_BEAK: 0xdbce,
    HAS_BOSS_KEY: 0xdbcf,
    SMALL_KEYS: 0xdbd0,
    FILE1_HEALTH: 0xdc06,

    LINK_X: 0xff98,
    LINK_Y: 0xff99,
    LINK_DIVING: 0xff9c,
    LINK_ANIM: 0xff9d,
    LINK_DIR: 0xff9e,
    LINK_BLOCKED: 0xffa1,
    LINK_Z: 0xffa2,
    BUTTONS_DELAY: 0xffb5,
    TILE_UNDER_LINK: 0xffb8,
    MAP_ROOM: 0xfff6,
    MAP_ID: 0xfff7,
    ROOM_STATUS: 0xfff8,
    IS_SIDESCROLL: 0xfff9,
    LINK_ROOM_POS: 0xfffa,
  };

  const GAMEPLAY = {
    INTRO: 0x00,
    CREDITS: 0x01,
    FILE_SELECT: 0x02,
    FILE_NEW: 0x03,
    WORLD: 0x0b,
    INVENTORY: 0x0c,
  };

  const ITEM = {
    SWORD: 0x01,
    BOMBS: 0x02,
    BRACELET: 0x03,
    SHIELD: 0x04,
    BOW: 0x05,
    HOOKSHOT: 0x06,
    MAGIC_ROD: 0x07,
    PEGASUS_BOOTS: 0x08,
    OCARINA: 0x09,
    ROCS_FEATHER: 0x0a,
    SHOVEL: 0x0b,
    MAGIC_POWDER: 0x0c,
    BOOMERANG: 0x0d,
  };

  const ENTITY = {
    CHEST: 0x07,
    OCTOROK: 0x09,
    OCTOROK_ROCK: 0x0a,
    MOBLIN: 0x0b,
    MOBLIN_SWORD: 0x14,
    KEESE: 0x19,
    POLS_VOICE: 0x18,
    STALFOS_AGG: 0x1a,
    ZOL: 0x1b,
    GEL: 0x1c,
    STALFOS_EV: 0x1e,
    HARDHAT: 0x20,
    MINI_MOLDORM: 0x29,
    HEART: 0x2d,
    RUPEE: 0x2e,
    FAIRY: 0x2f,
    KEY_DROP: 0x30,
    SWORD_PICKUP: 0x31,
    HEART_CONTAINER: 0x36,
    INSTRUMENT: 0x39,
    TOADSTOOL: 0x3a,
    TARIN: 0x3f,
    WITCH: 0x40,
    OWL_EVENT: 0x41,
    BOO_BUDDY: 0x50,
    MOLDORM: 0x59,
    GENIE: 0x5c,
    BOWWOW: 0x6d,
    FIREBALL: 0x7d,
    GOPONGA_FLOWER: 0x7e,
    ROLLING_BONES: 0x81,
    HINOX: 0x89,
    SHY_GUY: 0x8f,
    THREE_OF_A_KIND: 0x90,
    BUZZ_BLOB: 0xb9,
    URCHIN: 0xc5,
    ZORA: 0xcb,
    KING_MOBLIN: 0xe4,
  };

  const HOSTILE_SWORD_ENTITIES = new Set([
    0x09, 0x0b, 0x0d, 0x0e, 0x0f, 0x10, 0x11, 0x12, 0x14,
    0x19, 0x1a, 0x1b, 0x1c, 0x1e, 0x20, 0x29, 0x2a, 0x2b,
    0x2c, 0x50, 0x59, 0x5c, 0x81, 0x89, 0x8f, 0xe4,
  ]);

  const MAP = {
    TAIL_CAVE: 0x00,
    BOTTLE_GROTTO: 0x01,
    KEY_CAVERN: 0x02,
    ANGLERS_TUNNEL: 0x03,
    CATFISHS_MAW: 0x04,
    SHOP: 0x0e,
    TRENDY_GAME: 0x0f,
    HOUSE: 0x10,
    RICHARD_CAVE: 0x11,
    KANALET_CASTLE: 0x14,
    MOBLIN_CAVE: 0x15,
    GHOST_HOUSE: 0x1e,
  };

  const DIR_TO_BTN = {
    north: 'up',
    south: 'down',
    east: 'right',
    west: 'left',
  };

  const BTN_BITS = {
    b: 0,
    select: 2,
    start: 3,
    up: 4,
    down: 5,
    left: 6,
    right: 7,
    a: 8,
  };

  const PHYSICS_SIG = [
    0x01, 0x00, 0x00, 0x00, 0x00, 0x01, 0x01, 0x01,
    0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x07, 0x00,
  ];

  // ---------------------------------------------------------------------------
  // ROM Physics Extraction
  // ---------------------------------------------------------------------------
  function extractPhysicsTables(romBytes) {
    if (!romBytes || romBytes.length < 0x21000) {
      return null;
    }
    let idx = -1;
    for (let i = 0; i <= romBytes.length - 512; i += 1) {
      let ok = true;
      for (let j = 0; j < PHYSICS_SIG.length; j += 1) {
        if (romBytes[i + j] !== PHYSICS_SIG[j]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        idx = i;
        break;
      }
    }
    if (idx === -1) return null;
    // Wait: indoor table starts right after overworld table? Check known signature separately in node!
    return {
      offset: idx,
      ow: romBytes.slice(idx, idx + 256),
      in1: romBytes.slice(idx + 256, idx + 512),
      in2: romBytes.slice(idx + 512, idx + 768),
    };
  }

  const ROUTE_M2_SWORD = [
    { room: 0xa2, dir: 'west', tx: 0, ty: 7, next: 0xa1 },
    { room: 0xa1, dir: 'west', tx: 0, ty: 6, next: 0xa0 },
    { room: 0xa0, dir: 'south', tx: 6, ty: 7, next: 0xb0 },
    { room: 0xb0, dir: 'south', tx: 6, ty: 7, next: 0xc0 },
    { room: 0xc0, dir: 'east', tx: 9, ty: 1, next: 0xc1 },
    { room: 0xc1, dir: 'west', tx: 0, ty: 7, next: 0xc0 },
    { room: 0xc0, dir: 'south', tx: 9, ty: 7, next: 0xd0 },
    { room: 0xd0, dir: 'south', tx: 3, ty: 7, next: 0xe0 },
    { room: 0xe0, dir: 'east', tx: 9, ty: 1, next: 0xe1 },
    { room: 0xe1, dir: 'east', tx: 9, ty: 5, next: 0xe2 },
    { room: 0xe2, dir: 'south', tx: 2, ty: 7, next: 0xf2 },
  ];

  const ROUTE_M3_FOREST_CAVE = [
    { room: 0xf2, dir: 'north', tx: 2, ty: 0, next: 0xe2 },
    { room: 0xe2, dir: 'west', tx: 0, ty: 6, next: 0xe1 },
    { room: 0xe1, dir: 'west', tx: 0, ty: 1, next: 0xe0 },
    { room: 0xe0, dir: 'north', tx: 2, ty: 0, next: 0xd0 },
    { room: 0xd0, dir: 'east', tx: 9, ty: 2, next: 0xd1 },
    { room: 0xd1, dir: 'north', tx: 4, ty: 0, next: 0xc1 },
    { room: 0xc1, dir: 'west', tx: 0, ty: 1, next: 0xc0 },
    { room: 0xc0, dir: 'north', tx: 6, ty: 0, next: 0xb0 },
    { room: 0xb0, dir: 'north', tx: 8, ty: 0, next: 0xa0 },
    { room: 0xa0, dir: 'north', tx: 6, ty: 0, next: 0x90 },
    { room: 0x90, dir: 'north', tx: 6, ty: 0, next: 0x80 },
    { room: 0x80, dir: 'north', tx: 7, ty: 0, next: 0x70 },
    { room: 0x70, dir: 'east', tx: 9, ty: 2, next: 0x71 },
    { room: 0x71, dir: 'north', tx: 6, ty: 0, next: 0x61 },
    { room: 0x61, dir: 'east', tx: 9, ty: 5, next: 0x62 },
  ];

  const ROUTE_M3_FROM_MABE = [
    { room: 0xa2, dir: 'west', tx: 0, ty: 7, next: 0xa1 },
    { room: 0xa1, dir: 'west', tx: 0, ty: 6, next: 0xa0 },
    { room: 0xa0, dir: 'north', tx: 6, ty: 0, next: 0x90 },
    { room: 0x90, dir: 'north', tx: 6, ty: 0, next: 0x80 },
    { room: 0x80, dir: 'north', tx: 7, ty: 0, next: 0x70 },
    { room: 0x70, dir: 'east', tx: 9, ty: 2, next: 0x71 },
    { room: 0x71, dir: 'north', tx: 6, ty: 0, next: 0x61 },
    { room: 0x61, dir: 'east', tx: 9, ty: 5, next: 0x62 },
  ];

  const ROUTE_M4_WITCH = [
    { room: 0x62, dir: 'north', tx: 4, ty: 0, next: 0x52 },
    { room: 0x52, dir: 'north', tx: 5, ty: 0, next: 0x42 },
    { room: 0x42, dir: 'east', tx: 9, ty: 3, next: 0x43 },
    { room: 0x43, dir: 'east', tx: 9, ty: 4, next: 0x44 },
    { room: 0x44, dir: 'south', tx: 8, ty: 7, next: 0x54 },
    { room: 0x54, dir: 'south', tx: 8, ty: 7, next: 0x64 },
    { room: 0x64, dir: 'east', tx: 9, ty: 1, next: 0x65 },
  ];

  const ROUTE_M5_RACCOON = [
    { room: 0x65, dir: 'west', tx: 0, ty: 5, next: 0x64 },
    { room: 0x64, dir: 'north', tx: 6, ty: 0, next: 0x54 },
    { room: 0x54, dir: 'north', tx: 1, ty: 0, next: 0x44 },
    { room: 0x44, dir: 'west', tx: 0, ty: 6, next: 0x43 },
    { room: 0x43, dir: 'west', tx: 0, ty: 3, next: 0x42 },
    { room: 0x42, dir: 'south', tx: 2, ty: 7, next: 0x52 },
    { room: 0x52, dir: 'south', tx: 2, ty: 7, next: 0x62 },
    { room: 0x62, dir: 'west', tx: 0, ty: 5, next: 0x61 },
    { room: 0x61, dir: 'north', tx: 5, ty: 0, next: 0x51 },
  ];

  const ROUTE_M6_TAIL_CAVE = [
    { room: 0x41, dir: 'south', tx: 5, ty: 7, next: 0x51 },
    { room: 0x51, dir: 'south', tx: 3, ty: 7, next: 0x61 },
    { room: 0x61, dir: 'west', tx: 0, ty: 1, next: 0x60 },
    { room: 0x60, dir: 'south', tx: 6, ty: 7, next: 0x70 },
    { room: 0x70, dir: 'south', tx: 6, ty: 7, next: 0x80 },
    { room: 0x80, dir: 'south', tx: 6, ty: 7, next: 0x90 },
    { room: 0x90, dir: 'south', tx: 7, ty: 7, next: 0xa0 },
    { room: 0xa0, dir: 'south', tx: 6, ty: 7, next: 0xb0 },
    { room: 0xb0, dir: 'south', tx: 6, ty: 7, next: 0xc0 },
    { room: 0xc0, dir: 'east', tx: 9, ty: 1, next: 0xc1 },
    { room: 0xc1, dir: 'east', tx: 9, ty: 1, next: 0xc2 },
    { room: 0xc2, dir: 'east', tx: 9, ty: 1, next: 0xc3 },
    { room: 0xc3, dir: 'west', tx: 0, ty: 5, next: 0xc2 },
    { room: 0xc2, dir: 'south', tx: 7, ty: 7, next: 0xd2 },
    { room: 0xd2, dir: 'east', tx: 9, ty: 6, next: 0xd3 },
  ];

  function isCuttableBush(tileId, isIndoor) {
    return !isIndoor && (tileId === 0x5c || tileId === 0xd3);
  }

  function isTileWalkable(
    phys,
    tileId,
    isIndoor,
    allowBush,
    allowKeyhole,
    allowLockedDoor,
    allowBossDoor,
    allowKeyBlock,
    allowPitJump,
    crystalSwitch,
    avoidPitBush,
    allowDeepWater
  ) {
    if (phys === 0x00 || phys === 0x02 || phys === 0x03 || phys === 0x05 || phys === 0x06 || phys === 0x0a) {
      return true;
    }
    if (!isIndoor && phys === 0x09) return true;
    if (phys >= 0x70 && phys <= 0x7f) return true;
    if (isIndoor && (phys === 0x0b || (phys >= 0x88 && phys <= 0x8b) || tileId === 0xbe || tileId === 0xbf || tileId === 0xcb)) return true;
    if (isIndoor && phys >= 0xf0 && phys <= 0xf3) return true;
    if (phys === 0x04 && ((tileId === 0xdb && (crystalSwitch || 0) === 0) || (tileId === 0xdc && (crystalSwitch || 0) !== 0))) {
      return true;
    }
    if (allowBush && isCuttableBush(tileId, isIndoor) && !(avoidPitBush && tileId === 0xd3)) return true;
    if (allowKeyhole && phys === 0xc0) return true;
    if (allowLockedDoor && phys >= 0x90 && phys <= 0x93) return true;
    if (allowBossDoor && ((phys >= 0x99 && phys <= 0x9c) || tileId === 0xa4 || tileId === 0xa5)) return true;
    if (allowKeyBlock && (phys === 0x98 || tileId === 0xde)) return true;
    if (allowPitJump && phys === 0x50) return true;
    if (allowDeepWater && phys === 0x07) return true;
    return false;
  }

  const CHAPTERS = new Map();
  function registerChapter(id, handler) {
    CHAPTERS.set(id, handler);
  }

  // ---------------------------------------------------------------------------
  // Read-only LADX State Snapshot
  // ---------------------------------------------------------------------------
  function readState(runner) {
    const rb = (a) => runner.readByte(a);
    const inv = [];
    for (let i = 0; i < 10; i += 1) {
      inv.push(rb(ADDR.INV_START + i));
    }
    const tiles = new Uint8Array(80);
    for (let ty = 0; ty < 8; ty += 1) {
      for (let tx = 0; tx < 10; tx += 1) {
        tiles[ty * 10 + tx] = rb(ADDR.ROOM_OBJECTS + ty * 16 + tx);
      }
    }
    const warps = [];
    for (let i = 0; i < 4; i += 1) {
      const pos = rb(ADDR.WARP_POS_BASE + i);
      warps.push({
        idx: i,
        pos,
        tx: pos & 0x0f,
        ty: (pos >> 4) & 0x0f,
        cat: rb(ADDR.WARPS_BASE + i * 5 + 0),
        map: rb(ADDR.WARPS_BASE + i * 5 + 1),
        room: rb(ADDR.WARPS_BASE + i * 5 + 2),
        dstX: rb(ADDR.WARPS_BASE + i * 5 + 3),
        dstY: rb(ADDR.WARPS_BASE + i * 5 + 4),
      });
    }
    const entities = [];
    for (let i = 0; i < 16; i += 1) {
      const status = rb(ADDR.ENT_STATUS + i);
      if (status !== 0) {
        const type = rb(ADDR.ENT_TYPE + i);
        const entity = {
          idx: i,
          status,
          type,
          x: rb(ADDR.ENT_X + i),
          y: rb(ADDR.ENT_Y + i),
          state: rb(ADDR.ENT_STATE + i),
          hp: rb(ADDR.ENT_HP + i),
        };
        if (type === ENTITY.GENIE || type === 0x4f || type === 0x5b || type === 0x8b) {
          entity.role = rb(ADDR.ENT_PRIVATE_STATE + i);
          if (type === 0x4f) entity.variant = rb(ADDR.ENT_VARIANT + i);
        }
        if (type === 0x24) {
          entity.facing = rb(ADDR.ENT_FACING + i);
          entity.unmasked = rb(ADDR.ENT_MASK + i);
        } else if (type === 0x5d) {
          entity.role = rb(ADDR.ENT_PRIVATE_STATE + i);
          entity.facing = rb(ADDR.ENT_FACING + i);
        } else if (type === 0x5e) {
          entity.role = rb(ADDR.ENT_PRIVATE_STATE + i);
          entity.immune = rb(ADDR.ENT_IMMUNE + i);
          entity.variant = rb(ADDR.ENT_VARIANT + i);
        } else if (type === 0x5f) {
          entity.role = rb(ADDR.ENT_PRIVATE_STATE + i);
          entity.facing = rb(ADDR.ENT_FACING + i);
          entity.hits = rb(ADDR.ENT_COUNTER + i);
          entity.timer = rb(ADDR.ENT_TIMER + i);
          entity.invuln = rb(ADDR.ENT_INVULN + i);
          entity.z = rb(ADDR.ENT_Z + i);
          entity.vx = ((rb(ADDR.ENT_SPEED_X + i) << 24) >> 24) / 16;
          entity.vy = ((rb(ADDR.ENT_SPEED_Y + i) << 24) >> 24) / 16;
        }
        if (type === ENTITY.HINOX || (type === ENTITY.GENIE && entity.role === 4)) {
          entity.vx = ((rb(ADDR.ENT_SPEED_X + i) << 24) >> 24) / 16;
          entity.vy = ((rb(ADDR.ENT_SPEED_Y + i) << 24) >> 24) / 16;
        }
        entities.push(entity);
      }
    }
    const roomPos = rb(ADDR.LINK_ROOM_POS);
    const linkX = rb(ADDR.LINK_X);
    const linkY = rb(ADDR.LINK_Y);
    const rawTx = roomPos & 0x0f;
    const rawTy = (roomPos >> 4) & 0x0f;
    const calcTx = Math.max(0, Math.min(9, Math.floor(linkX / 16)));
    const calcTy = Math.max(0, Math.min(7, Math.floor(Math.max(0, linkY - 8) / 16)));
    const linkTx = Math.abs(rawTx * 16 + 8 - linkX) > 20 ? calcTx : rawTx;
    const linkTy = Math.abs(rawTy * 16 + 16 - linkY) > 20 ? calcTy : rawTy;
    const isIndoor = rb(ADDR.IS_INDOOR);
    const mapId = rb(ADDR.MAP_ID);
    let d1Status = null;
    if (isIndoor === 1 && mapId === MAP.TAIL_CAVE) {
      d1Status = new Uint8Array(32);
      for (let r = 0; r < 32; r += 1) {
        d1Status[r] = rb(ADDR.INDOOR1_ROOM_STATUS + r);
      }
    }
    let d2Status = null;
    if (isIndoor === 1 && mapId === MAP.BOTTLE_GROTTO) {
      d2Status = new Uint8Array(32);
      for (let r = 0; r < 32; r += 1) {
        d2Status[r] = rb(ADDR.D2_ROOM_STATUS + r);
      }
    }
    let d3Status = null;
    if (isIndoor === 1 && mapId === MAP.KEY_CAVERN) {
      d3Status = new Uint8Array(32);
      for (let r = 0; r < 32; r += 1) {
        d3Status[r] = rb(ADDR.D3_ROOM_STATUS + r);
      }
    }
    let d4Status = null;
    if (isIndoor === 1 && mapId === MAP.ANGLERS_TUNNEL) {
      d4Status = new Uint8Array(32);
      for (let r = 0; r < 32; r += 1) {
        d4Status[r] = rb(ADDR.D4_ROOM_STATUS + r);
      }
    }
    let d5Status = null;
    if (isIndoor === 1 && mapId === MAP.CATFISHS_MAW) {
      d5Status = new Uint8Array(32);
      for (let r = 0; r < 32; r += 1) {
        d5Status[r] = rb(ADDR.D5_ROOM_STATUS + r);
      }
    }
    let owStatus = null;
    let in2Status = null;
    if ((rb(ADDR.HAS_INSTRUMENT2) & 0x02) !== 0) {
      owStatus = new Uint8Array(256);
      in2Status = new Uint8Array(256);
      for (let r = 0; r < 256; r += 1) {
        owStatus[r] = rb(ADDR.OW_ROOM_STATUS + r);
        in2Status[r] = rb(ADDR.INDOOR2_ROOM_STATUS + r);
      }
    }
    const fromBcd = (b) => ((b >> 4) & 0x0f) * 10 + (b & 0x0f);
    const rupees = fromBcd(rb(ADDR.RUPEES_HI)) * 100 + fromBcd(rb(ADDR.RUPEES_LO));
    const pendingRupees = rb(ADDR.RUPEES_ADD_HI) * 256 + rb(ADDR.RUPEES_ADD_LO);
    return {
      gameplayType: rb(ADDR.GAMEPLAY_TYPE),
      gameplaySubtype: rb(ADDR.GAMEPLAY_SUBTYPE),
      isIndoor,
      mapRoom: rb(ADDR.MAP_ROOM),
      mapId,
      isSideScroll: rb(ADDR.IS_SIDESCROLL),
      roomTransition: rb(ADDR.ROOM_TRANSITION),
      dialogState: rb(ADDR.DIALOG_STATE),
      dialogWaiting: rb(ADDR.DIALOG_WAITING),
      invAppearing: rb(ADDR.INV_APPEARING),
      grabbing: rb(ADDR.GRABBING),
      carrying: rb(ADDR.CARRYING),
      invCursor: rb(ADDR.INV_CURSOR),
      saveSlot: rb(ADDR.SAVE_SLOT),
      nameCharIdx: rb(ADDR.NAME_CHAR_IDX),
      file1Health: rb(ADDR.FILE1_HEALTH),
      linkX,
      linkY,
      linkDiving: rb(ADDR.LINK_DIVING),
      linkZ: rb(ADDR.LINK_Z),
      linkDir: rb(ADDR.LINK_DIR),
      linkAnim: rb(ADDR.LINK_ANIM),
      linkBlocked: rb(ADDR.LINK_BLOCKED),
      buttonsDelay: rb(ADDR.BUTTONS_DELAY),
      tileUnderLink: rb(ADDR.TILE_UNDER_LINK),
      linkTx,
      linkTy,
      slotB: rb(ADDR.SLOT_B),
      slotA: rb(ADDR.SLOT_A),
      inv,
      shieldLevel: rb(ADDR.SHIELD_LEVEL),
      swordLevel: rb(ADDR.SWORD_LEVEL),
      braceletLevel: rb(ADDR.BRACELET_LEVEL),
      hasToadstool: rb(ADDR.HAS_TOADSTOOL),
      powderCount: rb(ADDR.POWDER_COUNT),
      bombCount: fromBcd(rb(ADDR.BOMB_COUNT)),
      tarinFlag: rb(ADDR.TARIN_FLAG),
      hasTailKey: rb(ADDR.HAS_TAIL_KEY),
      hasAnglerKey: rb(ADDR.HAS_ANGLER_KEY),
      hasFaceKey: rb(ADDR.HAS_FACE_KEY),
      hasBirdKey: rb(ADDR.HAS_BIRD_KEY),
      hasFlippers: rb(ADDR.HAS_FLIPPERS),
      marinFollowing: rb(ADDR.MARIN_FOLLOWING),
      marinAtVillage: rb(ADDR.MARIN_AT_VILLAGE),
      ghostFollowing: rb(ADDR.GHOST_FOLLOWING),
      ghostVisitedHouse: rb(ADDR.GHOST_VISITED_HOUSE),
      goldenLeaves: rb(ADDR.GOLDEN_LEAVES),
      tradeItem: rb(ADDR.TRADE_ITEM),
      rupees,
      pendingRupees,
      totalRupees: rupees + pendingRupees,
      shopHeldItem: rb(ADDR.SHOP_HELD_ITEM),
      craneX: rb(ADDR.CRANE_X),
      craneY: rb(ADDR.CRANE_Y),
      slimeEelHits: isIndoor === 1 && mapId === MAP.CATFISHS_MAW ? rb(ADDR.SLIME_EEL_HITS) : 0,
      hasDungeonMap: rb(ADDR.HAS_DUNGEON_MAP),
      hasCompass: rb(ADDR.HAS_COMPASS),
      hasStoneBeak: rb(ADDR.HAS_STONE_BEAK),
      smallKeys: rb(ADDR.SMALL_KEYS),
      hasBossKey: rb(ADDR.HAS_BOSS_KEY),
      hasBowWow: rb(ADDR.HAS_BOWWOW),
      hasInstrument1: rb(ADDR.HAS_INSTRUMENT1),
      hasInstrument2: rb(ADDR.HAS_INSTRUMENT2),
      hasInstrument3: rb(ADDR.HAS_INSTRUMENT3),
      hasInstrument4: rb(ADDR.HAS_INSTRUMENT4),
      hasInstrument5: rb(ADDR.HAS_INSTRUMENT5),
      health: rb(ADDR.HEALTH),
      maxHearts: rb(ADDR.MAX_HEARTS),
      roomStatus: rb(ADDR.ROOM_STATUS),
      crystalSwitch: rb(ADDR.CRYSTAL_SWITCH),
      owTailCaveStatus: rb(ADDR.OW_ROOM_STATUS + 0xd3),
      owKeyCavernStatus: rb(ADDR.OW_ROOM_STATUS + 0xb5),
      d1Status,
      d2Status,
      d3Status,
      d4Status,
      d5Status,
      owStatus,
      in2Status,
      tiles,
      warps,
      entities,
    };
  }

  function makeMask(buttons) {
    let mask = 0;
    for (let i = 0; i < buttons.length; i += 1) {
      const bit = BTN_BITS[buttons[i]];
      if (bit !== undefined) mask |= 1 << bit;
    }
    return mask;
  }

  // ---------------------------------------------------------------------------
  // Modular Autonomous Bot (Phase 1: M0..M7)
  // ---------------------------------------------------------------------------
  class LadxBot {
    constructor(romBytes) {
      this.physics = extractPhysicsTables(romBytes);
      this.indoorPhysicsFallback = null;
      this._astarDist = new Float32Array(80);
      this._astarPrev = new Int8Array(80);
      this._astarClosed = new Uint8Array(80);
      this.reset();
    }

    reset() {
      this.frame = 0;
      this.stage = 'M0_BOOT_AND_FILE';
      this.stageLabel = 'INICIANDO PARTIDA';
      this.milestonesDone = 0;
      this.milestoneLog = [];
      this.seenMilestones = new Set();

      // Pulse state for clean rising-edge presses
      this.pulseBtn = null;
      this.pulseHoldLeft = 0;
      this.pulseCooldown = 0;

      // Stall detection & unstuck steering
      this.lastRoomKey = '';
      this.lastX = 0;
      this.lastY = 0;
      this.stallFrames = 0;
      this.unstuckFrames = 0;
      this.unstuckDir = 'right';
      this.unstuckSlash = false;

      // Sub-step timers
      this.actionCooldown = 0;
      this.lastDialogFrame = 0;
      this.fileSelectWait = 0;
      this.nameWait = 0;
      this.equipCooldown = 0;
      this.desiredEquip = null;
      this.witchVisited = false;
      this.raccoonCured = false;
      this.m3FromMabe = false;
      this.activeRouteKey = '';
      this.activeRouteIdx = 0;
    }

    getStatus() {
      return {
        stageId: this.stage,
        stageLabel: this.stageLabel,
        milestonesDone: this.milestonesDone,
      };
    }

    _recordMilestone(id, label, gs) {
      if (this.seenMilestones.has(id)) return;
      this.seenMilestones.add(id);
      this.milestonesDone = this.seenMilestones.size;
      this.milestoneLog.push({
        id,
        label,
        frame: this.frame,
        simSec: Number((this.frame / 59.7275).toFixed(2)),
        mapId: gs.mapId,
        room: '0x' + gs.mapRoom.toString(16).padStart(2, '0'),
        isIndoor: gs.isIndoor,
        x: gs.linkX,
        y: gs.linkY,
        hp: gs.health,
        sword: gs.swordLevel,
        shield: gs.shieldLevel,
        toadstool: gs.hasToadstool,
        powder: gs.powderCount,
        tailKey: gs.hasTailKey,
      });
    }

    _setStage(stageId, label) {
      this.stage = stageId;
      this.stageLabel = label;
    }

    _pulse(btn, holdFrames, cooldownFrames) {
      if (this.pulseHoldLeft > 0 || this.pulseCooldown > 0) return null;
      this.pulseBtn = btn;
      this.pulseHoldLeft = holdFrames || 3;
      this.pulseCooldown = cooldownFrames || 5;
      return this.pulseBtn;
    }

    _consumePulse() {
      if (this.pulseHoldLeft > 0) {
        this.pulseHoldLeft -= 1;
        return this.pulseBtn;
      }
      if (this.pulseCooldown > 0) {
        this.pulseCooldown -= 1;
      }
      return null;
    }

    _getTilePhysics(gs, tileId) {
      if (!this.physics) return tileId === 0 ? 0 : 1;
      if (gs.isIndoor) {
        const useIn1 = gs.mapId <= 0x08 || gs.mapId === 0xff;
        const tbl = useIn1 ? this.physics.in1 : this.physics.in2;
        return tbl[tileId];
      }
      return this.physics.ow[tileId];
    }

    _indoorPhys(tileId) {
      if (this.indoorPhysicsFallback) {
        return this.indoorPhysicsFallback[tileId];
      }
      // Common safe indoor object IDs (overridden cleanly once ROM indoor table offset is verified)
      if (tileId === 0x00 || tileId === 0x01 || tileId === 0x02 || tileId === 0x03 || tileId === 0x04 ||
          tileId === 0x06 || tileId === 0x0a || tileId === 0x0b || tileId === 0x0c || tileId === 0x0d ||
          tileId === 0x0e || tileId === 0x0f || tileId === 0x10 || tileId === 0x20 || tileId === 0x21 ||
          tileId === 0x22 || tileId === 0x23 || tileId === 0x24 || tileId === 0x25 || tileId === 0x26 ||
          tileId === 0x27 || tileId === 0x28 || tileId === 0x2a || tileId === 0x2b || tileId === 0x2c ||
          tileId === 0x2d || tileId === 0x2e || tileId === 0x2f || tileId === 0x45 || tileId === 0x46 ||
          tileId === 0x47 || tileId === 0x48 || tileId === 0x49 || tileId === 0x4a || tileId === 0x4b ||
          tileId === 0x4c || tileId === 0x4d || tileId === 0x4e || tileId === 0x4f || tileId === 0x5c ||
          tileId === 0x5d || tileId === 0x5e || tileId === 0x5f || tileId === 0x8a || tileId === 0x8b ||
          tileId === 0x8c || tileId === 0x8d || tileId === 0xaa || tileId === 0xab || tileId === 0xac ||
          tileId === 0xad || tileId === 0xc1 || tileId === 0xc2 || tileId === 0xc3 || tileId === 0xc4 ||
          tileId === 0xc5 || tileId === 0xc6 || tileId === 0xc7 || tileId === 0xda || tileId === 0xdb ||
          tileId === 0xdd || tileId === 0xf0 || tileId === 0xf1 || tileId === 0xf2 || tileId === 0xf3 ||
          tileId === 0xf4 || tileId === 0xf5 || tileId === 0xf6 || tileId === 0xf7 || tileId === 0xf8 ||
          tileId === 0xf9 || tileId === 0xfa || tileId === 0xfb || tileId === 0xfc || tileId === 0xfd) {
        return 0x00;
      }
      if (tileId === 0xe8 || tileId === 0xe9 || tileId === 0xec || tileId === 0xed || tileId === 0xee || tileId === 0xef) {
        return 0x01;
      }
      return 0x00;
    }

    _findPath(gs, targetTx, targetTy, opts) {
      const o = opts || {};
      const startTx = Math.max(0, Math.min(9, gs.linkTx));
      const startTy = Math.max(0, Math.min(7, gs.linkTy));
      const goalTx = Math.max(0, Math.min(9, targetTx));
      const goalTy = Math.max(0, Math.min(7, targetTy));
      if (startTx === goalTx && startTy === goalTy) return [{ tx: goalTx, ty: goalTy }];

      const allowBush = Boolean(o.allowBush && gs.swordLevel >= 1);
      const allowKeyhole = Boolean(o.allowKeyhole);
      const allowLockedDoor = Boolean(o.allowLockedDoor && gs.smallKeys > 0);
      const allowBossDoor = Boolean(o.allowBossDoor && gs.hasBossKey > 0);
      const allowKeyBlock = Boolean(o.allowKeyBlock && gs.smallKeys > 0);
      const allowPitJump = Boolean(o.allowPitJump);
      const allowGoalSolid = Boolean(o.allowGoalSolid);
      const avoidPitBush = Boolean(o.avoidPitBush);
      const allowDeepWater = o.allowDeepWater !== undefined ? Boolean(o.allowDeepWater) : gs.hasFlippers !== 0;

      const startIdx = startTy * 10 + startTx;
      const goalIdx = goalTy * 10 + goalTx;

      const dist = this._astarDist;
      const prev = this._astarPrev;
      const closed = this._astarClosed;
      dist.fill(1e9);
      prev.fill(-1);
      closed.fill(0);
      dist[startIdx] = 0;

      const open = [startIdx];
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];

      while (open.length) {
        let bestPos = 0;
        let bestF = 1e9;
        for (let i = 0; i < open.length; i += 1) {
          const idx = open[i];
          const tx = idx % 10;
          const ty = Math.floor(idx / 10);
          const f = dist[idx] + Math.abs(goalTx - tx) + Math.abs(goalTy - ty);
          if (f < bestF) {
            bestF = f;
            bestPos = i;
          }
        }
        const cur = open.splice(bestPos, 1)[0];
        if (cur === goalIdx) break;
        if (closed[cur]) continue;
        closed[cur] = 1;

        const cx = cur % 10;
        const cy = Math.floor(cur / 10);

        for (let d = 0; d < 4; d += 1) {
          const dx = dirs[d][0];
          const dy = dirs[d][1];
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || nx > 9 || ny < 0 || ny > 7) continue;
          const nIdx = ny * 10 + nx;
          if (closed[nIdx]) continue;

          const tileId = gs.tiles[nIdx];
          const phys = this._getTilePhysics(gs, tileId);

          let stepCost = 1;
          let passable = isTileWalkable(
            phys,
            tileId,
            gs.isIndoor,
            allowBush,
            allowKeyhole,
            allowLockedDoor,
            allowBossDoor,
            allowKeyBlock,
            allowPitJump,
            gs.crystalSwitch,
            avoidPitBush,
            allowDeepWater
          );
          if (!passable && phys === 0x10 && dy === 1) {
            // Overworld ledge: only jumpable southwards
            passable = true;
            stepCost = 1.2;
          }
          if (!passable && allowGoalSolid && nIdx === goalIdx) {
            passable = true;
          }
          if (!passable) continue;

          if (allowPitJump && phys === 0x50) {
            stepCost += 2.5;
          }
          if (allowBush && isCuttableBush(tileId, gs.isIndoor)) {
            stepCost += 1.5;
          }

          if (o.avoidEntities !== false) {
            for (let e = 0; e < gs.entities.length; e += 1) {
              const ent = gs.entities[e];
              if (ent.type === 0x05 || ent.type === 0x06 || ent.type === 0x08 || ent.type === 0x0c ||
                  ent.type === ENTITY.HEART || ent.type === ENTITY.RUPEE || ent.type === ENTITY.FAIRY ||
                  ent.type === ENTITY.SWORD_PICKUP || ent.type === ENTITY.TOADSTOOL ||
                  ent.type === ENTITY.INSTRUMENT || ent.type === ENTITY.OWL_EVENT ||
                  ent.type === ENTITY.BOWWOW || ent.type === 0x35) {
                continue;
              }
              if (o.ignoreEntityType && ent.type === o.ignoreEntityType) continue;
              const etx = Math.floor(ent.x / 16);
              const ety = Math.floor((ent.y - 8) / 16);
              if (ent.type === 0x7c) {
                if (Math.abs(etx - nx) <= 1 && Math.abs(ety - ny) <= 1) stepCost += 12;
                else if (Math.abs(etx - nx) + Math.abs(ety - ny) === 2) stepCost += 5;
              } else if (ent.type === ENTITY.BUZZ_BLOB || ent.type === ENTITY.GOPONGA_FLOWER) {
                if (etx === nx && ety === ny) stepCost += 12;
                else if (Math.abs(etx - nx) + Math.abs(ety - ny) === 1) stepCost += 5;
              } else if (ent.type === 0x27) {
                if (etx === nx && ety === ny) stepCost += 12;
                else if (Math.abs(etx - nx) + Math.abs(ety - ny) === 1) stepCost += 4;
              } else if (ent.type === ENTITY.URCHIN || ent.type === 0x16 || ent.type === 0x17 || ent.type === 0x2c) {
                if (etx === nx && ety === ny) stepCost += 10;
                else if (Math.abs(etx - nx) + Math.abs(ety - ny) === 1) stepCost += (ent.type === ENTITY.URCHIN ? 4 : 3);
              } else if (ent.type === ENTITY.GEL || ent.type === ENTITY.MINI_MOLDORM ||
                         ent.type === ENTITY.HARDHAT || ent.type === ENTITY.STALFOS_EV) {
                if (etx === nx && ety === ny) stepCost += 8;
                else if (Math.abs(etx - nx) + Math.abs(ety - ny) === 1) stepCost += 3;
              } else if (ent.type === ENTITY.FIREBALL || ent.type === ENTITY.OCTOROK_ROCK || ent.type === 0x7d) {
                if (etx === nx && ety === ny) stepCost += 8;
              } else if (ent.type === ENTITY.MOBLIN || ent.type === ENTITY.MOBLIN_SWORD ||
                         ent.type === ENTITY.ZOL || ent.type === ENTITY.KEESE) {
                if (etx === nx && ety === ny) stepCost += 8;
                else if (Math.abs(etx - nx) + Math.abs(ety - ny) === 1) stepCost += 2;
              } else if (ent.type === ENTITY.OCTOROK) {
                if (etx === nx && ety === ny) stepCost += 6;
                else if (Math.abs(etx - nx) + Math.abs(ety - ny) === 1) stepCost += 2;
              } else if (etx === nx && ety === ny) {
                stepCost += 3.5;
              }
            }
          }

          const cand = dist[cur] + stepCost;
          if (cand < dist[nIdx]) {
            dist[nIdx] = cand;
            prev[nIdx] = cur;
            open.push(nIdx);
          }
        }
      }

      if (prev[goalIdx] === -1) return null;
      const path = [];
      let cur = goalIdx;
      while (cur !== -1 && cur !== startIdx) {
        path.push({ tx: cur % 10, ty: Math.floor(cur / 10) });
        cur = prev[cur];
      }
      path.reverse();
      return path;
    }

    _itemButton(gs, itemId) {
      if (gs.slotA === itemId) return 'a';
      if (gs.slotB === itemId) return 'b';
      return null;
    }

    _hasItem(gs, itemId) {
      if (gs.slotA === itemId || gs.slotB === itemId) return true;
      return gs.inv.indexOf(itemId) !== -1;
    }

    _ensureEquipped(gs, itemId, preferBtn) {
      const targetBtn = preferBtn || 'a';
      const existing = this._itemButton(gs, itemId);
      if (existing) {
        if (gs.gameplayType === GAMEPLAY.INVENTORY) {
          const p = this._pulse('start', 3, 12);
          return { done: false, buttons: p ? [p] : [] };
        }
        if (this.desiredEquip && this.desiredEquip.itemId === itemId) {
          this.desiredEquip = null;
        }
        return { done: true, button: existing, buttons: [] };
      }

      if (gs.gameplayType === GAMEPLAY.WORLD) {
        if (this.equipCooldown > 0) {
          this.equipCooldown -= 1;
          return { done: false, buttons: [] };
        }
        this.desiredEquip = { itemId, slot: targetBtn };
        const p = this._pulse('start', 3, 12);
        return { done: false, buttons: p ? [p] : [] };
      }

      if (gs.gameplayType === GAMEPLAY.INVENTORY) {
        const idx = gs.inv.indexOf(itemId);
        if (idx === -1) {
          // Item isn't in inventory; close menu
          if (this.desiredEquip && this.desiredEquip.itemId === itemId) {
            this.desiredEquip = null;
          }
          const p = this._pulse('start', 3, 12);
          return { done: true, button: null, buttons: p ? [p] : [] };
        }
        const cur = gs.invCursor;
        // Inventory grid is 2 columns x 5 rows (0..9)
        const curCol = cur % 2;
        const curRow = Math.floor(cur / 2);
        const dstCol = idx % 2;
        const dstRow = Math.floor(idx / 2);
        if (cur === idx) {
          const p = this._pulse(targetBtn, 3, 10);
          this.equipCooldown = 14;
          return { done: false, buttons: p ? [p] : [] };
        }
        let dir = null;
        if (curCol < dstCol) dir = 'right';
        else if (curCol > dstCol) dir = 'left';
        else if (curRow < dstRow) dir = 'down';
        else if (curRow > dstRow) dir = 'up';
        const p = dir ? this._pulse(dir, 3, 7) : null;
        return { done: false, buttons: p ? [p] : [] };
      }

      return { done: false, buttons: [] };
    }

    _steerTowardPixel(gs, tx, ty, buttons) {
      const dx = tx - gs.linkX;
      const dy = ty - gs.linkY;
      if (Math.abs(dx) > 3) buttons.push(dx > 0 ? 'right' : 'left');
      if (Math.abs(dy) > 3) buttons.push(dy > 0 ? 'down' : 'up');
    }

    _navigateToTile(gs, targetTx, targetTy, opts) {
      const o = opts || {};
      const buttons = [];
      const path = this._findPath(gs, targetTx, targetTy, o);
      if (!path || !path.length) {
        // Fallback: steer directly toward target tile center
        const fallbackX = targetTx * 16 + 8;
        const fallbackY = targetTy * 16 + 16;
        this._steerTowardPixel(gs, fallbackX, fallbackY, buttons);
        return buttons;
      }

      const next = path[0];
      const nx = next.tx * 16 + 8;
      const ny = next.ty * 16 + 16;
      const tileId = gs.tiles[next.ty * 10 + next.tx];
      const swordBtn = this._itemButton(gs, ITEM.SWORD);

      // Cut bush / indoor removable mushroom-bush if standing right next to one on our path
      if (isCuttableBush(tileId, gs.isIndoor) && !(o.avoidPitBush && tileId === 0xd3) && swordBtn && Math.abs(gs.linkX - nx) <= 19 && Math.abs(gs.linkY - ny) <= 19) {
        const dx = nx - gs.linkX;
        const dy = ny - gs.linkY;
        if (Math.abs(dx) >= Math.abs(dy)) buttons.push(dx > 0 ? 'right' : 'left');
        else buttons.push(dy > 0 ? 'down' : 'up');
        const slash = this._pulse(swordBtn, 4, 14);
        if (slash) buttons.push(slash);
        return buttons;
      }

      if (path.length === 1 && Math.abs(gs.linkX - nx) <= 3 && Math.abs(gs.linkY - ny) <= 3) {
        return buttons;
      }

      // Grab nearby dropped hearts on the overworld when injured (never indoors: 0x2D can be torches)
      if (gs.isIndoor === 0 && gs.health <= 16 && !o.noSlash) {
        for (let e = 0; e < gs.entities.length; e += 1) {
          const ent = gs.entities[e];
          if (ent.type === ENTITY.HEART && Math.hypot(ent.x - gs.linkX, ent.y - gs.linkY) <= 28) {
            const htx = Math.max(0, Math.min(9, Math.floor(ent.x / 16)));
            const hty = Math.max(0, Math.min(7, Math.floor(Math.max(0, ent.y - 8) / 16)));
            if (this._getTilePhysics(gs, gs.tiles[hty * 10 + htx]) === 0x00) {
              this._steerTowardPixel(gs, ent.x, ent.y, buttons);
              return buttons;
            }
          }
        }
      }

      this._steerTowardPixel(gs, nx, ny, buttons);

      // Directional self-defense sword slash against nearby hostile enemies
      if (swordBtn && gs.swordLevel >= 1 && !o.noSlash) {
        for (let e = 0; e < gs.entities.length; e += 1) {
          const ent = gs.entities[e];
          if (!HOSTILE_SWORD_ENTITIES.has(ent.type)) continue;
          if (Math.hypot(ent.x - gs.linkX, ent.y - gs.linkY) <= 26) {
            const slash = this._pulse(swordBtn, 3, 10);
            if (slash) {
              const edx = ent.x - gs.linkX;
              const edy = ent.y - gs.linkY;
              return [
                Math.abs(edx) >= Math.abs(edy) ? (edx > 0 ? 'right' : 'left') : (edy > 0 ? 'down' : 'up'),
                slash,
              ];
            }
            break;
          }
        }
      }
      return buttons;
    }

    _exitRoom(gs, dir, preferredLane) {
      let bestTile = null;
      let bestScore = 1e9;
      const allowBush = gs.swordLevel >= 1;
      const btn = DIR_TO_BTN[dir] || dir;

      if (dir === 'south' || dir === 'north') {
        const ty = dir === 'south' ? 7 : 0;
        for (let tx = 0; tx < 10; tx += 1) {
          const tileId = gs.tiles[ty * 10 + tx];
          const phys = this._getTilePhysics(gs, tileId);
          if (!isTileWalkable(phys, tileId, gs.isIndoor, allowBush, false, false, false, false, false, gs.crystalSwitch, false, gs.hasFlippers !== 0)) continue;
          const path = this._findPath(gs, tx, ty, { allowBush });
          if (!path) continue;
          const lanePenalty = preferredLane !== undefined ? Math.abs(tx - preferredLane) * 3 : 0;
          const score = path.length + lanePenalty;
          if (score < bestScore) {
            bestScore = score;
            bestTile = { tx, ty };
          }
        }
      } else {
        const tx = dir === 'east' ? 9 : 0;
        for (let ty = 0; ty < 8; ty += 1) {
          const tileId = gs.tiles[ty * 10 + tx];
          const phys = this._getTilePhysics(gs, tileId);
          if (!isTileWalkable(phys, tileId, gs.isIndoor, allowBush, false, false, false, false, false, gs.crystalSwitch, false, gs.hasFlippers !== 0)) continue;
          const path = this._findPath(gs, tx, ty, { allowBush });
          if (!path) continue;
          const lanePenalty = preferredLane !== undefined ? Math.abs(ty - preferredLane) * 3 : 0;
          const score = path.length + lanePenalty;
          if (score < bestScore) {
            bestScore = score;
            bestTile = { tx, ty };
          }
        }
      }

      if (!bestTile) {
        return [btn];
      }
      // Align dead-center through indoor south double archways (0xC1 + 0xC2) to avoid snagging door jambs
      if (gs.isIndoor === 1 && dir === 'south') {
        const tid = gs.tiles[7 * 10 + bestTile.tx];
        const leftTx =
          tid === 0xc1 && bestTile.tx < 9 && gs.tiles[7 * 10 + bestTile.tx + 1] === 0xc2
            ? bestTile.tx
            : tid === 0xc2 && bestTile.tx > 0 && gs.tiles[7 * 10 + bestTile.tx - 1] === 0xc1
              ? bestTile.tx - 1
              : -1;
        if (leftTx !== -1 && gs.linkTy >= 6) {
          const doorCenterX = (leftTx + 1) * 16;
          if (Math.abs(gs.linkX - doorCenterX) <= 3) {
            return ['down'];
          }
          if (Math.abs(gs.linkX - doorCenterX) <= 14) {
            return [gs.linkX < doorCenterX ? 'right' : 'left'];
          }
        }
      }
      const distX = Math.abs(gs.linkX - (bestTile.tx * 16 + 8));
      const distY = Math.abs(gs.linkY - (bestTile.ty * 16 + 16));
      if (distX <= 6 && distY <= 6) {
        return [btn];
      }
      const nav = this._navigateToTile(gs, bestTile.tx, bestTile.ty, { allowBush });
      if (!nav.length) return [btn];
      return nav;
    }

    _findDoorTile(gs, preferSouthIndoor) {
      if (preferSouthIndoor) {
        for (let tx = 0; tx < 10; tx += 1) {
          const tileId = gs.tiles[7 * 10 + tx];
          const phys = this._getTilePhysics(gs, tileId);
          if (phys >= 0x70 && phys <= 0x7f) return { tx, ty: 7 };
        }
      }
      for (let ty = 0; ty < 8; ty += 1) {
        for (let tx = 0; tx < 10; tx += 1) {
          const phys = this._getTilePhysics(gs, gs.tiles[ty * 10 + tx]);
          if (phys === 0x03) return { tx, ty };
        }
      }
      return null;
    }

    _enterDoor(gs, door) {
      if (!door) return this._exitRoom(gs, 'north');
      const targetX = door.tx * 16 + 8;
      const dx = targetX - gs.linkX;
      if (Math.abs(dx) <= 6 && gs.linkY <= (door.ty + 1) * 16 + 18 && gs.linkY >= door.ty * 16) {
        if (Math.abs(dx) > 2) return [dx > 0 ? 'right' : 'left', 'up'];
        return ['up'];
      }
      return this._navigateToTile(gs, door.tx, door.ty, {
        allowBush: gs.swordLevel >= 1,
        allowGoalSolid: true,
        avoidEntities: false,
      });
    }

    _findChestTile(gs) {
      for (let ty = 0; ty < 8; ty += 1) {
        for (let tx = 0; tx < 10; tx += 1) {
          if (gs.tiles[ty * 10 + tx] === 0xa0) return { tx, ty };
        }
      }
      return null;
    }

    _openChest(gs, chest) {
      if (!chest) return [];
      const targetX = chest.tx * 16 + 8;
      const targetY = (chest.ty + 1) * 16 + 10;
      const belowTile = chest.ty < 7 ? gs.tiles[(chest.ty + 1) * 10 + chest.tx] : 0;
      const bushBlocking = isCuttableBush(belowTile, gs.isIndoor);
      if (!bushBlocking && Math.abs(gs.linkX - targetX) <= 5) {
        if (gs.linkY <= targetY + 1) {
          const p = this._pulse('a', 3, 18);
          return p ? ['up', p] : ['up'];
        }
        if (gs.linkY <= targetY + 16) {
          return ['up'];
        }
      }
      return this._navigateToTile(gs, chest.tx, chest.ty + 1, {
        allowBush: gs.swordLevel >= 1,
        avoidEntities: false,
      });
    }

    _findStairsTile(gs) {
      for (let ty = 0; ty < 8; ty += 1) {
        for (let tx = 0; tx < 10; tx += 1) {
          const tid = gs.tiles[ty * 10 + tx];
          const phys = this._getTilePhysics(gs, tid);
          if (tid === 0xbe || tid === 0xbf || tid === 0xcb || phys === 0x03 || phys === 0x02) return { tx, ty };
        }
      }
      return null;
    }

    _enterStairs(gs, stairs) {
      if (!stairs) return [];
      return this._navigateToTile(gs, stairs.tx, stairs.ty, {
        allowGoalSolid: true,
        avoidEntities: false,
      });
    }

    _findSwitchTile(gs) {
      for (let ty = 0; ty < 8; ty += 1) {
        for (let tx = 0; tx < 10; tx += 1) {
          if (this._getTilePhysics(gs, gs.tiles[ty * 10 + tx]) === 0x05) return { tx, ty };
        }
      }
      return null;
    }

    _navigateWithFeather(gs, targetTx, targetTy, opts) {
      const o = Object.assign({}, opts || {}, { allowPitJump: true });
      const featherBtn = this._itemButton(gs, ITEM.ROCS_FEATHER);
      const path = this._findPath(gs, targetTx, targetTy, o);
      if (!path || !path.length) {
        return this._navigateToTile(gs, targetTx, targetTy, o);
      }
      const next = path[0];
      const nextPhys = this._getTilePhysics(gs, gs.tiles[next.ty * 10 + next.tx]);
      if (featherBtn && nextPhys === 0x50 && gs.linkZ === 0) {
        const nx = next.tx * 16 + 8;
        const ny = next.ty * 16 + 16;
        const dx = nx - gs.linkX;
        const dy = ny - gs.linkY;
        if (next.tx !== gs.linkTx) {
          if (Math.abs(dy) > 4) return [dy > 0 ? 'down' : 'up'];
          if (Math.abs(dx) <= 13) return [dx > 0 ? 'right' : 'left', featherBtn];
          return [dx > 0 ? 'right' : 'left'];
        } else if (next.ty !== gs.linkTy) {
          if (Math.abs(dx) > 4) return [dx > 0 ? 'right' : 'left'];
          if (Math.abs(dy) <= 13) return [dy > 0 ? 'down' : 'up', featherBtn];
          return [dy > 0 ? 'down' : 'up'];
        }
      }
      return this._navigateToTile(gs, targetTx, targetTy, o);
    }

    _exitDungeonDoor(gs, dir, opts) {
      const o = opts || {};
      const btn = DIR_TO_BTN[dir] || dir;
      const navOpts = {
        allowLockedDoor: gs.smallKeys > 0,
        allowBossDoor: gs.hasBossKey > 0,
        allowKeyBlock: gs.smallKeys > 0,
        allowPitJump: Boolean(o.allowPitJump),
        allowGoalSolid: true,
        allowDeepWater: o.allowDeepWater !== undefined ? Boolean(o.allowDeepWater) : gs.hasFlippers !== 0,
      };
      let best = null;
      let bestScore = 1e9;
      const checkTile = (tx, ty) => {
        const lane = dir === 'north' || dir === 'south' ? tx : ty;
        if (o.minLane !== undefined && lane < o.minLane) return;
        if (o.maxLane !== undefined && lane > o.maxLane) return;
        const tileId = gs.tiles[ty * 10 + tx];
        const phys = this._getTilePhysics(gs, tileId);
        if (
          !isTileWalkable(
            phys,
            tileId,
            1,
            false,
            false,
            gs.smallKeys > 0,
            gs.hasBossKey > 0,
            navOpts.allowKeyBlock,
            navOpts.allowPitJump,
            gs.crystalSwitch,
            false,
            navOpts.allowDeepWater
          )
        ) {
          return;
        }
        const path = this._findPath(gs, tx, ty, navOpts);
        if (!path) return;
        const pref = o.preferredLane !== undefined ? Math.abs(lane - o.preferredLane) * 2 : 0;
        const score = path.length + pref;
        if (score < bestScore) {
          bestScore = score;
          best = { tx, ty, phys };
        }
      };

      if (dir === 'north' || dir === 'south') {
        const ty = dir === 'north' ? 0 : 7;
        for (let tx = 0; tx < 10; tx += 1) checkTile(tx, ty);
      } else {
        const tx = dir === 'west' ? 0 : 9;
        for (let ty = 0; ty < 8; ty += 1) checkTile(tx, ty);
      }

      if (!best) return o.strictLane ? [] : [btn];

      // Center cleanly on 2-tile doorway archways (only when both adjacent doorway tiles are walkable)
      if (dir === 'north' || dir === 'south') {
        const ty = dir === 'north' ? 0 : 7;
        const leftTx =
          best.phys === 0x7c && best.tx < 9
            ? best.tx
            : best.phys === 0x7d && best.tx > 0
              ? best.tx - 1
              : best.tx === 4 || best.tx === 5
                ? 4
                : -1;
        if (leftTx !== -1) {
          const tL = gs.tiles[ty * 10 + leftTx];
          const tR = gs.tiles[ty * 10 + leftTx + 1];
          const twoWide =
            isTileWalkable(this._getTilePhysics(gs, tL), tL, 1, false, false, gs.smallKeys > 0, gs.hasBossKey > 0, navOpts.allowKeyBlock, navOpts.allowPitJump, gs.crystalSwitch, false, navOpts.allowDeepWater) &&
            isTileWalkable(this._getTilePhysics(gs, tR), tR, 1, false, false, gs.smallKeys > 0, gs.hasBossKey > 0, navOpts.allowKeyBlock, navOpts.allowPitJump, gs.crystalSwitch, false, navOpts.allowDeepWater);
          if (twoWide) {
            const centerX = (leftTx + 1) * 16;
            const atEdge = dir === 'north' ? gs.linkTy <= 1 : gs.linkTy >= 6;
            if (atEdge && Math.abs(gs.linkX - centerX) <= 3) return [btn];
            if (atEdge && Math.abs(gs.linkX - centerX) <= 14) {
              return [gs.linkX < centerX ? 'right' : 'left'];
            }
          }
        }
      } else {
        const tx = dir === 'west' ? 0 : 9;
        const topTy =
          best.phys === 0x7e && best.ty < 7
            ? best.ty
            : best.phys === 0x7f && best.ty > 0
              ? best.ty - 1
              : best.ty === 3 || best.ty === 4
                ? 3
                : -1;
        if (topTy !== -1) {
          const tT = gs.tiles[topTy * 10 + tx];
          const tB = gs.tiles[(topTy + 1) * 10 + tx];
          const twoTall =
            isTileWalkable(this._getTilePhysics(gs, tT), tT, 1, false, false, gs.smallKeys > 0, gs.hasBossKey > 0, navOpts.allowKeyBlock, navOpts.allowPitJump, gs.crystalSwitch, false, navOpts.allowDeepWater) &&
            isTileWalkable(this._getTilePhysics(gs, tB), tB, 1, false, false, gs.smallKeys > 0, gs.hasBossKey > 0, navOpts.allowKeyBlock, navOpts.allowPitJump, gs.crystalSwitch, false, navOpts.allowDeepWater);
          if (twoTall) {
            const centerY = topTy * 16 + 24;
            const atEdge = dir === 'west' ? gs.linkTx <= 1 : gs.linkTx >= 8;
            if (atEdge && Math.abs(gs.linkY - centerY) <= 3) return [btn];
            if (atEdge && Math.abs(gs.linkY - centerY) <= 14) {
              return [gs.linkY < centerY ? 'down' : 'up'];
            }
          }
        }
      }

      const txPx = best.tx * 16 + 8;
      const tyPx = best.ty * 16 + 16;
      if (Math.abs(gs.linkX - txPx) <= 8 && Math.abs(gs.linkY - tyPx) <= 10) {
        return [btn];
      }
      const nav = navOpts.allowPitJump
        ? this._navigateWithFeather(gs, best.tx, best.ty, navOpts)
        : this._navigateToTile(gs, best.tx, best.ty, navOpts);
      return nav.length ? nav : [btn];
    }

    _combatClearRoom(gs, opts) {
      const o = opts || {};
      const swordBtn = this._itemButton(gs, ITEM.SWORD);
      if (!swordBtn) {
        const eq = this._ensureEquipped(gs, ITEM.SWORD, 'a');
        return eq.buttons;
      }
      const filterTypes = o.targetTypes || null;
      let best = null;
      let bestDist = 1e9;
      for (let i = 0; i < gs.entities.length; i += 1) {
        const e = gs.entities[i];
        if (e.type === 0x61 || e.type === 0x42 || e.type === 0x27 || e.type === 0x9b) continue;
        if (filterTypes ? !filterTypes.has(e.type) : !HOSTILE_SWORD_ENTITIES.has(e.type)) continue;
        const d = Math.hypot(e.x - gs.linkX, e.y - gs.linkY);
        if (d < bestDist) {
          bestDist = d;
          best = e;
        }
      }
      if (!best) return null;
      if (best.type === ENTITY.HARDHAT) {
        let pit = null;
        let pitDist = 1e9;
        for (let ty = 0; ty < 8; ty += 1) {
          for (let tx = 0; tx < 10; tx += 1) {
            if (this._getTilePhysics(gs, gs.tiles[ty * 10 + tx]) === 0x50) {
              const px = tx * 16 + 8;
              const py = ty * 16 + 16;
              const pd = Math.hypot(px - best.x, py - best.y);
              if (pd < pitDist) {
                pitDist = pd;
                pit = { x: px, y: py };
              }
            }
          }
        }
        if (pit && pitDist > 2) {
          const vx = pit.x - best.x;
          const vy = pit.y - best.y;
          const ux = vx / pitDist;
          const uy = vy / pitDist;
          const dx = best.x - gs.linkX;
          const dy = best.y - gs.linkY;
          const alignedToPit = dx * ux + dy * uy > 0;
          if (bestDist <= (o.attackRange || 26) && alignedToPit) {
            const face = Math.abs(vx) >= Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up');
            const slash = this._pulse(swordBtn, 3, 10);
            return slash ? [face, slash] : [face];
          }
          const standTx = Math.max(1, Math.min(8, Math.floor((best.x - ux * 20) / 16)));
          const standTy = Math.max(1, Math.min(6, Math.floor(Math.max(0, best.y - uy * 20 - 8) / 16)));
          return this._navigateToTile(gs, standTx, standTy, { avoidEntities: false, noSlash: true });
        }
      }
      const dx = best.x - gs.linkX;
      const dy = best.y - gs.linkY;
      if (bestDist <= (o.attackRange || 22)) {
        const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        const slash = this._pulse(swordBtn, 3, 10);
        return slash ? [face, slash] : [face];
      }
      const etx = Math.max(0, Math.min(9, Math.floor(best.x / 16)));
      const ety = Math.max(0, Math.min(7, Math.floor(Math.max(0, best.y - 8) / 16)));
      const targetPhys = this._getTilePhysics(gs, gs.tiles[ety * 10 + etx]);
      const navOpts = { avoidEntities: false, noSlash: true, allowPitJump: Boolean(o.allowPitJump), allowGoalSolid: true };
      if (!navOpts.allowPitJump && (targetPhys === 0x50 || targetPhys === 0x51) && Math.abs(gs.linkTx - etx) + Math.abs(gs.linkTy - ety) <= 1) {
        const face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        const slash = bestDist <= 28 ? this._pulse(swordBtn, 3, 10) : null;
        return slash ? [face, slash] : [face];
      }
      return navOpts.allowPitJump
        ? this._navigateWithFeather(gs, etx, ety, navOpts)
        : this._navigateToTile(gs, etx, ety, navOpts);
    }

    _pushBlockFrom(gs, standTx, standTy, pushBtn) {
      const px = standTx * 16 + 8;
      const py = standTy * 16 + 16;
      const dx = px - gs.linkX;
      const dy = py - gs.linkY;
      const aligned =
        (pushBtn === 'right' && Math.abs(dy) <= 2 && gs.linkX >= px - 2 && gs.linkX <= px + 8) ||
        (pushBtn === 'left' && Math.abs(dy) <= 2 && gs.linkX <= px + 2 && gs.linkX >= px - 8) ||
        (pushBtn === 'up' && Math.abs(dx) <= 2 && gs.linkY <= py + 2 && gs.linkY >= py - 8) ||
        (pushBtn === 'down' && Math.abs(dx) <= 2 && gs.linkY >= py - 2 && gs.linkY <= py + 8);
      if (aligned) {
        return [pushBtn];
      }
      if (Math.abs(dx) <= 10 && Math.abs(dy) <= 10) {
        const out = [];
        if (Math.abs(dx) > 2) out.push(dx > 0 ? 'right' : 'left');
        if (Math.abs(dy) > 2) out.push(dy > 0 ? 'down' : 'up');
        return out;
      }
      return this._navigateToTile(gs, standTx, standTy, { avoidEntities: false, noSlash: true });
    }

    _followStepRoute(gs, routeKey, steps) {
      if (this.activeRouteKey !== routeKey) {
        this.activeRouteKey = routeKey;
        const startIdx = steps.findIndex((s) => s.room === gs.mapRoom);
        this.activeRouteIdx = startIdx >= 0 ? startIdx : 0;
      }
      if (this.activeRouteIdx < steps.length && gs.mapRoom === steps[this.activeRouteIdx].next) {
        this.activeRouteIdx += 1;
      }
      if (this.activeRouteIdx >= steps.length) return null;
      if (gs.mapRoom !== steps[this.activeRouteIdx].room) {
        let found = -1;
        for (let i = this.activeRouteIdx; i < steps.length; i += 1) {
          if (steps[i].room === gs.mapRoom) {
            found = i;
            break;
          }
        }
        if (found === -1) {
          for (let i = 0; i < this.activeRouteIdx; i += 1) {
            if (steps[i].room === gs.mapRoom) {
              found = i;
              break;
            }
          }
        }
        if (found === -1) return null;
        this.activeRouteIdx = found;
      }

      const step = steps[this.activeRouteIdx];
      let goalTx = step.tx;
      let goalTy = step.ty;
      const allowBush = gs.swordLevel >= 1;
      const isHostile = (e) =>
        HOSTILE_SWORD_ENTITIES.has(e.type) || e.type === ENTITY.BUZZ_BLOB || e.type === ENTITY.URCHIN;
      const exitBlocked = gs.entities.some(
        (e) => isHostile(e) && Math.hypot(e.x - (goalTx * 16 + 8), e.y - (goalTy * 16 + 16)) < 24
      );
      if (exitBlocked) {
        const offsets = [1, -1, 2, -2];
        const verticalEdge = step.dir === 'north' || step.dir === 'south';
        for (let i = 0; i < offsets.length; i += 1) {
          const candTx = verticalEdge ? step.tx + offsets[i] : step.tx;
          const candTy = verticalEdge ? step.ty : step.ty + offsets[i];
          if (candTx < 0 || candTx > 9 || candTy < 0 || candTy > 7) continue;
          const tileId = gs.tiles[candTy * 10 + candTx];
          const phys = this._getTilePhysics(gs, tileId);
          if (!isTileWalkable(phys, tileId, gs.isIndoor, allowBush, false, false, false, false, false, gs.crystalSwitch, false, gs.hasFlippers !== 0)) continue;
          const clear = !gs.entities.some(
            (e) => isHostile(e) && Math.hypot(e.x - (candTx * 16 + 8), e.y - (candTy * 16 + 16)) < 22
          );
          if (clear && this._findPath(gs, candTx, candTy, { allowBush, allowPitJump: Boolean(step.jump) })) {
            goalTx = candTx;
            goalTy = candTy;
            break;
          }
        }
      }
      const tx = goalTx * 16 + 8;
      const ty = goalTy * 16 + 16;
      const distX = Math.abs(gs.linkX - tx);
      const distY = Math.abs(gs.linkY - ty);
      if (distX <= 6 && distY <= 6) {
        return [DIR_TO_BTN[step.dir]];
      }
      const nav = step.jump
        ? this._navigateWithFeather(gs, goalTx, goalTy, { allowBush, allowPitJump: true })
        : this._navigateToTile(gs, goalTx, goalTy, { allowBush });
      if (!nav.length) return [DIR_TO_BTN[step.dir]];
      return nav;
    }

    _followRoomRoute(gs, route) {
      const idx = route.indexOf(gs.mapRoom);
      if (idx === -1 || idx >= route.length - 1) return null;
      const nextRoom = route[idx + 1];
      const delta = nextRoom - gs.mapRoom;
      let dir = null;
      if (delta === 1) dir = 'east';
      else if (delta === -1) dir = 'west';
      else if (delta === 0x10) dir = 'south';
      else if (delta === -0x10) dir = 'north';
      if (!dir) return null;
      return this._exitRoom(gs, dir);
    }

    _findEntity(gs, type) {
      for (let i = 0; i < gs.entities.length; i += 1) {
        if (gs.entities[i].type === type) return gs.entities[i];
      }
      return null;
    }

    _faceAndInteract(gs, targetX, targetY, actionBtn, rangePx, targetEntityType) {
      const dx = targetX - gs.linkX;
      const dy = targetY - gs.linkY;
      const dist = Math.hypot(dx, dy);
      const buttons = [];
      if (dist > (rangePx || 22)) {
        const tx = Math.max(0, Math.min(9, Math.floor(targetX / 16)));
        const ty = Math.max(0, Math.min(7, Math.floor((targetY - 8) / 16)));
        return this._navigateToTile(gs, tx, ty, {
          allowGoalSolid: true,
          avoidEntities: true,
          ignoreEntityType: targetEntityType,
        });
      }
      if (Math.abs(dx) >= Math.abs(dy)) {
        buttons.push(dx > 0 ? 'right' : 'left');
      } else {
        buttons.push(dy > 0 ? 'down' : 'up');
      }
      const p = this._pulse(actionBtn || 'a', 4, 8);
      if (p) buttons.push(p);
      return buttons;
    }

    _handleStallRecovery(gs, buttons) {
      const roomKey = `${gs.isIndoor}:${gs.mapId}:${gs.mapRoom}`;
      if (roomKey !== this.lastRoomKey) {
        this.lastRoomKey = roomKey;
        this.lastX = gs.linkX;
        this.lastY = gs.linkY;
        this.stallFrames = 0;
        this.unstuckFrames = 0;
        return buttons;
      }

      if (this.unstuckFrames > 0) {
        this.unstuckFrames -= 1;
        const out = [this.unstuckDir];
        if (this.unstuckSlash && gs.swordLevel >= 1) {
          const sb = this._itemButton(gs, ITEM.SWORD);
          if (sb && this.unstuckFrames % 8 === 0) out.push(sb);
        }
        return out;
      }

      if (buttons.length > 0 && gs.dialogState === 0 && gs.linkBlocked < 2 && gs.roomTransition === 0 && gs.gameplayType === GAMEPLAY.WORLD) {
        const moved = Math.abs(gs.linkX - this.lastX) + Math.abs(gs.linkY - this.lastY);
        if (moved >= 2) {
          this.lastX = gs.linkX;
          this.lastY = gs.linkY;
          this.stallFrames = 0;
        } else {
          this.stallFrames += 1;
          if (this.stallFrames >= 45) {
            this.stallFrames = 0;
            this.unstuckFrames = 14;
            const atWitchDoorLeave =
              gs.isIndoor === 0 && gs.mapRoom === 0x65 && this.stage !== 'M4_WITCH_POWDER' && gs.linkTx === 4 && gs.linkTy <= 4;
            const choices = ['left', 'right', 'up', 'down'].filter((d) => {
              if (d === 'left' && gs.linkTx <= 1) return false;
              if (d === 'right' && gs.linkTx >= 8) return false;
              if (d === 'up' && (gs.linkTy <= 1 || atWitchDoorLeave)) return false;
              if (d === 'down' && gs.linkTy >= 6) return false;
              return true;
            });
            const safeChoices = choices.length ? choices : (atWitchDoorLeave ? ['down'] : ['left', 'right']);
            this.unstuckDir = atWitchDoorLeave
              ? 'down'
              : safeChoices[Math.floor(this.frame / 45) % safeChoices.length];
            this.unstuckSlash =
              gs.swordLevel >= 1 &&
              !gs.entities.some(
                (e) =>
                  (e.type === ENTITY.BUZZ_BLOB || e.type === ENTITY.URCHIN) &&
                  Math.hypot(e.x - gs.linkX, e.y - gs.linkY) < 40
              );
          }
        }
      } else {
        this.stallFrames = 0;
        this.lastX = gs.linkX;
        this.lastY = gs.linkY;
      }
      return buttons;
    }

    _decide(gs) {
      // Advance pending pulse
      const activePulse = this._consumePulse();

      // Always yield during screen transitions
      if (gs.gameplayType === GAMEPLAY.WORLD && gs.roomTransition !== 0) {
        return [];
      }

      // M0: Boot -> Intro -> File Select / New File -> Marin & Tarin's House
      if (gs.gameplayType === GAMEPLAY.INTRO) {
        this._setStage('M0_BOOT_AND_FILE', 'INTRO · INICIO');
        if (gs.gameplaySubtype >= 3) {
          const p = this._pulse('start', 4, 14);
          return p ? [p] : (activePulse ? [activePulse] : []);
        }
        return [];
      }

      if (gs.gameplayType === GAMEPLAY.FILE_SELECT) {
        this._setStage('M0_BOOT_AND_FILE', 'SELECCIÓN PARTIDA');
        this.fileSelectWait += 1;
        if (this.fileSelectWait < 20) return [];
        if (gs.saveSlot !== 0) {
          const p = this._pulse('up', 3, 8);
          return p ? [p] : (activePulse ? [activePulse] : []);
        }
        const p = this._pulse('a', 4, 18);
        return p ? [p] : (activePulse ? [activePulse] : []);
      }

      if (gs.gameplayType === GAMEPLAY.FILE_NEW) {
        this._setStage('M0_BOOT_AND_FILE', 'NUEVA PARTIDA');
        this.nameWait += 1;
        if (this.nameWait < 16) return [];
        if (gs.nameCharIdx === 0) {
          const p = this._pulse('a', 4, 12);
          return p ? [p] : (activePulse ? [activePulse] : []);
        }
        const p = this._pulse('start', 4, 16);
        return p ? [p] : (activePulse ? [activePulse] : []);
      }

      if (gs.gameplayType === GAMEPLAY.CREDITS) {
        this._setStage('DONE', 'CRÉDITOS FINALES');
        this._recordMilestone('ENDING', 'Créditos finales', gs);
        return [];
      }

      // Keep active pulse alive during inventory menus or dialogs
      if (gs.gameplayType === GAMEPLAY.INVENTORY) {
        if (this.desiredEquip && this._hasItem(gs, this.desiredEquip.itemId)) {
          const eq = this._ensureEquipped(gs, this.desiredEquip.itemId, this.desiredEquip.slot);
          return eq.buttons.length ? eq.buttons : (activePulse ? [activePulse] : []);
        }
        if (this.stage === 'M4_WITCH_POWDER' && gs.hasToadstool > 0 && gs.powderCount === 0) {
          const eq = this._ensureEquipped(gs, ITEM.MAGIC_POWDER, 'b');
          return eq.buttons.length ? eq.buttons : (activePulse ? [activePulse] : []);
        }
        if (this.stage === 'M5_RACCOON_TAIL_KEY' && gs.powderCount > 0 && gs.tarinFlag === 0) {
          const eq = this._ensureEquipped(gs, ITEM.MAGIC_POWDER, 'b');
          return eq.buttons.length ? eq.buttons : (activePulse ? [activePulse] : []);
        }
        if (this.stage === 'M6_UNLOCK_ENTER_D1' && !this._itemButton(gs, ITEM.SHIELD) && this._hasItem(gs, ITEM.SHIELD)) {
          const eq = this._ensureEquipped(gs, ITEM.SHIELD, 'b');
          return eq.buttons.length ? eq.buttons : (activePulse ? [activePulse] : []);
        }
        if (
          this.stage === 'M7_D1_TAIL_CAVE' ||
          this.stage === 'M8_BOWWOW' ||
          this.stage === 'M9_ENTER_D2' ||
          this.stage === 'M10_D2_BOTTLE_GROTTO'
        ) {
          if (this._hasItem(gs, ITEM.ROCS_FEATHER) && !this._itemButton(gs, ITEM.ROCS_FEATHER)) {
            const eq = this._ensureEquipped(gs, ITEM.ROCS_FEATHER, 'b');
            return eq.buttons.length ? eq.buttons : (activePulse ? [activePulse] : []);
          }
          if (!this._itemButton(gs, ITEM.SWORD) && gs.swordLevel >= 1) {
            const eq = this._ensureEquipped(gs, ITEM.SWORD, 'a');
            return eq.buttons.length ? eq.buttons : (activePulse ? [activePulse] : []);
          }
        }
        if (gs.swordLevel >= 1) {
          const eq = this._ensureEquipped(gs, ITEM.SWORD, 'a');
          return eq.buttons.length ? eq.buttons : (activePulse ? [activePulse] : []);
        }
        const p = this._pulse('start', 3, 12);
        return p ? [p] : (activePulse ? [activePulse] : []);
      }

      if (gs.gameplayType === 0x09 && (gs.dialogState !== 0 || gs.dialogWaiting !== 0)) {
        this.lastDialogFrame = this.frame;
        return this.frame % 4 < 2 ? ['a'] : [];
      }

      if (gs.gameplayType !== GAMEPLAY.WORLD) {
        return activePulse ? [activePulse] : [];
      }

      // Entered live overworld/indoor world
      this._recordMilestone('M0_WAKE', 'Despertar en casa de Tarin', gs);

      // Auto-advance text boxes & dialog choices rapidly
      if (gs.dialogState !== 0 || gs.dialogWaiting !== 0) {
        this.lastDialogFrame = this.frame;
        if (gs.isIndoor === 0 && gs.mapRoom === 0xf5) {
          return this.frame % 4 < 2 ? ['a'] : [];
        }
        return this.frame % 2 === 0 ? ['a', 'b'] : ['b'];
      }

      // True cutscene lock (linkBlocked >= 2): wake up from bed in M1, otherwise wait quietly.
      // Note: linkBlocked === 1 is a normal sword swing/action — NEVER spam 'a' or stall movement!
      if (gs.linkBlocked >= 2 && gs.roomTransition === 0) {
        if (gs.isIndoor === 1 && gs.mapId === MAP.HOUSE && gs.mapRoom === 0xa3 && gs.shieldLevel === 0 &&
            gs.linkX <= 62 && gs.linkY <= 60) {
          return this.frame % 16 < 8 ? ['right'] : ['down'];
        }
        return [];
      }

      // M1: Get Shield from Tarin inside House (IndoorsB 0xA3), then exit South
      if (gs.shieldLevel === 0) {
        this._setStage('M1_SHIELD_AND_EXIT', 'ESCUDO DE TARIN');
        const tarin = this._findEntity(gs, ENTITY.TARIN);
        if (tarin) {
          const btns = this._faceAndInteract(gs, tarin.x, tarin.y, 'a', 26, ENTITY.TARIN);
          return this._handleStallRecovery(gs, btns.length ? btns : (activePulse ? [activePulse] : []));
        }
        return activePulse ? [activePulse] : [];
      }
      this._recordMilestone('M1_SHIELD', 'Escudo Nv.1 obtenido', gs);

      if (gs.isIndoor === 1 && gs.mapRoom === 0xa3 && gs.mapId === MAP.HOUSE && gs.swordLevel === 0) {
        this._setStage('M1_SHIELD_AND_EXIT', 'SALIENDO DE CASA');
        return this._handleStallRecovery(gs, this._exitRoom(gs, 'south', 4));
      }

      // M2: Toronbo Shores (0xF2) -> push Sea Urchins with Shield -> grab Sword
      if (gs.swordLevel === 0) {
        this._setStage('M2_TORONBO_SWORD', 'PLAYA · ESPADA');
        this._recordMilestone('M1_EXIT_HOUSE', 'Aldea Mabe alcanzada', gs);

        if (gs.isIndoor === 0 && gs.mapRoom === 0xf2) {
          const eqShield = this._ensureEquipped(gs, ITEM.SHIELD, 'b');
          if (!eqShield.done) return eqShield.buttons;
          const sword = this._findEntity(gs, ENTITY.SWORD_PICKUP);
          if (sword) {
            const buttons = this._navigateToTile(
              gs,
              Math.floor(sword.x / 16),
              Math.floor((sword.y - 8) / 16),
              { avoidEntities: false }
            );
            // Hold Shield while near Sea Urchins / Octoroks / rocks to safely push/block them!
            if (
              eqShield.button &&
              gs.entities.some(
                (e) =>
                  (e.type === ENTITY.URCHIN || e.type === ENTITY.OCTOROK || e.type === ENTITY.OCTOROK_ROCK) &&
                  Math.hypot(e.x - gs.linkX, e.y - gs.linkY) < 56
              )
            ) {
              buttons.push(eqShield.button);
            }
            return buttons;
          }
          return ['right'];
        }

        // Verified step-indexed route from Marin's House (0xA2) to Toronbo Shores (0xF2)
        const eqShield = this._ensureEquipped(gs, ITEM.SHIELD, 'b');
        if (!eqShield.done) return eqShield.buttons;
        const step = this._followStepRoute(gs, 'M2_SWORD', ROUTE_M2_SWORD);
        const btns = step || this._exitRoom(gs, gs.mapRoom < 0xf0 ? 'south' : 'west');
        const nearThreat = gs.entities.some(
          (e) =>
            (e.type === ENTITY.URCHIN || e.type === ENTITY.OCTOROK || e.type === ENTITY.OCTOROK_ROCK) &&
            Math.hypot(e.x - gs.linkX, e.y - gs.linkY) < 56
        );
        if (nearThreat && eqShield.button) {
          return this._handleStallRecovery(gs, [...btns, eqShield.button]);
        }
        return this._handleStallRecovery(gs, btns);
      }

      this._recordMilestone('M2_SWORD', 'Espada Nv.1 obtenida', gs);

      // Inside Witch's Hut (0x0E, 0xA2): keep focus during Toadstool brewing, otherwise exit south
      if (gs.isIndoor === 1 && gs.mapId === 0x0e && gs.mapRoom === 0xa2) {
        if (gs.powderCount === 0 && gs.tarinFlag === 0) {
          this._setStage('M4_WITCH_POWDER', 'BRUJA · POLVO MÁGICO');
          const witch = this._findEntity(gs, ENTITY.WITCH);
          if (gs.hasToadstool > 0 && witch) {
            const eq = this._ensureEquipped(gs, ITEM.MAGIC_POWDER, 'b');
            if (!eq.done) return eq.buttons;
            const targetY = witch.y + 22;
            const dx = witch.x - gs.linkX;
            const dy = targetY - gs.linkY;
            if (Math.abs(dx) <= 5 && gs.linkY <= witch.y + 23) {
              const p = this._pulse(eq.button || 'b', 4, 8);
              return p ? ['up', p] : ['up'];
            }
            if (Math.abs(dx) <= 16 && Math.abs(dy) <= 16) {
              const btns = [];
              if (Math.abs(dx) > 2) btns.push(dx > 0 ? 'right' : 'left');
              if (Math.abs(dy) > 1) btns.push(dy > 0 ? 'down' : 'up');
              return this._handleStallRecovery(gs, btns);
            }
            return this._handleStallRecovery(
              gs,
              this._navigateToTile(gs, Math.floor(witch.x / 16), Math.floor((witch.y + 14) / 16), {
                allowGoalSolid: true,
                avoidEntities: true,
                ignoreEntityType: ENTITY.WITCH,
              })
            );
          }
          if (witch && witch.state > 0) {
            this._setStage('M4_WITCH_POWDER', 'BRUJA · PREPARANDO');
            return activePulse ? [activePulse] : [];
          }
          return this._handleStallRecovery(gs, this._exitRoom(gs, 'south', 4));
        }
        return this._handleStallRecovery(gs, this._exitRoom(gs, 'south', 4));
      }

      // M3: Mysterious Forest (0xF2 -> 0x62 -> Cave 0xBD->0xAC->0xAB -> 0x50) -> Sleepy Toadstool
      if (gs.hasToadstool === 0 && gs.powderCount === 0 && gs.tarinFlag === 0) {
        this._setStage('M3_FOREST_TOADSTOOL', 'BOSQUE · SETA');
        if (gs.isIndoor === 0 && gs.mapRoom === 0x50) {
          const shroom = this._findEntity(gs, ENTITY.TOADSTOOL);
          if (shroom) {
            return this._handleStallRecovery(
              gs,
              this._navigateToTile(gs, Math.floor(shroom.x / 16), Math.floor((shroom.y - 8) / 16), {
                avoidEntities: false,
              })
            );
          }
        }
        if (gs.isIndoor === 1 && gs.mapId === 0x0a) {
          if (gs.mapRoom === 0xbd) return this._handleStallRecovery(gs, this._exitRoom(gs, 'north', 4));
          if (gs.mapRoom === 0xac) return this._handleStallRecovery(gs, this._exitRoom(gs, 'west', 2));
          if (gs.mapRoom === 0xab) {
            if (gs.tiles[4 * 10 + 8] === 0xa7) {
              return this._pushBlockFrom(gs, 8, 3, 'down');
            }
            if (gs.tiles[5 * 10 + 7] === 0xa7) {
              return this._pushBlockFrom(gs, 7, 4, 'down');
            }
            return this._handleStallRecovery(gs, this._exitRoom(gs, 'south', 4));
          }
        }
        if (gs.isIndoor === 0 && gs.mapRoom === 0x62) {
          const door = this._findDoorTile(gs, false);
          return this._handleStallRecovery(gs, this._enterDoor(gs, door));
        }
        if (gs.isIndoor === 0 && (gs.mapRoom === 0xa2 || gs.mapRoom === 0xa1)) {
          this.m3FromMabe = true;
        }
        const m3Step = this.m3FromMabe
          ? this._followStepRoute(gs, 'M3_FROM_MABE', ROUTE_M3_FROM_MABE)
          : this._followStepRoute(gs, 'M3_FOREST_CAVE', ROUTE_M3_FOREST_CAVE);
        if (m3Step) {
          if (gs.isIndoor === 0 && (gs.mapRoom === 0xf2 || gs.mapRoom === 0xe2 || gs.mapRoom === 0xe1)) {
            const shBtn = this._itemButton(gs, ITEM.SHIELD);
            const nearUrchin = gs.entities.some(
              (e) => e.type === ENTITY.URCHIN && Math.hypot(e.x - gs.linkX, e.y - gs.linkY) < 44
            );
            if (shBtn && nearUrchin) {
              return this._handleStallRecovery(gs, [...m3Step, shBtn]);
            }
          }
          return this._handleStallRecovery(gs, m3Step);
        }
        if (gs.isIndoor === 0) {
          if (gs.mapRoom === 0x65 && gs.linkTx >= 7) {
            return this._handleStallRecovery(gs, this._exitRoom(gs, 'south'));
          }
          if (ROUTE_M5_RACCOON.some((s) => s.room === gs.mapRoom && s.room !== 0x62 && s.room !== 0x61)) {
            const backStep = this._followStepRoute(gs, 'M5_RACCOON', ROUTE_M5_RACCOON);
            if (backStep) return this._handleStallRecovery(gs, backStep);
          }
        }
        const dir = (gs.mapRoom & 0xf0) > 0x60 ? 'north' : 'east';
        return this._handleStallRecovery(gs, this._exitRoom(gs, dir));
      }

      this._recordMilestone('M3_TOADSTOOL', 'Seta Somnolienta recogida', gs);

      // M4: 0x50 -> Cave (0xAB->0xAC->0xBD) -> 0x62 -> 0x65 -> Witch's Hut (0x0E, 0xA2) -> Magic Powder
      if (gs.powderCount === 0 && gs.tarinFlag === 0) {
        this._setStage('M4_WITCH_POWDER', 'BRUJA · POLVO MÁGICO');
        if (gs.isIndoor === 1) {
          const witch = this._findEntity(gs, ENTITY.WITCH);
          if (witch) {
            const eq = this._ensureEquipped(gs, ITEM.MAGIC_POWDER, 'b');
            if (!eq.done) return eq.buttons;
            const btns = this._faceAndInteract(gs, witch.x, witch.y, eq.button || 'a', 26, ENTITY.WITCH);
            return this._handleStallRecovery(gs, btns.length ? btns : (activePulse ? [activePulse] : []));
          }
          if (gs.mapId === 0x0a) {
            if (gs.mapRoom === 0xab) {
              if (gs.tiles[4 * 10 + 6] === 0xa7) {
                return this._pushBlockFrom(gs, 5, 4, 'right');
              }
              if (gs.tiles[3 * 10 + 7] === 0xa7) {
                return this._pushBlockFrom(gs, 6, 3, 'right');
              }
              if (gs.tiles[2 * 10 + 7] === 0xa7) {
                return this._pushBlockFrom(gs, 7, 3, 'up');
              }
              return this._handleStallRecovery(gs, this._exitRoom(gs, 'east', 2));
            }
            if (gs.mapRoom === 0xac) return this._handleStallRecovery(gs, this._exitRoom(gs, 'south', 4));
            if (gs.mapRoom === 0xbd) return this._handleStallRecovery(gs, this._exitRoom(gs, 'south', 4));
          }
        }
        if (gs.isIndoor === 0 && gs.mapRoom === 0x50) {
          const door = this._findDoorTile(gs, false);
          return this._handleStallRecovery(gs, this._enterDoor(gs, door));
        }
        if (gs.isIndoor === 0 && gs.mapRoom === 0x65) {
          const door = this._findDoorTile(gs, false);
          if (door) {
            const path = this._findPath(gs, door.tx, door.ty, {
              allowBush: gs.swordLevel >= 1,
              allowGoalSolid: true,
              avoidEntities: false,
            });
            if (path) {
              return this._handleStallRecovery(gs, this._enterDoor(gs, door));
            }
          }
          // Right side of 0x65 is walled off by pits/rock; leave south to loop around
          return this._handleStallRecovery(gs, this._exitRoom(gs, 'south'));
        }
        const step = this._followStepRoute(gs, 'M4_WITCH', ROUTE_M4_WITCH);
        if (step) return this._handleStallRecovery(gs, step);
        return this._handleStallRecovery(gs, this._exitRoom(gs, 'east'));
      }

      this._recordMilestone('M4_POWDER', 'Polvo Mágico obtenido', gs);

      // Exit Witch's Hut if still inside
      if (gs.isIndoor === 1 && gs.tarinFlag === 0 && this._findEntity(gs, ENTITY.WITCH)) {
        this._setStage('M5_RACCOON_TAIL_KEY', 'SALIENDO BRUJA');
        return this._handleStallRecovery(gs, this._exitRoom(gs, 'south', 4));
      }

      // M5: 0x65 -> 0x51 -> Sprinkle Powder on Raccoon -> 0x41 -> Open Chest -> Tail Key
      if (gs.hasTailKey === 0) {
        if (gs.tarinFlag === 0) {
          this._setStage('M5_RACCOON_TAIL_KEY', 'BOSQUE · MAPACHE');
          if (gs.isIndoor === 0 && gs.mapRoom === 0x51) {
            const raccoon = this._findEntity(gs, ENTITY.TARIN);
            if (raccoon) {
              const eq = this._ensureEquipped(gs, ITEM.MAGIC_POWDER, 'b');
              if (!eq.done) return eq.buttons;
              const btns = this._faceAndInteract(gs, raccoon.x, raccoon.y, eq.button || 'b', 24, ENTITY.TARIN);
              return this._handleStallRecovery(gs, btns.length ? btns : (activePulse ? [activePulse] : []));
            }
          }
          if (gs.isIndoor === 0 && gs.mapRoom === 0x65 && gs.linkTx >= 7) {
            return this._handleStallRecovery(gs, this._exitRoom(gs, 'south'));
          }
          const step = this._followStepRoute(gs, 'M5_RACCOON', ROUTE_M5_RACCOON);
          if (step) return this._handleStallRecovery(gs, step);
          return this._handleStallRecovery(gs, this._exitRoom(gs, 'west'));
        }

        this._recordMilestone('M5_RACCOON', 'Mapache transformado', gs);
        this._setStage('M5_RACCOON_TAIL_KEY', 'LLAVE DE LA COLA');
        if (gs.isIndoor === 0 && gs.mapRoom === 0x41) {
          const chest = this._findChestTile(gs) || { tx: 4, ty: 3 };
          const belowTile = gs.tiles[(chest.ty + 1) * 10 + chest.tx];
          const bushBlocking = isCuttableBush(belowTile, gs.isIndoor);
          const targetX = chest.tx * 16 + 8;
          const targetY = (chest.ty + 1) * 16 + 10;
          if (!bushBlocking && Math.abs(gs.linkX - targetX) <= 5) {
            if (gs.linkY <= targetY + 1) {
              const p = this._pulse('a', 3, 18);
              return p ? ['up', p] : ['up'];
            }
            if (gs.linkY <= targetY + 16) {
              return ['up'];
            }
          }
          return this._handleStallRecovery(
            gs,
            this._navigateToTile(gs, chest.tx, chest.ty + 1, { allowBush: true, avoidEntities: false })
          );
        }
        if (gs.isIndoor === 0 && gs.mapRoom !== 0x41 && gs.mapRoom !== 0x51) {
          if (gs.mapRoom === 0x65 && gs.linkTx >= 7) {
            return this._handleStallRecovery(gs, this._exitRoom(gs, 'south'));
          }
          const step = this._followStepRoute(gs, 'M5_RACCOON', ROUTE_M5_RACCOON);
          if (step) return this._handleStallRecovery(gs, step);
        }
        return this._handleStallRecovery(gs, this._exitRoom(gs, 'north'));
      }

      this._recordMilestone('M5_TAIL_KEY', 'Llave de la Cola obtenida', gs);

      if ((gs.hasInstrument5 & 0x02) !== 0) {
        if (gs.isIndoor === 1 && gs.mapId === MAP.CATFISHS_MAW) {
          if (gs.mapRoom === 0xa1) {
            this._setStage('M17_D5_CATFISHS_MAW', 'SALIENDO DE D5');
            return this._handleStallRecovery(gs, this._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
          }
          this._setStage('M17_D5_CATFISHS_MAW', 'MARIMBA · SALIENDO D5');
          return [];
        }
        if (gs.isIndoor === 0) {
          this._recordMilestone('M17_D5_CLEAR', 'D5 completada (Marimba del Viento)', gs);
          this._setStage('M17_D5_CLEAR', 'D5 COMPLETADA · MARIMBA');
          return [];
        }
        this._setStage('M17_D5_CATFISHS_MAW', 'MARIMBA · SALIENDO D5');
        return [];
      }

      if ((gs.hasInstrument4 & 0x02) !== 0) {
        if (gs.isIndoor === 1 && gs.mapId === MAP.ANGLERS_TUNNEL) {
          if (gs.mapRoom === 0x7a) {
            this._setStage('M15_D4_ANGLERS_TUNNEL', 'SALIENDO DE D4');
            return this._handleStallRecovery(gs, this._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
          }
          this._setStage('M15_D4_ANGLERS_TUNNEL', 'ARPA · SALIENDO D4');
          return [];
        }
        if (gs.isIndoor === 0) {
          this._recordMilestone('M15_D4_CLEAR', 'D4 completada (Arpa del Oleaje)', gs);
        }
        if (gs.isIndoor === 1 && gs.mapId === MAP.CATFISHS_MAW) {
          this._recordMilestone('M16_ENTER_D5', 'Entrada a las Fauces del Bagre (D5)', gs);
          this._setStage('M17_D5_CATFISHS_MAW', 'MAZMORRA 5 · FAUCES BAGRE');
          const d5Fn = CHAPTERS.get('D5_CATFISHS_MAW');
          return d5Fn ? d5Fn(this, gs, activePulse) : [];
        }
        if (this.seenMilestones.has('M15_D4_CLEAR')) {
          const fn = CHAPTERS.get('OW_CATFISHS_MAW');
          if (fn) return fn(this, gs, activePulse);
          this._setStage('M15_D4_CLEAR', 'D4 COMPLETADA · ARPA');
          return [];
        }
        this._setStage('M15_D4_ANGLERS_TUNNEL', 'ARPA · SALIENDO D4');
        return [];
      }

      if ((gs.hasInstrument3 & 0x02) !== 0) {
        if (gs.isIndoor === 1 && gs.mapId === MAP.KEY_CAVERN) {
          if (gs.mapRoom === 0x52) {
            this._setStage('M13_D3_KEY_CAVERN', 'SALIENDO DE D3');
            return this._handleStallRecovery(gs, this._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
          }
          this._setStage('M13_D3_KEY_CAVERN', 'CAMPANA · SALIENDO D3');
          return [];
        }
        if (gs.isIndoor === 0) {
          this._recordMilestone('M13_D3_CLEAR', 'D3 completada (Campana Marina)', gs);
        }
        if (gs.isIndoor === 1 && gs.mapId === MAP.ANGLERS_TUNNEL) {
          this._recordMilestone('M15_ENTER_D4', 'Entrada al Túnel del Pescador (D4)', gs);
          this._setStage('M15_D4_ANGLERS_TUNNEL', 'MAZMORRA 4 · TÚNEL PESCADOR');
          const d4Fn = CHAPTERS.get('D4_ANGLERS_TUNNEL');
          return d4Fn ? d4Fn(this, gs, activePulse) : [];
        }
        if (this.seenMilestones.has('M13_D3_CLEAR')) {
          const fn = CHAPTERS.get('OW_ANGLER_TUNNEL');
          if (fn) return fn(this, gs, activePulse);
          this._setStage('M13_D3_CLEAR', 'D3 COMPLETADA · CAMPANA');
          return [];
        }
        this._setStage('M13_D3_KEY_CAVERN', 'CAMPANA · SALIENDO D3');
        return [];
      }

      if ((gs.hasInstrument2 & 0x02) !== 0) {
        if (gs.isIndoor === 1 && gs.mapId === MAP.BOTTLE_GROTTO) {
          if (gs.mapRoom === 0x36) {
            this._setStage('M10_D2_BOTTLE_GROTTO', 'SALIENDO DE D2');
            return this._handleStallRecovery(gs, this._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
          }
          this._setStage('M10_D2_BOTTLE_GROTTO', 'CARACOLA · SALIENDO D2');
          return [];
        }
        if (gs.isIndoor === 0) {
          this._recordMilestone('M10_D2_CLEAR', 'D2 completada (Cuerno de Caracola)', gs);
        }
        if (gs.isIndoor === 1 && gs.mapId === MAP.KEY_CAVERN) {
          this._recordMilestone('M12_ENTER_D3', 'Entrada a Caverna de las Llaves (D3)', gs);
          this._setStage('M13_D3_KEY_CAVERN', 'MAZMORRA 3 · CAVERNA LLAVES');
          const d3Fn = CHAPTERS.get('D3_KEY_CAVERN');
          return d3Fn ? d3Fn(this, gs, activePulse) : [];
        }
        if (this.seenMilestones.has('M10_D2_CLEAR')) {
          const fn = CHAPTERS.get('OW_KEY_CAVERN');
          if (fn) return fn(this, gs, activePulse);
          this._setStage('M10_D2_CLEAR', 'D2 COMPLETADA · CARACOLA');
          return [];
        }
        this._setStage('M10_D2_BOTTLE_GROTTO', 'CARACOLA · SALIENDO D2');
        return [];
      }

      if ((gs.hasInstrument1 & 0x02) !== 0) {
        if (gs.isIndoor === 1 && gs.mapId === MAP.TAIL_CAVE) {
          if (gs.mapRoom === 0x17) {
            this._setStage('M7_D1_TAIL_CAVE', 'SALIENDO DE D1');
            return this._handleStallRecovery(gs, this._exitDungeonDoor(gs, 'south', { preferredLane: 4 }));
          }
          // Still in Cello fanfare inside 0x02 — wait cleanly until warp out to overworld 0xD3
          this._setStage('M7_D1_TAIL_CAVE', 'VIOLONCHELO · SALIENDO D1');
          return [];
        }
        this._recordMilestone('M7_D1_CLEAR', 'D1 completada (Violonchelo)', gs);
        if (gs.isIndoor === 1 && gs.mapId === MAP.BOTTLE_GROTTO) {
          this._recordMilestone('M9_ENTER_D2', 'Entrada a Gruta del Cántaro (D2)', gs);
          this._setStage('M10_D2_BOTTLE_GROTTO', 'MAZMORRA 2 · GRUTA CÁNTARO');
          const d2Fn = CHAPTERS.get('D2_BOTTLE_GROTTO');
          return d2Fn ? d2Fn(this, gs, activePulse) : [];
        }
        if (CHAPTERS.has('OW_BOWWOW')) {
          if (gs.hasBowWow === 1) {
            this._recordMilestone('M8_BOWWOW', 'BowWow rescatado', gs);
          }
          this._setStage(
            gs.hasBowWow === 1 ? 'M9_ENTER_D2' : 'M8_BOWWOW',
            gs.hasBowWow === 1 ? 'PANTANO · GRUTA CÁNTARO' : 'RESCATANDO A BOWWOW'
          );
          return CHAPTERS.get('OW_BOWWOW')(this, gs, activePulse);
        }
        this._setStage('M7_D1_CLEAR', 'D1 COMPLETADA · VIOLONCHELO');
        return [];
      }

      // M6: Re-equip Sword+Shield -> 0x41 -> 0xD3 -> Unlock Keyhole -> Enter Tail Cave (0x00, 0x17)
      if (!(gs.isIndoor === 1 && gs.mapId === MAP.TAIL_CAVE)) {
        this._setStage('M6_UNLOCK_ENTER_D1', 'ABRIENDO CUEVA COLA');
        if (gs.isIndoor === 0 && gs.mapRoom === 0xd3) {
          const door = this._findDoorTile(gs, false);
          if (door) {
            return this._handleStallRecovery(gs, this._enterDoor(gs, door));
          }
          // Look for keyhole tile (align south and push UP directly into keyhole)
          for (let ty = 0; ty < 7; ty += 1) {
            for (let tx = 0; tx < 10; tx += 1) {
              const phys = this._getTilePhysics(gs, gs.tiles[ty * 10 + tx]);
              if (phys === 0xc0) {
                return this._pushBlockFrom(gs, tx, ty + 1, 'up');
              }
            }
          }
          return [];
        }
        const eqSw = this._ensureEquipped(gs, ITEM.SWORD, 'a');
        if (!eqSw.done && gs.swordLevel >= 1) return eqSw.buttons;
        const eqSh = this._ensureEquipped(gs, ITEM.SHIELD, 'b');
        if (!eqSh.done && gs.shieldLevel >= 1) return eqSh.buttons;
        const step = this._followStepRoute(gs, 'M6_TAIL_CAVE', ROUTE_M6_TAIL_CAVE);
        if (step) return this._handleStallRecovery(gs, step);
        if (gs.isIndoor === 0 && gs.mapRoom === 0x65 && gs.linkTx >= 7) {
          return this._handleStallRecovery(gs, this._exitRoom(gs, 'south'));
        }
        const backStep = this._followStepRoute(gs, 'M5_RACCOON', ROUTE_M5_RACCOON);
        if (backStep) return this._handleStallRecovery(gs, backStep);
        const dir = (gs.mapRoom & 0xf0) < 0xd0 ? 'south' : 'east';
        return this._handleStallRecovery(gs, this._exitRoom(gs, dir));
      }

      // M7: Inside Tail Cave (D1)
      this._recordMilestone('M6_ENTER_D1', 'Entrada a Cueva de la Cola (D1)', gs);
      this._setStage('M7_D1_TAIL_CAVE', 'MAZMORRA 1 · CUEVA COLA');
      return this._handleD1(gs, activePulse);
    }

    _handleD1(gs, activePulse) {
      const fn = CHAPTERS.get('D1_TAIL_CAVE');
      if (fn) {
        return fn(this, gs, activePulse);
      }
      // Fallback if bot/d1-tail-cave.js is not loaded
      const swordBtn = this._itemButton(gs, ITEM.SWORD);
      if (!swordBtn) {
        const eq = this._ensureEquipped(gs, ITEM.SWORD, 'a');
        if (!eq.done) return eq.buttons;
      }
      const inst = this._findEntity(gs, ENTITY.INSTRUMENT);
      if (inst) {
        return this._navigateToTile(gs, Math.floor(inst.x / 16), Math.floor((inst.y - 8) / 16), { avoidEntities: false });
      }
      if (gs.mapRoom === 0x17) {
        return this._handleStallRecovery(gs, this._exitRoom(gs, 'north', 4));
      }
      return activePulse ? [activePulse] : [];
    }

    tick(runner) {
      this.frame += 1;
      const gs = readState(runner);
      const buttons = this._decide(gs);
      runner.joypadMask = makeMask(buttons);
      return gs;
    }
  }

  function createBot(romBytes) {
    return new LadxBot(romBytes);
  }

  global.AlwaysOnBot = {
    ADDR,
    GAMEPLAY,
    ITEM,
    ENTITY,
    MAP,
    HOSTILE_SWORD_ENTITIES,
    isCuttableBush,
    isTileWalkable,
    registerChapter,
    readState,
    extractPhysicsTables,
    LadxBot,
    createBot,
  };
})(typeof window !== 'undefined' ? window : globalThis);
