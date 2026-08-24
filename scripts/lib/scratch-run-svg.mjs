import { decodeTexture, rgbToHex } from "./steve-model.mjs";

const ALPHA = 16;

export function pngToRunSvg(pngBuf) {
  const tex = decodeTexture(pngBuf);
  const { width: w, height: h, rgba } = tex;
  const runs = [];
  for (let y = 0; y < h; y += 1) {
    let run = null;
    for (let x = 0; x <= w; x += 1) {
      let hex = null;
      if (x < w) {
        const i = (y * w + x) * 4;
        if (rgba[i + 3] >= ALPHA) hex = rgbToHex([rgba[i], rgba[i + 1], rgba[i + 2]]);
      }
      if (run && run.hex === hex) {
        run.x1 = x + 1;
        continue;
      }
      if (run) runs.push(run);
      run = hex ? { hex, y, x0: x, x1: x + 1 } : null;
    }
  }
  const byColor = new Map();
  for (const run of runs) {
    const rw = run.x1 - run.x0;
    const d = `M${run.x0} ${run.y}h${rw}v1h${-rw}z`;
    byColor.set(run.hex, (byColor.get(run.hex) ?? "") + d);
  }
  const paths = [...byColor].map(([hex, d]) => `<path fill="${hex}" d="${d}"/>`).join("");
  return {
    w,
    h,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${paths}</svg>\n`,
  };
}
