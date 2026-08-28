import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { md5, unzipSb3 } from "./lib/scratch-sb3.mjs";
import { buildL01, buildL02, buildL03, GROUND_Y } from "./generate-l01-sb3.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function steve(project) {
  return project.targets.find((t) => t.name === "史蒂夫");
}

function chainOpcodes(sprite, startOpcode, throughOpcode) {
  const hats = Object.entries(sprite.blocks).filter(
    ([, b]) => b.opcode === startOpcode && b.topLevel,
  );
  for (const [startId] of hats) {
    const names = [];
    let id = startId;
    while (id) {
      names.push(sprite.blocks[id].opcode);
      id = sprite.blocks[id].next;
    }
    if (!throughOpcode || names.includes(throughOpcode)) return names;
  }
  assert.fail(`missing ${startOpcode} chain`);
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
    assert.deepEqual(chainOpcodes(sprite, "event_whenflagclicked", "motion_gotoxy"), [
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
    assert.deepEqual(chainOpcodes(sprite, "event_whenflagclicked", "motion_changexby"), [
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
    assert.equal(steveSprite.costumes[0].dataFormat, "svg");
    assert.equal(steveSprite.costumes.length, 10);
    assert.deepEqual(
      steveSprite.costumes.map((c) => c.name),
      ["站立-a", "站立-b", "跑-1", "跑-2", "跑-3", "跑-4", "跑-5", "跑-6", "跑-7", "跑-8"],
    );
    assert.equal(golem.costumes[0].dataFormat, "svg");
    assert.equal(golem.costumes.length, 16);
    assert.equal(json.targets.find((t) => t.name === "苹果").costumes[0].dataFormat, "svg");
    assert.equal(json.targets[0].costumes[0].dataFormat, "svg");
    assert.equal(steveSprite.rotationStyle, "left-right");
    assert.ok(Object.values(steveSprite.blocks).some((b) => b.opcode === "looks_switchcostumeto"));
    assert.ok(Object.values(golem.blocks).some((b) => b.opcode === "looks_switchcostumeto"));
    const files = unzipSb3(buildL01(false).zip);
    const steveSvg = files[steveSprite.costumes[0].md5ext].toString("utf8");
    assert.match(steveSvg, /<path fill="#/);
    assert.match(steveSvg, / d="[^"]*L/);
    assert.doesNotMatch(steveSvg, /id="steve"/);
    assert.doesNotMatch(steveSvg, /stroke="/);
    assert.ok([...Object.keys(files)].every((name) => name === "project.json" || name.endsWith(".svg")));
  });

  it("writes committed starter files that stay in sync", () => {
    const { zip } = buildL01(false);
    const onDisk = readFileSync(join(ROOT, "curriculum/beginner/starters/L01-我和我的大石.sb3"));
    assert.equal(Buffer.compare(zip, onDisk), 0);
  });

  it("enlarges ground tiles so padded block SVGs meet without seams", () => {
    const { zip, json } = buildL01(false);
    const files = unzipSb3(zip);
    const svg = files[json.targets[0].costumes[0].md5ext].toString("utf8");
    assert.doesNotMatch(svg, /scale\(0\.09375\)/);
    assert.doesNotMatch(svg, /translate\(512,/);
    assert.match(svg, /scale\(0\.16\)/);
    assert.match(svg, /fill="#79553a"/);
    assert.equal(json.targets.find((t) => t.name === "史蒂夫").y, GROUND_Y);
    assert.equal((svg.match(/<g transform="translate/g) ?? []).length, 16);
  });
});

describe("L02 sb3", () => {
  it("puts a repeat shell with wait inside and leaves change-x disconnected", () => {
    const { json } = buildL02(false);
    const sprite = steve(json);
    assert.deepEqual(chainOpcodes(sprite, "event_whenflagclicked", "control_repeat"), [
      "event_whenflagclicked",
      "looks_show",
      "motion_gotoxy",
      "control_repeat",
    ]);
    const repeat = Object.values(sprite.blocks).find((b) => b.opcode === "control_repeat");
    assert.equal(repeat.inputs.TIMES[1][1], "10");
    const waitId = repeat.inputs.SUBSTACK[1];
    assert.equal(sprite.blocks[waitId].opcode, "control_wait");
    assert.equal(sprite.blocks[waitId].inputs.DURATION[1][1], "0.08");
    const change = Object.values(sprite.blocks).find((b) => b.opcode === "motion_changexby");
    assert.equal(change.parent, null);
    assert.equal(change.topLevel, true);
    assert.equal(change.inputs.DX[1][1], "10");
  });

  it("nests change-x then wait inside repeat 20 times in the teacher key", () => {
    const { json } = buildL02(true);
    const sprite = steve(json);
    const repeatEntry = Object.entries(sprite.blocks).find(([, b]) => b.opcode === "control_repeat");
    const [repeatId, repeat] = repeatEntry;
    assert.equal(repeat.inputs.TIMES[1][1], "20");
    const changeId = repeat.inputs.SUBSTACK[1];
    assert.equal(sprite.blocks[changeId].opcode, "motion_changexby");
    assert.equal(sprite.blocks[changeId].parent, repeatId);
    assert.equal(sprite.blocks[changeId].inputs.DX[1][1], "10");
    const waitId = sprite.blocks[changeId].next;
    assert.equal(sprite.blocks[waitId].opcode, "control_wait");
    assert.equal(sprite.blocks[waitId].parent, changeId);
    assert.equal(sprite.blocks[waitId].inputs.DURATION[1][1], "0.08");
  });

  it("writes committed L02 starter files that stay in sync", () => {
    const { zip } = buildL02(false);
    const onDisk = readFileSync(join(ROOT, "curriculum/beginner/starters/L02-我和我的大石.sb3"));
    assert.equal(Buffer.compare(zip, onDisk), 0);
  });
});

describe("L03 sb3", () => {
  it("resets on green flag and leaves change-x under a disconnected right-arrow hat", () => {
    const { json } = buildL03(false);
    const sprite = steve(json);
    assert.deepEqual(chainOpcodes(sprite, "event_whenflagclicked", "motion_gotoxy"), [
      "event_whenflagclicked",
      "looks_show",
      "motion_gotoxy",
    ]);
    assert.ok(!Object.values(sprite.blocks).some((b) => b.opcode === "control_repeat"));
    const key = Object.values(sprite.blocks).find((b) => b.opcode === "event_whenkeypressed");
    assert.ok(key);
    assert.equal(key.fields.KEY_OPTION[0], "right arrow");
    assert.equal(key.next, null);
    const change = Object.values(sprite.blocks).find((b) => b.opcode === "motion_changexby");
    assert.equal(change.parent, null);
    assert.equal(change.topLevel, true);
    assert.equal(change.inputs.DX[1][1], "4");
  });

  it("connects change-x to the right-arrow hat in the teacher key", () => {
    const { json } = buildL03(true);
    const sprite = steve(json);
    assert.deepEqual(chainOpcodes(sprite, "event_whenkeypressed", "motion_changexby"), [
      "event_whenkeypressed",
      "motion_changexby",
    ]);
    const golem = json.targets.find((t) => t.name === "大石");
    assert.ok(Object.values(golem.blocks).some((b) => b.opcode === "control_wait_until"));
  });

  it("writes committed L03 starter files that stay in sync", () => {
    const { zip } = buildL03(false);
    const onDisk = readFileSync(join(ROOT, "curriculum/beginner/starters/L03-我和我的大石.sb3"));
    assert.equal(Buffer.compare(zip, onDisk), 0);
  });
});
