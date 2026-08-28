import { createHash } from "node:crypto";
import { crc32, deflateRawSync, inflateRawSync } from "node:zlib";

export function md5(buf) {
  return createHash("md5").update(buf).digest("hex");
}

let seq = 0;

export function resetUid() {
  seq = 0;
}

export function uid() {
  seq += 1;
  return `id${String(seq).padStart(12, "0")}`;
}

export function sanitizeSvg(svg) {
  let out = svg
    .replace(/<\?xml[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<title\b[\s\S]*?<\/title>/gi, "")
    .replace(/<desc\b[\s\S]*?<\/desc>/gi, "")
    .replace(/\s(?:role|aria-labelledby|aria-label|class|data-face)="[^"]*"/g, "")
    // Paper.js / Scratch chokes on hairline seam strokes on voxel quads.
    .replace(/\sstroke="[^"]*"/g, "")
    .replace(/\sstroke-width="[^"]*"/g, "")
    .replace(/\sstroke-linejoin="[^"]*"/g, "")
    .replace(/\s+$/g, "")
    .trim();
  out = out.replace(/<svg\b([^>]*)>/i, (_, attrs) => {
    let a = attrs;
    if (!/\bxmlns=/.test(a)) a += ' xmlns="http://www.w3.org/2000/svg"';
    if (!/\bxmlns:xlink=/.test(a)) a += ' xmlns:xlink="http://www.w3.org/1999/xlink"';
    if (!/\bversion=/.test(a)) a += ' version="1.1"';
    return `<svg${a}>`;
  });
  return out;
}

export function extractGraphic(svg) {
  const start = svg.indexOf("<g ");
  const end = svg.lastIndexOf("</g>");
  if (start < 0 || end < 0) throw new Error("svg has no inner <g>");
  return svg.slice(start, end + 4);
}

export function costumeFromPng(name, pngBuf, rotationCenterX, rotationCenterY, bitmapResolution = 2) {
  const buf = Buffer.isBuffer(pngBuf) ? pngBuf : Buffer.from(pngBuf);
  const assetId = md5(buf);
  return {
    file: { name: `${assetId}.png`, data: buf },
    costume: {
      assetId,
      name,
      bitmapResolution,
      md5ext: `${assetId}.png`,
      dataFormat: "png",
      rotationCenterX,
      rotationCenterY,
    },
  };
}

export function costumeFromSvg(name, svgText, rotationCenterX, rotationCenterY) {
  const buf = Buffer.from(sanitizeSvg(svgText), "utf8");
  const assetId = md5(buf);
  return {
    file: { name: `${assetId}.svg`, data: buf },
    costume: {
      assetId,
      name,
      bitmapResolution: 1,
      md5ext: `${assetId}.svg`,
      dataFormat: "svg",
      rotationCenterX,
      rotationCenterY,
    },
  };
}

export function block(opcode, extra = {}) {
  const node = {
    opcode,
    next: extra.next ?? null,
    parent: extra.parent ?? null,
    inputs: extra.inputs ?? {},
    fields: extra.fields ?? {},
    shadow: extra.shadow ?? false,
    topLevel: extra.topLevel ?? extra.parent == null,
  };
  if (extra.x != null) node.x = extra.x;
  if (extra.y != null) node.y = extra.y;
  if (extra.comment != null) node.comment = extra.comment;
  return node;
}

export function numInput(value) {
  return [1, [4, String(value)]];
}

export function strInput(value) {
  return [1, [10, String(value)]];
}

export function broadcastInput(name) {
  return [1, [11, name, name]];
}

/** Minimal ZIP (deflate) that Scratch accepts as .sb3 */
export function zipSb3(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const [name, data] of Object.entries(files)) {
    const raw = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const nameBuf = Buffer.from(name, "utf8");
    const compressed = deflateRawSync(raw);
    const crc = crc32(raw) >>> 0;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);

    locals.push(local, nameBuf, compressed);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + compressed.length;
  }

  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  const count = Object.keys(files).length;
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(count, 8);
  eocd.writeUInt16LE(count, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...locals, cd, eocd]);
}

export function stageTarget({ costumes, broadcasts = {}, blocks = {}, comments = {} }) {
  return {
    isStage: true,
    name: "Stage",
    variables: {},
    lists: {},
    broadcasts,
    blocks,
    comments,
    currentCostume: 0,
    costumes,
    sounds: [],
    volume: 100,
    layerOrder: 0,
    tempo: 60,
    videoTransparency: 50,
    videoState: "off",
    textToSpeechLanguage: "zh-cn",
  };
}

export function spriteTarget({
  name,
  costumes,
  blocks = {},
  comments = {},
  layerOrder,
  x,
  y,
  size = 100,
  direction = 90,
  rotationStyle = "left-right",
  visible = true,
}) {
  return {
    isStage: false,
    name,
    variables: {},
    lists: {},
    broadcasts: {},
    blocks,
    comments,
    currentCostume: 0,
    costumes,
    sounds: [],
    volume: 100,
    layerOrder,
    visible,
    x,
    y,
    size,
    direction,
    draggable: false,
    rotationStyle,
  };
}

export function unzipSb3(buf) {
  const files = {};
  let offset = 0;
  while (offset + 4 <= buf.length && buf.readUInt32LE(offset) === 0x04034b50) {
    const method = buf.readUInt16LE(offset + 8);
    const compSize = buf.readUInt32LE(offset + 18);
    const rawSize = buf.readUInt32LE(offset + 22);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const name = buf.slice(offset + 30, offset + 30 + nameLen).toString("utf8");
    const start = offset + 30 + nameLen + extraLen;
    const data = buf.slice(start, start + compSize);
    files[name] = method === 8 ? inflateRawSync(data) : Buffer.from(data);
    if (files[name].length !== rawSize) {
      throw new Error(`zip size mismatch for ${name}`);
    }
    offset = start + compSize;
  }
  return files;
}

export function projectJson(targets) {
  return {
    targets,
    monitors: [],
    extensions: [],
    meta: {
      semver: "3.0.0",
      vm: "2.3.4",
      agent: "HelloWorld curriculum",
    },
  };
}
