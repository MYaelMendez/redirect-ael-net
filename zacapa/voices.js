/*! Zacapa🛸 · voices.js 0.1.0 · the model talks, the rules decide.
 *  MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
 *  Optional. When the player turns it on, a small language model runs inside the browser (WebLLM, WebGPU)
 *  and writes the question each student asks under the ceiba. Nothing leaves the phone after the download.
 *  It never touches game.js: landings, scores and receipts are decided by the rules alone.
 *  If the model is off, missing, slow or odd, the student asks a written line instead.
 */
(function (root) {
  "use strict";
  const MODEL = "Qwen3-0.6B-q4f16_1-MLC";           // same model the llm.store LAB runs
  const WEBLLM = "https://esm.run/@mlc-ai/web-llm";
  const TIMEOUT = 9000, MAXLEN = 140;
  const WRITTEN = {
    solola: ["¿Por qué la ceiba da tanta sombra si sus hojas son pequeñas?", "Why does the ceiba give so much shade if its leaves are small?"],
    tecpan: ["¿Se puede escribir un programa en kaqchikel?", "Can you write a program in Kaqchikel?"],
    chimal: ["¿Un barrilete puede llevar un sensor de viento?", "Can a kite carry a wind sensor?"],
    antigua: ["¿Cómo sabe una computadora que un volcán va a despertar?", "How does a computer know a volcano will wake up?"],
    guate: ["¿Qué se estudia primero para construir un robot?", "What do you study first to build a robot?"],
    sanarate: ["¿Un motor viejo se puede volver eléctrico?", "Can an old engine become electric?"],
    rancho: ["¿Cómo medimos si el río Motagua está limpio?", "How do we measure if the Motagua River is clean?"],
    zacapa: ["¿Puedo hacer mi propio juego y ponerlo aquí?", "Can I make my own game and put it here?"],
  };
  const state = { on: false, status: "off", model: null, engine: null, asked: 0, fromModel: 0, fallback: 0 };

  function written(id, en) { const w = WRITTEN[id]; return w ? w[en ? 1 : 0] : (en ? "What will we learn today?" : "¿Qué vamos a aprender hoy?"); }
  /** clean(text) → one short question, or null. Models ramble; students don't. */
  function clean(t) {
    if (typeof t !== "string") return null;
    t = t.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<[^>]*>/g, "").replace(/[*_`#>\[\]]/g, "").replace(/\s+/g, " ").trim();
    t = t.replace(/^["“'«\s-]+|["”'»\s]+$/g, "");
    const q = t.match(/[¿]?[^?¿]{6,}\?/); if (q) t = q[0].trim();
    if (t.length < 8 || t.length > MAXLEN) return null;
    if (!/\?$/.test(t)) return null;
    return t.startsWith("¿") || /^[A-Za-z]/.test(t) ? t : "¿" + t;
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
    const sys = en
      ? `You are a curious high-school student in ${v.name}, Guatemala. Ask your visiting teacher ONE short question (max 18 words) about: ${v.en}. Reply with the question only. /no_think`
      : `Eres un estudiante curioso de secundaria en ${v.name}, Guatemala. Hazle a tu maestra visitante UNA pregunta corta (máximo 18 palabras) sobre: ${v.es}. Responde solo con la pregunta. /no_think`;
    try {
      const reply = await Promise.race([
        state.engine.chat.completions.create({ messages: [{ role: "system", content: sys }, { role: "user", content: en ? "Your question:" : "Tu pregunta:" }], temperature: 0.8, max_tokens: 60 }),
        new Promise((_, rej) => setTimeout(() => rej(Error("timeout")), state.timeout || TIMEOUT)),
      ]);
      const t = clean(reply && reply.choices && reply.choices[0] && reply.choices[0].message && reply.choices[0].message.content);
      if (!t) return fall();
      state.fromModel++; return { text: t, from: MODEL };
    } catch (e) { return fall(); }
  }
  /** record() → what the passport stamp keeps about who spoke */
  const record = () => ({ voices: state.fromModel ? MODEL : "written", model_lines: state.fromModel, written_lines: state.fallback });

  const api = { version: "0.1.0", MODEL, TIMEOUT, WRITTEN, state, supported, enable, ask, clean, written, record };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.VOICES = api;
})(typeof window !== "undefined" ? window : globalThis);
