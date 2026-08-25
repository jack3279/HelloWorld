/**
 * Turn voxel / nested-group sprite SVGs into Scratch-safe flat vector SVGs.
 * Keeps filled path geometry (true vectors) and drops strokes, titles, and groups.
 * Scratch's Paper.js often fails on hairline strokes and deep nesting, which made
 * costumes look like color blobs; bitmaps then looked soft when scaled fullscreen.
 */
export function flattenVoxelSvgForScratch(svgText) {
  const view =
    svgText.match(/\bviewBox="([^"]+)"/i)?.[1] ??
    (() => {
      const w = svgText.match(/\bwidth="([0-9.]+)"/i)?.[1] ?? "256";
      const h = svgText.match(/\bheight="([0-9.]+)"/i)?.[1] ?? "320";
      return `0 0 ${w} ${h}`;
    })();
  const [, , vw, vh] = view.trim().split(/[\s,]+/).map(Number);

  const byColor = new Map();
  const re = /<path\b([^>]*)\/?>/gi;
  let m;
  while ((m = re.exec(svgText))) {
    const attrs = m[1];
    const fill = attrs.match(/\bfill="(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)"/)?.[1];
    const d = attrs.match(/\bd="([^"]*)"/)?.[1];
    if (!fill || fill === "none" || !d) continue;
    byColor.set(fill, (byColor.get(fill) ?? "") + d);
  }
  if (byColor.size === 0) throw new Error("no filled paths in svg");

  const body = [...byColor]
    .map(([fill, d]) => `<path fill="${fill}" d="${roundPath(d)}"/>`)
    .join("");

  return {
    w: vw,
    h: vh,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1" viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}">${body}</svg>\n`,
  };
}

function roundPath(d) {
  return d.replace(/-?\d*\.?\d+/g, (n) => {
    const v = Number(n);
    if (!Number.isFinite(v)) return n;
    return String(Math.round(v * 100) / 100);
  });
}
