/*! DÚO🛸 · terreno3d.js 0.1.0 · the real valleys rise in 3D: Sentinel-2 color + Copernicus DEM height, voxel ray-cast in canvas 2D (no WebGL)
 *  MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  A chase camera flies behind your saucer. Each screen column walks forward over the height map and paints the ground
 *  it sees, each place as one square 12,400 units a side, so a pixel is as long as it is wide (the 1992 "voxel space" idea, our own code). Heights keep their real ratios: 1 m = 0.25 units, so Atitlán's
 *  3,526 m volcanoes stand tall and Livingston stays flat. Distances along the route are art, not a map.
 *  Draws only. The rules (game.js) never read it. Contains modified Copernicus Sentinel data 2026 · Copernicus DEM GLO-30.
 */
(function (root) {
  "use strict";
  const ZS = 0.25, XW = 12400, FOV = Math.tan(34 * Math.PI / 180), FAR = 9000;
  const CAM_H = 1600, SHIP_H = 1045, BACK = 900;
  function create({ places, span, sky = [14, 14, 12], haze = [92, 86, 70] }) {
    const maps = {};   // id → {c: Uint8ClampedArray rgba, z: Float32Array units, n}
    let buf = null, img = null, W = 0, H = 0, cam = { x: 0, y: 0, h: CAM_H, hor: 0, fx: 1, VW: 1, VH: 1 };
    function add(id, colorImg, zData, zMax) { try {
      const n = colorImg.naturalWidth || colorImg.width, c = document.createElement("canvas"); c.width = c.height = n; const x = c.getContext("2d"); x.drawImage(colorImg, 0, 0, n, n);
      const rgba = x.getImageData(0, 0, n, n).data, z = new Float32Array(n * n);
      for (let i = 0; i < n * n; i++) { const zx = Math.floor((i % n) / n * zData.w), zy = Math.floor(Math.floor(i / n) / n * zData.h); z[i] = zData.d[(zy * zData.w + zx) * 4] / 255 * Math.max(0, zMax) * ZS; }
      maps[id] = { c: rgba, z, n }; } catch (e) {} }
    const ready = (id) => !!maps[id];
    function placeIdx(wy) { for (let i = 0; i < places.length; i++) { const [a, b] = span(places[i].id); if (wy < b) return i; } return places.length - 1; }
    // mirror-repeat across x so the horizon is never empty
    function sample(wx, wy) { const i = placeIdx(wy), p = places[i], m = maps[p.id]; if (!m) return null; const [a, b] = span(p.id);
      const xw = b - a > 1e6 ? XW : b - a; let u = (wx + xw / 2) / xw; u = u - 2 * Math.floor(u / 2); if (u > 1) u = 2 - u; const a2 = a < -1e8 ? b - XW : a, b2 = b > 1e8 ? a + XW : b; let v = (wy - a2) / (b2 - a2); v = v - 2 * Math.floor(v / 2); if (v > 1) v = 2 - v; v = 1 - v;
      const px = Math.min(m.n - 1, Math.floor(u * m.n)), py = Math.min(m.n - 1, Math.floor(v * m.n)), k = py * m.n + px; return [m.z[k], m.c, k * 4]; }
    function setCamera(s, VW, VH, follow) { cam.VW = VW; cam.VH = VH; cam.x = follow; cam.y = s.y - BACK; cam.h = CAM_H; cam.fx = VW / 2 / FOV;
      // horizon placed so the ship sits at ~74% of the stage
      cam.hor = VH * 0.74 - (CAM_H - SHIP_H) * cam.fx / BACK; }
    /** world point → screen {x, y, k} (k = size relative to the ship), or null behind the camera */
    function proj(wx, wy, wh = SHIP_H) { const d = wy - cam.y; if (d < 60) return null; return { x: cam.VW / 2 + (wx - cam.x) * cam.fx / d, y: cam.hor + (cam.h - wh) * cam.fx / d, k: BACK / d, d }; }
    function draw(cx, res = 0.5) {
      const w = Math.max(120, Math.round(cam.VW * res)), h = Math.max(120, Math.round(cam.VH * res));
      if (w !== W || h !== H) { W = w; H = h; buf = document.createElement("canvas"); buf.width = W; buf.height = H; img = buf.getContext("2d").createImageData(W, H); }
      const D = img.data, sc = W / cam.VW, fx = cam.fx * sc, hor = cam.hor * sc;
      // sky: ink above, warm haze at the horizon
      for (let y = 0; y < H; y++) { const f = Math.max(0, Math.min(1, 1 - (hor - y) / (H * 0.5))), r = sky[0] + (haze[0] - sky[0]) * f, g = sky[1] + (haze[1] - sky[1]) * f, b = sky[2] + (haze[2] - sky[2]) * f;
        for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = 255; } }
      const ybuf = new Int32Array(W).fill(H);
      let d = 80, dz = 6;
      while (d < FAR) { const wy = cam.y + d, fog = Math.min(1, Math.pow(d / FAR, 1.6)), half = d * FOV;
        for (let x = 0; x < W; x++) { if (ybuf[x] <= 0) continue; const wx = cam.x + ((x + 0.5) / W * 2 - 1) * half, s = sample(wx, wy); if (!s) continue;
          const top = Math.floor(hor + (cam.h - s[0]) * fx / d); if (top >= ybuf[x]) continue;
          const C = s[1], o0 = s[2], r = C[o0] + (haze[0] - C[o0]) * fog, g = C[o0 + 1] + (haze[1] - C[o0 + 1]) * fog, b = C[o0 + 2] + (haze[2] - C[o0 + 2]) * fog;
          for (let y = Math.max(0, top); y < ybuf[x]; y++) { const o = (y * W + x) * 4; D[o] = r; D[o + 1] = g; D[o + 2] = b; }
          ybuf[x] = Math.max(0, top); }
        d += dz; dz *= 1.018; }
      buf.getContext("2d").putImageData(img, 0, 0);
      cx.save(); cx.imageSmoothingEnabled = true; cx.globalAlpha = 1; cx.drawImage(buf, 0, 0, cam.VW, cam.VH); cx.restore();
      return true; }
    const groundM = (wx, wy) => { const r = sample(wx, wy); return r ? Math.round(r[0] / ZS) : null; };
    return { add, ready, setCamera, proj, draw, groundM, cam, SHIP_H, BACK };
  }
  root.TERRENO3D = { create, version: "0.1.0" };
})(typeof window !== "undefined" ? window : globalThis);
