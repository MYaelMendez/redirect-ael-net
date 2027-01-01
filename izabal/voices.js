/*! ORÆGN voices.js 0.2.0 · the model talks, the rules decide. (IZABAL🚤 edition: passengers on the lancha)
 *  MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  Optional. When the player turns it on, a small language model runs inside the browser (WebLLM, WebGPU)
 *  and writes what each passenger says when they board. Nothing leaves the phone after the download.
 *  It never touches game.js: landings, scores and receipts are decided by the rules alone.
 *  If the model is off, missing, slow or odd, the passenger says a written line instead.
 *  0.2.0: configure({written, persona}) so any ORÆGN game can use it.
 */
(function (root) {
  "use strict";
  const MODEL = "Qwen3-0.6B-q4f16_1-MLC";           // same model the llm.store LAB runs
  const WEBLLM = "https://esm.run/@mlc-ai/web-llm";
  const TIMEOUT = 9000, MAXLEN = 140;
  let WRITTEN = {
    sanfelipe: ["¿Sabía que este castillo se construyó contra los piratas?", "Did you know this castle was built against pirates?"],
    riodulce: ["Bajo el puente el río ya sabe a mar, ¿verdad?", "Under the bridge the river already tastes of the sea, right?"],
    golfete: ["Despacio, lanchera. Aquí viven los manatíes.", "Slowly, captain. Manatees live here."],
    livingston: ["En Livingston se habla garífuna. ¿Quiere aprender a saludar?", "In Livingston people speak Garífuna. Want to learn a greeting?"],
  };
  let persona = (v, en) => en
    ? `You are a passenger boarding a lancha at ${v.name}, Izabal, Guatemala (${v.en}). Say ONE short friendly line or question to the boat captain (max 18 words). Reply with the line only. /no_think`
    : `Eres un pasajero que sube a una lancha en ${v.name}, Izabal, Guatemala (${v.es}). Dile a la lanchera UNA frase o pregunta corta y amable (máximo 18 palabras). Responde solo con la frase. /no_think`;
  const state = { on: false, status: "off", model: null, engine: null, asked: 0, fromModel: 0, fallback: 0 };

  function written(id, en) { const w = WRITTEN[id]; return w ? w[en ? 1 : 0] : (en ? "Good morning, captain!" : "¡Buenos días, lanchera!"); }
  function configure(c = {}) { if (c.written) WRITTEN = c.written; if (c.persona) persona = c.persona; }
  /** clean(text) → one short question, or null. Models ramble; students don't. */
  function clean(t) {
    if (typeof t !== "string") return null;
    t = t.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<[^>]*>/g, "").replace(/[*_`#>\[\]]/g, "").replace(/\s+/g, " ").trim();
    t = t.replace(/^["“'«\s-]+|["”'»\s]+$/g, "");
    const q = t.match(/[¿¡]?[^?¿!¡.]{6,}[?!.]/); if (q) t = q[0].trim();
    if (t.length < 8 || t.length > MAXLEN) return null;
    if (!/[?!.]$/.test(t)) return null;
    if (/\?$/.test(t) && !t.startsWith("¿") && /[áéíóúñ]|\b(que|el|la|los|usted)\b/i.test(t)) t = "¿" + t;
    return t;
  }
  const supported = () => !!(root.navigator && root.navigator.gpu);

  /** enable(onProgress) → loads the model once; returns true when ready */
  async function enable(onProgress = () => {}, loader) {
    if (state.status === "ready") return true;
    if (!loader && !supported()) { state.status = "unsupported"; return false; }
    state.status = "loading";
    try {
      const mod = loader ? await loader() : await import(WEBLLM);
      state.engine = await mod.CreateMLCEngine(MODEL, { initProgressCallback: (r) => onProgress(r && r.progress != null ? r.progress : 0, r && r.text) });
      state.model = MODEL; state.status = "ready"; state.on = true; return true;
    } catch (e) { state.status = "failed"; state.error = String(e && e.message || e); return false; }
  }

  /** ask(village, en) → Promise<{text, from}> · always answers, within TIMEOUT */
  async function ask(v, en) {
    state.asked++;
    const fall = () => { state.fallback++; return { text: written(v.id, en), from: "written" }; };
    if (!state.on || state.status !== "ready" || !state.engine) return fall();
    const sys = persona(v, en);
    try {
      const reply = await Promise.race([
        state.engine.chat.completions.create({ messages: [{ role: "system", content: sys }, { role: "user", content: en ? "Your line:" : "Tu frase:" }], temperature: 0.8, max_tokens: 60 }),
        new Promise((_, rej) => setTimeout(() => rej(Error("timeout")), state.timeout || TIMEOUT)),
      ]);
      const t = clean(reply && reply.choices && reply.choices[0] && reply.choices[0].message && reply.choices[0].message.content);
      if (!t) return fall();
      state.fromModel++; return { text: t, from: MODEL };
    } catch (e) { return fall(); }
  }
  /** record() → what the passport stamp keeps about who spoke */
  const record = () => ({ voices: state.fromModel ? MODEL : "written", model_lines: state.fromModel, written_lines: state.fallback });

  const api = { version: "0.2.0", MODEL, TIMEOUT, get WRITTEN() { return WRITTEN; }, configure, state, supported, enable, ask, clean, written, record };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.VOICES = api;
})(typeof window !== "undefined" ? window : globalThis);
