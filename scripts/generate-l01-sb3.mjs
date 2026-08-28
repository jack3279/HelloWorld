#!/usr/bin/env node
/**
 * Build beginner Scratch starters (and teacher keys) from repo pixel assets.
 *
 * L01: green-flag shell + disconnected "change x by 10".
 * L02: repeat shell with wait inside + disconnected "change x by 10".
 * L03: green-flag reset + right-arrow hat + disconnected "change x by 4".
 * Costumes are flat vector SVGs from assets/. Voxel meshes are flattened for
 * Scratch Paper.js; no PNG. Idle loops on green flag; run/walk frames sit on
 * the sprite for later lessons. Grass/dirt tiles scale the inner 400px texture
 * (not the 56px pad) so neighboring blocks overlap by 4px and Scratch does not
 * show seams.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  block,
  broadcastInput,
  costumeFromSvg,
  extractGraphic,
  numInput,
  projectJson,
  spriteTarget,
  stageTarget,
  strInput,
  resetUid,
  uid,
  zipSb3,
} from "./lib/scratch-sb3.mjs";
import { flattenVoxelSvgForScratch } from "./lib/scratch-vector-svg.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "curriculum/beginner/starters");

const BROADCAST_GOT_APPLE = "拿到苹果";

const STAGE_W = 480;
const STAGE_H = 360;
const BLOCK_VIEW = 512;
const BLOCK_PAD = 56;
const BLOCK_INNER = BLOCK_VIEW - BLOCK_PAD * 2;
const TILE_COLS = 8;
const TILE = STAGE_W / TILE_COLS;
const SEAM_OVERLAP = 4;
const TILE_SCALE = (TILE + SEAM_OVERLAP) / BLOCK_INNER;
const GROUND_ROWS = 2;
const GROUND_TOP = STAGE_H - TILE * GROUND_ROWS;
export const GROUND_Y = STAGE_H / 2 - GROUND_TOP;

const STEVE_X = -180;
const APPLE_X = 20;
const GOLEM_X = 168;
const STEVE_SIZE = 42;
const APPLE_SIZE = 16;
const GOLEM_SIZE = 34;

function readAsset(rel) {
  return readFileSync(join(ROOT, rel), "utf8");
}

function costumeFromAsset(name, rel, cx, cy) {
  return costumeFromSvg(name, flattenVoxelSvgForScratch(readAsset(rel)).svg, cx, cy);
}

const STEVE_IDLE = [
  ["站立-a", "assets/steve-sprites/idle-a.svg"],
  ["站立-b", "assets/steve-sprites/idle-b.svg"],
];
const STEVE_RUN = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [
  `跑-${i + 1}`,
  `assets/steve-sprites/run-${i}.svg`,
]);
const GOLEM_IDLE = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [
  `站立-${i + 1}`,
  `assets/iron-golem-sprites/idle-${i}.svg`,
]);
const GOLEM_WALK = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [
  `走-${i + 1}`,
  `assets/iron-golem-sprites/walk-${i}.svg`,
]);

function tileRow(graphic, top) {
  const cells = [];
  for (let i = 0; i < TILE_COLS; i += 1) {
    const x = i * TILE - BLOCK_PAD * TILE_SCALE;
    const y = top - BLOCK_PAD * TILE_SCALE;
    cells.push(`<g transform="translate(${x},${y}) scale(${TILE_SCALE})">${graphic}</g>`);
  }
  return cells.join("");
}

function makeBackdrop() {
  const grass = extractGraphic(readAsset("assets/blocks/grass-side.svg"));
  const dirt = extractGraphic(readAsset("assets/blocks/dirt.svg"));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1" viewBox="0 0 ${STAGE_W} ${STAGE_H}" width="${STAGE_W}" height="${STAGE_H}">
  <rect width="${STAGE_W}" height="${STAGE_H}" fill="#7ec8f2"/>
  <rect width="${STAGE_W}" height="96" fill="#5eb0e6"/>
  <circle cx="404" cy="52" r="28" fill="#ffe566"/>
  <circle cx="404" cy="52" r="18" fill="#fff3a1"/>
  <rect x="0" y="${GROUND_TOP}" width="${STAGE_W}" height="${TILE * GROUND_ROWS}" fill="#79553a"/>
  ${tileRow(grass, GROUND_TOP)}
  ${tileRow(dirt, GROUND_TOP + TILE)}
</svg>`;
  return costumeFromSvg("草地", svg, STAGE_W / 2, STAGE_H / 2);
}

function chain(blocks, ids) {
  for (let i = 0; i < ids.length; i += 1) {
    const id = ids[i];
    const next = ids[i + 1] ?? null;
    blocks[id].next = next;
    if (i > 0) blocks[id].parent = ids[i - 1];
    if (i === 0) {
      blocks[id].topLevel = true;
    } else {
      blocks[id].topLevel = false;
      delete blocks[id].x;
      delete blocks[id].y;
    }
  }
}

function addSwitchCostume(blocks, costumeName) {
  const id = uid();
  const menuId = uid();
  blocks[id] = block("looks_switchcostumeto", {
    inputs: { COSTUME: [1, menuId] },
    topLevel: false,
  });
  blocks[menuId] = block("looks_costume", {
    parent: id,
    shadow: true,
    fields: { COSTUME: [costumeName, null] },
    topLevel: false,
  });
  return id;
}

function addIdleLoop(blocks, costumeNames, waitSecs, x, y) {
  const flagId = uid();
  const foreverId = uid();
  const stepIds = [];
  for (const name of costumeNames) {
    stepIds.push(addSwitchCostume(blocks, name));
    const waitId = uid();
    blocks[waitId] = block("control_wait", {
      inputs: { DURATION: [1, [5, String(waitSecs)]] },
      topLevel: false,
    });
    stepIds.push(waitId);
  }
  blocks[flagId] = block("event_whenflagclicked", { x, y });
  blocks[foreverId] = block("control_forever", {
    inputs: { SUBSTACK: [2, stepIds[0]] },
  });
  chain(blocks, [flagId, foreverId]);
  chain(blocks, stepIds);
  blocks[stepIds[0]].parent = foreverId;
  blocks[stepIds[0]].topLevel = false;
  delete blocks[stepIds[0]].x;
  delete blocks[stepIds[0]].y;
}

function timesInput(value) {
  return [1, [6, String(value)]];
}

function steveScripts(lesson, fillConnected) {
  const comments = {};
  const blocks = {};
  const flagId = uid();
  const showId = uid();
  const goId = uid();
  const changeId = uid();
  const commentId = uid();

  if (lesson === 1) {
    comments[commentId] = {
      blockId: fillConnected ? changeId : goId,
      x: 280,
      y: 80,
      width: 220,
      height: 140,
      minimized: false,
      text: fillConnected
        ? "参考答案：绿旗后先回到左边，再往右走。数字 200 刚好碰到苹果。学生文件里这块是断开的。"
        : "把下面这块橙色积木接到「移到」下面，再点绿旗。一次走不到，就把 10 改成 20、50、200 再试。",
    };

    blocks[flagId] = block("event_whenflagclicked", { x: 40, y: 60 });
    blocks[showId] = block("looks_show");
    blocks[goId] = block("motion_gotoxy", {
      inputs: { X: numInput(STEVE_X), Y: numInput(GROUND_Y) },
      comment: commentId,
    });
    blocks[changeId] = block("motion_changexby", {
      inputs: { DX: numInput(fillConnected ? 200 : 10) },
      x: 40,
      y: 220,
      topLevel: !fillConnected,
    });

    if (fillConnected) {
      chain(blocks, [flagId, showId, goId, changeId]);
    } else {
      chain(blocks, [flagId, showId, goId]);
      blocks[changeId].parent = null;
      blocks[changeId].next = null;
      blocks[changeId].topLevel = true;
    }
  } else if (lesson === 2) {
    // Wait stays inside the C-slot so kids see each step; students only snap change-x.
    const repeatId = uid();
    const waitId = uid();
    const repeats = fillConnected ? 20 : 10;
    const stepWait = 0.08;
    comments[commentId] = {
      blockId: fillConnected ? changeId : repeatId,
      x: 280,
      y: 80,
      width: 260,
      height: 180,
      minimized: false,
      text: fillConnected
        ? "参考答案：重复 20 次；每次先 +10 再等一会儿，一共走 200。学生文件里橙色积木断开，要拖到「等待」上面（放进重复肚子里）。"
        : "把下面「将 x 坐标增加 10」拖到「等待」上面，放进「重复」肚子里，再点绿旗。能看见一步一步走。次数不够就改成 20。",
    };

    blocks[flagId] = block("event_whenflagclicked", { x: 40, y: 60 });
    blocks[showId] = block("looks_show");
    blocks[goId] = block("motion_gotoxy", {
      inputs: { X: numInput(STEVE_X), Y: numInput(GROUND_Y) },
    });
    blocks[waitId] = block("control_wait", {
      inputs: { DURATION: [1, [5, String(stepWait)]] },
      topLevel: false,
    });
    blocks[repeatId] = block("control_repeat", {
      inputs: {
        TIMES: timesInput(repeats),
        SUBSTACK: [2, fillConnected ? changeId : waitId],
      },
      comment: commentId,
    });
    blocks[changeId] = block("motion_changexby", {
      inputs: { DX: numInput(10) },
      x: 40,
      y: 280,
      topLevel: !fillConnected,
    });

    chain(blocks, [flagId, showId, goId, repeatId]);
    blocks[waitId].parent = fillConnected ? changeId : repeatId;
    blocks[waitId].next = null;
    blocks[waitId].topLevel = false;
    delete blocks[waitId].x;
    delete blocks[waitId].y;

    if (fillConnected) {
      blocks[changeId].parent = repeatId;
      blocks[changeId].next = waitId;
      blocks[changeId].topLevel = false;
      delete blocks[changeId].x;
      delete blocks[changeId].y;
    } else {
      blocks[changeId].parent = null;
      blocks[changeId].next = null;
      blocks[changeId].topLevel = true;
    }
  } else if (lesson === 3) {
    const keyId = uid();
    comments[commentId] = {
      blockId: fillConnected ? changeId : keyId,
      x: 280,
      y: 80,
      width: 240,
      height: 150,
      minimized: false,
      text: fillConnected
        ? "参考答案：按住右箭头才往右走。绿旗只负责回到左边，不会自己跑。"
        : "把下面「将 x 坐标增加 4」拖进「当按下右移键」下面，再按住右箭头走到大石身边。",
    };

    blocks[flagId] = block("event_whenflagclicked", { x: 40, y: 60 });
    blocks[showId] = block("looks_show");
    blocks[goId] = block("motion_gotoxy", {
      inputs: { X: numInput(STEVE_X), Y: numInput(GROUND_Y) },
    });
    chain(blocks, [flagId, showId, goId]);

    blocks[keyId] = block("event_whenkeypressed", {
      x: 40,
      y: 200,
      fields: { KEY_OPTION: ["right arrow", null] },
      comment: commentId,
    });
    blocks[changeId] = block("motion_changexby", {
      inputs: { DX: numInput(4) },
      x: 40,
      y: 280,
      topLevel: !fillConnected,
    });
    if (fillConnected) {
      chain(blocks, [keyId, changeId]);
    } else {
      blocks[keyId].next = null;
      blocks[changeId].parent = null;
      blocks[changeId].next = null;
      blocks[changeId].topLevel = true;
    }
  } else {
    throw new Error(`unsupported lesson ${lesson}`);
  }

  addIdleLoop(
    blocks,
    STEVE_IDLE.map(([name]) => name),
    0.16,
    40,
    340,
  );

  return { blocks, comments };
}

function appleScripts() {
  const blocks = {};
  const flagId = uid();
  const showId = uid();
  const goId = uid();
  const foreverId = uid();
  const ifId = uid();
  const hideId = uid();
  const broadcastId = uid();
  const touchId = uid();
  const menuId = uid();

  blocks[flagId] = block("event_whenflagclicked", { x: 40, y: 60 });
  blocks[showId] = block("looks_show");
  blocks[goId] = block("motion_gotoxy", {
    inputs: { X: numInput(APPLE_X), Y: numInput(GROUND_Y) },
  });
  blocks[foreverId] = block("control_forever", {
    inputs: { SUBSTACK: [2, ifId] },
  });
  blocks[touchId] = block("sensing_touchingobject", {
    parent: ifId,
    inputs: { TOUCHINGOBJECTMENU: [1, menuId] },
    topLevel: false,
  });
  blocks[menuId] = block("sensing_touchingobjectmenu", {
    parent: touchId,
    shadow: true,
    fields: { TOUCHINGOBJECTMENU: ["史蒂夫", "史蒂夫"] },
    topLevel: false,
  });
  blocks[ifId] = block("control_if", {
    parent: foreverId,
    inputs: {
      CONDITION: [2, touchId],
      SUBSTACK: [2, hideId],
    },
    topLevel: false,
  });
  blocks[hideId] = block("looks_hide", { parent: ifId, topLevel: false });
  blocks[broadcastId] = block("event_broadcast", {
    parent: hideId,
    inputs: { BROADCAST_INPUT: broadcastInput(BROADCAST_GOT_APPLE) },
    topLevel: false,
  });
  blocks[hideId].next = broadcastId;
  chain(blocks, [flagId, showId, goId, foreverId]);
  return { blocks, comments: {} };
}

function golemScripts(lesson) {
  const blocks = {};
  const flagId = uid();
  const goId = uid();
  const sayId = uid();
  const hello =
    lesson === 3
      ? "按右键走到我这边！"
      : lesson === 2
        ? "点一次绿旗就够！把往右走放进重复里。"
        : "点绿旗，往右走到苹果那里！";

  blocks[flagId] = block("event_whenflagclicked", { x: 40, y: 60 });
  blocks[goId] = block("motion_gotoxy", {
    inputs: { X: numInput(GOLEM_X), Y: numInput(GROUND_Y) },
  });
  blocks[sayId] = block("looks_sayforsecs", {
    inputs: {
      MESSAGE: strInput(hello),
      SECS: numInput(3),
    },
  });
  chain(blocks, [flagId, goId, sayId]);

  if (lesson === 3) {
    const waitId = uid();
    const sayWinId = uid();
    const touchId = uid();
    const menuId = uid();
    blocks[waitId] = block("control_wait_until", {
      inputs: { CONDITION: [2, touchId] },
    });
    blocks[touchId] = block("sensing_touchingobject", {
      parent: waitId,
      inputs: { TOUCHINGOBJECTMENU: [1, menuId] },
      topLevel: false,
    });
    blocks[menuId] = block("sensing_touchingobjectmenu", {
      parent: touchId,
      shadow: true,
      fields: { TOUCHINGOBJECTMENU: ["史蒂夫", "史蒂夫"] },
      topLevel: false,
    });
    blocks[sayWinId] = block("looks_sayforsecs", {
      inputs: {
        MESSAGE: strInput("到啦，真棒！"),
        SECS: numInput(2),
      },
    });
    chain(blocks, [flagId, goId, sayId, waitId, sayWinId]);
  } else {
    const recvId = uid();
    const say2Id = uid();
    blocks[recvId] = block("event_whenbroadcastreceived", {
      x: 40,
      y: 260,
      fields: { BROADCAST_OPTION: [BROADCAST_GOT_APPLE, BROADCAST_GOT_APPLE] },
    });
    blocks[say2Id] = block("looks_sayforsecs", {
      inputs: {
        MESSAGE: strInput("拿到啦，真棒！"),
        SECS: numInput(2),
      },
    });
    chain(blocks, [recvId, say2Id]);
  }

  addIdleLoop(
    blocks,
    GOLEM_IDLE.map(([name]) => name),
    0.12,
    40,
    400,
  );
  return { blocks, comments: {} };
}

export function buildLesson(lesson, fillConnected) {
  resetUid();
  const files = {};
  const costumes = [];

  const addCostume = (built) => {
    files[built.file.name] = built.file.data;
    costumes.push(built.costume);
    return built.costume;
  };

  const backdrop = addCostume(makeBackdrop());
  const steveCostumes = [...STEVE_IDLE, ...STEVE_RUN].map(([name, rel]) =>
    addCostume(costumeFromAsset(name, rel, 128, 300)),
  );
  const appleCostume = addCostume(
    costumeFromSvg("苹果", readAsset("assets/items/apple.svg"), 256, 430),
  );
  const golemCostumes = [...GOLEM_IDLE, ...GOLEM_WALK].map(([name, rel]) =>
    addCostume(costumeFromAsset(name, rel, 248, 540)),
  );

  const steve = steveScripts(lesson, fillConnected);
  const apple = appleScripts();
  const golem = golemScripts(lesson);

  const json = projectJson([
    stageTarget({
      costumes: [backdrop],
      broadcasts: { [BROADCAST_GOT_APPLE]: BROADCAST_GOT_APPLE },
    }),
    spriteTarget({
      name: "史蒂夫",
      costumes: steveCostumes,
      blocks: steve.blocks,
      comments: steve.comments,
      layerOrder: 3,
      x: STEVE_X,
      y: GROUND_Y,
      size: STEVE_SIZE,
    }),
    spriteTarget({
      name: "苹果",
      costumes: [appleCostume],
      blocks: apple.blocks,
      comments: apple.comments,
      layerOrder: 2,
      x: APPLE_X,
      y: GROUND_Y,
      size: APPLE_SIZE,
      rotationStyle: "don't rotate",
    }),
    spriteTarget({
      name: "大石",
      costumes: golemCostumes,
      blocks: golem.blocks,
      comments: golem.comments,
      layerOrder: 1,
      x: GOLEM_X,
      y: GROUND_Y,
      size: GOLEM_SIZE,
    }),
  ]);

  files["project.json"] = Buffer.from(JSON.stringify(json), "utf8");
  return { zip: zipSb3(files), json };
}

export function buildL01(fillConnected) {
  return buildLesson(1, fillConnected);
}

export function buildL02(fillConnected) {
  return buildLesson(2, fillConnected);
}

export function buildL03(fillConnected) {
  return buildLesson(3, fillConnected);
}

function writePair(lesson, build) {
  const starter = build(false);
  const key = build(true);
  const starterPath = join(OUT_DIR, `L0${lesson}-我和我的大石.sb3`);
  const keyPath = join(OUT_DIR, `L0${lesson}-参考答案.sb3`);
  writeFileSync(starterPath, starter.zip);
  writeFileSync(keyPath, key.zip);
  console.log(`wrote ${starterPath} (${starter.zip.length} bytes)`);
  console.log(`wrote ${keyPath} (${key.zip.length} bytes)`);
}

function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const which = process.argv[2] ?? "all";
  if (which === "l01" || which === "1") writePair(1, buildL01);
  else if (which === "l02" || which === "2") writePair(2, buildL02);
  else if (which === "l03" || which === "3") writePair(3, buildL03);
  else {
    writePair(1, buildL01);
    writePair(2, buildL02);
    writePair(3, buildL03);
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
