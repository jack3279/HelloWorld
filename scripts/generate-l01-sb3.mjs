#!/usr/bin/env node
/**
 * Build the L01 Scratch starter (and teacher key) from repo pixel assets.
 *
 * Starter: Steve has a green-flag shell + a disconnected "change x by 10".
 * Costumes are color-run SVGs (same kind Scratch draws for the grass backdrop),
 * flattened from the voxel model frames in assets/. Idle loops on green flag;
 * run/walk frames are already on the sprite for later lessons.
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
import { pngToRunSvg } from "./lib/scratch-run-svg.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "curriculum/beginner/starters");

const BROADCAST_GOT_APPLE = "拿到苹果";

const GROUND_Y = -84;
const STEVE_X = -180;
const APPLE_X = 20;
const GOLEM_X = 168;
const STEVE_SIZE = 42;
const APPLE_SIZE = 16;
const GOLEM_SIZE = 34;

function readAsset(rel) {
  return readFileSync(join(ROOT, rel), "utf8");
}

function readBin(rel) {
  return readFileSync(join(ROOT, rel));
}

function costumeFromFrame(name, rel, cx, cy) {
  return costumeFromSvg(name, pngToRunSvg(readBin(rel)).svg, cx, cy);
}

const STEVE_IDLE = [
  ["站立-a", "curriculum/beginner/starters/costumes/steve-idle-a.png"],
  ["站立-b", "curriculum/beginner/starters/costumes/steve-idle-b.png"],
];
const STEVE_RUN = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [
  `跑-${i + 1}`,
  `curriculum/beginner/starters/costumes/steve-run-${i}.png`,
]);
const GOLEM_IDLE = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [
  `站立-${i + 1}`,
  `curriculum/beginner/starters/costumes/golem-idle-${i}.png`,
]);
const GOLEM_WALK = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [
  `走-${i + 1}`,
  `curriculum/beginner/starters/costumes/golem-walk-${i}.png`,
]);

function makeBackdrop() {
  const grass = extractGraphic(readAsset("assets/blocks/grass-side.svg"));
  const dirt = extractGraphic(readAsset("assets/blocks/dirt.svg"));
  const tiles = [];
  for (let i = 0; i < 10; i += 1) {
    tiles.push(`<g transform="translate(${i * 512},0)">${grass}</g>`);
  }
  const dirtTiles = [];
  for (let i = 0; i < 10; i += 1) {
    dirtTiles.push(`<g transform="translate(${i * 512},0)">${dirt}</g>`);
  }
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" version="1.1" viewBox="0 0 480 360" width="480" height="360">
  <rect width="480" height="360" fill="#7ec8f2"/>
  <rect width="480" height="96" fill="#5eb0e6"/>
  <circle cx="404" cy="52" r="28" fill="#ffe566"/>
  <circle cx="404" cy="52" r="18" fill="#fff3a1"/>
  <g transform="translate(0,264) scale(0.09375)">${tiles.join("")}</g>
  <g transform="translate(0,312) scale(0.09375)">${dirtTiles.join("")}</g>
</svg>`;
  return costumeFromSvg("草地", svg, 240, 180);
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

function steveScripts(fillConnected) {
  const comments = {};
  const blocks = {};
  const flagId = uid();
  const showId = uid();
  const goId = uid();
  const changeId = uid();
  const commentId = uid();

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

function golemScripts() {
  const blocks = {};
  const flagId = uid();
  const goId = uid();
  const sayId = uid();
  const recvId = uid();
  const say2Id = uid();

  blocks[flagId] = block("event_whenflagclicked", { x: 40, y: 60 });
  blocks[goId] = block("motion_gotoxy", {
    inputs: { X: numInput(GOLEM_X), Y: numInput(GROUND_Y) },
  });
  blocks[sayId] = block("looks_sayforsecs", {
    inputs: {
      MESSAGE: strInput("点绿旗，往右走到苹果那里！"),
      SECS: numInput(3),
    },
  });
  chain(blocks, [flagId, goId, sayId]);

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
  addIdleLoop(
    blocks,
    GOLEM_IDLE.map(([name]) => name),
    0.12,
    40,
    400,
  );
  return { blocks, comments: {} };
}

export function buildL01(fillConnected) {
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
    addCostume(costumeFromFrame(name, rel, 128, 300)),
  );
  const appleCostume = addCostume(
    costumeFromSvg("苹果", readAsset("assets/items/apple.svg"), 256, 430),
  );
  const golemCostumes = [...GOLEM_IDLE, ...GOLEM_WALK].map(([name, rel]) =>
    addCostume(costumeFromFrame(name, rel, 248, 540)),
  );

  const steve = steveScripts(fillConnected);
  const apple = appleScripts();
  const golem = golemScripts();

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

function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const starter = buildL01(false);
  const key = buildL01(true);
  const starterPath = join(OUT_DIR, "L01-我和我的大石.sb3");
  const keyPath = join(OUT_DIR, "L01-参考答案.sb3");
  writeFileSync(starterPath, starter.zip);
  writeFileSync(keyPath, key.zip);
  console.log(`wrote ${starterPath} (${starter.zip.length} bytes)`);
  console.log(`wrote ${keyPath} (${key.zip.length} bytes)`);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
