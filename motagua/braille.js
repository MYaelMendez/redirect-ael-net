/*! ⠃⠗⠁⠊⠇⠇⠑ braille.js 0.1.0 · the 🛸 language · MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  Spanish braille, grade 1 (uncontracted): letters a–z, á é í ó ú ü ñ, digits with the number sign ⠼, space, minus ⠤, point ⠄, comma ⠂.
 *  A cell is 6 dots: bit 0 = dot 1 … bit 5 = dot 6 (dots 1-2-3 left column top→bottom, 4-5-6 right column).
 *  Unicode braille = U+2800 + bits. Not covered: contractions, capitals sign, other languages. Pure functions, no DOM.
 */
(function (root) {
  "use strict";
  const D = (...dots) => dots.reduce((b, d) => b | (1 << (d - 1)), 0);
  const L = { a: D(1), b: D(1, 2), c: D(1, 4), d: D(1, 4, 5), e: D(1, 5), f: D(1, 2, 4), g: D(1, 2, 4, 5), h: D(1, 2, 5), i: D(2, 4), j: D(2, 4, 5) };
  "klmnopqrst".split("").forEach((ch, i) => (L[ch] = L["abcdefghij"[i]] | D(3)));
  Object.assign(L, { u: L.a | D(3, 6), v: L.b | D(3, 6), x: L.c | D(3, 6), y: L.d | D(3, 6), z: L.e | D(3, 6), w: D(2, 4, 5, 6),
    "á": D(1, 2, 3, 5, 6), "é": D(2, 3, 4, 6), "í": D(3, 4), "ó": D(3, 4, 6), "ú": D(2, 3, 4, 5, 6), "ü": D(1, 2, 5, 6), "ñ": D(1, 2, 4, 5, 6),
    " ": 0, "-": D(3, 6), ".": D(3), ",": D(2), "·": D(3) });
  const NUM = D(3, 4, 5, 6), DIG = "jabcdefghi";                 // 0 = j, 1 = a … 9 = i, after ⠼
  /** cells("Zacapa −95") → [bits…] · unknown characters are skipped */
  function cells(text) {
    const out = []; let inNum = false;
    for (const raw of String(text).toLowerCase().normalize("NFC")) {
      const ch = raw === "−" ? "-" : raw;
      if (/[0-9]/.test(ch)) { if (!inNum) { out.push(NUM); inNum = true; } out.push(L[DIG[+ch]]); continue; }
      if ((ch === "." || ch === ",") && inNum) { out.push(D(3)); continue; }   // thousands point stays inside the number
      inNum = false; if (ch in L) out.push(L[ch]);
    }
    return out;
  }
  const unicode = (text) => cells(text).map((b) => String.fromCharCode(0x2800 + b)).join("");
  const dots = (bits) => [1, 2, 3, 4, 5, 6].filter((d) => bits & (1 << (d - 1)));
  const api = { cells, unicode, dots, NUM, version: "0.1.0" };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.BRAILLE = api;
})(typeof window !== "undefined" ? window : globalThis);
