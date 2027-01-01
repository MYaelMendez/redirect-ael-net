/*! ORÆGN ⑂ clone.js 0.1.0 · the orange Clone button: take this game home and make it yours · MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  Three ways, the first needs no account (kids first):
 *   1. ⬇️ .zip: this door's own files (game.json list + every script the page loads), zipped right here in the browser.
 *   2. GitHub fork of LutheranInstitute/oraegn (needs a GitHub account).
 *   3. Duplicate the Hugging Face Space CommandPrompt/oraegn (needs a Hugging Face account).
 *  The zip keeps the folders as they are live (shared files at the top, the door in its folder), adds LICENSE (MIT)
 *  and EMPIEZA-AQUI.txt. Nothing is sent anywhere: the browser fetches public files and saves them to your phone.
 */
(function (root) {
  "use strict";
  const ORANGE = "#FF7A1A", REPO = "https://github.com/LutheranInstitute/oraegn", FORK = REPO + "/fork", SPACE = "https://huggingface.co/spaces/CommandPrompt/oraegn?duplicate=true";
  const EN = (() => { try { const q = new URLSearchParams(location.search); return q.get("lang") === "en" || (!q.get("lang") && /^en/.test(navigator.language || "")); } catch (e) { return false; } })();
  const W = EN ? { btn: "⑂ Clone", title: "Clone this game", tag: "Don't like it? Clone it and make it better.", zip: "Download .zacapa.zip · no account", gh: "GitHub · fork", hf: "Hugging Face · duplicate", close: "Close", busy: "Zipping…", done: "Saved. Open EMPIEZA-AQUI.txt first.", fail: "Could not zip it here. Use GitHub instead." }
    : { btn: "⑂ Clonar", title: "Clona este juego", tag: "¿No te gusta? Clónalo y mejóralo.", zip: "Descargar .zacapa.zip · sin cuenta", gh: "GitHub · fork", hf: "Hugging Face · duplicar", close: "Cerrar", busy: "Empacando…", done: "Listo. Abre primero EMPIEZA-AQUI.txt.", fail: "No pude empacarlo aquí. Usa GitHub." };

  // --- tiny zip writer (store, no compression), CRC-32, UTF-8 names ---
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) { const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    for (const f of files) { const name = enc.encode(f.name), data = f.data, crc = crc32(data), h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      cen.push(new Uint8Array(c.buffer), name); off += 30 + name.length + data.length; }
    const csize = cen.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: "application/zip" }); }

  const MIT = (y) => `MIT License\n\nCopyright (c) ${y} Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\n`;
  const START = (id, extra) => `⑂ ${id} · clonado de ORÆGN (æl.net/${id}/) · #opensourceware

ES · Empieza aquí
1. Este juego ya es tuyo (licencia MIT: úsalo, cámbialo, compártelo; deja el aviso).
2. Las reglas viven en ${id}/game.js. El dibujo en ${id}/index.html. Cambia primero las reglas: palabras, velocidad, lugares.
3. Para jugarlo en tu compu abre una terminal en esta carpeta y escribe:
     python3 -m http.server 8000
   y visita http://localhost:8000/${id}/  (el navegador no deja leer archivos sueltos sin servidor).
4. Prueba antes de compartir: node ${id}/tests/test.js (si la carpeta tests viene incluida).
5. Regla de la casa: el modelo habla, las reglas deciden. Nada cambia un resultado sin v|.
${extra}
EN · Start here
1. This game is yours now (MIT: use it, change it, share it; keep the notice).
2. Rules live in ${id}/game.js, drawing in ${id}/index.html. Change the rules first.
3. Play it: python3 -m http.server 8000, then open http://localhost:8000/${id}/
4. Test before you share: node ${id}/tests/test.js
Source: ${REPO}
`;

  async function pack(id) {
    const here = new URL(".", location.href), top = new URL("../", here), want = new Map();
    const add = (u) => { try { const x = new URL(u, here); if (x.origin !== location.origin) return; const rel = x.pathname.startsWith(top.pathname) ? decodeURIComponent(x.pathname.slice(top.pathname.length)) : null; if (rel && !rel.endsWith("/")) want.set(rel, x.href); } catch (e) {} };
    add("index.html"); add("game.json");
    for (const s of document.scripts) if (s.src) add(s.src);
    try { const m = await (await fetch(new URL("game.json", here), { cache: "no-store" })).json(); for (const f of Object.keys(m.files || {})) add(f); } catch (e) {}
    const files = [], enc = new TextEncoder(); let extra = "";
    for (const [name, href] of want) { try { const r = await fetch(href, { cache: "no-store" }); if (!r.ok) continue; files.push({ name, data: new Uint8Array(await r.arrayBuffer()) }); } catch (e) {} }
    if (files.some((f) => f.name.includes("/sat/"))) extra = "\nSatélite: Contains modified Copernicus Sentinel data 2026 · Copernicus DEM GLO-30 (dejar esta línea si compartes).\n";
    files.push({ name: "LICENSE", data: enc.encode(MIT(new Date().getFullYear())) }, { name: "EMPIEZA-AQUI.txt", data: enc.encode(START(id, extra)) });
    return zip(files);
  }

  function sheet(id) {
    const d = document.createElement("div"); d.setAttribute("role", "dialog");
    d.style.cssText = `position:fixed;inset:0;z-index:50;background:#0E0E0Cee;display:flex;align-items:center;justify-content:center;padding:24px;font-family:Georgia,serif;color:#F2E8CF`;
    const b = (t, fn, solid) => { const x = document.createElement(fn.href ? "a" : "button"); x.textContent = t; if (fn.href) { x.href = fn.href; x.target = "_blank"; x.rel = "noopener"; } else x.onclick = fn;
      x.style.cssText = `display:block;width:100%;box-sizing:border-box;margin:8px 0;padding:14px 18px;border-radius:40px;font:600 17px Georgia,serif;text-align:center;text-decoration:none;cursor:pointer;border:1.5px solid ${ORANGE};background:${solid ? ORANGE : "transparent"};color:${solid ? "#0E0E0C" : ORANGE}`; return x; };
    const box = document.createElement("div"); box.style.cssText = "width:min(360px,100%);text-align:center"; const h = document.createElement("h2"); h.textContent = W.title; h.style.cssText = `margin:0 0 6px;color:${ORANGE};font-weight:600`;
    const tg = document.createElement("p"); tg.textContent = W.tag; tg.style.cssText = "margin:0 0 12px;font-style:italic;opacity:.9";
    const msg = document.createElement("p"); msg.style.cssText = "min-height:1.4em;margin:6px 0;font:13px ui-monospace,Menlo,monospace;opacity:.85";
    const zb = b(W.zip, async () => { msg.textContent = W.busy; try { const blob = await pack(id), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = id + ".zacapa.zip"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); msg.textContent = W.done; } catch (e) { msg.textContent = W.fail; } }, true);
    const Z = document.createElementNS("http://www.w3.org/2000/svg", "svg"); Z.setAttribute("viewBox", "0 0 24 24"); Z.setAttribute("width", "20"); Z.setAttribute("height", "20"); Z.style.cssText = "vertical-align:-4px;margin-right:8px";
    Z.innerHTML = '<path d="M4 5h15L6 19h14" fill="none" stroke="#E8B53A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 12c3-2 5 2 8 0s5 2 10 0" fill="none" stroke="#0E0E0C" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>';
    zb.prepend(Z);
    box.append(h, tg, zb, b(W.gh, { href: FORK }), b(W.hf, { href: SPACE }), msg, b(W.close, () => d.remove()));
    d.appendChild(box); d.addEventListener("click", (e) => { if (e.target === d) d.remove(); }); document.body.appendChild(d); return d;
  }
  /** CLONE.button(parentEl, "duo") → the orange ⑂ button, opens the sheet */
  function button(parent, id) { const x = document.createElement("button"); x.type = "button"; x.className = "btn clone"; x.textContent = W.btn;
    x.style.cssText = `font:600 18px Georgia,serif;border-radius:40px;padding:14px 34px;cursor:pointer;background:${ORANGE};color:#0E0E0C;border:0`;
    x.onclick = (e) => { e.stopPropagation(); sheet(id); }; parent.appendChild(x); return x; }
  root.CLONE = { button, sheet, pack, zip, crc32, ORANGE, version: "0.1.0" };
  // ?clonar=1 (from a game's ficha) opens the sheet on arrival; the door is the first folder of the path
  try { if (q0().has("clonar")) { const id = (location.pathname.split("/").filter(Boolean)[0] || "oraegn"); const go = () => sheet(id); document.readyState === "loading" ? addEventListener("DOMContentLoaded", go) : go(); } } catch (e) {}
  function q0() { return new URLSearchParams(location.search); }
})(typeof window !== "undefined" ? window : globalThis);
