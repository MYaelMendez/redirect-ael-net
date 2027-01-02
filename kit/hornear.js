/* MI PUEBLO🧩 · hornear.js · hornea cualquier pueblo en el teléfono, sin cuenta y sin servidor propio.
 *  🔎 Nominatim (OpenStreetMap) encuentra el lugar.
 *  🛰️ Sentinel-2 L2A color verdadero: Earth Search STAC + una ventana del COG con geotiff.js (solo baja los pedazos que usa).
 *  🏔️ Relieve: Terrain Tiles de AWS (Mapzen terrarium; SRTM y otras fuentes abiertas).
 *  🛣️ Calles y 📍 lugares con nombre: OpenStreetMap (Overpass). Las paradas se eligen solas entre lugares reales.
 *  Zacapa es el orægn: este archivo hace el de cualquiera. Las reglas siguen en game.js; esto solo trae datos.
 *  MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware */
(function (root) {
  "use strict";
  const L = 12400, HALF = 1200;
  const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
  const KINDS = {   // qué lugares pueden ser parada, cuánto valen y qué dice wætz
    townhall: [5, "La municipalidad", "Town hall"], marketplace: [4, "El mercado", "The market"], park: [4, "Un parque", "A park"],
    museum: [4, "Un museo", "A museum"], attraction: [3, "Un lugar para visitar", "A place to visit"], school: [3, "Una escuela", "A school"],
    college: [3, "Un instituto", "A college"], university: [3, "La universidad", "The university"], library: [3, "La biblioteca", "The library"],
    place_of_worship: [3, "Un templo", "A place of worship"], stadium: [3, "El estadio", "The stadium"], hospital: [2, "El hospital", "The hospital"],
    river: [4, "Despacio sobre el río", "Slow over the river"], street: [1, "Una calle", "A street"],
  };

  /** lat/lon → UTM (metros), la proyección de las escenas de Sentinel-2 */
  function utm(lat, lon, zone) {
    const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2), rad = Math.PI / 180;
    const lon0 = ((zone - 1) * 6 - 180 + 3) * rad, p = lat * rad, l = lon * rad, N = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2);
    const T = Math.tan(p) ** 2, C = ep2 * Math.cos(p) ** 2, A = Math.cos(p) * (l - lon0);
    const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - (35 * e2 ** 3 / 3072) * Math.sin(6 * p));
    const E = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
    let Nn = k0 * (M + N * Math.tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
    if (lat < 0) Nn += 10000000; return [E, Nn];
  }
  /** lat/lon → x, y del juego (igual que place() en game.js) */
  const world = (P, lat, lon) => [Math.round((lon - P.lon) / (2 * P.half) * L), (lat - (P.lat - P.half)) / (2 * P.half)];
  const slug = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "parada";

  /** elige las paradas: lugares reales, de sur a norte, que se puedan volar (ni muy juntos ni muy de lado). Programación dinámica. */
  function pickStops(cands, max = 5) {
    const c = cands.filter((q) => Math.abs(q.x) <= HALF - 150 && q.y >= 0.14 && q.y <= 0.9).sort((a, b) => a.y - b.y);
    const ok = (a, b) => b.y - a.y >= 0.07 && Math.abs(b.x - a.x) <= (b.y - a.y) * L * 0.55;
    const best = c.map((q) => (Math.abs(q.x) <= q.y * L * 0.5 ? [[q.w, [q]]] : []));   // best[i][k-1] = [peso, lista] con k paradas que terminan en i
    for (let i = 0; i < c.length; i++) for (let j = 0; j < i; j++) if (ok(c[j], c[i]))
      for (let k = 0; k < best[j].length && k + 1 < max; k++) { const [w, l] = best[j][k]; if (l.some((q) => q.n === c[i].n)) continue;
        const cur = best[i][k + 1]; if (!cur || cur[0] < w + c[i].w) best[i][k + 1] = [w + c[i].w, l.concat(c[i])]; }
    let top = null; for (const b of best) for (const e of b) if (e && (!top || e[1].length > top[1].length || (e[1].length === top[1].length && e[0] > top[0]))) top = e;
    return top ? top[1] : [];
  }

  function create(env = {}) {
    const F = env.fetch || ((u, o) => root.fetch(u, o)), GT = env.GeoTIFF || root.GeoTIFF, N = env.N || 512;
    const png = env.decodePNG;   // (url) → {d: RGBA, w, h}
    const J = async (u, o) => { const r = await F(u, o); if (!r.ok) throw new Error(u.split("/")[2] + " " + r.status); return r.json(); };

    async function buscar(q) {
      const d = await J("https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=es&q=" + encodeURIComponent(q));
      return d.map((p) => ({ nombre: (p.name || p.display_name.split(",")[0]).slice(0, 40), lugar: p.display_name, lat: +p.lat, lon: +p.lon }));
    }
    async function nombreDe(lat, lon) {
      try { const d = await J(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=14&accept-language=es&lat=${lat}&lon=${lon}`);
        const a = d.address || {}; return (a.town || a.city || a.village || a.municipality || a.suburb || d.name || "Mi pueblo").slice(0, 40); } catch (e) { return "Mi pueblo"; }
    }

    /** 🛰️ la escena de menos nubes de los últimos ~8 meses que cubre el cuadro */
    async function escena(P) {
      const to = new Date(), from = new Date(to - 240 * 864e5), h = P.half;
      const u = "https://earth-search.aws.element84.com/v1/search?collections=sentinel-2-l2a&limit=100&bbox=" + [P.lon - h, P.lat - h, P.lon + h, P.lat + h].map((v) => v.toFixed(5)).join(",") + "&datetime=" + from.toISOString().slice(0, 10) + "T00:00:00Z/" + to.toISOString().slice(0, 19) + "Z";
      const fs = (await J(u)).features.filter((f) => f.properties["eo:cloud_cover"] != null && f.assets.visual);
      const covers = (f) => { const [x0, y0, x1, y1] = f.bbox; return x0 <= P.lon - h && x1 >= P.lon + h && y0 <= P.lat - h && y1 >= P.lat + h; };
      const by = (a, b) => a.properties["eo:cloud_cover"] - b.properties["eo:cloud_cover"];
      return fs.filter(covers).sort(by)[0] || fs.sort(by)[0] || null;
    }
    async function color(P, f) {
      const zone = +String(f.properties["proj:epsg"] || f.properties["proj:code"] || "").replace(/\D/g, "").slice(-2) || Math.floor((P.lon + 180) / 6) + 1;
      const tif = await GT.fromUrl(f.assets.visual.href), im = await tif.getImage(), [ox, oy] = im.getOrigin(), [rx, ry] = im.getResolution();
      const a = utm(P.lat + P.half, P.lon - P.half, zone), b = utm(P.lat - P.half, P.lon + P.half, zone);
      const win = [Math.round((a[0] - ox) / rx), Math.round((a[1] - oy) / ry), Math.round((b[0] - ox) / rx), Math.round((b[1] - oy) / ry)];
      const r = await im.readRasters({ window: win, width: N, height: N, interleave: true, fillValue: 0 });
      const v = []; for (let i = 0; i < r.length; i += 37) if (r[i] + r[i + 1] + r[i + 2] > 0) v.push(r[i], r[i + 1], r[i + 2]); v.sort((p, q) => p - q);
      return { rgb: r, lo: v[Math.floor(v.length * 0.01)] || 0, hi: v[Math.floor(v.length * 0.995)] || 255, px: (2 * P.half * 111320 * Math.cos(P.lat * Math.PI / 180)) / N };
    }
    /** 🏔️ relieve en metros (Float32, NZ×NZ) de Terrain Tiles z13 */
    async function relieve(P, NZ = 256) {
      const z = 13, n = 2 ** z, tx = (lon) => (lon + 180) / 360 * n, ty = (lat) => { const s = Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)); return (1 - s / Math.PI) / 2 * n; };
      const x0 = Math.floor(tx(P.lon - P.half)), x1 = Math.floor(tx(P.lon + P.half)), y0 = Math.floor(ty(P.lat + P.half)), y1 = Math.floor(ty(P.lat - P.half)), tiles = {};
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) tiles[x + "/" + y] = await png(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`);
      const out = new Float32Array(NZ * NZ); let zmin = 1e9, zmax = -1e9;
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NZ; i++) {
        const lat = P.lat + P.half - (j + 0.5) / NZ * 2 * P.half, lon = P.lon - P.half + (i + 0.5) / NZ * 2 * P.half, fx = tx(lon), fy = ty(lat), t = tiles[Math.floor(fx) + "/" + Math.floor(fy)];
        const px = Math.min(255, Math.floor((fx % 1) * 256)), py = Math.min(255, Math.floor((fy % 1) * 256)), k = (py * t.w + px) * 4;
        const m = t.d[k] * 256 + t.d[k + 1] + t.d[k + 2] / 256 - 32768; out[j * NZ + i] = m; if (m < zmin) zmin = m; if (m > zmax) zmax = m; }
      return { m: out, n: NZ, zmin: Math.round(zmin), zmax: Math.round(zmax) };
    }
    /** 🛣️📍 calles, ríos y lugares con nombre (una sola consulta a Overpass) */
    async function osm(P) {
      const h = P.half, bb = `(${(P.lat - h).toFixed(5)},${(P.lon - h).toFixed(5)},${(P.lat + h).toFixed(5)},${(P.lon + h).toFixed(5)})`;
      const q = `[out:json][timeout:60];way[highway~"^(trunk|primary|secondary|tertiary|residential|unclassified)$"]${bb}->.r;.r out geom qt;` +
        `(nwr[name][amenity~"^(townhall|marketplace|school|college|university|library|place_of_worship|hospital)$"]${bb};nwr[name][leisure~"^(park|stadium)$"]${bb};nwr[name][tourism~"^(museum|attraction)$"]${bb};)->.p;.p out center tags qt;` +
        `way[name][waterway~"^(river|stream)$"]${bb}->.w;.w out geom tags qt;`;
      let last; for (const u of OVERPASS) { try { return await J(u, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded" } }); } catch (e) { last = e; } }
      throw last || new Error("overpass");
    }

    /** todo junto: {lat, lon, half?, nombre?} → el pueblo horneado, listo para game.js y terreno3d.js */
    async function hornear(o, paso = () => {}) {
      const P = { lat: +(+o.lat).toFixed(5), lon: +(+o.lon).toFixed(5), half: o.half || 0.02 }; P.id = "p" + slug(`${P.lat}_${P.lon}`).replace(/-/g, "");
      paso("🔎"); P.nombre = o.nombre || (await nombreDe(P.lat, P.lon));
      paso("🛰️"); const f = await escena(P); if (!f) throw new Error("Sin escena de Sentinel-2 aquí todavía");
      const [c, zr, os] = await Promise.all([color(P, f), (paso("🏔️"), relieve(P)), (paso("🛣️"), osm(P).catch(() => ({ elements: [] })))]);
      // color + sombra del relieve (sol del noroeste, 45°), como tools/hornear.py
      paso("🎨"); const rgba = new Uint8ClampedArray(N * N * 4), zn = zr.n, pz = c.px * N / zn, zAt = (i, j) => zr.m[Math.max(0, Math.min(zn - 1, j)) * zn + Math.max(0, Math.min(zn - 1, i))];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const zi = Math.floor(i / N * zn), zj = Math.floor(j / N * zn), gx = (zAt(zi + 1, zj) - zAt(zi - 1, zj)) / (2 * pz), gy = (zAt(zi, zj + 1) - zAt(zi, zj - 1)) / (2 * pz);
        const slope = Math.atan(Math.hypot(gx, gy)), aspect = Math.atan2(-gx, gy), az = 315 * Math.PI / 180, alt = Math.PI / 4;
        const hs = Math.max(0, Math.min(1, Math.sin(alt) * Math.cos(slope) + Math.cos(alt) * Math.sin(slope) * Math.cos(az - aspect))), k = (j * N + i), sh = 0.55 + 0.6 * hs;
        for (let b = 0; b < 3; b++) rgba[k * 4 + b] = Math.max(0, Math.min(255, ((c.rgb[k * 3 + b] - c.lo) / (c.hi - c.lo + 1e-6)) * 255 * sh)); rgba[k * 4 + 3] = 255; }
      const zmax = Math.max(1, zr.zmax), zd = new Uint8ClampedArray(zn * zn * 4); for (let i = 0; i < zn * zn; i++) { const v = Math.max(0, zr.m[i]) / zmax * 255; zd[i * 4] = zd[i * 4 + 1] = zd[i * 4 + 2] = v; zd[i * 4 + 3] = 255; }
      // calles y paradas
      const lines = [], cands = [];
      for (const e of os.elements || []) { const t = e.tags || {};
        if (e.type === "way" && e.geometry && t.highway) { const p = e.geometry.map((g) => { const [x, y] = world(P, g.lat, g.lon); return [x, Math.round(y * L)]; }); lines.push({ k: t.highway, n: t.name || "", p });
          if (t.name) { const m = e.geometry[Math.floor(e.geometry.length / 2)], [x, y] = world(P, m.lat, m.lon); cands.push({ n: t.name, k: "street", x, y, w: KINDS.street[0] }); } }
        else if (e.type === "way" && e.geometry && t.waterway) { let bestp = null; for (const g of e.geometry) { const [x, y] = world(P, g.lat, g.lon); if (y > 0.18 && y < 0.85 && (!bestp || Math.abs(x) < Math.abs(bestp[0]))) bestp = [x, y]; }
          if (bestp && Math.abs(bestp[0]) < HALF - 200) cands.push({ n: t.name, k: "river", x: bestp[0], y: bestp[1], w: KINDS.river[0], cuidado: true }); }
        else { const g = e.center || e, kind = t.amenity || t.leisure || t.tourism; if (g.lat == null || !KINDS[kind]) continue; const [x, y] = world(P, g.lat, g.lon); cands.push({ n: t.name, k: kind, x, y, w: KINDS[kind][0] }); } }
      const chosen = pickStops(cands);
      const paradas = chosen.map((q, i) => ({ id: slug(q.n) + "-" + i, nombre: q.n.slice(0, 28), x: q.x, y: +q.y.toFixed(4), es: KINDS[q.k][1], en: KINDS[q.k][2], cuidado: !!q.cuidado }));
      const meta = { id: P.id, lat: P.lat, lon: P.lon, half_deg: P.half, nombre: P.nombre, scene: f.id, datetime: f.properties.datetime, cloud: +(+f.properties["eo:cloud_cover"]).toFixed(2),
        z_min_m: zr.zmin, z_max_m: zmax, calles: lines.length, lugares: cands.length, baked: new Date().toISOString(),
        attribution: `Contains modified Copernicus Sentinel data ${String(f.properties.datetime).slice(0, 4)} · Terrain Tiles (Mapzen, AWS; SRTM and others) · © OpenStreetMap contributors (ODbL)` };
      paso("✓"); return { pueblo: P, paradas, color: { d: rgba, w: N, h: N }, z: { d: zd, w: zn, h: zn }, zmax, calles: { source: "© OpenStreetMap contributors (ODbL)", lines }, meta };
    }
    return { buscar, nombreDe, escena, hornear, utm };
  }
  const api = { create, pickStops, utm, world, KINDS, version: "0.1.0" };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.HORNEAR = api;
})(typeof window !== "undefined" ? window : globalThis);
