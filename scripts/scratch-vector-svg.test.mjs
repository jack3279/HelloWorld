import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { flattenVoxelSvgForScratch } from "./lib/scratch-vector-svg.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

describe("scratch vector svg", () => {
  it("flattens Steve idle into fill-only paths with the same viewBox", () => {
    const src = readFileSync(resolve(ROOT, "assets/steve-sprites/idle-a.svg"), "utf8");
    const { w, h, svg } = flattenVoxelSvgForScratch(src);
    assert.equal(w, 256);
    assert.equal(h, 320);
    assert.match(svg, /viewBox="0 0 256 320"/);
    assert.doesNotMatch(svg, /stroke="/);
    assert.doesNotMatch(svg, /<g /);
    assert.match(svg, /<path fill="#/);
    assert.match(svg, /L/);
  });

  it("flattens iron golem idle the same way", () => {
    const src = readFileSync(resolve(ROOT, "assets/iron-golem-sprites/idle-0.svg"), "utf8");
    const { w, h, svg } = flattenVoxelSvgForScratch(src);
    assert.equal(w, 512);
    assert.equal(h, 560);
    assert.doesNotMatch(svg, /stroke="/);
    assert.match(svg, /<path fill="#/);
  });
});
