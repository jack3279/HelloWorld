import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { md5, unzipSb3 } from "./lib/scratch-sb3.mjs";
import { buildL01 } from "./generate-l01-sb3.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function steve(project) {
  return project.targets.find((t) => t.name === "史蒂夫");
}

function chainOpcodes(sprite, startOpcode) {
  const hat = Object.values(sprite.blocks).find(
    (b) => b.opcode === startOpcode && b.topLevel,
  );
  assert.ok(hat, `missing ${startOpcode}`);
  const names = [];
  let id = Object.entries(sprite.blocks).find(([, b]) => b === hat)?.[0];
  while (id) {
    names.push(sprite.blocks[id].opcode);
    id = sprite.blocks[id].next;
  }
  return names;
}

describe("L01 sb3", () => {
  it("packs costumes whose md5 matches the zip entry", () => {
    const { zip, json } = buildL01(false);
    const files = unzipSb3(zip);
    assert.ok(files["project.json"]);
    const fromZip = JSON.parse(files["project.json"].toString("utf8"));
    assert.equal(fromZip.targets.length, json.targets.length);
    for (const target of fromZip.targets) {
      for (const costume of target.costumes) {
        const raw = files[costume.md5ext];
        assert.ok(raw, `missing ${costume.md5ext}`);
        assert.equal(md5(raw), costume.assetId);
      }
    }
  });

  it("gives Steve a green-flag shell and a disconnected change-x block", () => {
    const { json } = buildL01(false);
    const sprite = steve(json);
    assert.deepEqual(chainOpcodes(sprite, "event_whenflagclicked"), [
      "event_whenflagclicked",
      "looks_show",
      "motion_gotoxy",
    ]);
    const change = Object.values(sprite.blocks).find((b) => b.opcode === "motion_changexby");
    assert.ok(change);
    assert.equal(change.parent, null);
    assert.equal(change.next, null);
    assert.equal(change.topLevel, true);
    assert.equal(change.inputs.DX[1][1], "10");
  });

  it("connects change-x in the teacher key and uses 200", () => {
    const { json } = buildL01(true);
    const sprite = steve(json);
    assert.deepEqual(chainOpcodes(sprite, "event_whenflagclicked"), [
      "event_whenflagclicked",
      "looks_show",
      "motion_gotoxy",
      "motion_changexby",
    ]);
    const change = Object.values(sprite.blocks).find((b) => b.opcode === "motion_changexby");
    assert.equal(change.inputs.DX[1][1], "200");
  });

  it("uses existing pixel assets and wires apple plus 大石", () => {
    const { json } = buildL01(false);
    const names = json.targets.map((t) => t.name);
    assert.deepEqual(names, ["Stage", "史蒂夫", "苹果", "大石"]);
    const apple = json.targets.find((t) => t.name === "苹果");
    const golem = json.targets.find((t) => t.name === "大石");
    assert.ok(Object.values(apple.blocks).some((b) => b.opcode === "sensing_touchingobject"));
    assert.ok(
      Object.values(apple.blocks).some(
        (b) => b.fields?.TOUCHINGOBJECTMENU?.[0] === "史蒂夫",
      ),
    );
    assert.ok(Object.values(golem.blocks).some((b) => b.opcode === "event_whenbroadcastreceived"));
    assert.equal(json.targets[0].broadcasts["拿到苹果"], "拿到苹果");
    const steveSprite = steve(json);
    assert.equal(steveSprite.costumes[0].dataFormat, "png");
    assert.equal(steveSprite.costumes[0].bitmapResolution, 2);
    assert.equal(json.targets.find((t) => t.name === "苹果").costumes[0].dataFormat, "png");
    assert.equal(json.targets.find((t) => t.name === "大石").costumes[0].dataFormat, "png");
    assert.equal(json.targets[0].costumes[0].dataFormat, "svg");
    assert.equal(steveSprite.rotationStyle, "left-right");
  });

  it("writes committed starter files that stay in sync", () => {
    const { zip } = buildL01(false);
    const onDisk = readFileSync(join(ROOT, "curriculum/beginner/starters/L01-我和我的大石.sb3"));
    assert.equal(Buffer.compare(zip, onDisk), 0);
  });
});
